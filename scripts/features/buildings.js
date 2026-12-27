/**
 * Construcción de edificios y dominios.
 * Planos (coste, recursos, días de obra, mantenimiento y beneficios) y edificios construidos
 * que producen cada periodo: ingresos, objetos, reputación, avance de relojes y oferta en el mercado.
 */
const n0 = v => Number(v) || 0;
import { terName } from "./realms.js";
import { t, randomId, escapeHTML, setting, partyActors } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, notify, callPre, callPost } from "../core/events.js";
import { enabled, opt } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { forgeData, flagPath, giveItem, makeEntry, mergeEntry, countByName, consumeByName, getOwnedActor } from "./forge.js";
import { periods, quickRoll } from "./sim-utils.js";
import { changeRep } from "./social.js";
import { advanceClock } from "./clocks.js";
import { getMarket, saveMarket } from "./economy-sim.js";
import { checkCosts, payCosts, grantGains, describeEntries } from "./resources.js";
import { territoryStats } from "./realms.js";
import { BUILDINGS, L as LANG } from "../data/catalog.js";
import { cityGrid, cellAvailable, adjacencyBonus, requirementsFor } from "./cities.js";

export function newBlueprint() {
  return {
    id: randomId(), name: t("Building.NewBlueprint"), img: "modules/adventure-forge/assets/icons/buildings/house.svg", description: "",
    cost: 100, resources: [], days: 30, upkeep: 0, income: 0,
    produceItem: null, produceQty: "1", reputationFaction: "", reputationAmount: 0,
    clockId: "", clockAmount: 1, marketCategory: "", marketSupply: 0,
    maxLevel: 3, playerBuildable: false,
    resourceCosts: [], resourceUpkeep: [], resourceProduce: [],
    // Ciudades y reinos (v2.7)
    category: "economy", effDefense: 0, effStability: 0, effGrowth: 0, effInfluence: 0, effSlots: 0,
    adjacency: "", upgradeTo: "", requires: "", minDevelopment: 0, terrainIds: [], unlockUnits: [], partyBenefit: "",
    // Personal (v2.13): trabajadores necesarios por nivel y sueldo de cada uno por periodo
    staff: 0, wage: 0,
    // Estancias (v2.14): puntos de estancia por nivel
    roomPoints: 0
  };
}

const L = h => Math.max(1, Number(h.level) || 1);

/** Personal: sin el necesario, el edificio produce en proporción; cada trabajador cobra su sueldo. */
/** Planos predefinidos (v2.17): añade o actualiza los que falten, sin tocar los tuyos. Devuelve cuántos añadió. */
export async function addBlueprintPack() {
  const lang = game.i18n?.lang;
  const list = getList("blueprints");
  const terrains = getList("terrains");
  const tid = key => (terrains.find(x => x.terrainKey === key) ?? terrains.find(x => x.pattern === key && !x.terrainKey))?.id;
  let added = 0;
  for (const [key, names, icon, category, cost, days, income, upkeep, eff, adjacency, terr, benefit] of BUILDINGS) {
    const id = `pk-${key}`;
    if (list.some(b => b.id === id)) continue;
    const name = LANG(lang, names);
    if (list.some(b => b.name.toLowerCase() === name.toLowerCase())) continue;
    list.push({
      ...newBlueprint(), id, name, img: `modules/adventure-forge/assets/icons/buildings/${icon}.svg`, category, cost, days, income, upkeep, ...eff, adjacency,
      terrainIds: String(terr || "").split(",").map(k => tid(k.trim())).filter(Boolean), partyBenefit: benefit ? LANG(lang, benefit) : "", maxLevel: 3, pack: true
    });
    added++;
  }
  if (added) await saveList("blueprints", list);
  return added;
}

export function staffFactor(h, bp) {
  if (!opt("buildings.staff")) return { need: 0, have: 0, factor: 1, wages: 0 };
  const rooms = opt("buildings.rooms") ? getList("rooms") : [];
  const roomStaff = (h.rooms ?? []).filter(r => r.status !== "building").reduce((a, r) => a + (Number(rooms.find(d => d.id === r.roomId)?.staff) || 0), 0);
  const need = Math.max(0, Number(bp?.staff) || 0) * L(h) + roomStaff;
  const have = Math.max(0, Number(h.staff ?? need) || 0);
  return { need, have, factor: need ? Math.min(1, have / need) : 1, wages: have * Math.max(0, Number(bp?.wage) || 0) };
}

