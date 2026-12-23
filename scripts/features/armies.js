/**
 * Ejércitos: tipos de unidad («unitTypes») y ejércitos («armies») con mando, moral, ubicación en el mapa del reino,
 * marcha por territorios, reclutamiento con coste y mantenimiento por periodo pagados con recursos del reino.
 */
import { t, randomId, escapeHTML, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { chat, logActivity, callPost } from "../core/events.js";
import { periods } from "./sim-utils.js";
import { checkCosts, payCosts, describeEntries } from "./resources.js";
import { getTerritories, getRealms, findPath, terrainOf, territoryStats, parseMods, setOccupiedProvider, territoryIndex } from "./realms.js";
import { simulateBattle } from "./battles.js";

export const UNIT_CATEGORIES = ["infantry", "cavalry", "ranged", "siege", "naval", "monster"];

export function newUnitType() {
  return {
    id: randomId(), name: t("Army.NewUnit"), img: "icons/svg/sword.svg", category: "infantry",
    attack: 2, defense: 2, health: 1, speed: 1, cost: [], upkeep: [], bonusVs: "", description: ""
  };
}

export function newArmy(data = {}) {
  return {
    id: randomId(), name: t("Army.NewArmy"), realmId: "", img: "icons/svg/combat.svg", commanderId: "", command: 0,
    territoryId: "", units: [], morale: 70, status: "idle", path: [], progress: 0, notes: "", visible: true, ...data
  };
}

/* ---------------- Paquete de unidades ---------------- */

const U = (key, category, attack, defense, health, speed, bonusVs = "") => ({ key, category, attack, defense, health, speed, bonusVs });
export const UNIT_PACK = [
  U("levy", "infantry", 1, 1, 1, 1),
  U("spearmen", "infantry", 2, 3, 1, 1, "cavalry:+100"),
  U("swordsmen", "infantry", 3, 3, 1, 1),
  U("archers", "ranged", 3, 1, 1, 1, "infantry:+20"),
  U("crossbowmen", "ranged", 4, 2, 1, 0.9, "cavalry:+30"),
  U("lightCavalry", "cavalry", 3, 2, 2, 1.5, "ranged:+50"),
  U("knights", "cavalry", 5, 4, 2, 1.25, "infantry:+30"),
  U("catapult", "siege", 6, 1, 3, 0.5, "siege:+50"),
  U("ogre", "monster", 8, 4, 6, 1, "infantry:+25")
];
const UNIT_IMG = { infantry: "icons/svg/sword.svg", ranged: "icons/svg/target.svg", cavalry: "icons/svg/pawprint.svg", siege: "icons/svg/tower.svg", naval: "icons/svg/anchor.svg", monster: "icons/svg/skull.svg" };

export async function addUnitPack() {
  const list = getList("unitTypes");
  const names = new Set(list.map(x => x.name.toLowerCase()));
  const added = [];
  for (const p of UNIT_PACK) {
    const name = t(`Army.Unit.${p.key}`);
    if (names.has(name.toLowerCase())) continue;
    const { key, ...rest } = p;
    added.push({ ...newUnitType(), ...rest, name, img: UNIT_IMG[p.category] ?? "icons/svg/sword.svg" });
  }
  if (added.length) await saveList("unitTypes", [...list, ...added]);
  return added.length;
}

/* ---------------- Acceso y cálculo ---------------- */

export const getArmies = () => getList("armies");
export const getUnitTypes = () => getList("unitTypes");
const n0 = v => Number(v) || 0;

/** Unidades de un ejército con sus estadísticas, listas para el motor de batallas. */
export function armyUnits(army, types = getUnitTypes()) {
  return (army.units ?? []).map(u => {
    const ty = types.find(x => x.id === u.unitTypeId);
    if (!ty) return null;
    return {
      id: u.id ?? ty.id, unitTypeId: ty.id, armyId: army.id, name: ty.name, img: ty.img, category: ty.category,
      count: n0(u.count), attack: n0(ty.attack), defense: n0(ty.defense), health: n0(ty.health) || 1,
      speed: n0(ty.speed) || 1, bonusVs: parseMods(ty.bonusVs)
    };
  }).filter(Boolean);
}

export function armySize(army) { return (army.units ?? []).reduce((a, u) => a + n0(u.count), 0); }

/** Velocidad del ejército: la de su unidad más lenta. */
export function armySpeed(army, types = getUnitTypes()) {
  const us = armyUnits(army, types).filter(u => u.count > 0);
  return us.length ? Math.min(...us.map(u => u.speed)) : 1;
}

/** Contexto de recursos del reino: su facción paga; el gobernante paga los recursos de personaje. */
export function realmCtx(realmId) {
  const realm = getRealms().find(r => r.id === realmId);
  return { factionId: realm?.factionId || undefined, actor: realm?.rulerId ? game.actors.get(realm.rulerId) : null, free: !realm };
}

/** Mantenimiento total por periodo de un ejército (entradas de recursos multiplicadas por la cantidad). */
export function armyUpkeep(army, types = getUnitTypes()) {
  // Suma por recurso: «56 Oro» en vez de «30 Oro, 20 Oro, 6 Oro»
  const out = new Map();
  for (const u of army.units ?? []) {
    const ty = types.find(x => x.id === u.unitTypeId);
    for (const e of ty?.upkeep ?? []) {
      const amount = n0(e.amount) * n0(u.count);
      if (!amount) continue;
      const k = `${e.resourceId}|${e.factionId ?? ""}`;
      const prev = out.get(k);
      out.set(k, { ...e, amount: Math.round(((prev?.amount ?? 0) + amount) * 100) / 100 });
    }
  }
  return [...out.values()];
}

/** Territorios donde hay un ejército de un reino distinto al dueño del territorio. */
export function occupied() {
  const ters = new Map(getTerritories().map(x => [x.id, x]));
  const out = new Set();
  for (const a of getArmies()) {
    const ter = ters.get(a.territoryId);
    if (ter && ter.realmId && a.realmId && a.realmId !== ter.realmId && armySize(a) > 0) out.add(ter.id);
  }
  return out;
}
setOccupiedProvider(occupied);

/** Territorios donde coinciden ejércitos de reinos distintos (batalla pendiente). */
export function contested() {
  const by = new Map();
  for (const a of getArmies()) {
    if (!a.territoryId || armySize(a) <= 0) continue;
    (by.get(a.territoryId) ?? by.set(a.territoryId, []).get(a.territoryId)).push(a);
  }
  return [...by.entries()].filter(([, as]) => new Set(as.map(a => a.realmId || a.id)).size > 1).map(([territoryId, armies]) => ({ territoryId, armies }));
}

/* ---------------- Órdenes (GM) ---------------- */

async function patchArmy(id, fn) {
  const list = getArmies();
  const a = list.find(x => x.id === id);
  if (!a) throw new Error(t("Errors.NotFound"));
  await fn(a, list);
  await saveList("armies", list);
  return a;
}

/** Recluta unidades pagando su coste con los recursos del reino. */
export async function recruit(armyId, unitTypeId, count, { free = false } = {}) {
  const ty = getUnitTypes().find(x => x.id === unitTypeId);
  count = Math.max(1, Math.floor(n0(count)));
  if (!ty) throw new Error(t("Errors.NotFound"));
  return patchArmy(armyId, async a => {
    if (!free && ty.cost?.length && enabled("resources")) await payCosts(ty.cost, realmCtx(a.realmId), count, t("Army.RecruitReason", { unit: ty.name, army: a.name }));
    const row = a.units.find(u => u.unitTypeId === unitTypeId);
    if (row) row.count = n0(row.count) + count;
    else a.units.push({ id: randomId(), unitTypeId, count });
    await logActivity("army", t("Army.Recruited", { n: count, unit: escapeHTML(ty.name), army: escapeHTML(a.name) }));
  });
}

export function recruitCost(unitTypeId, count, realmId) {
  const ty = getUnitTypes().find(x => x.id === unitTypeId);
  if (!ty?.cost?.length || !enabled("resources")) return { rows: [], ok: true, text: "" };
  const st = checkCosts(ty.cost, realmCtx(realmId), Math.max(1, n0(count)));
  return { ...st, text: describeEntries(ty.cost, Math.max(1, n0(count))) };
}

/** Ordena marchar hacia un territorio (camino más barato). instant: llega ya. */
export async function orderMarch(armyId, targetId, { instant = false } = {}) {
  return patchArmy(armyId, async a => {
    if (instant || !a.territoryId) { a.territoryId = targetId; a.status = "idle"; a.path = []; a.progress = 0; return; }
    const route = findPath(a.territoryId, targetId);
    if (!route) throw new Error(t("Army.NoPath"));
    a.path = route.path.slice(1);
    a.status = a.path.length ? "marching" : "idle";
    a.progress = 0;
  });
}

export async function haltArmy(armyId) {
  return patchArmy(armyId, a => { a.path = []; a.status = "idle"; a.progress = 0; });
}

/* ---------------- Paso del tiempo ---------------- */

/** Marcha diaria y mantenimiento cada «armyPeriodDays». */
export async function armiesTick(days) {
  if (!enabled("armies") || days <= 0) return [];
  const lines = [];
  const list = getArmies();
  const types = getUnitTypes();
  const ters = new Map(getTerritories().map(x => [x.id, x]));
  // Marcha: cada día avanza «velocidad» puntos; entrar en un territorio cuesta su coste de marcha
  for (const a of list) {
    if (a.status !== "marching" || !a.path?.length) continue;
    a.progress = n0(a.progress) + days * armySpeed(a, types);
    while (a.path.length) {
      const next = ters.get(a.path[0]);
      const cost = n0(terrainOf(next).moveCost) || 1;
      if (a.progress + 1e-9 < cost) break;
      a.progress -= cost;
      a.territoryId = a.path.shift();
    }
    if (!a.path.length) {
      a.status = "idle"; a.progress = 0;
      lines.push(t("Army.Arrived", { army: escapeHTML(a.name), place: escapeHTML(ters.get(a.territoryId)?.name ?? "?") }));
    }
  }
  // Mantenimiento
  const every = Math.max(1, n0(setting("armyPeriodDays")) || 7);
  for (const a of list) {
    const holder = { acc: a.acc ?? 0 };
    const n = periods(holder, days, every);
    a.acc = holder.acc;
    if (!n || !enabled("resources")) continue;
    const upkeep = armyUpkeep(a, types);
    if (!upkeep.length) continue;
    for (let i = 0; i < n; i++) {
      const ctx = realmCtx(a.realmId);
      const st = checkCosts(upkeep, ctx);
      if (st.ok) { await payCosts(upkeep, ctx, 1, t("Army.UpkeepOf", { army: a.name })); continue; }
      // Sin paga: baja la moral y deserta un 5 %
      a.morale = Math.max(0, n0(a.morale) - 15);
      for (const u of a.units) u.count = Math.max(0, n0(u.count) - Math.ceil(n0(u.count) * 0.05));
      const line = t("Army.Unpaid", { army: escapeHTML(a.name) });
      if (!lines.includes(line)) lines.push(line);
    }
  }
  await saveList("armies", list);
  for (const c of contested()) lines.push(t("Army.BattlePending", { place: escapeHTML(ters.get(c.territoryId)?.name ?? "?"), armies: c.armies.map(a => escapeHTML(a.name)).join(" · ") }));
  for (const l of lines) await logActivity("army", l);
  return lines;
}

/* ---------------- Batallas con ejércitos reales ---------------- */

/** Prepara los bandos de una batalla a partir de ejércitos. */
export function sidesFromArmies(armyIdsA, armyIdsB, { defender = 1, territoryId = "" } = {}) {
  const armies = getArmies();
  const types = getUnitTypes();
  const realms = getRealms();
  const side = (ids, i) => {
    const as = armies.filter(a => ids.includes(a.id));
    const realm = realms.find(r => r.id === as[0]?.realmId);
    const size = as.reduce((s, a) => s + armySize(a), 0) || 1;
    return {
      name: as.map(a => a.name).join(" + ") || "—", color: realm?.color ?? (i ? "#d0524a" : "#4a86d8"), defender: defender === i,
      morale: Math.round(as.reduce((s, a) => s + n0(a.morale) * armySize(a), 0) / size) || 70,
      command: Math.max(0, ...as.map(a => n0(a.command))),
      units: as.flatMap(a => armyUnits(a, types))
    };
  };
  const ter = getTerritories().find(x => x.id === territoryId);
  const st = ter ? territoryStats(ter) : null;
  return {
    sides: [side(armyIdsA, 0), side(armyIdsB, 1)],
    terrain: st ? { defense: st.defense - n0(ter.fort) * 15, mods: st.battleMods, name: ter.name } : null,
    fort: n0(ter?.fort)
  };
}

/**
 * Aplica el resultado: bajas por unidad, moral, retirada del perdedor al territorio propio más cercano
 * y, si se pide, conquista del territorio por el ganador atacante.
 */
export async function applyBattle(result, { territoryId = "", conquer = false } = {}) {
  const list = getArmies();
  const byArmy = new Map();
  result.sides.forEach((s, i) => s.units.forEach(u => { if (u.armyId) byArmy.set(u.armyId, { side: i, morale: s.morale }); }));
  for (const s of result.sides) {
    for (const u of s.units) {
      const a = list.find(x => x.id === u.armyId);
      const row = a?.units.find(r => (r.id ?? r.unitTypeId) === u.id || r.unitTypeId === u.unitTypeId);
      if (row) row.count = u.count;
    }
  }
  const ters = getTerritories();
  const { neighbors } = territoryIndex(ters);
  for (const a of list) {
    const info = byArmy.get(a.id);
    if (!info) continue;
    a.morale = info.morale;
    a.units = a.units.filter(u => n0(u.count) > 0);
    // Retirada del perdedor a un territorio vecino propio (o cualquiera libre)
    if (result.winner !== null && info.side !== result.winner) {
      const here = ters.find(x => x.id === a.territoryId);
      const back = here ? neighbors(here).find(n => n.realmId === a.realmId) ?? neighbors(here)[0] : null;
      if (back) { a.territoryId = back.id; a.path = []; a.status = "idle"; }
    }
  }
  await saveList("armies", list.filter(a => armySize(a) > 0 || (a.units ?? []).length));
  // Conquista
  if (conquer && result.winner !== null && territoryId) {
    const winnerArmy = list.find(a => byArmy.get(a.id)?.side === result.winner);
    const ter = ters.find(x => x.id === territoryId);
    if (ter && winnerArmy?.realmId && ter.realmId !== winnerArmy.realmId) {
      ter.realmId = winnerArmy.realmId;
      ter.stability = Math.max(0, n0(ter.stability) - 25);
      await saveList("territories", ters);
      await logActivity("army", t("Army.Conquered", { place: escapeHTML(ter.name) }));
    }
  }
  callPost("battle", { result, territoryId, conquer });
}

/** Tarjeta de chat con el resultado. */
export async function postBattle(result, { place = "" } = {}) {
  const w = result.winner;
  const head = w === null ? t("Battle.Draw") : t("Battle.Victory", { side: escapeHTML(result.sides[w].name) });
  const rows = result.sides.map(s => `<tr><td><span style="color:${escapeHTML(s.color)}">■</span> <strong>${escapeHTML(s.name)}</strong></td><td>${s.start} → ${s.remaining}</td><td>${s.routed ? t("Battle.Routed") : `${t("Battle.Morale")} ${s.morale}`}</td></tr>`).join("");
  await chat(`<h3><i class="fa-solid fa-swords"></i> ${head}</h3>${place ? `<p><i class="fa-solid fa-location-dot"></i> ${escapeHTML(place)}</p>` : ""}
    <table class="af-chat-battle">${rows}</table><p><small>${t("Battle.Rounds", { n: result.rounds.length })}</small></p>`);
}

/* ---------------- Vistas ---------------- */

export function armiesView() {
  const types = getUnitTypes();
  const ters = getTerritories();
  const realms = getRealms();
  return getArmies().map(a => {
    const realm = realms.find(r => r.id === a.realmId);
    const ter = ters.find(x => x.id === a.territoryId);
    const dest = a.path?.length ? ters.find(x => x.id === a.path.at(-1)) : null;
    return {
      ...a, size: armySize(a), realmName: realm?.name ?? "", realmColor: realm?.color ?? "#888",
      territoryName: ter?.name ?? "", destName: dest?.name ?? "", marching: a.status === "marching",
      commanderName: a.commanderId ? game.actors.get(a.commanderId)?.name ?? "" : "",
      upkeepText: enabled("resources") ? describeEntries(armyUpkeep(a, types)) : "",
      unitsView: armyUnits(a, types).map(u => ({ ...u, catLabel: t(`Army.Cat.${u.category}`) })),
      moraleClass: n0(a.morale) < 30 ? "af-bad" : n0(a.morale) > 70 ? "af-good" : ""
    };
  });
}

export { simulateBattle };
