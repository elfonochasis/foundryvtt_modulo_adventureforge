/**
 * Simulación económica agnóstica: inflación global, regiones con oferta y demanda por categoría
 * de mercancía y rutas comerciales que mueven oferta entre regiones (con riesgo).
 * Se engancha al cálculo de precios de las tiendas mediante el hook «adventure-forge.calculatePrice».
 */
import { MODULE_ID, t, randomId, clamp, escapeHTML } from "../core/utils.js";
import { getObject, saveObject } from "../core/store.js";
import { logActivity } from "../core/events.js";
import { enabled } from "../core/features.js";
import { periods, sparkline } from "./sim-utils.js";

const BASE = 100;

export function defaultMarket() {
  return {
    public: false,
    elasticity: 0.6,
    recovery: 5,
    volatility: 0,
    saleImpact: 2,
    minMult: 0.4,
    maxMult: 3,
    inflation: { rate: 0, periodDays: 30, index: 1, acc: 0, history: [1] },
    categories: [],
    regions: [],
    routes: []
  };
}

export function getMarket() {
  const m = foundry.utils.mergeObject(defaultMarket(), getObject("market"), { inplace: false });
  for (const r of m.regions) {
    r.goods ??= {};
    r.history ??= {};
    for (const c of m.categories) r.goods[c.id] ??= { supply: BASE, demand: BASE };
  }
  return m;
}

export async function saveMarket(m) { return saveObject("market", m); }

export const newCategory = () => ({ id: randomId(), name: t("Market.NewCategory"), itemTypes: "", nameContains: "" });
export const newRegion = () => ({ id: randomId(), name: t("Market.NewRegion"), color: "#b5762c", shopTags: "", goods: {}, history: {} });
export const newRoute = () => ({ id: randomId(), name: t("Market.NewRoute"), from: "", to: "", category: "", volume: 10, everyDays: 7, risk: 5, active: true, auto: false, acc: 0 });

/* ---------------- Cálculo ---------------- */

