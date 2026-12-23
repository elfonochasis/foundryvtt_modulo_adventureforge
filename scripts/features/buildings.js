/**
 * Construcción de edificios y dominios.
 * Planos (coste, recursos, días de obra, mantenimiento y beneficios) y edificios construidos
 * que producen cada periodo: ingresos, objetos, reputación, avance de relojes y oferta en el mercado.
 */
import { t, randomId, escapeHTML, setting, partyActors } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, notify, callPre, callPost } from "../core/events.js";
import { enabled } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { forgeData, flagPath, giveItem, makeEntry, mergeEntry, countByName, consumeByName, getOwnedActor } from "./forge.js";
import { periods, quickRoll } from "./sim-utils.js";
import { changeRep } from "./social.js";
import { advanceClock } from "./clocks.js";
import { getMarket, saveMarket } from "./economy-sim.js";
import { checkCosts, payCosts, grantGains, describeEntries } from "./resources.js";
import { territoryStats } from "./realms.js";

export function newBlueprint() {
  return {
    id: randomId(), name: t("Building.NewBlueprint"), img: "icons/svg/house.svg", description: "",
    cost: 100, resources: [], days: 30, upkeep: 0, income: 0,
    produceItem: null, produceQty: "1", reputationFaction: "", reputationAmount: 0,
    clockId: "", clockAmount: 1, marketCategory: "", marketSupply: 0,
    maxLevel: 3, playerBuildable: false,
    resourceCosts: [], resourceUpkeep: [], resourceProduce: []
  };
}

const L = h => Math.max(1, Number(h.level) || 1);

/* ---------------- Coste ---------------- */

