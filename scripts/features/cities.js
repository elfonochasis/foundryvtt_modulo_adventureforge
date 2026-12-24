/**
 * Distribución de ciudades: cada territorio tiene una cuadrícula donde se colocan sus edificios.
 *  - Las casillas se desbloquean desde el centro hacia fuera: hay tantas como huecos tenga el territorio.
 *  - El GM puede pintar casillas especiales (calle, plaza, agua, muralla, jardín, bloqueada), que no se edifican.
 *  - Bonificación de adyacencia: un plano puede ganar producción por cada vecino de una categoría
 *    («economy:+10, water:+15»), como en los juegos 4X.
 */
import { t, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { territoryStats, parseMods } from "./realms.js";

/** Categorías de edificio: color e icono en la vista de ciudad. */
export const BUILDING_CATEGORIES = {
  economy: { color: "#d9a93a", icon: "fa-coins" },
  food: { color: "#8fbf4a", icon: "fa-wheat-awn" },
  military: { color: "#c0503a", icon: "fa-shield-halved" },
  defense: { color: "#8a8f9a", icon: "fa-chess-rook" },
  culture: { color: "#9a6ad0", icon: "fa-masks-theater" },
  religion: { color: "#e8d8a0", icon: "fa-place-of-worship" },
  science: { color: "#4ab0d0", icon: "fa-flask" },
  infrastructure: { color: "#a0805a", icon: "fa-road" },
  special: { color: "#e0609a", icon: "fa-gem" }
};

/** Tipos de casilla no edificable. */
export const CELL_TYPES = { road: { color: "#8b8170" }, plaza: { color: "#c9b994" }, water: { color: "#3d78b5" }, wall: { color: "#5f5a55" }, garden: { color: "#5f9a4a" }, blocked: { color: "#2e2a26" } };

const n0 = v => Number(v) || 0;
export const cellKey = (x, y) => `${x},${y}`;
const parseCell = k => { const [x, y] = String(k).split(",").map(Number); return { x, y }; };

/** Tamaño por defecto de la cuadrícula según los huecos. */
export function layoutSize(ter, slotsTotal) {
  const L = ter.layout ?? {};
  const side = Math.max(3, Math.min(12, Math.ceil(Math.sqrt(Math.max(1, slotsTotal) * 1.8))));
  return { cols: n0(L.cols) || side + 1, rows: n0(L.rows) || side };
}

/**
 * Cuadrícula completa de un territorio.
 * Devuelve { cols, rows, cells: [{ key, x, y, type, locked, holdingId }], byKey, assigned }
 * «assigned» reparte en casillas libres los edificios antiguos que aún no tienen casilla.
 */
export function cityGrid(ter, { holdings = getList("holdings"), stats = territoryStats(ter, holdings) } = {}) {
  const { cols, rows } = layoutSize(ter, stats.slotsTotal);
  const special = ter.layout?.cells ?? {};
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2;
  const cells = [];
  const hex = setting("cityStyle") === "civ";
  const dist = (x, y) => hex ? Math.hypot(x + 0.5 * (y & 1) - cx - 0.25, (y - cy) * 0.866) : Math.hypot((x - cx) * 1.05, y - cy);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cells.push({ key: cellKey(x, y), x, y, type: special[cellKey(x, y)] ?? "", d: dist(x, y) + (x + y * cols) * 1e-4 });
  // Desbloqueo desde el centro: las «slotsTotal» casillas edificables más céntricas
  const buildable = cells.filter(c => !c.type).sort((a, b) => a.d - b.d);
  const open = new Set(buildable.slice(0, stats.slotsTotal).map(c => c.key));
  for (const c of cells) c.locked = !c.type && !open.has(c.key);
  const byKey = new Map(cells.map(c => [c.key, c]));
  // Edificios en su casilla (o en la primera libre si no tienen o la suya ya no vale)
  const mine = holdings.filter(h => h.territoryId === ter.id);
  const assigned = new Map();
  const taken = new Set();
  for (const h of mine) {
    const c = byKey.get(h.cell);
    if (c && !c.type && !taken.has(c.key)) { c.holdingId = h.id; taken.add(c.key); }
  }
  for (const h of mine) {
    if (taken.has(h.cell) && byKey.get(h.cell)?.holdingId === h.id) continue;
    const free = buildable.find(c => !taken.has(c.key) && !c.locked) ?? buildable.find(c => !taken.has(c.key));
    if (!free) continue;
    free.holdingId = h.id; taken.add(free.key); assigned.set(h.id, free.key);
  }
  return { cols, rows, cells, byKey, assigned };
}

/** Vecinos de una casilla: 8 en cuadrícula; 6 si la ciudad se ve como distritos hexagonales (filas impares desplazadas). */
export function neighborOffsets(x, y, style = setting("cityStyle")) {
  if (style === "civ") return y & 1 ? [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
  const out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) out.push([dx, dy]);
  return out;
}

/** Bonificación de adyacencia (%) de un edificio según sus vecinos (8 direcciones, o 6 en distritos hexagonales). */
export function adjacencyBonus(holding, grid, { holdings = getList("holdings"), blueprints = getList("blueprints") } = {}) {
  const bp = blueprints.find(b => b.id === holding.blueprintId);
  const mods = parseMods(bp?.adjacency);
  if (!Object.keys(mods).length) return { pct: 0, from: [] };
  const key = [...grid.cells].find(c => c.holdingId === holding.id)?.key;
  if (!key) return { pct: 0, from: [] };
  const { x, y } = parseCell(key);
  let pct = 0;
  const from = [];
  for (const [dx, dy] of neighborOffsets(x, y)) {
    const c = grid.byKey.get(cellKey(x + dx, y + dy));
    if (!c) continue;
    let tag = c.type;
    let name = c.type ? t(`City.Cell.${c.type}`) : "";
    if (c.holdingId) {
      const h = holdings.find(z => z.id === c.holdingId);
      const nb = blueprints.find(b => b.id === h?.blueprintId);
      tag = nb?.category ?? "";
      name = h?.name ?? "";
      // También vale el nombre del plano («molino:+20»)
      const byName = mods[String(nb?.name ?? "").toLowerCase()];
      if (byName) { pct += byName; from.push({ name, pct: byName, key: c.key }); continue; }
    }
    if (tag && mods[tag]) { pct += mods[tag]; from.push({ name, pct: mods[tag], key: c.key }); }
  }
  return { pct, from };
}

/** ¿Se puede colocar (o mover) un edificio en esa casilla? */
export function cellAvailable(ter, key, { ignoreHoldingId = null, holdings = getList("holdings") } = {}) {
  const grid = cityGrid(ter, { holdings });
  const c = grid.byKey.get(key);
  if (!c) return { ok: false, reason: t("City.NoCell") };
  if (c.type) return { ok: false, reason: t("City.NotBuildable") };
  if (c.locked) return { ok: false, reason: t("City.Locked") };
  if (c.holdingId && c.holdingId !== ignoreHoldingId) return { ok: false, reason: t("City.Occupied") };
  return { ok: true };
}

/** Mueve un edificio a otra casilla (el GM). */
export async function moveHolding(holdingId, key) {
  const list = getList("holdings");
  const h = list.find(x => x.id === holdingId);
  const ter = getList("territories").find(x => x.id === h?.territoryId);
  if (!h || !ter) throw new Error(t("Errors.NotFound"));
  // Intercambio si la casilla tiene otro edificio
  const grid = cityGrid(ter, { holdings: list });
  const target = grid.byKey.get(key);
  if (!target || target.type || target.locked) throw new Error(cellAvailable(ter, key).reason);
  const fromKey = grid.cells.find(c => c.holdingId === h.id)?.key;
  if (target.holdingId && target.holdingId !== h.id) {
    const other = list.find(x => x.id === target.holdingId);
    if (other) other.cell = fromKey;
  }
  h.cell = key;
  await saveList("holdings", list);
}

/** Pinta una casilla especial («» la deja edificable). */
export async function paintCell(territoryId, key, type) {
  const list = getList("territories");
  const ter = list.find(x => x.id === territoryId);
  if (!ter) return;
  ter.layout = { cols: ter.layout?.cols ?? "", rows: ter.layout?.rows ?? "", cells: { ...(ter.layout?.cells ?? {}) } };
  if (type) ter.layout.cells[key] = type; else delete ter.layout.cells[key];
  await saveList("territories", list);
}

/** Cambia el tamaño de la cuadrícula (vacío = automático). */
export async function resizeCity(territoryId, cols, rows) {
  const list = getList("territories");
  const ter = list.find(x => x.id === territoryId);
  if (!ter) return;
  ter.layout = { ...(ter.layout ?? { cells: {} }), cols: cols ? Math.max(3, Math.min(16, n0(cols))) : "", rows: rows ? Math.max(3, Math.min(16, n0(rows))) : "" };
  await saveList("territories", list);
}

/** Comprueba los requisitos de un plano en un territorio: terreno, desarrollo y edificio previo. */
export function requirementsFor(bp, ter, holdings = getList("holdings")) {
  const fails = [];
  if ((bp.terrainIds ?? []).length && !bp.terrainIds.includes(ter.terrainId)) fails.push(t("City.ReqTerrain"));
  if (n0(bp.minDevelopment) > n0(ter.development)) fails.push(t("City.ReqDevelopment", { n: bp.minDevelopment }));
  if (bp.requires) {
    const need = getList("blueprints").find(b => b.id === bp.requires);
    const has = holdings.some(h => h.territoryId === ter.id && h.status !== "building" && h.blueprintId === bp.requires);
    if (need && !has) fails.push(t("City.ReqBuilding", { name: need.name }));
  }
  return { ok: !fails.length, fails };
}
