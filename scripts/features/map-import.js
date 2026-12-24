/**
 * Convertir un mapa propio (v2.19): una imagen (mapa del mundo, de una región, de un reino o el plano de una ciudad)
 * se lee en una rejilla, se agrupan sus colores, cada grupo se asigna a un terreno (o a un tipo de casilla de ciudad)
 * y se crean los territorios o la distribución de la ciudad.
 * Las funciones de análisis trabajan sobre datos de imagen { width, height, data } (RGBA), sin depender del navegador.
 */
import { t, randomId, setSetting, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { addTerrainPack, newTerritory, newRealm, REALM_BANNERS } from "./realms.js";

export const MAP_KINDS = ["world", "region", "kingdom", "city"];
const SQ3 = Math.sqrt(3);

/* ---------------- Color ---------------- */

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export const hex = ([r, g, b]) => `#${[r, g, b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** Terreno probable para un color (clave del paquete de terrenos). */
export function guessTerrain([r, g, b]) {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (l > 0.88 && s < 0.25) return "glacier";
  if (s < 0.14) return l > 0.7 ? "tundra" : l < 0.22 ? "mountains" : "mountains";
  if (h >= 185 && h <= 250) return l < 0.45 ? "sea" : "sea";
  if (h >= 160 && h < 185) return s > 0.35 ? "sea" : "swamp";
  if (h >= 75 && h < 160) return l < 0.33 ? "forest" : s < 0.3 ? "swamp" : l > 0.6 ? "steppe" : "plains";
  if (h >= 50 && h < 75) return l > 0.62 ? "steppe" : "plains";
  if (h >= 30 && h < 55 && l > 0.74) return "beach";
  if (h >= 35 && h < 50) return s > 0.45 && l > 0.5 ? "desert" : "hills";
  if (h >= 15 && h < 35) return l > 0.6 ? "desert" : "hills";
  if (h < 15 || h >= 330) return l < 0.35 ? "volcano" : "badlands";
  return "plains";
}
/** Tipo de casilla probable en el plano de una ciudad. */
export function guessCell([r, g, b]) {
  const [h, s, l] = rgbToHsl(r, g, b);
  if (h >= 185 && h <= 250 && s > 0.2) return "water";
  if (h >= 75 && h < 170 && s > 0.2) return "garden";
  if (s < 0.12 && l < 0.3) return "wall";
  if (s < 0.15 && l > 0.6) return "plaza";
  if (s < 0.2) return "road";
  return "";
}

/** Casillas de todo un plano: si ningún color queda edificable, el más extenso que no sea agua pasa a serlo. */
export function guessCells(clusters) {
  const out = clusters.map(c => guessCell(c.color));
  if (!out.includes("")) {
    const i = clusters.findIndex((c, j) => out[j] !== "water");
    if (i >= 0) out[i] = "";
  }
  return out;
}

/* ---------------- Agrupación de colores (k-means) ---------------- */

/** Agrupa los colores de la imagen en k grupos. Devuelve [{ color: [r,g,b], share }] ordenado por superficie. */
export function clusterColors(img, k = 8, { samples = 12000, iterations = 14, seed = 7 } = {}) {
  const { width, height, data } = img;
  const n = width * height;
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pts = [];
  const step = Math.max(1, Math.floor(n / samples));
  for (let i = 0; i < n; i += step) { if (data[i * 4 + 3] < 128) continue; pts.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]); }
  if (!pts.length) return [];
  k = Math.max(2, Math.min(k, pts.length));
  // k-means++
  const cent = [pts[Math.floor(rnd() * pts.length)].slice()];
  const d2 = (p, c) => (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2;
  while (cent.length < k) {
    const ds = pts.map(p => Math.min(...cent.map(c => d2(p, c))));
    const tot = ds.reduce((x, y) => x + y, 0) || 1;
    let r = rnd() * tot, i = 0;
    while (i < ds.length - 1 && (r -= ds[i]) > 0) i++;
    cent.push(pts[i].slice());
  }
  const assign = new Array(pts.length).fill(0);
  for (let it = 0; it < iterations; it++) {
    const sum = cent.map(() => [0, 0, 0, 0]);
    pts.forEach((p, i) => {
      let best = 0, bd = Infinity;
      for (let c = 0; c < cent.length; c++) { const d = d2(p, cent[c]); if (d < bd) { bd = d; best = c; } }
      assign[i] = best; const s = sum[best]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++;
    });
    sum.forEach((s, c) => { if (s[3]) cent[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const counts = cent.map(() => 0);
  for (const c of assign) counts[c]++;
  return cent.map((color, i) => ({ color: color.map(Math.round), share: counts[i] / pts.length })).filter(c => c.share > 0).sort((x, y) => y.share - x.share);
}

/** Índice del grupo más cercano a un color. */
function nearest(clusters, r, g, b) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i].color;
    const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/* ---------------- Rejilla ---------------- */

/**
 * Lee la imagen en una rejilla. Hexágonos con vértice arriba (filas impares desplazadas) para mapas,
 * casillas cuadradas para ciudades. crop: márgenes en fracción [arriba, derecha, abajo, izquierda].
 * Devuelve { cols, rows, cells: [{ c, r, cluster }] }.
 */
export function readGrid(img, clusters, { cols = 48, square = false, crop = [0, 0, 0, 0] } = {}) {
  const { width, height, data } = img;
  const x0 = width * (crop[3] || 0), x1 = width * (1 - (crop[1] || 0));
  const y0 = height * (crop[0] || 0), y1 = height * (1 - (crop[2] || 0));
  const W = Math.max(1, x1 - x0), H = Math.max(1, y1 - y0);
  cols = Math.max(4, Math.min(160, Math.round(cols)));
  const cw = W / cols;
  const size = square ? cw / 2 : cw / SQ3;
  const dy = square ? cw : size * 1.5;
  const rows = Math.max(2, Math.floor((H - (square ? 0 : size)) / dy) + (square ? 0 : 1));
  const cells = [];
  const rad = Math.max(1, size * 0.7);
  const stepS = Math.max(1, rad / 3);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const cx = x0 + (square ? cw * (c + 0.5) : cw * (c + 0.5 * (r & 1)) + cw / 2);
    const cy = y0 + (square ? cw * (r + 0.5) : size + dy * r);
    if (cx > x1 || cy > y1) continue;
    const votes = new Array(clusters.length).fill(0);
    for (let oy = -rad; oy <= rad; oy += stepS) for (let ox = -rad; ox <= rad; ox += stepS) {
      if (ox * ox + oy * oy > rad * rad) continue;
      const px = Math.round(cx + ox), py = Math.round(cy + oy);
      if (px < 0 || py < 0 || px >= width || py >= height) continue;
      const i = (py * width + px) * 4;
      if (data[i + 3] < 128) continue;
      votes[nearest(clusters, data[i], data[i + 1], data[i + 2])]++;
    }
    let best = 0;
    for (let i = 1; i < votes.length; i++) if (votes[i] > votes[best]) best = i;
    cells.push({ c, r, cluster: votes[best] ? best : -1 });
  }
  return { cols, rows, cells };
}

const neighbors = (c, r) => (r & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]).map(([a, b]) => [c + a, r + b]);
const WATER = new Set(["sea", "lake", "reef"]);

/**
 * Terreno de cada casilla según la asignación grupo → terreno.
 * El agua que toca el borde es mar; la encerrada y pequeña, lago. Con sea = "coast" sólo se guarda el mar costero;
 * con "all", todo; con "none", nada.
 */
export function terrainGrid(grid, assign, { sea = "coast" } = {}) {
  const key = (c, r) => `${c},${r}`;
  const out = new Map();
  for (const cell of grid.cells) { const k = assign[cell.cluster] ?? ""; if (k && k !== "skip") out.set(key(cell.c, cell.r), k); }
  const water = new Set([...out].filter(([, v]) => WATER.has(v)).map(([k]) => k));
  // Componentes de agua: los que tocan el borde son mar
  const seen = new Set();
  for (const k0 of water) {
    if (seen.has(k0)) continue;
    const comp = []; const queue = [k0]; seen.add(k0); let border = false;
    while (queue.length) {
      const k = queue.pop(); comp.push(k);
      const [c, r] = k.split(",").map(Number);
      if (c === 0 || r === 0 || c === grid.cols - 1 || r === grid.rows - 1) border = true;
      for (const [nc, nr] of neighbors(c, r)) { const nk = key(nc, nr); if (water.has(nk) && !seen.has(nk)) { seen.add(nk); queue.push(nk); } }
    }
    const lake = !border && comp.length <= Math.max(6, Math.round(grid.cols * grid.rows * 0.01));
    for (const k of comp) if (out.get(k) !== "reef") out.set(k, lake ? "lake" : "sea");
  }
  if (sea !== "all") {
    for (const [k, v] of [...out]) {
      if (v !== "sea") continue;
      if (sea === "none") { out.delete(k); continue; }
      const [c, r] = k.split(",").map(Number);
      if (!neighbors(c, r).some(([nc, nr]) => { const t2 = out.get(key(nc, nr)); return t2 && !WATER.has(t2); })) out.delete(k);
    }
  }
  return out;
}

/** Reparte la tierra en n reinos: capitales separadas y crecimiento por tierra. Devuelve Map casilla → índice. */
export function autoRealms(terr, n, { seed = 11 } = {}) {
  const land = [...terr].filter(([, v]) => !WATER.has(v) && v !== "glacier").map(([k]) => k);
  if (!n || !land.length) return new Map();
  let a = seed;
  const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
  const pos = k => { const [c, r] = k.split(",").map(Number); return { q: c - (r - (r & 1)) / 2, r }; };
  const dist = (x, y) => { const p = pos(x), q = pos(y); return (Math.abs(p.q - q.q) + Math.abs(p.q + p.r - q.q - q.r) + Math.abs(p.r - q.r)) / 2; };
  const caps = [land[Math.floor(rnd() * land.length)]];
  while (caps.length < Math.min(n, land.length)) {
    let best = null, bd = -1;
    for (let i = 0; i < 400; i++) { const k = land[Math.floor(rnd() * land.length)]; const d = Math.min(...caps.map(c => dist(c, k))); if (d > bd) { bd = d; best = k; } }
    caps.push(best);
  }
  const owner = new Map(caps.map((k, i) => [k, i]));
  const queue = [...caps];
  const landSet = new Set(land);
  const limit = Math.ceil(land.length / caps.length * 0.85);
  const size = caps.map(() => 1);
  while (queue.length) {
    const k = queue.shift(); const i = owner.get(k);
    if (size[i] >= limit) continue;
    const [c, r] = k.split(",").map(Number);
    for (const [nc, nr] of neighbors(c, r)) {
      const nk = `${nc},${nr}`;
      if (!landSet.has(nk) || owner.has(nk)) continue;
      owner.set(nk, i); size[i]++; queue.push(nk);
    }
  }
  owner.capitals = caps;
  return owner;
}

/* ---------------- Crear ---------------- */

const slug = s => String(s || "mapa").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "mapa";
const POP = { plains: 900, steppe: 500, forest: 350, jungle: 300, hills: 600, mountains: 200, desert: 80, tundra: 60, glacier: 0, swamp: 150, savanna: 450, taiga: 200,
  volcano: 0, oasis: 600, farmland: 1500, beach: 300, reef: 0, plateau: 400, badlands: 120, city: 5000, ruins: 0, coast: 500, sea: 0, lake: 0 };

/**
 * Crea los territorios de un mapa convertido. Sustituye la conversión anterior con el mismo nombre.
 * opts: { name, kind, kmPerHex, hexesPerDay, realms }
 */
export async function createMapTerritories(terr, { name = "Mapa", kind = "world", kmPerHex = 0, hexesPerDay = 0, realms = 0, replace = false } = {}) {
  await addTerrainPack();
  const terrains = getList("terrains");
  const tOf = key => terrains.find(x => x.terrainKey === key) ?? terrains.find(x => x.pattern === key && !x.terrainKey) ?? terrains.find(x => x.name === t(`Realm.TerrainName.${key}`));
  const id = `custom:${slug(name)}`;
  let ters = getList("territories").filter(x => x.worldMap !== id && !(replace && x.worldMap));
  let realmList = getList("realms").filter(r => r.worldMap !== id && !(replace && r.worldMap));
  const taken = new Set(ters.map(x => `${x.q},${x.r}`));
  const offQ = ters.length ? Math.max(...ters.map(x => x.q + Math.floor(x.r / 2))) + 4 : 0;
  const owner = autoRealms(terr, Math.max(0, Math.min(16, Number(realms) || 0)));
  const COLORS = ["#3a7bd5", "#c0392b", "#2e9e5b", "#8e44ad", "#d4a017", "#16a0a0", "#d35400", "#5d6d7e", "#b03a6e", "#6b8e23", "#2f4f8f", "#a0522d", "#4a9a3a", "#9a3a6a", "#3a8a8a", "#8a6a2a"];
  const newRealms = Array.from({ length: owner.capitals?.length ?? 0 }, (_, i) => ({
    ...newRealm(), id: `wm-${slug(name)}-${i}`, worldMap: id, name: `${t("Realm.Realm")} ${i + 1}`, color: COLORS[i % COLORS.length],
    img: `modules/adventure-forge/assets/icons/banners/${REALM_BANNERS[i % REALM_BANNERS.length]}.svg`
  }));
  const made = [];
  let n = 0;
  for (const [k, key] of terr) {
    const [c, r] = k.split(",").map(Number);
    const q = c - (r - (r & 1)) / 2 + offQ;
    if (taken.has(`${q},${r}`)) continue;
    const ri = owner.get(k);
    const realm = ri !== undefined ? newRealms[ri] : null;
    const terrainName = tOf(key)?.name ?? t(`Realm.TerrainName.${key}`);
    const ter = newTerritory({
      q, r, terrainId: tOf(key)?.id ?? "", realmId: WATER.has(key) ? "" : realm?.id ?? "", worldMap: id, visible: true, hideLabel: true,
      name: `${terrainName} ${++n}`, population: Math.round((POP[key] ?? 300) * (0.7 + ((c * 7 + r * 13) % 10) / 16)),
      development: WATER.has(key) ? 0 : 1, stability: 50 + ((c * 3 + r * 5) % 20)
    });
    if (owner.capitals?.includes(k) && realm) { ter.name = realm.name; ter.hideLabel = false; ter.development = 4; ter.fort = 2; ter.population = 12000; realm.capitalId = ter.id; }
    made.push(ter);
  }
  ters = [...ters, ...made];
  realmList = [...realmList, ...newRealms];
  await saveList("realms", realmList);
  await saveList("territories", ters);
  if (kmPerHex) await setSetting("hexKm", Number(kmPerHex));
  if (hexesPerDay) await setSetting("partyHexesPerDay", Number(hexesPerDay));
  if (kind === "world" || replace) await setSetting("worldMapId", id);
  return { territories: made.length, realms: newRealms.length, id };
}

export const CITY_MAX = 24;

/** Distribución de ciudad a partir del plano: casillas de agua, calle, plaza, muralla, jardín o bloqueadas. */
export async function applyCityLayout(territoryId, grid, assign) {
  const list = getList("territories");
  const ter = list.find(x => x.id === territoryId);
  if (!ter) throw new Error(t("MapImport.NoCity"));
  const cells = {};
  const cols = Math.min(CITY_MAX, grid.cols), rows = Math.min(CITY_MAX, grid.rows);
  for (const cell of grid.cells) {
    if (cell.c >= cols || cell.r >= rows) continue;
    const type = assign[cell.cluster] ?? "";
    if (type && type !== "skip") cells[`${cell.c},${cell.r}`] = type;
  }
  ter.layout = { cols, rows, cells };
  await saveList("territories", list);
  return { cols, rows, special: Object.keys(cells).length, buildable: cols * rows - Object.keys(cells).length };
}

export const _test = { slug, neighbors, randomId, setting };