/* ---------------- Coste ---------------- */

export function costFor(bp, level = 1) {
  const mult = level;
  return {
    money: Math.round((Number(bp.cost) || 0) * mult * (Number(setting("buildCostMult")) || 1) * 100) / 100,
    resources: (bp.resources ?? []).filter(r => r.name).map(r => ({ name: r.name, qty: (Number(r.qty) || 1) * mult })),
    days: Math.max(0, Math.round((Number(bp.days) || 0) * mult * (Number(setting("buildTimeMult")) || 1))),
    custom: enabled("resources") ? (bp.resourceCosts ?? []) : [],
    mult
  };
}

/** Contexto de recursos: el pagador (o el dueño) paga los recursos de personaje; el grupo, los del grupo… */
const resCtx = (actor, extra = {}) => ({ actor, ...extra });

export function canAfford(actor, cost) {
  const A = adapter();
  const money = !actor ? true : A.getFunds(actor) + 0.001 >= cost.money;
  const resources = cost.resources.map(r => ({ ...r, have: actor ? countByName(actor, r.name) : 0 }));
  // Sin pagador (el GM construye) no se cobra nada
  const custom = checkCosts(cost.custom, resCtx(actor, { free: !actor }), cost.mult);
  return { money, resources, custom: custom.rows, ok: money && resources.every(r => !actor || r.have >= r.qty) && custom.ok };
}

async function pay(actor, cost, reason = "") {
  if (!actor) return;
  const A = adapter();
  const custom = checkCosts(cost.custom, resCtx(actor), cost.mult);
  const missing = custom.rows.find(r => !r.ok);
  if (missing) throw new Error(t("Resource.NotEnough", { name: missing.name, owner: missing.ownerName, have: missing.haveText, need: missing.amountText }));
  if (A.getFunds(actor) + 0.001 < cost.money) throw new Error(t("Errors.NotEnoughFunds"));
  for (const r of cost.resources) if (countByName(actor, r.name) < r.qty) throw new Error(t("Building.MissingResource", { name: r.name }));
  if (cost.money) await A.adjustFunds(actor, -cost.money);
  for (const r of cost.resources) await consumeByName(actor, r.name, r.qty);
  if (cost.custom.length) await payCosts(cost.custom, resCtx(actor), cost.mult, reason);
}

/** Pago con el tesoro del reino dueño del territorio: sólo los recursos personalizados (la facción paga). */
async function payRealm(ter, cost, reason = "") {
  const realm = getList("realms").find(r => r.id === ter?.realmId);
  if (!realm || !cost.custom.length) return;
  const ctx = { factionId: realm.factionId || undefined, actor: realm.rulerId ? game.actors.get(realm.rulerId) : null };
  const st = checkCosts(cost.custom, ctx, cost.mult);
  const missing = st.rows.find(r => !r.ok);
  if (missing) throw new Error(t("Resource.NotEnough", { name: missing.name, owner: missing.ownerName, have: missing.haveText, need: missing.amountText }));
  await payCosts(cost.custom, ctx, cost.mult, reason);
}

/* ---------------- Obras (las ejecuta el GM) ---------------- */

