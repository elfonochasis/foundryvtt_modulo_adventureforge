/**
 * Señoríos y propiedades:
 *  - Fincas: un edificio puede tener tierras (acres), un cultivo y ganado. Cada año de juego da su cosecha,
 *    que cambia con la estabilidad del territorio y las amenazas; se descuenta el diezmo o impuesto.
 *  - Minas: se prospecta el terreno (más fácil en montañas y colinas); la veta tiene material, tamaño y vida.
 *    Produce cada periodo de edificios y, agotada su vida, solo da una décima parte.
 *  - Precio del terreno: según el terreno y, en las ciudades, el barrio.
 *  - Influencia local: puntos por personaje y territorio que se ganan con tiempo y dinero o se compran, con un
 *    máximo según el desarrollo, y se gastan en favores (un rumor, acelerar una obra, calmar al pueblo, una audiencia).
 * Ideas de guías de señoríos y de propiedades; cifras y textos propios. Características «buildings.estates»,
 * «buildings.mines», «buildings.landPrice», «realms.influence».
 */
import { terName } from "./realms.js";
import { t, escapeHTML, setting, MODULE_ID, worldTime } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";

const n0 = v => Number(v) || 0;

/** Cultivos: valor por acre y año (en la moneda base) y cuánto los afecta el clima. */
export const CROPS = { grain: { value: 4, risk: 1 }, legume: { value: 1.5, risk: 0.6 }, root: { value: 2, risk: 0.5 }, vine: { value: 9, risk: 1.4 }, orchard: { value: 6, risk: 1.1 }, pasture: { value: 1, risk: 0.3 } };
/** Ganado: ingreso por cabeza y año. */
export const LIVESTOCK = { cow: 15, sheep: 4, goat: 2, pig: 3, hen: 0.25, horse: 10 };
/** Precio del acre según el terreno y, en ciudad, según el barrio. */
export const LAND_PRICE = { plains: 50, farmland: 60, forest: 30, jungle: 25, hills: 35, mountains: 15, tundra: 10, swamp: 12, desert: 8, volcano: 5, coast: 70, lake: 55, ruins: 10, city: 80, none: 20 };
export const DISTRICT_PRICE = { slum: 10, labour: 30, middle: 80, merchant: 140, noble: 200 };
/** Vetas: material → valor por unidad; tamaño → [unidades por día, años de vida]. */
export const MINE_MATERIALS = { stone: 0.05, clay: 0.03, iron: 0.2, copper: 0.5, lead: 0.3, silver: 5, gold: 50, gems: 25, mithril: 500 };
export const DEPOSITS = { minor: [5, 300], poor: [15, 150], standard: [40, 80], rich: [70, 60], bountiful: [100, 40] };

export const estateOf = h => h?.estate ?? null;
export const mineOf = h => h?.mine ?? null;

/* ---------------- Precio del terreno ---------------- */

export async function landPrice(territoryId, { acres = 1, district = "" } = {}) {
  if (!opt("buildings.landPrice")) return 0;
  const ter = getList("territories").find(x => x.id === territoryId);
  let pattern = "none";
  try { const { terrainOf, patternOf } = await import("./realms.js"); pattern = ter ? patternOf(terrainOf(ter)) : "none"; } catch { /* sin reinos */ }
  const base = district && DISTRICT_PRICE[district] ? DISTRICT_PRICE[district] : LAND_PRICE[pattern] ?? 20;
  return Math.round(base * Math.max(0, n0(acres)) * (n0(setting("landPriceMult")) || 1));
}

/* ---------------- Fincas ---------------- */

export function newEstate(data = {}) { return { acres: 30, crop: "grain", livestock: { cow: 4, sheep: 20, goat: 0, pig: 6, hen: 30, horse: 1 }, acc: 0, lastYield: 0, ...data }; }

/** Cosecha de un año: devuelve { gross, tax, net, factor, detail }. */
export function estateYield(h, { random = Math.random } = {}) {
  const e = estateOf(h);
  if (!e) return null;
  const ter = getList("territories").find(x => x.id === h.territoryId);
  const crop = CROPS[e.crop] ?? CROPS.grain;
  // Estabilidad 0-100 (50 normal): ±0,5 % por punto; cada amenaza del territorio, −20 %; el año (azar) ±25 % según el riesgo
  const stab = ter ? (n0(ter.stability) - 50) / 200 : 0;
  const threats = ter ? getList("threats").filter(x => x.territoryId === ter.id).length : 0;
  const luck = (random() - 0.5) * 0.5 * crop.risk;
  const factor = Math.max(0.1, 1 + stab - threats * 0.2 + luck);
  const cropValue = n0(e.acres) * crop.value * factor * (n0(setting("estateYieldMult")) || 1);
  const herd = Object.entries(e.livestock ?? {}).reduce((a, [k, v]) => a + n0(v) * (LIVESTOCK[k] ?? 0), 0) * Math.max(0.5, 1 + stab - threats * 0.1);
  const gross = Math.round((cropValue + herd) * 100) / 100;
  const tax = Math.round(gross * Math.max(0, n0(setting("estateTax"))) / 100 * 100) / 100;
  return { gross, tax, net: Math.round((gross - tax) * 100) / 100, factor: Math.round(factor * 100) / 100, crop: Math.round(cropValue), herd: Math.round(herd), threats };
}