const list = s => String(s ?? "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);

export function categoryOf(m, entry) {
  const type = String(entry?.type ?? "").toLowerCase();
  const name = String(entry?.name ?? "").toLowerCase();
  return m.categories.find(c => {
    const types = list(c.itemTypes);
    const words = list(c.nameContains);
    return (types.length && types.includes(type)) || (words.length && words.some(w => name.includes(w)));
  }) ?? null;
}

export function regionOfShop(m, shopData) {
  if (shopData?.region) return m.regions.find(r => r.id === shopData.region) ?? null;
  const tags = list(shopData?.tags);
  return m.regions.find(r => list(r.shopTags).some(x => tags.includes(x))) ?? null;
}

export function regionMult(m, region, catId) {
  const g = region?.goods?.[catId];
  if (!g) return 1;
  const ratio = Math.max(1, g.demand) / Math.max(1, g.supply);
  return clamp(ratio ** (Number(m.elasticity) || 0), Number(m.minMult) || 0.1, Number(m.maxMult) || 10);
}

/** Hook de precios: inflación + oferta/demanda de la región de la tienda. */
export function onCalculatePrice(ctx) {
  if (!enabled("market")) return;
  const m = getMarket();
  const idx = Number(m.inflation.index) || 1;
  if (idx !== 1) ctx.multipliers.push({ id: "inflation", value: idx });
  const region = regionOfShop(m, ctx.shopData);
  const cat = categoryOf(m, ctx.entry);
  if (region && cat) {
    const mult = regionMult(m, region, cat.id);
    if (Math.abs(mult - 1) > 0.001) ctx.multipliers.push({ id: "market", value: mult });
  }
}

/** Las compras bajan la oferta y las ventas la suben (sólo en el GM). */
export async function onTrade(kind, ctx) {
  if (!enabled("market") || !game.user.isGM) return;
  const m = getMarket();
  const shopData = ctx.shop?.getFlag?.(MODULE_ID, "shop");
  const region = regionOfShop(m, shopData);
  if (!region) return;
  const impact = Number(m.saleImpact) || 0;
  const lines = kind === "buy" ? ctx.lines.map(l => ({ entry: l.entry, qty: l.qty })) : [{ entry: { name: ctx.item?.name, type: ctx.item?.type }, qty: ctx.qty }];
  let changed = false;
  for (const l of lines) {
    const cat = categoryOf(m, l.entry);
    if (!cat) continue;
    const g = region.goods[cat.id];
    g.supply = Math.max(5, g.supply + (kind === "buy" ? -1 : 1) * impact * l.qty);
    changed = true;
  }
  if (changed) await saveMarket(m);
}

/* ---------------- Simulación ---------------- */

/** Avanza la economía N días. Devuelve líneas para el resumen. */
export async function economyTick(days) {
  if (!enabled("market") || days <= 0) return [];
  const m = getMarket();
  const lines = [];

  // Inflación
  const n = periods(m.inflation, days, m.inflation.periodDays);
  if (n && Number(m.inflation.rate)) {
    m.inflation.index = Math.round(m.inflation.index * (1 + Number(m.inflation.rate) / 100) ** n * 10000) / 10000;
    m.inflation.history = [...(m.inflation.history ?? []), m.inflation.index].slice(-30);
    lines.push(t("Market.LogInflation", { index: m.inflation.index.toFixed(3) }));
  }

  // Recuperación hacia el equilibrio y volatilidad
  const keep = 1 - (1 - clamp(Number(m.recovery) / 100, 0, 1)) ** days;
  const vol = Number(m.volatility) || 0;
  for (const r of m.regions) {
    for (const c of m.categories) {
      const g = r.goods[c.id];
      g.supply += (BASE - g.supply) * keep;
      g.demand += (BASE - g.demand) * keep;
      if (vol) {
        g.demand = Math.max(5, g.demand * (1 + ((Math.random() * 2 - 1) * vol * Math.sqrt(days)) / 100));
        g.supply = Math.max(5, g.supply * (1 + ((Math.random() * 2 - 1) * vol * Math.sqrt(days)) / 100));
      }
    }
  }

  // Rutas comerciales
  for (const route of m.routes.filter(x => x.active)) {
    const runs = periods(route, days, route.everyDays);
    let from = m.regions.find(r => r.id === route.from);
    let to = m.regions.find(r => r.id === route.to);
    if (!runs || !from || !to || !route.category) continue;
    for (let i = 0; i < runs; i++) {
      if (route.auto && regionMult(m, from, route.category) > regionMult(m, to, route.category)) [from, to] = [to, from];
      if (Math.random() * 100 < (Number(route.risk) || 0)) {
        lines.push(t("Market.LogLost", { route: escapeHTML(route.name) }));
        continue;
      }
      const a = from.goods[route.category], b = to.goods[route.category];
      const vol2 = Math.min(Number(route.volume) || 0, Math.max(0, a.supply - 5));
      a.supply -= vol2;
      b.supply += vol2;
    }
  }

  // Historial de multiplicadores (para las gráficas)
  for (const r of m.regions) {
    for (const c of m.categories) {
      const g = r.goods[c.id];
      g.supply = Math.round(g.supply * 10) / 10;
      g.demand = Math.round(g.demand * 10) / 10;
      r.history[c.id] = [...(r.history[c.id] ?? []), Math.round(regionMult(m, r, c.id) * 1000) / 1000].slice(-30);
    }
  }
  await saveMarket(m);
  for (const l of lines) await logActivity("economy", l);
  return lines;
}

/* ---------------- Vista ---------------- */

export function marketView(m = getMarket()) {
  return {
    ...m,
    inflationPct: Math.round(((Number(m.inflation.index) || 1) - 1) * 1000) / 10,
    inflationSpark: sparkline(m.inflation.history, { w: 160, h: 30 }),
    regions: m.regions.map(r => ({
      ...r,
      goodsList: m.categories.map(c => {
        const g = r.goods[c.id];
        const mult = regionMult(m, r, c.id);
        return {
          catId: c.id, name: c.name, supply: g.supply, demand: g.demand,
          mult: mult.toFixed(2), trend: mult > 1.05 ? "up" : mult < 0.95 ? "down" : "flat",
          spark: sparkline(r.history?.[c.id] ?? [], { color: r.color || "currentColor" })
        };
      })
    })),
    routes: m.routes.map(x => ({
      ...x,
      regionOptions: m.regions.map(r => ({ value: r.id, label: r.name })),
      catOptions: m.categories.map(c => ({ value: c.id, label: c.name }))
    }))
  };
}

export function marketIsPublic() {
  return !!getObject("market").public;
}