registerHandler("build", async ({ blueprintId, payerUuid, name, regionId, stockpile, ownerId, territoryId, cell, realmPays, free }, user) => {
  const bp = getList("blueprints").find(b => b.id === blueprintId);
  if (!bp) throw new Error(t("Errors.NotFound"));
  // Un edificio en un territorio ocupa uno de sus huecos (y una casilla de su ciudad)
  let ter = null;
  if (territoryId) {
    ter = getList("territories").find(x => x.id === territoryId);
    if (!ter) throw new Error(t("Errors.NotFound"));
    if (territoryStats(ter).slotsFree <= 0) throw new Error(t("Realm.NoSlots", { name: terName(ter) }));
    const req = requirementsFor(bp, ter);
    if (!req.ok && !(user.isGM && free)) throw new Error(req.fails.join(" · "));
    if (cell) { const av = cellAvailable(ter, cell); if (!av.ok) throw new Error(av.reason); }
    // Sin casilla: la primera libre más céntrica, para que el edificio no cambie de sitio después
    else cell = cityGrid(ter).cells.filter(c => !c.type && !c.locked && !c.holdingId).sort((a, b) => a.d - b.d)[0]?.key ?? "";
  }
  if (!user.isGM && !bp.playerBuildable) throw new Error(t("Errors.GMOnly"));
  const payer = payerUuid ? await getOwnedActor(payerUuid, user) : null;
  if (!user.isGM && !payer) throw new Error(t("Errors.NoActor"));
  const cost = costFor(bp, 1);
  // Precio del terreno (opción): acres del plano × precio por terreno o barrio
  if (n0(bp.plotAcres) > 0 && ter) {
    const { landPrice } = await import("./estates.js");
    const plot = await landPrice(ter.id, { acres: bp.plotAcres, district: bp.district || "" });
    cost.money = Math.round((cost.money + plot) * 100) / 100; cost.land = plot;
  }
  const ctx = { blueprint: bp, payer, user, cost };
  if (!callPre("build", ctx)) throw new Error(t("Errors.Cancelled"));
  if (!(user.isGM && free)) {
    if (realmPays && ter && user.isGM) await payRealm(ter, cost, bp.name);
    else await pay(payer, cost, bp.name);
  }
  const holding = {
    ...(opt("buildings.estates") && n0(bp.estateAcres) > 0 ? { estate: (await import("./estates.js")).newEstate({ acres: n0(bp.estateAcres), crop: bp.estateCrop || "grain" }) } : {}),
    id: randomId(), blueprintId, name: name || bp.name, ownerId: ownerId ?? payer?.id ?? "",
    regionId: regionId ?? "", stockpile: stockpile ?? "", status: cost.days > 0 ? "building" : "active",
    remaining: cost.days, level: 1, upgrading: false, acc: 0, notes: "", territoryId: territoryId ?? "", cell: cell ?? ""
  };
  await saveList("holdings", [...getList("holdings"), holding]);
  await chat(t("Building.Started", { name: `<strong>${escapeHTML(holding.name)}</strong>`, days: cost.days }), { actor: payer });
  await logActivity("building", t("Building.Started", { name: escapeHTML(holding.name), days: cost.days }));
  callPost("build", { ...ctx, holding });
  return holding;
});

registerHandler("upgradeBuilding", async ({ holdingId, payerUuid, transform, realmPays, free }, user) => {
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  const blueprints = getList("blueprints");
  const bp = blueprints.find(b => b.id === h?.blueprintId);
  if (!h || !bp) throw new Error(t("Errors.NotFound"));
  if (h.status === "building") throw new Error(t("Building.Busy"));
  // Mejora: subir de nivel el mismo edificio o transformarlo en el plano de «upgradeTo»
  const next = transform ? blueprints.find(b => b.id === bp.upgradeTo) : null;
  if (transform && !next) throw new Error(t("Errors.NotFound"));
  if (!transform && L(h) >= (Number(bp.maxLevel) || 1)) throw new Error(t("Building.MaxLevel"));
  const ter = getList("territories").find(x => x.id === h.territoryId);
  if (next && ter) { const req = requirementsFor(next, ter, list.filter(x => x.id !== h.id)); if (!req.ok && !(user.isGM && free)) throw new Error(req.fails.join(" · ")); }
  const payer = payerUuid ? await getOwnedActor(payerUuid, user) : null;
  if (!user.isGM && (!payer || !bp.playerBuildable)) throw new Error(t("Errors.GMOnly"));
  const cost = next ? costFor(next, 1) : costFor(bp, L(h) + 1);
  if (!(user.isGM && free)) {
    if (realmPays && ter && user.isGM) await payRealm(ter, cost, h.name);
    else await pay(payer, cost, h.name);
  }
  Object.assign(h, { status: "building", remaining: cost.days, upgrading: true, upgradeTo: next?.id ?? "" });
  await saveList("holdings", list);
  await chat(next
    ? t("Building.Transforming", { name: `<strong>${escapeHTML(h.name)}</strong>`, into: escapeHTML(next.name), days: cost.days })
    : t("Building.Upgrading", { name: `<strong>${escapeHTML(h.name)}</strong>`, level: L(h) + 1, days: cost.days }), { actor: payer });
});