/* ---------------- Minas ---------------- */

/** Prospecta: ¿hay veta aquí? Devuelve la veta o null. En montañas y colinas es más probable. */
export async function prospect(territoryId, { random = Math.random } = {}) {
  const ter = getList("territories").find(x => x.id === territoryId);
  let pattern = "none";
  try { const { terrainOf, patternOf } = await import("./realms.js"); pattern = ter ? patternOf(terrainOf(ter)) : "none"; } catch { /* */ }
  const chance = { mountains: 0.65, hills: 0.5, volcano: 0.55, tundra: 0.3, desert: 0.3 }[pattern] ?? 0.2;
  if (random() > chance) return null;
  const r = random() * 100;
  const material = r < 30 ? "stone" : r < 45 ? "clay" : r < 65 ? "iron" : r < 77 ? "copper" : r < 85 ? "lead" : r < 93 ? "silver" : r < 97 ? "gems" : r < 99.5 ? "gold" : "mithril";
  const d = random() * 20;
  const deposit = d < 1 ? "minor" : d < 5 ? "poor" : d < 15 ? "standard" : d < 19 ? "rich" : "bountiful";
  return { material, deposit, daily: DEPOSITS[deposit][0], lifetime: DEPOSITS[deposit][1], started: worldTime(), acc: 0, output: "coin" };
}

/** Producción de la mina en unos días (unidades y valor). Agotada, una décima parte. */
export function mineOutput(h, days, { yearSeconds = 365 * 86400 } = {}) {
  const m = mineOf(h);
  if (!m) return null;
  const years = (worldTime() - n0(m.started)) / yearSeconds;
  const exhausted = years >= n0(m.lifetime);
  const units = Math.floor(n0(m.daily) * days * (exhausted ? 0.1 : 1) * (n0(setting("mineYieldMult")) || 1));
  return { units, value: Math.round(units * (MINE_MATERIALS[m.material] ?? 0) * 100) / 100, exhausted, yearsLeft: Math.max(0, Math.round((n0(m.lifetime) - years) * 10) / 10) };
}

/**
 * Simulación: fincas cada año de juego y minas cada periodo de edificios. Lo cobra el dueño (o el almacén).
 * Lo llama la simulación de días con su propio acumulador.
 */
export async function estatesTick(days) {
  if (!enabled("buildings") || days <= 0) return [];
  const list = getList("holdings");
  const lines = [];
  const A = adapter();
  const { yearDays } = await import("./families.js");
  const year = yearDays();
  const period = n0(setting("buildingPeriodDays")) || 7;
  const { payHolding, deliverHolding } = await import("./buildings.js");
  let changed = false;
  for (const h of list) {
    if (h.status !== "active") continue;
    if (opt("buildings.estates") && h.estate) {
      h.estate.acc = n0(h.estate.acc) + days;
      while (h.estate.acc >= year) {
        h.estate.acc -= year;
        const y = estateYield(h);
        h.estate.lastYield = y.net;
        if (y.net > 0) await payHolding(h, y.net);
        lines.push(t("Estate.Harvest", { name: escapeHTML(h.name), net: A.formatMoney(y.net), tax: A.formatMoney(y.tax), pct: Math.round(y.factor * 100) }));
        changed = true;
      }
    }
    if (opt("buildings.mines") && h.mine) {
      h.mine.acc = n0(h.mine.acc) + days;
      while (h.mine.acc >= period) {
        h.mine.acc -= period;
        const o = mineOutput(h, period, { yearSeconds: year * 86400 });
        if (!o?.units) continue;
        const mat = t(`Estate.Material.${h.mine.material}`);
        if (h.mine.output === "items") {
          const { materialItemData } = await import("./professions.js");
          await deliverHolding(h, materialItemData(mat, { value: MINE_MATERIALS[h.mine.material] ?? 0, flags: { tag: ["stone", "clay"].includes(h.mine.material) ? "stone" : h.mine.material === "gems" ? "gem" : "metal" } }), o.units);
        } else await payHolding(h, o.value);
        lines.push(t(o.exhausted ? "Estate.MineExhausted" : "Estate.MineOutput", { name: escapeHTML(h.name), units: o.units, material: mat, value: A.formatMoney(o.value) }));
        changed = true;
      }
    }
  }
  if (changed) await saveList("holdings", list);
  for (const l of lines) await logActivity("building", l);
  return lines;
}

/* ---------------- Influencia local ---------------- */

export const FAVORS = { rumor: 2, shortcut: 3, calm: 4, audience: 5 };

