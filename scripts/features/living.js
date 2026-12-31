/**
 * Mundo vivo (v2.20): automatizaciones que hacen que el mundo se mueva solo entre sesiones.
 *  - Reinos con IA según su carácter: guarniciones, levas, obras, desarrollo, expansión y guerra.
 *  - Batallas automáticas entre reinos de la IA y contra amenazas.
 *  - Sucesos del mundo: revueltas donde hay poca estabilidad, monstruos en tierras salvajes, caravanas y migraciones.
 *  - El mercado reacciona a guerras, plagas y caravanas.
 *  - Recompensas: las amenazas grandes crean misiones; si otro se encarga, la misión se cierra.
 *  - Rumores y crónica a partir de lo que pasa cada turno; tiempo atmosférico diario.
 * Todo se activa por partes (opciones «living.*»), con una intensidad global y un carácter por reino.
 */
import { terName } from "./realms.js";
import { t, escapeHTML, randomId, setting, setSetting, formatGameDate, worldTime, SIM } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { logActivity } from "../core/events.js";
import { periods } from "./sim-utils.js";
import { territoryIndex, territoryStats, terrainOf, patternOf } from "./realms.js";

const n0 = v => Number(v) || 0;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const WATER = new Set(["sea", "coast", "lake", "ocean", "river", "reef"]);
const WILD = new Set(["forest", "jungle", "mountains", "hills", "swamp", "desert", "tundra", "glacier", "volcano", "badlands", "taiga", "ruins"]);

/* ---------------- Configuración ---------------- */

export const LIVING_PRESETS = { calm: 0.5, normal: 1, lively: 1.6, chaotic: 2.5 };
export const LIVING_PARTS = ["realmAI", "battles", "worldEvents", "globalEvents", "partyEvents", "characterEvents", "market", "bounties", "rumors", "chronicle", "weather"];
/** Pesos de cada carácter: obras, desarrollo, levas, expansión, ataque. */
export const PERSONALITIES = {
  balanced: { build: 1, develop: 1, recruit: 1, expand: 1, attack: 0.6 },
  builder: { build: 1.8, develop: 1.6, recruit: 0.6, expand: 0.5, attack: 0.2 },
  expansionist: { build: 0.8, develop: 0.7, recruit: 1.1, expand: 2.2, attack: 0.8 },
  aggressive: { build: 0.6, develop: 0.5, recruit: 1.8, expand: 1, attack: 2 },
  defensive: { build: 1.2, develop: 1, recruit: 1.5, expand: 0.3, attack: 0.1 },
  mercantile: { build: 1.5, develop: 1.3, recruit: 0.7, expand: 0.6, attack: 0.3 }
};
export const CONTROLS = ["ai", "gm", "player"];
const BUILD_PREF = { builder: null, mercantile: ["economy", "food", "trade"], defensive: ["military", "defense"], aggressive: ["military"], expansionist: ["infrastructure", "food"], balanced: null };

/** Intensidad efectiva: la del carácter del mundo por el ajuste fino. */
export function intensity() {
  return (LIVING_PRESETS[setting("livingPreset")] ?? 1) * Math.max(0, Number(setting("livingIntensity") ?? 1));
}