export function costFor(bp, level = 1) {
  const mult = level;
  return {
    money: Math.round((Number(bp.cost) || 0) * mult * 100) / 100,
    resources: (bp.resources ?? []).filter(r => r.name).map(r => ({ name: r.name, qty: (Number(r.qty) || 1) * mult })),
    days: Math.max(0, (Number(bp.days) || 0) * mult),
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

/* ---------------- Obras (las ejecuta el GM) ---------------- */

registerHandler("build", async ({ blueprintId, payerUuid, name, regionId, stockpile, ownerId, territoryId }, user) => {
  const bp = getList("blueprints").find(b => b.id === blueprintId);
  if (!bp) throw new Error(t("Errors.NotFound"));
  // Un edificio en un territorio ocupa uno de sus huecos
  if (territoryId) {
    const ter = getList("territories").find(x => x.id === territoryId);
    if (!ter) throw new Error(t("Errors.NotFound"));
    if (territoryStats(ter).slotsFree <= 0) throw new Error(t("Realm.NoSlots", { name: ter.name }));
  }
  if (!user.isGM && !bp.playerBuildable) throw new Error(t("Errors.GMOnly"));
  const payer = payerUuid ? await getOwnedActor(payerUuid, user) : null;
  if (!user.isGM && !payer) throw new Error(t("Errors.NoActor"));
  const cost = costFor(bp, 1);
  const ctx = { blueprint: bp, payer, user, cost };
  if (!callPre("build", ctx)) throw new Error(t("Errors.Cancelled"));
  await pay(payer, cost, bp.name);
  const holding = {
    id: randomId(), blueprintId, name: name || bp.name, ownerId: ownerId ?? payer?.id ?? "",
    regionId: regionId ?? "", stockpile: stockpile ?? "", status: cost.days > 0 ? "building" : "active",
    remaining: cost.days, level: 1, upgrading: false, acc: 0, notes: "", territoryId: territoryId ?? ""
  };
  await saveList("holdings", [...getList("holdings"), holding]);
  await chat(t("Building.Started", { name: `<strong>${escapeHTML(holding.name)}</strong>`, days: cost.days }), { actor: payer });
  await logActivity("building", t("Building.Started", { name: escapeHTML(holding.name), days: cost.days }));
  callPost("build", { ...ctx, holding });
  return holding;
});

registerHandler("upgradeBuilding", async ({ holdingId, payerUuid }, user) => {
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  const bp = getList("blueprints").find(b => b.id === h?.blueprintId);
  if (!h || !bp) throw new Error(t("Errors.NotFound"));
  if (h.status === "building") throw new Error(t("Building.Busy"));
  if (L(h) >= (Number(bp.maxLevel) || 1)) throw new Error(t("Building.MaxLevel"));
  const payer = payerUuid ? await getOwnedActor(payerUuid, user) : null;
  if (!user.isGM && (!payer || !bp.playerBuildable)) throw new Error(t("Errors.GMOnly"));
  const cost = costFor(bp, L(h) + 1);
  await pay(payer, cost, h.name);
  Object.assign(h, { status: "building", remaining: cost.days, upgrading: true });
  await saveList("holdings", list);
  await chat(t("Building.Upgrading", { name: `<strong>${escapeHTML(h.name)}</strong>`, level: L(h) + 1, days: cost.days }), { actor: payer });
});

export async function clientBuild(data) { return call("build", data); }
export async function clientUpgrade(holdingId, payer) { return call("upgradeBuilding", { holdingId, payerUuid: payer?.uuid ?? null }); }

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
  for (const h of list) {
    const bp = blueprints.find(b => b.id === h.blueprintId);
    if (!bp) continue;
    let span = days;
    if (h.status === "building") {
      const left = Number(h.remaining) || 0;
      h.remaining = Math.max(0, left - days);
      if (h.remaining <= 0) {
        span = days - left; // los días sobrantes ya cuentan como edificio activo
        if (h.upgrading) { h.level = L(h) + 1; h.upgrading = false; }
        h.status = "active";
        h.acc = 0;
        lines.push(t("Building.Finished", { name: escapeHTML(h.name), level: L(h) }));
        notify(t("Building.Finished", { name: h.name, level: L(h) }), { sound: "sounds/notify.wav" });
      }
      if (h.status === "building" || span <= 0) continue;
    }
    if (h.status !== "active") continue;
    const n = periods(h, span, period);
    for (let i = 0; i < n; i++) {
      const lvl = L(h);
      // Mantenimiento
      const upkeep = (Number(bp.upkeep) || 0) * lvl;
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
      if (enabled("resources") && bp.resourceUpkeep?.length) {
        const st = checkCosts(bp.resourceUpkeep, resCtx(owner, { free: !owner }), lvl);
        if (!st.ok) {
          h.status = "inactive";
          lines.push(t("Building.UnpaidResource", { name: escapeHTML(h.name), resource: escapeHTML(st.rows.find(r => !r.ok)?.name ?? "") }));
          break;
        }
        await payCosts(bp.resourceUpkeep, resCtx(owner, { free: !owner }), lvl, t("Building.UpkeepOf", { name: h.name }));
      }
      // Ingresos
      const income = (Number(bp.income) || 0) * lvl;
      if (income && (await payTo(h, income))) lines.push(t("Building.Income", { name: escapeHTML(h.name), amount: A.formatMoney(income) }));
      // Producción
      if (bp.produceItem?.data) {
        const qty = Math.max(0, Math.floor(await quickRoll(bp.produceQty || "1"))) * lvl;
        if (qty) {
          const where = await deliverTo(h, bp.produceItem.data, qty);
          if (where) lines.push(t("Building.Produced", { name: escapeHTML(h.name), qty, item: escapeHTML(bp.produceItem.name), where: escapeHTML(where) }));
        }
      }
      // Producción de recursos (se reparte al dueño; sin dueño, los recursos de personaje van a todo el grupo)
      if (enabled("resources") && bp.resourceProduce?.length) {
        const ctx = owner ? resCtx(owner) : resCtx(null, { actors: partyActors() });
        const got = await grantGains(bp.resourceProduce, ctx, lvl, h.name);
        lines.push(...got.map(g => `${escapeHTML(h.name)}: ${g}`));
      }
      // Reputación, relojes y mercado
      if (bp.reputationFaction && Number(bp.reputationAmount) && enabled("factions")) {
        const owner = game.actors.get(h.ownerId);
        for (const a of owner ? [owner] : partyActors()) await changeRep(bp.reputationFaction, a.id, Number(bp.reputationAmount) * lvl);
      }
      if (bp.clockId && enabled("clocks")) clockSteps.push([bp.clockId, (Number(bp.clockAmount) || 1) * lvl]);
      if (bp.marketCategory && h.regionId && Number(bp.marketSupply)) marketSteps.push([h.regionId, bp.marketCategory, Number(bp.marketSupply) * lvl]);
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
        territoryName: ters.find(x => x.id === h.territoryId)?.name ?? "",
        progress: h.status === "building" ? Math.round(100 * (1 - h.remaining / total)) : 100,
        statusLabel: t(`Building.Status.${h.status}`),
        income: bp.income ? A.formatMoney((Number(bp.income) || 0) * L(h)) : null,
        upkeep: bp.upkeep ? A.formatMoney((Number(bp.upkeep) || 0) * L(h)) : null,
        canUpgrade: h.status !== "building" && L(h) < (Number(bp.maxLevel) || 1),
        upgradeCost: [A.formatMoney(costFor(bp, L(h) + 1).money), enabled("resources") ? describeEntries(bp.resourceCosts, L(h) + 1) : ""].filter(Boolean).join(" + "),
        produceText: enabled("resources") ? describeEntries(bp.resourceProduce, L(h)) : "",
        resUpkeepText: enabled("resources") ? describeEntries(bp.resourceUpkeep, L(h)) : ""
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