export function influenceOf(actorId, territoryId) { return n0(setting("influence")?.[territoryId]?.[actorId]); }
export function influenceCap(territoryId) {
  const ter = getList("territories").find(x => x.id === territoryId);
  return Math.max(5, 10 * Math.max(1, n0(ter?.development) || 1));
}
async function addInfluence(actorId, territoryId, delta) {
  const all = foundry.utils.deepClone(setting("influence") ?? {});
  all[territoryId] ??= {};
  all[territoryId][actorId] = Math.max(0, Math.min(influenceCap(territoryId), n0(all[territoryId][actorId]) + delta));
  await game.settings.set(MODULE_ID, "influence", all);
  return all[territoryId][actorId];
}

registerHandler("influence", async ({ actorUuid, territoryId, op, days = 1, points = 1, favor = "" }, user) => {
  if (!opt("realms.influence")) throw new Error(t("Errors.FeatureOff"));
  const actor = await fromUuid(actorUuid);
  if (!actor || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
  const ter = getList("territories").find(x => x.id === territoryId);
  if (!ter) throw new Error(t("Errors.NotFound"));
  const A = adapter();
  const pay = async cost => { if (cost <= 0) return; if (!user.isGM && A.getFunds(actor) + 0.001 < cost) throw new Error(t("Errors.NotEnoughFunds")); await A.adjustFunds(actor, -cost); };
  if (op === "garner") {
    const d = Math.max(1, Math.min(30, Math.floor(n0(days))));
    await pay(d * (n0(setting("influenceDayCost")) || 0));
    if (setting("craftAdvancesTime") && game.user.isGM) await game.time.advance(d * 86400);
    const v = await addInfluence(actor.id, territoryId, d);
    await chat(t("Influence.Garnered", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, n: d, place: escapeHTML(terName(ter)), total: v }), { actor });
    return v;
  }
  if (op === "buy") {
    const p = Math.max(1, Math.floor(n0(points)));
    await pay(p * (n0(setting("influenceBuyCost")) || 0));
    const v = await addInfluence(actor.id, territoryId, p);
    await chat(t("Influence.Bought", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, n: p, place: escapeHTML(terName(ter)), total: v }), { actor });
    return v;
  }
  if (op === "favor") {
    const cost = FAVORS[favor];
    if (!cost) throw new Error(t("Errors.NotFound"));
    if (influenceOf(actor.id, territoryId) < cost) throw new Error(t("Influence.NotEnough"));
    let detail = "";
    if (favor === "rumor") {
      const rumors = getList("rumors");
      const r = rumors.find(x => !x.public && !x.stale && !(x.revealedTo ?? []).includes(actor.id) && (!x.location || x.location === terName(ter) || x.location === ter.id)) ?? rumors.find(x => !x.public && !(x.revealedTo ?? []).includes(actor.id));
      if (!r) throw new Error(t("Influence.NoRumor"));
      (r.revealedTo ??= []).push(actor.id);
      await saveList("rumors", rumors);
      detail = r.text;
    } else if (favor === "shortcut") {
      const hs = getList("holdings");
      const h = hs.find(x => x.status === "building" && x.territoryId === territoryId) ?? hs.find(x => x.status === "building" && x.ownerId === actor.id);
      if (!h) throw new Error(t("Influence.NoWork"));
      h.remaining = Math.max(0, n0(h.remaining) - 5);
      await saveList("holdings", hs);
      detail = h.name;
    } else if (favor === "calm") {
      const ts = getList("territories"); const x = ts.find(y => y.id === territoryId);
      x.stability = Math.min(100, n0(x.stability) + 5);
      await saveList("territories", ts);
      detail = terName(ter);
    } else if (favor === "audience") {
      const realm = getList("realms").find(r => r.id === ter.realmId);
      if (!realm?.factionId) throw new Error(t("Influence.NoRealm"));
      const { changeRep } = await import("./social.js");
      await changeRep(realm.factionId, actor.id, 1);
      detail = realm.name;
    }
    const v = await addInfluence(actor.id, territoryId, -cost);
    await chat(t("Influence.Favor", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, favor: t(`Influence.FavorName.${favor}`), detail: escapeHTML(String(detail).slice(0, 80)), place: escapeHTML(terName(ter)) }), { actor, whisperGM: favor === "rumor" });
    return { total: v, detail };
  }
  throw new Error(t("Errors.NotFound"));
});

export const clientInfluence = (actor, territoryId, op, data = {}) => call("influence", { actorUuid: actor.uuid, territoryId, op, ...data });

export function influenceView(actorId, territoryId) {
  const ter = getList("territories").find(x => x.id === territoryId);
  if (!ter) return null;
  const A = adapter();
  const pts = influenceOf(actorId, territoryId);
  return {
    territoryId, place: terName(ter), points: pts, cap: influenceCap(territoryId), pct: Math.round(pts / influenceCap(territoryId) * 100),
    dayCost: A.formatMoney(n0(setting("influenceDayCost"))), buyCost: A.formatMoney(n0(setting("influenceBuyCost"))),
    favors: Object.entries(FAVORS).map(([k, c]) => ({ key: k, cost: c, label: t(`Influence.FavorName.${k}`), hint: t(`Influence.FavorHint.${k}`), can: pts >= c }))
  };
}