function hash(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

/** Quién lleva el reino: el que diga, el jugador si su gobernante es de un jugador, o el valor por defecto. */
export function controlOf(realm) {
  if (CONTROLS.includes(realm?.control)) return realm.control;
  const ruler = realm?.rulerId ? game.actors?.get(realm.rulerId) : null;
  if (ruler?.hasPlayerOwner) return "player";
  return setting("livingDefaultControl") === "gm" ? "gm" : "ai";
}
export function personalityOf(realm) {
  if (PERSONALITIES[realm?.personality]) return realm.personality;
  const keys = Object.keys(PERSONALITIES);
  return keys[hash(realm?.id) % keys.length];
}
const on = part => enabled("living") && opt(`living.${part}`);

/* ---------------- Fuerza ---------------- */

function unitPower(units, types, scale = 1) {
  let p = 0;
  for (const u of units ?? []) {
    const ty = types.find(x => x.id === u.unitTypeId);
    if (ty) p += n0(u.count) * scale * (n0(ty.attack) + n0(ty.defense) + (n0(ty.health) || 1));
  }
  return p;
}
export const armyPower = (a, types = getList("unitTypes")) => unitPower(a.units, types);
export const threatPower = (th, types = getList("unitTypes")) => unitPower(th.units, types, 1 + 0.25 * (Math.max(1, n0(th.level)) - 1)) || 30 * Math.max(1, n0(th.level));

/* ---------------- Paso del tiempo ---------------- */

/** Registro corto de lo que ha hecho el mundo solo (para el panel). */
async function remember(lines) {
  if (!lines.length) return;
  const log = setting("livingLog") ?? [];
  const date = formatGameDate();
  for (const l of lines) log.unshift({ wt: worldTime(), date, text: l });
  await setSetting("livingLog", log.slice(0, 60));
}

/**
 * Paso de simulación del mundo vivo. Las batallas y el tiempo se resuelven cada vez;
 * la IA de los reinos, los sucesos, el mercado y las recompensas, una vez por periodo de reino.
 */
export async function livingTick(days, { pulse = false } = {}) {
  if (!enabled("living") || (days <= 0 && !pulse)) return [];
  const lines = [];
  const state = { ...(setting("livingState") ?? {}) };
  const every = Math.max(1, n0(setting("realmPeriodDays")) || 7);
  const n = pulse ? 1 : Math.min(12, periods(state, days, every));
  // Cada parte por separado: si una falla, las demás siguen
  const step = async (part, fn) => { try { lines.push(...await fn()); } catch (err) { console.warn(`Adventure Forge | mundo vivo: ${part}`, err); } };
  if (on("weather") && days >= 1) await step("weather", autoWeather);
  for (let i = 0; i < n; i++) {
    if (on("realmAI") && enabled("realms")) await step("realmAI", realmAI);
    if (on("worldEvents") && enabled("realms")) await step("worldEvents", worldEvents);
    if (on("market") && enabled("market")) await step("market", marketReactions);
    if (on("globalEvents") || on("partyEvents") || on("characterEvents")) await step("events", async () => (await import("./life-events.js")).eventsTick(intensity()));
  }
  if (on("battles") && enabled("armies")) await step("battles", autoBattles);
  if (on("bounties") && enabled("quests") && enabled("realms")) await step("bounties", bounties);
  await setSetting("livingState", state);
  await remember(lines);
  for (const l of lines) await logActivity("realm", l);
  return lines;
}

/** Un periodo completo ahora mismo (botón del panel), sin mover el reloj. */
export async function livingPulse() {
  return livingTick(0, { pulse: true });
}

/* ---------------- Reinos con IA ---------------- */

export async function realmAI() {
  const lines = [];
  const k = intensity();
  const realms = getList("realms");
  let ters = getList("territories");
  const byId = new Map(ters.map(x => [x.id, x]));
  const { neighbors } = territoryIndex(ters);
  const threats = getList("threats");
  const types = getList("unitTypes");
  let terChanged = false, realmsChanged = false;
  // Poder de cada reino, calculado una sola vez (ejércitos + territorios)
  const powerMap = new Map();
  for (const a of getList("armies")) if (a.realmId) powerMap.set(a.realmId, (powerMap.get(a.realmId) ?? 0) + armyPower(a, types));
  for (const x of ters) if (x.realmId) powerMap.set(x.realmId, (powerMap.get(x.realmId) ?? 0) + 50);
  const power = id => powerMap.get(id) ?? 0;
  const armiesMod = enabled("armies") ? await import("./armies.js") : null;
  for (const realm of realms) {
    if (controlOf(realm) !== "ai") continue;
    const own = ters.filter(x => x.realmId === realm.id);
    if (!own.length) continue;
    const W = PERSONALITIES[personalityOf(realm)];
    const capital = byId.get(realm.capitalId) ?? own.reduce((a, b) => (n0(b.development) > n0(a.development) ? b : a));
    const ownIds = new Set(own.map(x => x.id));
    // Ejércitos: guarnición, respuesta a amenazas, levas y ataques
    if (armiesMod && types.length) {
      let mine = armiesMod.getArmies().filter(a => a.realmId === realm.id);
      const levy = types.filter(x => x.category === "infantry").sort((a, b) => (n0(a.attack) + n0(a.defense)) - (n0(b.attack) + n0(b.defense)))[0] ?? types[0];
      if (!mine.length && Math.random() < Math.min(0.9, 0.5 * k * W.recruit)) {
        const count = Math.round(20 + 10 * Math.min(own.length, 12));
        const army = armiesMod.newArmy({ name: t("Living.Garrison", { realm: realm.name }), realmId: realm.id, territoryId: capital.id, units: [{ id: randomId(), unitTypeId: levy.id, count }] });
        await saveList("armies", [...armiesMod.getArmies(), army]);
        mine = [army];
        lines.push(t("Living.RaisedGarrison", { realm: escapeHTML(realm.name), place: escapeHTML(capital.name), n: count }));
      }
      // Amenazas en casa: marcha el ejército más fuerte si puede ganar; si no, leva
      const home = threats.filter(th => ownIds.has(th.territoryId));
      for (const th of home) {
        const idle = mine.filter(a => a.status !== "marching" && a.territoryId !== th.territoryId);
        const best = idle.sort((a, b) => armyPower(b, types) - armyPower(a, types))[0];
        if (best && armyPower(best, types) > threatPower(th, types) * 1.2) {
          try { await armiesMod.orderMarch(best.id, th.territoryId); lines.push(t("Living.MarchThreat", { army: escapeHTML(best.name), threat: escapeHTML(th.name), place: escapeHTML(byId.get(th.territoryId)?.name ?? "?") })); } catch { /* sin camino */ }
        } else if (mine[0] && Math.random() < 0.6 * k * W.recruit) {
          const cnt = Math.round(10 + Math.random() * 20 * k);
          if (await tryRecruit(armiesMod, mine[0], levy, cnt, realm)) lines.push(t("Living.Levy", { realm: escapeHTML(realm.name), n: cnt, unit: escapeHTML(levy.name) }));
        }
      }
      // Levas normales hasta un tope según el tamaño del reino
      const total = mine.reduce((s, a) => s + armiesMod.armySize(a), 0);
      if (mine[0] && total < 60 * own.length && Math.random() < 0.25 * k * W.recruit) {
        const cnt = Math.round(10 + Math.random() * 20);
        const ty = Math.random() < 0.6 ? levy : pick(types.filter(x => x.category !== "naval" && x.category !== "siege")) ?? levy;
        if (await tryRecruit(armiesMod, mine[0], ty, cnt, realm)) lines.push(t("Living.Levy", { realm: escapeHTML(realm.name), n: cnt, unit: escapeHTML(ty.name) }));
      }
      // Ataque a un vecino más débil
      if (W.attack > 0 && Math.random() < 0.15 * k * W.attack) {
        const line = await tryAttack(armiesMod, realm, mine, own, neighbors, realms, types);
        if (line) lines.push(line);
      }
    }
    // Gobierno: edictos según el malestar y el carácter; vasallaje ante un vecino mucho más fuerte
    const gov = aiGovern(realm, personalityOf(realm), own, neighbors, realms, power, threats, k);
    if (gov.length) { lines.push(...gov); realmsChanged = true; }
    // Obras
    if (enabled("buildings") && Math.random() < Math.min(0.95, 0.35 * k * W.build)) {
      const line = await tryBuild(realm, own, capital, personalityOf(realm));
      if (line) lines.push(line);
    }
    // Desarrollo
    if (Math.random() < 0.2 * k * W.develop) {
      const cand = own.filter(x => n0(x.development) < 5 && n0(x.stability ?? 50) >= 40);
      const ter = cand.sort((a, b) => n0(b.development) - n0(a.development))[0];
      if (ter) { ter.development = n0(ter.development) + 1; terChanged = true; lines.push(t("Living.Developed", { realm: escapeHTML(realm.name), place: escapeHTML(terName(ter)), n: ter.development })); }
    }
    // Expansión a tierra libre
    if (Math.random() < 0.25 * k * W.expand) {
      const busy = new Set(threats.map(th => th.territoryId));
      const free = [...new Set(own.flatMap(x => neighbors(x)))].filter(x => !x.realmId && !busy.has(x.id) && !WATER.has(patternOf(terrainOf(x))));
      const ter = free.sort((a, b) => n0(b.population) - n0(a.population))[0];
      if (ter) { ter.realmId = realm.id; ter.stability = Math.min(n0(ter.stability ?? 50), 45); terChanged = true; lines.push(t("Living.Claimed", { realm: escapeHTML(realm.name), place: escapeHTML(terName(ter)) })); }
    }
  }
  if (terChanged) await saveList("territories", ters);
  if (realmsChanged) {
    // Fusiona con la lista actual por si otra parte la ha guardado entretanto
    const fresh = getList("realms").map(r => { const m = realms.find(x => x.id === r.id); return m ? { ...r, edicts: m.edicts, liegeId: m.liegeId, tribute: m.tribute } : r; });
    await saveList("realms", fresh);
  }
  return lines;
}

const EDICT_TEXT = { taxation: "Living.EdictTax", festivals: "Living.EdictFest", levy: "Living.EdictLevy" };
function aiGovern(realm, personality, own, neighbors, realms, power, threats, k) {
  const lines = [];
  if (opt("realms.edicts")) {
    const unrest = n0(realm.unrest);
    const ownIds = new Set(own.map(x => x.id));
    const threatened = threats.some(th => ownIds.has(th.territoryId));
    const want = { taxation: 2, festivals: 1, levy: 1 };
    if (personality === "mercantile" || personality === "builder") want.taxation = 3;
    if (personality === "aggressive") { want.taxation = 3; want.levy = 2; }
    if (personality === "defensive" || threatened) want.levy = threatened ? 3 : 2;
    if (unrest >= 6) { want.taxation = Math.min(want.taxation, 1); want.festivals = 2; }
    if (unrest >= 12) { want.taxation = 0; want.festivals = 3; want.levy = Math.min(want.levy, 1); }
    for (const [key, lvl] of Object.entries(want)) {
      const cur = realm.edicts?.[key];
      if (cur === lvl || Math.random() > 0.5 * Math.min(1.5, k)) continue;
      if (cur === undefined && lvl === { taxation: 2, festivals: 1, levy: 1 }[key]) continue;
      realm.edicts = { ...(realm.edicts ?? {}), [key]: lvl };
      lines.push(t(EDICT_TEXT[key], { realm: escapeHTML(realm.name), level: t(`Living.Level${lvl}`) }));
    }
  }
  if (opt("realms.vassals") && !realm.liegeId && Math.random() < 0.08 * k) {
    const mine = power(realm.id);
    const nbRealms = [...new Set(own.flatMap(x => neighbors(x)).map(x => x.realmId).filter(id => id && id !== realm.id))].map(id => realms.find(r => r.id === id)).filter(r => r && controlOf(r) === "ai" && r.liegeId !== realm.id);
    const lord = nbRealms.filter(r => power(r.id) > mine * 3).sort((a, b) => power(b.id) - power(a.id))[0];
    if (lord && personalityOf(realm) !== "aggressive") {
      realm.liegeId = lord.id; realm.tribute ??= Number(setting("defaultTribute") ?? 10);
      lines.push(t("Living.Vassal", { realm: escapeHTML(realm.name), lord: escapeHTML(lord.name) }));
    }
  }
  return lines;
}

async function tryRecruit(A, army, ty, count, realm) {
  try { await A.recruit(army.id, ty.id, count); return true; } catch { /* sin recursos o sin edificio */ }
  // Sin facción o sin recursos: el reino de la IA recluta con su tesoro abstracto
  if (!realm.factionId || !enabled("resources")) { try { await A.recruit(army.id, ty.id, count, { free: true }); return true; } catch { return false; } }
  return false;
}

async function tryAttack(A, realm, mine, own, neighbors, realms, types) {
  const armies = A.getArmies();
  const realmById = new Map(realms.map(r => [r.id, r]));
  const allowPlayers = !!setting("livingAttackPlayers");
  const targets = [...new Set(own.flatMap(x => neighbors(x)))].filter(x => {
    const other = realmById.get(x.realmId);
    if (!other || other.id === realm.id) return false;
    if (other.liegeId === realm.id || realm.liegeId === other.id || (realm.liegeId && realm.liegeId === other.liegeId)) return false;
    return controlOf(other) === "ai" || allowPlayers;
  });
  const idle = mine.filter(a => a.status !== "marching").sort((a, b) => armyPower(b, types) - armyPower(a, types));
  for (const ter of targets.sort(() => Math.random() - 0.5)) {
    const def = armies.filter(a => a.territoryId === ter.id && a.realmId === ter.realmId).reduce((s, a) => s + armyPower(a, types), 0) + n0(ter.fort) * 400;
    const att = idle[0];
    if (att && armyPower(att, types) > def * 1.3) {
      try {
        await A.orderMarch(att.id, ter.id);
        return t("Living.Attack", { army: escapeHTML(att.name), realm: escapeHTML(realm.name), place: escapeHTML(terName(ter)), enemy: escapeHTML(realmById.get(ter.realmId)?.name ?? "?") });
      } catch { /* sin camino */ }
    }
  }
  return "";
}

async function tryBuild(realm, own, capital, personality) {
  const { requirementsFor, cityGrid } = await import("./cities.js");
  const { costFor } = await import("./buildings.js");
  const bps = getList("blueprints").filter(b => !b.upgradeOf);
  if (!bps.length) return "";
  const holdings = getList("holdings");
  const pref = BUILD_PREF[personality];
  const places = [capital, ...own.filter(x => x.id !== capital.id).sort((a, b) => n0(b.development) - n0(a.development))].slice(0, 4);
  for (const ter of places) {
    let st;
    try { st = territoryStats(ter, holdings); } catch { continue; }
    if (st.slotsFree <= 0) continue;
    const here = new Set(holdings.filter(h => h.territoryId === ter.id).map(h => h.blueprintId));
    const usedAsUpgrade = new Set(bps.map(b => b.upgradeTo).filter(Boolean));
    let cand = bps.filter(b => !here.has(b.id) && !usedAsUpgrade.has(b.id) && requirementsFor(b, ter, holdings).ok);
    if (pref) { const p = cand.filter(b => pref.includes(b.category)); if (p.length) cand = p; }
    if (!cand.length) continue;
    const bp = cand.sort((a, b) => n0(a.cost) - n0(b.cost))[Math.floor(Math.random() * Math.min(3, cand.length))];
    const cost = costFor(bp, 1);
    // La facción del reino paga sus recursos si los tiene; si no, el tesoro abstracto de la IA
    if (cost.custom?.length && realm.factionId && enabled("resources")) {
      const { checkCosts, payCosts } = await import("./resources.js");
      const ctx = { factionId: realm.factionId, actor: realm.rulerId ? game.actors?.get(realm.rulerId) : null };
      if (!checkCosts(cost.custom, ctx, cost.mult).ok) continue;
      await payCosts(cost.custom, ctx, cost.mult, bp.name);
    }
    let cell = "";
    try { cell = cityGrid(ter, { holdings }).cells.filter(c => !c.type && !c.locked && !c.holdingId).sort((a, b) => a.d - b.d)[0]?.key ?? ""; } catch { /* sin plano */ }
    const days = n0(cost.days);
    holdings.push({ id: randomId(), blueprintId: bp.id, name: bp.name, ownerId: "", regionId: "", stockpile: "", status: days > 0 ? "building" : "active", remaining: days, level: 1, upgrading: false, acc: 0, notes: t("Living.AINote"), territoryId: ter.id, cell });
    await saveList("holdings", holdings);
    return t("Living.Built", { realm: escapeHTML(realm.name), name: escapeHTML(bp.name), place: escapeHTML(terName(ter)), days });
  }
  return "";
}

/* ---------------- Batallas automáticas ---------------- */

export async function autoBattles() {
  const A = await import("./armies.js");
  const { simulateBattle } = await import("./battles.js");
  const lines = [];
  const scope = setting("livingBattleScope") === "all" ? "all" : "ai";
  const realms = new Map(getList("realms").map(r => [r.id, r]));
  const ters = new Map(getList("territories").map(x => [x.id, x]));
  let fought = 0;
  for (const c of A.contested()) {
    if (fought >= 6) break;
    const ter = ters.get(c.territoryId);
    const involved = [...new Set(c.armies.map(a => a.realmId).filter(Boolean))];
    if (scope === "ai" && involved.some(id => controlOf(realms.get(id)) !== "ai")) continue;
    if (scope === "ai" && c.armies.some(a => !a.realmId)) continue;
    let sideA, sideB, conquer = false, defender = 1;
    if (c.threats.length) {
      const lead = involved[0];
      sideA = c.armies.filter(a => a.realmId === lead).map(a => a.id);
      sideB = c.threats.map(th => `threat:${th.id}`);
    } else {
      const size = id => c.armies.filter(a => a.realmId === id).reduce((s, a) => s + A.armySize(a), 0);
      const owner = involved.includes(ter?.realmId) ? ter.realmId : involved.sort((a, b) => size(b) - size(a))[0];
      const attacker = involved.filter(id => id !== owner).sort((a, b) => size(b) - size(a))[0];
      if (!attacker) continue;
      sideA = c.armies.filter(a => a.realmId === attacker).map(a => a.id);
      sideB = c.armies.filter(a => a.realmId === owner).map(a => a.id);
      conquer = ter?.realmId === owner;
    }
    if (!sideA.length || !sideB.length) continue;
    const base = A.sidesFromArmies(sideA, sideB, { defender, territoryId: c.territoryId });
    const result = simulateBattle(base.sides, { terrain: base.terrain, fort: base.fort, seed: Math.floor(Math.random() * 1e9) });
    await A.applyBattle(result, { territoryId: c.territoryId, conquer });
    if (setting("livingBattleChat") !== false) await A.postBattle(result, { place: terName(ter) || "" });
    fought++;
    const w = result.winner;
    lines.push(w === null
      ? t("Living.BattleDraw", { place: escapeHTML(terName(ter) || "?") })
      : t("Living.BattleWon", { place: escapeHTML(terName(ter) || "?"), winner: escapeHTML(result.sides[w].name), loser: escapeHTML(result.sides[1 - w].name) }));
  }
  return lines;
}

/* ---------------- Sucesos del mundo ---------------- */

export async function worldEvents() {
  const lines = [];
  const k = intensity();
  const ters = getList("territories");
  const threats = getList("threats");
  const busy = new Set(threats.map(th => th.territoryId));
  const maxThreats = Math.max(0, n0(setting("livingMaxThreats") ?? 12));
  const { spawnThreat } = await import("./threats.js");
  let spawned = 0;
  const room = () => threats.length + spawned < maxThreats;
  // Revueltas donde la estabilidad es muy baja
  for (const ter of ters.filter(x => x.realmId && n0(x.stability ?? 50) < 25 && !busy.has(x.id))) {
    if (!room() || spawned >= 2) break;
    if (Math.random() < 0.1 * k) {
      const th = await spawnThreat(ter.id, "rebels");
      busy.add(ter.id); spawned++;
      lines.push(t("Living.Uprising", { place: escapeHTML(terName(ter)), name: escapeHTML(th.name) }));
    }
  }
  // Monstruos y bandidos en tierras salvajes
  if (room() && Math.random() < 0.35 * k) {
    const wild = ters.filter(x => !busy.has(x.id) && WILD.has(patternOf(terrainOf(x))));
    const ter = pick(wild);
    if (ter) {
      const kind = Math.random() < 0.55 ? "monsters" : Math.random() < 0.7 ? "bandits" : pick(["undead", "cult"]);
      const th = await spawnThreat(ter.id, kind);
      spawned++;
      lines.push(t("Living.Sighting", { place: escapeHTML(terName(ter)), name: escapeHTML(th.name) }));
    }
  }
  // Caravanas: estabilidad en una capital y abundancia en el mercado
  const realms = getList("realms").filter(r => r.capitalId);
  let terChanged = false;
  if (realms.length && Math.random() < 0.4 * k) {
    const r = pick(realms);
    const cap = ters.find(x => x.id === r.capitalId);
    if (cap) {
      cap.stability = Math.min(100, n0(cap.stability ?? 50) + 3);
      terChanged = true;
      let goods = "";
      if (enabled("market")) goods = await marketShift(Math.random() < 0.5 ? "luxury" : "food", "supply", 0.15);
      lines.push(t("Living.Caravan", { place: escapeHTML(cap.name), goods: goods ? ` (${escapeHTML(goods)})` : "" }));
    }
  }
  // Migraciones: de lo inestable a lo próspero
  const { neighbors } = territoryIndex(ters);
  let moved = 0, dest = null;
  for (const ter of ters.filter(x => x.realmId && n0(x.stability ?? 50) >= 70)) {
    for (const nb of neighbors(ter)) {
      if (n0(nb.stability ?? 50) >= 30 || n0(nb.population) < 50) continue;
      const m = Math.round(n0(nb.population) * 0.03 * Math.min(2, k));
      if (m <= 0) continue;
      nb.population = n0(nb.population) - m; ter.population = n0(ter.population) + m;
      moved += m; dest ??= ter; terChanged = true;
    }
  }
  if (moved) lines.push(t("Living.Migration", { n: moved, place: escapeHTML(terName(dest)) }));
  if (terChanged) await saveList("territories", ters);
  return lines;
}

/* ---------------- Mercado ---------------- */

const MARKET_WORDS = {
  war: /arm|weapon|espad|sword|armor|armadur|militar|military|flecha|arrow|escud|shield|metal|hierro|iron/i,
  medicine: /medic|hierb|herb|poci|potion|alquim|alchem|remedi|curaci|heal/i,
  food: /comid|food|víver|viver|provision|grano|grain|cereal|trigo|wheat|aliment|ración|ration/i,
  luxury: /lujo|luxur|joya|jewel|gema|gem|seda|silk|especia|spice|vino|wine|arte|art/i
};

/** Mueve la oferta o la demanda de las categorías que encajan con un tipo de bien. Devuelve los nombres. */
export async function marketShift(kind, field, pct) {
  const { getMarket, saveMarket } = await import("./economy-sim.js");
  const m = getMarket();
  const re = MARKET_WORDS[kind];
  const cats = m.categories.filter(c => re?.test(`${c.name} ${c.itemTypes} ${c.nameContains}`));
  if (!cats.length || !m.regions.length) return "";
  for (const r of m.regions) for (const c of cats) {
    const g = r.goods[c.id] ??= { supply: 100, demand: 100 };
    g[field] = Math.max(10, Math.min(400, Math.round(n0(g[field] || 100) * (1 + pct))));
  }
  await saveMarket(m);
  return cats.map(c => c.name).join(", ");
}

export async function marketReactions() {
  const lines = [];
  const threats = getList("threats");
  const k = Math.min(2, intensity());
  let war = 0;
  try { if (enabled("armies")) war = (await import("./armies.js")).contested().length; } catch { /* sin ejércitos */ }
  war += threats.filter(th => ["bandits", "rebels", "invasion"].includes(th.kind)).length;
  const plague = threats.filter(th => th.kind === "plague").length;
  if (war) { const g = await marketShift("war", "demand", Math.min(0.3, 0.04 * war * k)); if (g) lines.push(t("Living.MarketWar", { goods: escapeHTML(g) })); }
  if (plague) {
    const g = await marketShift("medicine", "demand", Math.min(0.4, 0.1 * plague * k));
    const f = await marketShift("food", "supply", -Math.min(0.3, 0.06 * plague * k));
    if (g || f) lines.push(t("Living.MarketPlague", { goods: escapeHTML([g, f].filter(Boolean).join(", ")) }));
  }
  return lines;
}

/* ---------------- Recompensas ---------------- */

export async function bounties() {
  const lines = [];
  const Q = await import("./quests.js");
  const threats = getList("threats");
  const ters = new Map(getList("territories").map(x => [x.id, x]));
  const minLevel = Math.max(1, n0(setting("livingBountyLevel")) || 2);
  const gold = Math.max(0, n0(setting("livingBountyGold") ?? 50));
  const quests = Q.getQuests();
  const byThreat = new Map(quests.filter(q => q.custom?.threatId).map(q => [q.custom.threatId, q]));
  let threatsChanged = false;
  for (const th of threats) {
    if (n0(th.level) < minLevel || th.visible === false || byThreat.has(th.id)) continue;
    const ter = ters.get(th.territoryId);
    try {
      const q = Q.newQuest({
        title: t("Living.BountyTitle", { name: th.name, place: terName(ter) || "?" }), status: "available", category: t("Living.BountyCategory"),
        location: terName(ter) || "", img: th.img || undefined,
        description: `<p>${escapeHTML(t("Living.BountyText", { name: th.name, place: terName(ter) || "?", level: th.level }))}</p>`,
        objectives: [{ id: randomId(), text: t("Living.BountyObjective", { name: th.name }), done: false, hidden: false, current: 0, target: 1, trigger: { type: "", value: "" } }],
        rewards: { currency: gold * n0(th.level) }, custom: { threatId: th.id, auto: true }
      });
      const saved = await Q.upsertQuest(q);
      th.questId = saved?.id ?? "";
      threatsChanged = true;
      lines.push(t("Living.BountyPosted", { name: escapeHTML(th.name), gold: gold * n0(th.level) }));
    } catch (err) { console.warn("Adventure Forge | recompensa", err); }
  }
  if (threatsChanged) await saveList("threats", threats);
  // Amenazas que ya no existen: si nadie aceptó la misión, otros se encargaron
  const alive = new Set(threats.map(th => th.id));
  for (const q of quests) {
    if (!q.custom?.auto || !q.custom.threatId || alive.has(q.custom.threatId) || q.custom.threatGone) continue;
    try {
    if (q.status === "available" || q.status === "hidden") {
      await Q.patchQuest(q.id, x => { x.status = "failed"; x.custom = { ...x.custom, threatGone: true }; });
      lines.push(t("Living.BountyTaken", { title: escapeHTML(q.title) }));
    } else if (q.status === "active") {
      await Q.patchQuest(q.id, x => { x.custom = { ...x.custom, threatGone: true }; for (const o of x.objectives ?? []) { o.done = true; o.current = o.target; } });
      lines.push(t("Living.BountyDone", { title: escapeHTML(q.title) }));
    }
    } catch (err) { console.warn("Adventure Forge | recompensa", err); }
  }
  return lines;
}

/* ---------------- Tiempo ---------------- */

export async function autoWeather() {
  const ex = await import("./exploration.js");
  const before = ex.currentWeather();
  const kind = ex.rollWeather(await ex.currentSeason());
  if (kind === before) return [];
  await ex.setWeather(kind);
  return [t("Living.Weather", { weather: t(`Weather.${kind}`) })];
}

/* ---------------- Rumores y crónica (después de cada turno) ---------------- */

const RUMOR_CATS = ["armies", "threats", "realms", "kingdom", "sieges", "festivals", "buildings", "families", "living", "ships"];
const strip = s => String(s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export async function afterTurn(sections, { days = 1, num = 0 } = {}) {
  if (!enabled("living") || !sections?.length) return;
  try { if (on("rumors") && enabled("rumors")) await turnRumors(sections); } catch (err) { console.warn("Adventure Forge | rumores", err); }
  try { if (on("chronicle")) await writeChronicle(sections, { days, num }); } catch (err) { console.warn("Adventure Forge | crónica", err); }
}

export async function turnRumors(sections) {
  const max = Math.max(0, n0(setting("livingRumorsPerTurn") ?? 3));
  if (!max) return [];
  const pool = sections.filter(s => RUMOR_CATS.includes(s.cat)).flatMap(s => s.lines.map(strip)).filter(l => l.length > 12 && l.length < 220);
  if (!pool.length) return [];
  const { newRumor } = await import("./rumors.js");
  let shops = [];
  try { shops = (await import("./forge.js")).forgeActors("shop"); } catch { /* sin tiendas */ }
  const list = getList("rumors");
  const made = [];
  for (const line of pool.sort(() => Math.random() - 0.5).slice(0, max)) {
    const partial = Math.random() < 0.25;
    const body = line.charAt(0).toLowerCase() + line.slice(1);
    const text = t(partial ? "Living.RumorExaggerated" : pick(["Living.Rumor1", "Living.Rumor2", "Living.Rumor3"]), { text: body });
    const shop = shops.length ? pick(shops) : null;
    made.push({ ...newRumor(), text, truth: partial ? "partial" : "true", price: shop ? 1 + Math.floor(Math.random() * 5) : 0, source: shop?.id ?? "", auto: true });
  }
  await saveList("rumors", [...list, ...made]);
  return made;
}

export async function writeChronicle(sections, { days = 1, num = 0 } = {}) {
  if (SIM.dry) return;   // la previsión no escribe la crónica
  const name = t("Living.ChronicleName");
  let j = game.journal?.find?.(x => x.getFlag?.("adventure-forge", "chronicle"));
  const own = { default: setting("livingChroniclePublic") ? 2 : 0 };
  if (!j) j = await JournalEntry.create({ name, ownership: own, flags: { "adventure-forge": { chronicle: true } } });
  if (!j) return;
  const items = sections.flatMap(s => s.lines.slice(0, 6).map(l => `<li>${l}</li>`)).slice(0, 30).join("");
  const entry = `<h3>${escapeHTML(formatGameDate())}${num ? ` · ${escapeHTML(t("Turn.HistoryItem", { n: num, days }))}` : ""}</h3><ul>${items}</ul>`;
  const chapter = `${t("Living.ChronicleChapter")} ${Math.max(1, Math.ceil((num || 1) / 10))}`;
  const page = j.pages?.find?.(p => p.name === chapter);
  if (page) await page.update({ "text.content": `${page.text?.content ?? ""}${entry}` });
  else await j.createEmbeddedDocuments("JournalEntryPage", [{ name: chapter, type: "text", text: { content: entry, format: 1 }, sort: (j.pages?.size ?? 0) * 1000 + 1000 }]);
  if (j.ownership?.default !== own.default) await j.update({ ownership: own });
}

/* ---------------- Vista del panel ---------------- */

export function livingView() {
  const realms = getList("realms");
  const ters = getList("territories");
  const preset = setting("livingPreset") ?? "normal";
  return {
    on: enabled("living"),
    preset, presets: Object.keys(LIVING_PRESETS).map(k => ({ key: k, label: t(`Living.Preset.${k}`), active: k === preset })),
    intensity: Number(setting("livingIntensity") ?? 1), effective: Math.round(intensity() * 100) / 100,
    parts: LIVING_PARTS.map(k => ({ key: k, label: t(`FeatureOpt.living.${k}`), hint: t(`FeatureOpt.living.${k}Hint`), on: opt(`living.${k}`) })),
    realms: realms.map(r => {
      const control = controlOf(r), personality = personalityOf(r);
      return {
        id: r.id, name: r.name, img: r.img, color: r.color, territories: ters.filter(x => x.realmId === r.id).length,
        controls: CONTROLS.map(k => ({ value: k, label: t(`Living.Control.${k}`), selected: k === control })),
        personalities: Object.keys(PERSONALITIES).map(k => ({ value: k, label: t(`Living.Personality.${k}`), selected: k === personality })),
        isAI: control === "ai", explicit: !!r.control
      };
    }),
    log: (setting("livingLog") ?? []).slice(0, 25),
    events: (() => {
      const defs = getList("lifeEvents");
      const c = s => defs.filter(d => d.scope === s && d.enabled !== false).length;
      return { world: c("world") + c("realm"), party: c("party"), character: c("character"), total: defs.length, perPeriod: setting("eventsWorldPerPeriod") ?? 1, party_: setting("eventsPartyChance") ?? 40, char: setting("eventsCharacterChance") ?? 15 };
    })(),
    s: {
      defaultControl: setting("livingDefaultControl") ?? "ai", attackPlayers: !!setting("livingAttackPlayers"), battleScope: setting("livingBattleScope") ?? "ai",
      battleChat: setting("livingBattleChat") !== false, maxThreats: setting("livingMaxThreats") ?? 12, bountyLevel: setting("livingBountyLevel") ?? 2,
      bountyGold: setting("livingBountyGold") ?? 50, rumors: setting("livingRumorsPerTurn") ?? 3, chroniclePublic: !!setting("livingChroniclePublic")
    }
  };
}

export async function setRealmLiving(realmId, patch) {
  const list = getList("realms");
  const r = list.find(x => x.id === realmId);
  if (!r) return;
  Object.assign(r, patch);
  await saveList("realms", list);
}

export async function openChronicle() {
  const j = game.journal?.find?.(x => x.getFlag?.("adventure-forge", "chronicle"));
  if (j) return j.sheet?.render({ force: true });
  ui.notifications?.info(t("Living.NoChronicle"));
}