/** Derriba un edificio y libera su casilla (el GM). */
registerHandler("demolishBuilding", async ({ holdingId }, user) => {
  if (!user.isGM) throw new Error(t("Errors.GMOnly"));
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  if (!h) throw new Error(t("Errors.NotFound"));
  await saveList("holdings", list.filter(x => x.id !== holdingId));
  await logActivity("building", t("Building.Demolished", { name: escapeHTML(h.name) }));
});

export async function clientBuild(data) { return call("build", data); }
export async function clientUpgrade(holdingId, payer, opts = {}) { return call("upgradeBuilding", { holdingId, payerUuid: payer?.uuid ?? null, ...opts }); }
export async function clientDemolish(holdingId) { return call("demolishBuilding", { holdingId }); }

/* ---------------- Paso del tiempo ---------------- */

async function deliverTo(h, itemData, qty) {
  if (h.stockpile) {
    const box = game.actors.get(h.stockpile);
    const d = box ? forgeData(box) : null;
    if (d?.entries) {
      mergeEntry(d.entries, makeEntry(itemData, { qty }));
      await box.update({ [flagPath(box.getFlag("adventure-forge", "kind"), "entries")]: d.entries });
      return box.name;
    }
  }
  const owner = game.actors.get(h.ownerId);
  if (owner) { await giveItem(owner, itemData, qty); return owner.name; }
  return null;
}

export const payHolding = (h, amount) => payTo(h, amount);
export const deliverHolding = (h, data, qty) => deliverTo(h, data, qty);

async function payTo(h, amount) {
  if (h.stockpile) {
    const box = game.actors.get(h.stockpile);
    if (box?.getFlag("adventure-forge", "kind") === "container") {
      const d = forgeData(box);
      await box.update({ [flagPath("container", "currency")]: Math.round((d.currency + amount) * 100) / 100 });
      return true;
    }
  }
  const owner = game.actors.get(h.ownerId);
  if (owner) { await adapter().adjustFunds(owner, amount); return true; }
  return false;
}

