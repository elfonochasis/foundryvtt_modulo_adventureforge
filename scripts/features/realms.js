/**
 * Territorios, reinos y terrenos.
 *  - Terrenos: la colección «terrains» (también la usan los viajes), ampliada con color, icono, coste de marcha,
 *    defensa, huecos para construir, producción por periodo y modificadores de combate por tipo de unidad.
 *  - Características («territoryTraits»): rasgos que se aplican a un territorio (fértil, minas de plata, frontera…).
 *  - Reinos («realms»): color, estandarte, gobernante y facción. El tesoro del reino son los recursos de su facción.
 *  - Territorios («territories»): casillas de un mapa hexagonal con terreno, reino, características, población,
 *    estabilidad, desarrollo, fortificación y huecos para edificios (los edificios del módulo pueden ocupar huecos).
 * Todo avanza con el tiempo del mundo o con «Resolver días».
 */
import { t, randomId, escapeHTML, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { logActivity, callPost } from "../core/events.js";
import { periods } from "./sim-utils.js";
import { grantGains, describeEntries } from "./resources.js";
import { courtMods, tributeShare } from "./kingdom.js";
import { TERRAINS as EXTRA_TERRAINS, TERRAIN_LOST, SETTLEMENTS, L } from "../data/catalog.js";

/* ---------------- Modelos ---------------- */

export function terrainDefaults() {
  return { color: "#7a9a5a", icon: "fa-seedling", pattern: "", moveCost: 1, defense: 0, slots: 2, yields: [], battleMods: "" };
}

export function newTrait() {
  return { id: randomId(), name: t("Realm.NewTrait"), icon: "fa-star", color: "#b5762c", description: "", defense: 0, slots: 0, stability: 0, growth: 0, yields: [], battleMods: "" };
}

/** Estandartes y colores para reinos nuevos (se van alternando). */
export const REALM_BANNERS = ["castle", "lion", "eagle", "wolf", "stag", "raven", "dragon", "griffin", "unicorn", "bear", "boar", "rose", "fleur", "sun", "moon", "oak", "swords", "crown", "shield", "tower"];
const REALM_COLORS = ["#3a7bd5", "#c0392b", "#2e9e5b", "#8e44ad", "#d4a017", "#16a0a0", "#d35400", "#5d6d7e", "#b03a6e", "#6b8e23"];

export function newRealm() {
  const n = getList("realms").length;
  return {
    id: randomId(), name: t("Realm.NewRealm"), color: REALM_COLORS[n % REALM_COLORS.length],
    img: `modules/adventure-forge/assets/icons/banners/${REALM_BANNERS[n % REALM_BANNERS.length]}.svg`,
    factionId: "", rulerId: "", capitalId: "", description: "", visible: true, acc: 0
  };
}

/**
 * Nombre visible de un territorio. No todos tienen nombre: los que no lo tienen se muestran
 * por su terreno y sus coordenadas («Bosque (3, −2)»), y en el mapa van sin rótulo.
 */
let terrainCache = { at: 0, map: new Map() };
export function terName(ter) {
  if (!ter) return "";
  if (ter.name) return ter.name;
  if (Date.now() - terrainCache.at > 1000) terrainCache = { at: Date.now(), map: new Map(getList("terrains").map(x => [x.id, x.name])) };
  return t("Realm.Unnamed", { terrain: terrainCache.map.get(ter.terrainId) || t("Realm.Territory"), q: ter.q ?? 0, r: ter.r ?? 0 });
}

export function newTerritory(data = {}) {
  return {
    id: randomId(), name: "", q: 0, r: 0, terrainId: "", realmId: "", traitIds: [],
    population: 1000, stability: 50, development: 1, fort: 0, slots: "", yields: [], notes: "", visible: true, ...data
  };
}

/* ---------------- Terrenos predefinidos ---------------- */

const TP = (key, color, icon, o) => ({ key, color, icon, pattern: key, ...o });
export const TERRAIN_PACK = [
  TP("plains", "#9bbf5a", "fa-wheat-awn", { speed: 1, moveCost: 1, defense: 0, slots: 3, battleMods: "cavalry:+20" }),
  TP("farmland", "#c3b45a", "fa-seedling", { speed: 1, moveCost: 1, defense: 0, slots: 3, battleMods: "cavalry:+10" }),
  TP("forest", "#3f7a3a", "fa-tree", { speed: 0.75, moveCost: 1.5, defense: 15, slots: 2, battleMods: "cavalry:-25, ranged:-15" }),
  TP("jungle", "#2f6b3f", "fa-leaf", { speed: 0.5, moveCost: 2, defense: 20, slots: 1, battleMods: "cavalry:-40, ranged:-25" }),
  TP("hills", "#a8925a", "fa-mound", { speed: 0.75, moveCost: 1.5, defense: 25, slots: 2, battleMods: "ranged:+15" }),
  TP("mountains", "#8a8a8a", "fa-mountain", { speed: 0.5, moveCost: 2.5, defense: 40, slots: 1, battleMods: "cavalry:-50, siege:-30" }),
  TP("tundra", "#dfe8ee", "fa-snowflake", { speed: 0.6, moveCost: 2, defense: 5, slots: 1, battleMods: "infantry:-10, cavalry:-15" }),
  TP("swamp", "#5a7a6a", "fa-water", { speed: 0.5, moveCost: 2, defense: 10, slots: 1, battleMods: "cavalry:-40, infantry:-10" }),
  TP("desert", "#d8c080", "fa-sun", { speed: 0.75, moveCost: 1.5, defense: 0, slots: 1, battleMods: "infantry:-10" }),
  TP("volcano", "#6b4a42", "fa-volcano", { speed: 0.4, moveCost: 3, defense: 20, slots: 0, battleMods: "cavalry:-50" }),
  TP("coast", "#6aa0c8", "fa-anchor", { speed: 1, moveCost: 1, defense: 5, slots: 2, battleMods: "naval:+30" }),
  TP("lake", "#3d78b5", "fa-water", { speed: 0.3, moveCost: 6, defense: 0, slots: 0, battleMods: "naval:+50, cavalry:-60" }),
  TP("city", "#c8a080", "fa-city", { speed: 1, moveCost: 1, defense: 30, slots: 5, battleMods: "cavalry:-20, siege:+20" }),
  TP("ruins", "#9a8f7e", "fa-landmark", { speed: 0.75, moveCost: 1.5, defense: 15, slots: 1, battleMods: "ranged:+10" }),
  // v2.17: mar, arrecife, playa, glaciar, estepa, taiga, sabana, oasis, meseta y tierras baldías
  ...EXTRA_TERRAINS.map(([key, color, pattern, speed, moveCost, defense, slots, battleMods, lost, flee]) =>
    ({ key, color, icon: { sea: "fa-water", reef: "fa-fish", beach: "fa-umbrella-beach", glacier: "fa-icicles", steppe: "fa-wind", taiga: "fa-tree", savanna: "fa-sun-plant-wilt", oasis: "fa-droplet", plateau: "fa-mountain-sun", badlands: "fa-mound" }[key], pattern, speed, moveCost, defense, slots, battleMods, lost, flee }))
].map(p => ({ lost: TERRAIN_LOST[p.key]?.[0] ?? 0, flee: TERRAIN_LOST[p.key]?.[1] ?? 0, ...p }));

/** Probabilidad de perderse (%) en un terreno: la suya o la típica de su estilo de dibujo. */
export function lostChanceOf(terrain) {
  const k = Number(setting("lostChanceMult")) || 1;
  if (terrain?.lost !== undefined && terrain?.lost !== "") return (Number(terrain.lost) || 0) * k;
  return (TERRAIN_LOST[patternOf(terrain)]?.[0] ?? 15) * k;
}

/** Modificador de huida (%) de un terreno: el suyo o el típico de su estilo. */
export function fleeModOf(terrain) {
  if (terrain?.flee !== undefined && terrain?.flee !== "") return Number(terrain.flee) || 0;
  return TERRAIN_LOST[patternOf(terrain)]?.[1] ?? 0;
}

/**
 * Persecución (tabla de huida de la Marca): probabilidad de escapar según cuántos huyen,
 * cuánto les superan en número los perseguidores y el terreno.
 * Devuelve { chance, base, sizeMod, terrainMod, column, outnumber }.
 */
export const CHASE_BASE = [50, 35, 25, 10];
export const CHASE_MOD = { mid: [20, 15, 10, 15], high: [40, 25, 25, 25] };
export function chaseChance({ fleeing = 1, pursuers = 1, terrain = null, extra = 0 } = {}) {
  const f = Math.max(1, Math.round(Number(fleeing) || 1)), p = Math.max(1, Math.round(Number(pursuers) || 1));
  const column = f <= 4 ? 0 : f <= 12 ? 1 : f <= 24 ? 2 : 3;
  const outnumber = Math.round((p - f) / f * 100);
  const sizeMod = outnumber > 75 ? CHASE_MOD.high[column] : outnumber > 25 ? CHASE_MOD.mid[column] : 0;
  const terrainMod = terrain ? fleeModOf(terrain) : 0;
  const base = CHASE_BASE[column];
  const chance = Math.max(0, Math.min(95, base + sizeMod + terrainMod + (Number(extra) || 0)));
  return { chance, base, sizeMod, terrainMod, column, outnumber };
}

/** Tira la huida y la publica en el chat (susurrada al director si «gmOnly»). */
export async function rollChase(opts = {}, { chat = true, gmOnly = false } = {}) {
  const r = chaseChance(opts);
  const roll = Math.ceil(Math.random() * 100);
  const escaped = roll <= r.chance;
  if (chat) {
    const tName = opts.terrain?.name ? ` · ${escapeHTML(opts.terrain.name)}` : "";
    const content = `<div class="af-chase"><h3><i class="fa-solid fa-person-running"></i> ${escapeHTML(t("Chase.Title"))}</h3>
      <p>${escapeHTML(t("Chase.Summary", { f: opts.fleeing ?? 1, p: opts.pursuers ?? 1 }))}${tName}</p>
      <p><small>${escapeHTML(t("Chase.Breakdown", { base: r.base, size: r.sizeMod, terrain: r.terrainMod }))}</small></p>
      <p><strong>${roll}</strong> / ${r.chance} % — <strong>${escapeHTML(t(escaped ? "Chase.Escaped" : "Chase.Caught"))}</strong></p></div>`;
    await ChatMessage.create({ content, speaker: ChatMessage.getSpeaker({ alias: t("Chase.Title") }), whisper: gmOnly ? ChatMessage.getWhisperRecipients("GM").map(u => u.id) : [] });
  }
  return { ...r, roll, escaped };
}

/** Características de asentamiento (capital, ciudad, villa, puerto, fortaleza…): añade las que falten. Devuelve el mapa clave → id. */
export async function addSettlementTraits() {
  const lang = game.i18n?.lang;
  const list = getList("territoryTraits");
  const out = {};
  let changed = false;
  for (const [key, names, icon, color, defense, slots, stability, growth] of SETTLEMENTS) {
    const name = L(lang, names);
    let tr = list.find(x => x.settlement === key) ?? list.find(x => x.name.toLowerCase() === name.toLowerCase());
    if (!tr) { tr = { ...newTrait(), name, icon, color, defense, slots, stability, growth, settlement: key }; list.push(tr); changed = true; }
    out[key] = tr.id;
  }
  if (changed) await saveList("territoryTraits", list);
  return out;
}

/** Estilos de dibujo de terreno disponibles (decoración del hexágono en el mapa). */
export const TERRAIN_PATTERNS = ["plains", "farmland", "forest", "jungle", "hills", "mountains", "tundra", "swamp", "desert", "volcano", "coast", "lake", "city", "ruins", "none"];
/** Claves de todos los terrenos predefinidos (para reconocer un terreno por su clave). */
export const TERRAIN_KEYS = () => TERRAIN_PACK.map(p => p.key);

/** Adivina el estilo de un terreno sin «pattern» (terrenos creados antes de la v2.7) por su icono o nombre. */
export function patternOf(terrain) {
  if (terrain?.pattern) return terrain.pattern;
  const hay = `${terrain?.icon ?? ""} ${terrain?.name ?? ""}`.toLowerCase();
  const guess = [["fa-tree|bosque|forest", "forest"], ["mountain|monta", "mountains"], ["mound|colina|hill", "hills"], ["swamp|pantano|ciénaga|marsh", "swamp"],
    ["sun|desier|desert", "desert"], ["anchor|costa|coast", "coast"], ["city|ciudad", "city"], ["snow|nieve|tundra", "tundra"], ["water|lago|lake|mar|sea", "lake"],
    ["volcan", "volcano"], ["leaf|selva|jungle", "jungle"], ["landmark|ruina|ruin", "ruins"], ["seedling|cultivo|farm", "farmland"]];
  for (const [re, key] of guess) if (new RegExp(re).test(hay)) return key;
  return "plains";
}

/** Añade los terrenos predefinidos que falten (por nombre). */
export async function addTerrainPack() {
  const list = getList("terrains");
  const names = new Set(list.map(x => x.name.toLowerCase()));
  const added = [];
  for (const p of TERRAIN_PACK) {
    const name = t(`Realm.TerrainName.${p.key}`);
    if (names.has(name.toLowerCase())) continue;
    const { key, ...rest } = p;
    added.push({ id: randomId(), name, chance: 15, table: "", ...terrainDefaults(), ...rest, terrainKey: key });
  }
  if (added.length) await saveList("terrains", [...list, ...added]);
  return added.length;
}

/* ---------------- Acceso ---------------- */

export const getRealms = () => getList("realms");
export const getTerritories = () => getList("territories");
export const getTraits = () => getList("territoryTraits");
/**
 * Lecturas de sólo consulta con memoria breve (v2.18): dentro de un mismo paso síncrono (un bucle sobre miles de
 * territorios) cada lista se copia una sola vez, con índice por id. La memoria se vacía al terminar el paso.
 */
const memo = new Map();
let memoClear = null;
function cached(key) {
  let m = memo.get(key);
  if (!m) {
    const list = getList(key);
    m = { list, byId: new Map(list.map(x => [x.id, x])) };
    memo.set(key, m);
    if (!memoClear) memoClear = Promise.resolve().then(() => { memo.clear(); memoClear = null; });
  }
  return m;
}
export const terrainOf = ter => ({ ...terrainDefaults(), ...(cached("terrains").byId.get(ter?.terrainId) ?? {}) });
export const realmOf = ter => cached("realms").byId.get(ter?.realmId) ?? null;
export const traitsOf = ter => { const ids = ter?.traitIds ?? []; if (!ids.length) return []; const m = cached("territoryTraits").byId; return ids.map(id => m.get(id)).filter(Boolean); };

/** «cavalry:+20, ranged:-15» → { cavalry: 20, ranged: -15 } */
export function parseMods(text) {
  const out = {};
  for (const part of String(text ?? "").split(/[,;]/)) {
    const m = part.trim().match(/^([\p{L}\w-]+)\s*:\s*([+-]?\d+(?:[.,]\d+)?)\s*%?$/u);
    if (m) out[m[1].toLowerCase()] = (out[m[1].toLowerCase()] ?? 0) + Number(m[2].replace(",", "."));
  }
  return out;
}

/* ---------------- Geometría hexagonal (axial, vértice arriba) ---------------- */

export const HEX_DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
export const hexKey = (q, r) => `${q},${r}`;
export function hexToPixel(q, r, size) {
  return { x: size * Math.sqrt(3) * (q + r / 2), y: size * 1.5 * r };
}
export function pixelToHex(x, y, size) {
  const q = ((Math.sqrt(3) / 3) * x - y / 3) / size;
  const r = ((2 / 3) * y) / size;
  // Redondeo cúbico
  let rx = Math.round(q), rz = Math.round(r), ry = Math.round(-q - r);
  const dx = Math.abs(rx - q), dy = Math.abs(ry + q + r), dz = Math.abs(rz - r);
  if (dx > dy && dx > dz) rx = -ry - rz;
  else if (dy <= dz) rz = -rx - ry;
  return { q: rx, r: rz };
}
export function hexCorners(cx, cy, size) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 180) * (60 * i - 30);
    return `${(cx + size * Math.cos(a)).toFixed(1)},${(cy + size * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}

/** Mapa q,r → territorio y vecinos. */
export function territoryIndex(list = getTerritories()) {
  const byKey = new Map(list.map(x => [hexKey(x.q, x.r), x]));
  const neighbors = ter => HEX_DIRS.map(([dq, dr]) => byKey.get(hexKey(ter.q + dq, ter.r + dr))).filter(Boolean);
  return { byKey, neighbors };
}

/** Camino más barato entre dos territorios según el coste de marcha del terreno (Dijkstra). */
export function findPath(fromId, toId, list = getTerritories()) {
  const { neighbors } = territoryIndex(list);
  const byId = new Map(list.map(x => [x.id, x]));
  if (!byId.has(fromId) || !byId.has(toId)) return null;
  const dist = new Map([[fromId, 0]]), prev = new Map(), open = new Set([fromId]);
  while (open.size) {
    let cur = null;
    for (const id of open) if (cur === null || dist.get(id) < dist.get(cur)) cur = id;
    open.delete(cur);
    if (cur === toId) break;
    for (const n of neighbors(byId.get(cur))) {
      const d = dist.get(cur) + (Number(terrainOf(n).moveCost) || 1);
      if (d < (dist.get(n.id) ?? Infinity)) { dist.set(n.id, d); prev.set(n.id, cur); open.add(n.id); }
    }
  }
  if (!dist.has(toId)) return null;
  const path = [toId];
  while (path[0] !== fromId) path.unshift(prev.get(path[0]));
  return { path, cost: dist.get(toId) };
}

/* ---------------- Valores derivados ---------------- */

const n0 = v => Number(v) || 0;

/** Efectos de los edificios activos de un territorio (sumados y multiplicados por nivel). */
export function buildingEffects(ter, holdings = cached("holdings").list, blueprints = null) {
  const out = { defense: 0, stability: 0, growth: 0, influence: 0, slots: 0 };
  const bpById = blueprints ? null : cached("blueprints").byId;
  for (const h of holdings) {
    if (h.territoryId !== ter.id || h.status === "building" && !h.upgrading) continue;
    if (h.status === "inactive") continue;
    const bp = bpById ? bpById.get(h.blueprintId) : blueprints.find(b => b.id === h.blueprintId);
    if (!bp) continue;
    const lvl = Math.max(1, n0(h.level));
    out.defense += n0(bp.effDefense) * lvl; out.stability += n0(bp.effStability) * lvl; out.growth += n0(bp.effGrowth) * lvl;
    out.influence += n0(bp.effInfluence) * lvl; out.slots += n0(bp.effSlots);
  }
  return out;
}

/** Amenazas presentes en un territorio. */
export const threatsIn = (ter, threats = cached("threats").list) => enabled("realms") ? threats.filter(x => x.territoryId === ter.id) : [];

/** Estadísticas efectivas de un territorio. */
export function territoryStats(ter, holdings = cached("holdings").list) {
  const terrain = terrainOf(ter);
  const traits = traitsOf(ter);
  const sum = k => traits.reduce((a, x) => a + n0(x[k]), 0);
  const eff = buildingEffects(ter, holdings);
  const threats = threatsIn(ter);
  const slotsTotal = ter.slots !== "" && ter.slots !== null && ter.slots !== undefined
    ? n0(ter.slots)
    : Math.max(0, n0(terrain.slots) + sum("slots") + eff.slots + Math.max(0, n0(ter.development) - 1));
  const buildings = holdings.filter(h => h.territoryId === ter.id);
  const battleMods = parseMods([terrain.battleMods, ...traits.map(x => x.battleMods)].filter(Boolean).join(","));
  // Amenazas: restan estabilidad y producción según su nivel
  const threatStabRaw = threats.reduce((a, x) => a + n0(x.stability ?? -2) * Math.max(1, n0(x.level)), 0);
  const threatYield = threats.reduce((a, x) => a + n0(x.yieldPct ?? -10) * Math.max(1, n0(x.level)), 0);
  const realm = realmOf(ter);
  const capital = realm?.capitalId === ter.id;
  const court = courtMods(realm);
  return {
    terrain, traits, realm, effects: eff, threats, capital,
    defense: n0(terrain.defense) + sum("defense") + n0(ter.fort) * 15 + eff.defense + court.defense, court,
    slotsTotal, slotsUsed: buildings.length, slotsFree: Math.max(0, slotsTotal - buildings.length), buildings,
    stabilityDrift: sum("stability") + eff.stability + threatStabRaw * court.threatFactor + court.stability, growth: sum("growth") + eff.growth + court.growth,
    yields: [...(terrain.yields ?? []), ...traits.flatMap(x => x.yields ?? []), ...(ter.yields ?? [])],
    battleMods,
    /** Fuerza de influencia que irradia el territorio (sólo si pertenece a un reino) */
    influence: realm ? Math.round(10 + n0(ter.development) * 5 + n0(ter.fort) * 3 + (capital ? 20 : 0) + eff.influence + court.influence + n0(ter.stability) / 10) : 0,
    /** La estabilidad escala la producción entre ×0,5 (0) y ×1,5 (100); las amenazas la reducen. */
    yieldMult: Math.max(0, (0.5 + Math.max(0, Math.min(100, n0(ter.stability))) / 100) * (1 + threatYield * court.threatFactor / 100) * (1 + court.yieldPct / 100))
  };
}

/* ---------------- Influencia ---------------- */

/** Pérdida de influencia por cada paso de distancia hexagonal. */
export const INFLUENCE_DECAY = 15;
const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;

/**
 * Campo de influencia: cada territorio de un reino irradia su fuerza, que baja con la distancia.
 * Devuelve Map territorio → { values: {reino: valor}, top, second, dominant, strength, contested }.
 */
export function influenceMap(list = getTerritories(), holdings = cached("holdings").list) {
  const sources = list.filter(x => x.realmId).map(x => ({ ter: x, value: territoryStats(x, holdings).influence }));
  const out = new Map();
  // Cada fuente sólo alcanza unos pocos hexágonos: se reparte por cercanía en vez de comparar todos con todos
  const byKey = new Map(list.map(x => [`${x.q},${x.r}`, x]));
  const partsOf = new Map();
  for (const s of sources) {
    const R = Math.floor(s.value / INFLUENCE_DECAY);
    for (let dq = -R; dq <= R; dq++) for (let dr = Math.max(-R, -dq - R); dr <= Math.min(R, -dq + R); dr++) {
      const ter = byKey.get(`${s.ter.q + dq},${s.ter.r + dr}`);
      if (!ter) continue;
      const v = s.value - hexDist(ter, s.ter) * INFLUENCE_DECAY;
      if (v <= 0) continue;
      const parts = partsOf.get(ter.id) ?? {};
      (parts[s.ter.realmId] ??= []).push(v);
      partsOf.set(ter.id, parts);
    }
  }
  for (const ter of list) {
    // La fuente más fuerte de cada reino cuenta entera; las demás suman un 10 % (máximo +15)
    const parts = partsOf.get(ter.id) ?? {};
    const values = {};
    for (const [rid, vs] of Object.entries(parts)) {
      const max = Math.max(...vs);
      values[rid] = max + Math.min(15, (vs.reduce((a, v) => a + v, 0) - max) * 0.1);
    }
    const sorted = Object.entries(values).sort((a, b) => b[1] - a[1]);
    const [top, second] = sorted;
    out.set(ter.id, {
      values, dominant: top?.[0] ?? "", strength: Math.round(top?.[1] ?? 0), second: second?.[0] ?? "",
      contested: !!(top && second && second[1] >= top[1] * 0.8)
    });
  }
  return out;
}

/** Resumen de un reino: territorios, población, estabilidad media. */
export function realmSummary(realm, list = getTerritories()) {
  const mine = list.filter(x => x.realmId === realm.id);
  const pop = mine.reduce((a, x) => a + n0(x.population), 0);
  const stab = mine.length ? Math.round(mine.reduce((a, x) => a + n0(x.stability), 0) / mine.length) : 0;
  return { territories: mine.length, population: pop, stability: stab };
}

/* ---------------- Paso del tiempo ---------------- */

/** Producción, estabilidad y población de los territorios cada «realmPeriodDays». */
export async function realmsTick(days) {
  if (!enabled("realms") || days <= 0) return [];
  const every = Math.max(1, Number(setting("realmPeriodDays")) || 7);
  const state = getList("realms");
  // Un acumulador común guardado en el primer reino evita otro ajuste
  const holder = { acc: state[0]?.acc ?? 0 };
  const n = periods(holder, days, every);
  if (state[0]) { state[0].acc = holder.acc; await saveList("realms", state); }
  if (!n) return [];
  const lines = [];
  const list = getTerritories();
  const holdings = getList("holdings");
  const occupied = occupiedTerritories();
  const perRealm = new Map();
  const infl = influenceMap(list, holdings);
  const annexAt = Number(setting("influenceAnnex")) || 0;
  const realmsById = new Map(state.map(r => [r.id, r]));
  for (const ter of list) {
    const st = territoryStats(ter, holdings);
    const inf = infl.get(ter.id);
    // Expansión cultural: un territorio libre con influencia dominante suficiente se une al reino
    if (!ter.realmId && annexAt > 0 && inf?.dominant && inf.strength >= annexAt && !inf.contested) {
      ter.claim = ter.claim?.realmId === inf.dominant ? { realmId: inf.dominant, n: n0(ter.claim.n) + n } : { realmId: inf.dominant, n };
      if (ter.claim.n >= 3) {
        ter.realmId = inf.dominant; delete ter.claim;
        lines.push(t("Realm.Annexed", { name: escapeHTML(terName(ter)), realm: escapeHTML(realmsById.get(inf.dominant)?.name ?? "?") }));
      }
    } else if (!ter.realmId) delete ter.claim;
    for (let i = 0; i < n; i++) {
      // Estabilidad: rasgos + ocupación enemiga + tendencia suave hacia 50
      // Presión cultural: otro reino con mucha más influencia aquí
      const foreign = ter.realmId && inf?.dominant && inf.dominant !== ter.realmId && inf.strength > n0(inf.values[ter.realmId]) * 1.5 ? -2 : 0;
      let drift = st.stabilityDrift + foreign + (occupied.has(ter.id) ? -5 : 0) + Math.sign(50 - ter.stability);
      ter.stability = Math.max(0, Math.min(100, n0(ter.stability) + drift));
      // Población: crece con estabilidad alta y con los rasgos
      const g = ((n0(ter.stability) - 50) / 1000 + n0(st.growth) / 100) * (Number(setting("popGrowthMult")) || 1);
      ter.population = Math.max(0, Math.round(n0(ter.population) * (1 + g)));
    }
    if (ter.stability <= 10) lines.push(t("Realm.Unrest", { name: escapeHTML(terName(ter)) }));
    // Producción: se agrupa por reino para dar una sola línea por reino
    const realm = st.realm;
    if (realm && st.yields.length) {
      const bucket = perRealm.get(realm.id) ?? { realm, entries: [] };
      for (const y of st.yields) {
        const amt = Number(y.amount);
        const ym = st.yieldMult * (Number(setting("realmYieldMult")) || 1);
        bucket.entries.push(Number.isFinite(amt) ? { ...y, amount: amt * n * ym } : { ...y, mult: n * ym });
      }
      perRealm.set(realm.id, bucket);
    }
  }
  for (const { realm, entries } of perRealm.values()) {
    const ruler = realm.rulerId ? game.actors.get(realm.rulerId) : null;
    // Suma las cantidades fijas del mismo recurso y redondea
    const sum = new Map(), rolled = [];
    for (const e of entries) {
      if (e.mult !== undefined) { rolled.push(e); continue; }
      const k = `${e.resourceId}|${e.factionId ?? ""}`;
      sum.set(k, { ...e, amount: (sum.get(k)?.amount ?? 0) + e.amount });
    }
    // Vasallaje: una parte de la producción va al señor
    const share = tributeShare(realm, state);
    const fixed = [...sum.values()].map(e => ({ ...e, amount: Math.round(e.amount * share.keep * 100) / 100 }));
    try {
      const got = [...await grantGains(fixed, { factionId: realm.factionId || undefined, actor: ruler }, 1, realm.name)];
      for (const e of rolled) got.push(...await grantGains([e], { factionId: realm.factionId || undefined, actor: ruler }, e.mult * share.keep, realm.name));
      if (got.length) lines.push(`<strong>${escapeHTML(realm.name)}</strong>: ${got.join(", ")}`);
      if (share.give > 0 && share.liege) {
        const liegeRuler = share.liege.rulerId ? game.actors.get(share.liege.rulerId) : null;
        const ctx = { factionId: share.liege.factionId || undefined, actor: liegeRuler };
        const tribute = [...sum.values()].map(e => ({ ...e, amount: Math.round(e.amount * share.give * 100) / 100 })).filter(e => e.amount > 0);
        const paid = [...await grantGains(tribute, ctx, 1, share.liege.name)];
        for (const e of rolled) paid.push(...await grantGains([e], ctx, e.mult * share.give, share.liege.name));
        if (paid.length) lines.push(t("Vassal.TributePaid", { vassal: escapeHTML(realm.name), liege: escapeHTML(share.liege.name), what: paid.join(", ") }));
      }
    } catch (err) { console.warn(err); }
  }
  await saveList("territories", list);
  for (const l of lines) await logActivity("realm", l);
  callPost("realmsTick", { periods: n });
  return lines;
}

/** Territorios con un ejército de otro reino dentro (lo rellena armies.js para no crear dependencias circulares). */
let occupiedProvider = () => new Set();
export function setOccupiedProvider(fn) { occupiedProvider = fn; }
export const occupiedTerritories = () => { try { return occupiedProvider(); } catch { return new Set(); } };

/* ---------------- Vistas ---------------- */

export function territoryView(ter, { holdings = getList("holdings") } = {}) {
  const st = territoryStats(ter, holdings);
  return {
    ...ter, terrainName: st.terrain.name ?? "—", terrainColor: st.terrain.color, terrainIcon: st.terrain.icon,
    realmName: st.realm?.name ?? "", realmColor: st.realm?.color ?? "", defense: st.defense,
    slotsTotal: st.slotsTotal, slotsUsed: st.slotsUsed, slotsFree: st.slotsFree,
    buildings: st.buildings.map(h => ({ id: h.id, name: h.name, status: h.status, level: h.level })),
    influence: st.influence, capital: st.capital, effects: st.effects,
    threats: st.threats.map(x => ({ id: x.id, name: x.name, img: x.img, level: x.level, kind: x.kind })),
    traits: st.traits.map(x => ({ id: x.id, name: x.name, icon: x.icon, color: x.color, description: x.description })),
    yieldsText: st.yields.length ? describeEntries(st.yields, Math.round(st.yieldMult * 100) / 100) : "",
    yieldPct: Math.round(st.yieldMult * 100), modsText: Object.entries(st.battleMods).map(([k, v]) => `${t(`Army.Cat.${k}`) !== `Army.Cat.${k}` ? t(`Army.Cat.${k}`) : k} ${v > 0 ? "+" : ""}${v}%`).join(", ")
  };
}

export function realmsView() {
  const list = getTerritories();
  const factions = getList("factions");
  return getRealms().map(r => ({
    ...r, ...realmSummary(r, list),
    factionName: factions.find(f => f.id === r.factionId)?.name ?? "",
    rulerName: r.rulerId ? game.actors.get(r.rulerId)?.name ?? "" : "",
    capitalName: list.find(x => x.id === r.capitalId)?.name ?? ""
  }));
}