export async function buildingsTick(days) {
  if (!enabled("buildings") || days <= 0) return [];
  const A = adapter();
  const list = getList("holdings");
  const blueprints = getList("blueprints");
  const period = Number(setting("buildingPeriodDays")) || 7;
  const lines = [];
  const clockSteps = [];
  const marketSteps = [];
  const territories = getList("territories");
  const realms = getList("realms");
  const grids = new Map();
  for (const h of list) {
    const bp = blueprints.find(b => b.id === h.blueprintId);
    if (!bp) continue;
    let span = days;
    if (h.status === "building") {
      const left = Number(h.remaining) || 0;
      h.remaining = Math.max(0, left - days);
      if (h.remaining <= 0) {
        span = days - left; // los días sobrantes ya cuentan como edificio activo
        if (h.upgrading && h.upgradeTo) {
          const into = blueprints.find(b => b.id === h.upgradeTo);
          if (into) { if (h.name === bp.name) h.name = into.name; h.blueprintId = into.id; h.level = 1; }
          h.upgrading = false; h.upgradeTo = "";
        } else if (h.upgrading) { h.level = L(h) + 1; h.upgrading = false; }
        h.status = "active";
        h.acc = 0;
        lines.push(t("Building.Finished", { name: escapeHTML(h.name), level: L(h) }));
        notify(t("Building.Finished", { name: h.name, level: L(h) }), { sound: "sounds/notify.wav" });
      }
      if (h.status === "building" || span <= 0) continue;
    }
    if (h.status !== "active") continue;
    const n = periods(h, span, period);
    // Edificio de un territorio sin dueño: trabaja para el reino (su facción y su gobernante)
    const ter = h.territoryId ? territories.find(x => x.id === h.territoryId) : null;
    const realm = ter ? realms.find(r => r.id === ter.realmId) : null;
    const realmCtx = realm && !h.ownerId ? { factionId: realm.factionId || undefined, actor: realm.rulerId ? game.actors.get(realm.rulerId) : null } : null;
    // Adyacencia: % extra de producción
    const adj = ter ? adjacencyBonus(h, grids.get(ter.id) ?? grids.set(ter.id, cityGrid(ter, { holdings: list })).get(ter.id), { holdings: list, blueprints }).pct : 0;
    const curBp = blueprints.find(b => b.id === h.blueprintId) ?? bp;
    for (let i = 0; i < n; i++) {
      const lvl = L(h);
      const sf = staffFactor(h, curBp);
      const prodMult = lvl * (1 + adj / 100) * sf.factor;
      // Mantenimiento (más los sueldos del personal contratado)
      const upkeep = (Number(curBp.upkeep) || 0) * lvl + sf.wages;
      if (upkeep) {
        const owner = game.actors.get(h.ownerId);
        if (owner && A.getFunds(owner) + 0.001 >= upkeep) await A.adjustFunds(owner, -upkeep);
        else if (owner) {
          h.status = "inactive";
          lines.push(t("Building.Unpaid", { name: escapeHTML(h.name) }));
          break;
        }
      }
      // Mantenimiento en recursos: lo paga el dueño (o el grupo / la facción según el recurso)
      const owner = game.actors.get(h.ownerId) ?? null;
      if (enabled("resources") && curBp.resourceUpkeep?.length) {
        const upCtx = realmCtx ?? resCtx(owner, { free: !owner });
        const st = checkCosts(curBp.resourceUpkeep, upCtx, lvl);
        if (!st.ok) {
          h.status = "inactive";
          lines.push(t("Building.UnpaidResource", { name: escapeHTML(h.name), resource: escapeHTML(st.rows.find(r => !r.ok)?.name ?? "") }));
          break;
        }
        await payCosts(curBp.resourceUpkeep, upCtx, lvl, t("Building.UpkeepOf", { name: h.name }));
      }
      // Estancias: obras en marcha e ingresos de las terminadas
      if (opt("buildings.rooms")) {
        const defs = getList("rooms");
        let roomIncome = 0;
        for (const r of h.rooms ?? []) {
          if (r.status === "building") {
            r.remaining = Math.max(0, (Number(r.remaining) || 0) - period);
            if (r.remaining <= 0) { r.status = "active"; lines.push(t("Room.Finished", { room: escapeHTML(defs.find(d => d.id === r.roomId)?.name ?? "?"), name: escapeHTML(h.name) })); }
            continue;
          }
          roomIncome += Number(defs.find(d => d.id === r.roomId)?.income) || 0;
        }
        if (roomIncome && (await payTo(h, roomIncome * sf.factor))) lines.push(t("Room.Income", { name: escapeHTML(h.name), amount: A.formatMoney(roomIncome * sf.factor) }));
      }
      // Ingresos
      const income = Math.round((Number(curBp.income) || 0) * lvl * (Number(setting("buildIncomeMult")) || 1) * 100) / 100;
      if (income && (await payTo(h, income))) lines.push(t("Building.Income", { name: escapeHTML(h.name), amount: A.formatMoney(income) }));
      // Producción
      if (curBp.produceItem?.data) {
        const qty = Math.max(0, Math.floor(await quickRoll(curBp.produceQty || "1"))) * lvl;
        if (qty) {
          const where = await deliverTo(h, curBp.produceItem.data, qty);
          if (where) lines.push(t("Building.Produced", { name: escapeHTML(h.name), qty, item: escapeHTML(curBp.produceItem.name), where: escapeHTML(where) }));
        }
      }
      // Producción de recursos (se reparte al dueño; sin dueño, los recursos de personaje van a todo el grupo)
      if (enabled("resources") && curBp.resourceProduce?.length) {
        const ctx = owner ? resCtx(owner) : realmCtx ?? resCtx(null, { actors: partyActors() });
        const got = await grantGains(curBp.resourceProduce, ctx, prodMult, h.name);
        lines.push(...got.map(g => `${escapeHTML(h.name)}: ${g}`));
      }
      // Reputación, relojes y mercado
      if (curBp.reputationFaction && Number(curBp.reputationAmount) && enabled("factions")) {
        const owner = game.actors.get(h.ownerId);
        for (const a of owner ? [owner] : partyActors()) await changeRep(curBp.reputationFaction, a.id, Number(curBp.reputationAmount) * lvl);
      }
      if (curBp.clockId && enabled("clocks")) clockSteps.push([curBp.clockId, (Number(curBp.clockAmount) || 1) * lvl]);
      if (curBp.marketCategory && h.regionId && Number(curBp.marketSupply)) marketSteps.push([h.regionId, curBp.marketCategory, Number(curBp.marketSupply) * lvl]);
    }
  }
  await saveList("holdings", list);
  if (clockSteps.length) {
    for (const [id, amount] of clockSteps) lines.push(...(await advanceClock(id, amount)));
  }
  if (marketSteps.length && enabled("market")) {
    const m = getMarket();
    for (const [rid, cid, amount] of marketSteps) {
      const g = m.regions.find(r => r.id === rid)?.goods?.[cid];
      if (g) g.supply += amount;
    }
    await saveMarket(m);
  }
  for (const l of lines) await logActivity("building", l);
  return lines;
}

/* ---------------- Fincas y minas (vista) ---------------- */

let estatesMod = null;
import("./estates.js").then(m => { estatesMod = m; }).catch(() => {});
function estateInfo(h) {
  if (!estatesMod) return null;
  const A = adapter();
  const y = estatesMod.estateYield(h, { random: () => 0.5 });
  return { acres: h.estate.acres, crop: t(`Estate.CropName.${h.estate.crop}`), est: A.formatMoney(y.net), last: h.estate.lastYield ? A.formatMoney(h.estate.lastYield) : "" };
}
function mineInfo(h) {
  if (!estatesMod) return null;
  const A = adapter();
  const o = estatesMod.mineOutput(h, Number(setting("buildingPeriodDays")) || 7);
  return { material: t(`Estate.Material.${h.mine.material}`), deposit: t(`Estate.Deposit.${h.mine.deposit}`), per: A.formatMoney(o.value), units: o.units, yearsLeft: o.yearsLeft, exhausted: o.exhausted, items: h.mine.output === "items" };
}

/* ---------------- Estancias ---------------- */

export function roomPerkLabel(perk) {
  const [k, w] = String(perk).split(":");
  return t(`Room.Perk.${k}`, { what: w ? t(`Room.Prof.${w}`) : "" });
}

export function newRoom(data = {}) {
  return { id: randomId(), key: "", name: t("Room.NewName"), img: "modules/adventure-forge/assets/icons/war/room.svg", points: 1, cost: 2500, days: 15, income: 0, staff: 0, perk: "", description: "", ...data };
}
export const roomCapacity = (h, bp) => Math.max(0, Number(bp?.roomPoints) || 0) * L(h);
export const roomsUsed = h => (h.rooms ?? []).reduce((a, r) => a + (Number(getList("rooms").find(d => d.id === r.roomId)?.points) || 1), 0);

export function roomsView(h, bp) {
  const A = adapter();
  const defs = getList("rooms");
  const cap = roomCapacity(h, bp), used = roomsUsed(h);
  if (!cap && !(h.rooms ?? []).length) return null;
  return {
    cap, used, free: Math.max(0, cap - used),
    list: (h.rooms ?? []).map(r => { const d = defs.find(x => x.id === r.roomId) ?? {}; return { id: r.id, name: d.name ?? "?", img: d.img, building: r.status === "building", remaining: r.remaining, perk: d.perk ? roomPerkLabel(d.perk) : "", description: d.description ?? "" }; }),
    options: defs.filter(d => (Number(d.points) || 1) <= cap - used).map(d => ({ value: d.id, label: `${d.name} · ${A.formatMoney(Number(d.cost) || 0)} · ${d.days} d` }))
  };
}

/** Añade una estancia a un edificio: la paga el dueño (o nadie, si es del grupo) y se construye en sus días. */
export async function addRoom(holdingId, roomId, { free = false } = {}) {
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  const def = getList("rooms").find(x => x.id === roomId);
  const bp = getList("blueprints").find(b => b.id === h?.blueprintId);
  if (!h || !def) throw new Error(t("Errors.NotFound"));
  if ((Number(def.points) || 1) > roomCapacity(h, bp) - roomsUsed(h)) throw new Error(t("Room.NoSpace"));
  const owner = game.actors.get(h.ownerId);
  const cost = Number(def.cost) || 0;
  if (!free && owner && cost) {
    const A = adapter();
    if (A.getFunds(owner) + 0.001 < cost) throw new Error(t("Errors.NotEnoughFunds"));
    await A.adjustFunds(owner, -cost);
  }
  (h.rooms ??= []).push({ id: randomId(), roomId, status: Number(def.days) > 0 ? "building" : "active", remaining: Number(def.days) || 0 });
  await saveList("holdings", list);
  return h;
}
export async function removeRoom(holdingId, entryId) {
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  if (!h) return;
  h.rooms = (h.rooms ?? []).filter(r => r.id !== entryId);
  await saveList("holdings", list);
}
export async function addRoomsPack() {
  const { roomsPack } = await import("../data/crafts.js");
  const lang = (game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en";
  const list = getList("rooms");
  for (const r of roomsPack(lang)) if (!list.some(x => x.key === r.key || x.name === r.name)) list.push(newRoom(r));
  await saveList("rooms", list);
  return list.length;
}

/* ---------------- Vista ---------------- */

export function holdingsView({ actorIds = null } = {}) {
  const A = adapter();
  const blueprints = getList("blueprints");
  const ters = getList("territories");
  return getList("holdings")
    .filter(h => !actorIds || !h.ownerId || actorIds.includes(h.ownerId))
    .map(h => {
      const bp = blueprints.find(b => b.id === h.blueprintId) ?? {};
      const total = costFor(bp, h.upgrading ? L(h) + 1 : L(h)).days || 1;
      return {
        ...h,
        img: bp.img,
        blueprintName: bp.name ?? "?",
        ownerName: game.actors.get(h.ownerId)?.name ?? t("Building.Party"),
        territoryName: terName(ters.find(x => x.id === h.territoryId)),
        progress: h.status === "building" ? Math.round(100 * (1 - h.remaining / total)) : 100,
        statusLabel: t(`Building.Status.${h.status}`),
        income: bp.income ? A.formatMoney((Number(bp.income) || 0) * L(h)) : null,
        upkeep: bp.upkeep ? A.formatMoney((Number(bp.upkeep) || 0) * L(h)) : null,
        canUpgrade: h.status !== "building" && L(h) < (Number(bp.maxLevel) || 1),
        upgradeCost: [A.formatMoney(costFor(bp, L(h) + 1).money), enabled("resources") ? describeEntries(bp.resourceCosts, L(h) + 1) : ""].filter(Boolean).join(" + "),
        produceText: enabled("resources") ? describeEntries(bp.resourceProduce, L(h)) : "",
        resUpkeepText: enabled("resources") ? describeEntries(bp.resourceUpkeep, L(h)) : "",
        rooms: opt("buildings.rooms") ? roomsView(h, bp) : null,
        estateOn: opt("buildings.estates"), minesOn: opt("buildings.mines"),
        estateInfo: opt("buildings.estates") && h.estate ? estateInfo(h) : null,
        mineInfo: opt("buildings.mines") && h.mine ? mineInfo(h) : null,
        staff: (() => { const sf = staffFactor(h, bp); return sf.need ? { ...sf, short: sf.have < sf.need, tip: t("Building.StaffTip", { pct: Math.round(sf.factor * 100), wages: A.formatMoney(sf.wages) }) } : null; })()
      };
    });
}

export function blueprintsView(actor = null, { playerOnly = false } = {}) {
  const A = adapter();
  return getList("blueprints").filter(b => !playerOnly || b.playerBuildable).map(b => {
    const cost = costFor(b, 1);
    const afford = canAfford(actor, cost);
    const R = enabled("resources");
    return {
      ...b, costText: A.formatMoney(cost.money), resourcesView: afford.resources, affordable: afford.ok, days: cost.days,
      resourceRows: afford.custom,
      upkeepText: [b.upkeep ? A.formatMoney(b.upkeep) : "", R ? describeEntries(b.resourceUpkeep) : ""].filter(Boolean).join(", "),
      produceText: R ? describeEntries(b.resourceProduce) : ""
    };
  });
}
