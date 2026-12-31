/**
 * Generador de mazmorras (v2.42): cada tema tiene su arquitectura (planta simétrica de cripta y templo,
 * patio y torres de fortaleza, galería de mina, retícula de cloacas, plantas de torre, cuevas y guarida),
 * el terreno pone agua, lava o hielo y sus propios detalles, dos facciones se reparten las alas y puede
 * tener varios niveles. Papel de cada sala según su profundidad (entrada, guardián, prueba, secreto,
 * tesoro, jefe, bajada); plano SVG y, al crearla, una escena por nivel con muros, puertas y notas.
 */
import { t, escapeHTML } from "../core/utils.js";
import { roll, rollDice } from "./generators.js";

export const DUNGEON_THEMES = ["crypt", "cave", "mine", "temple", "fortress", "lair", "sewer", "tower"];
/** Tamaño: casillas de ancho y alto, número de salas y probabilidad de bucles. */
export const DUNGEON_SIZES = { small: [26, 18, "1d3+4"], average: [34, 24, "1d4+7"], large: [44, 30, "2d4+10"], huge: [56, 38, "3d4+14"] };
const LOOPS = { crypt: 0.12, cave: 0.3, mine: 0.25, temple: 0.15, fortress: 0.2, lair: 0.1, sewer: 0.35, tower: 0.08 };
/** Arquitectura de cada tema. */
const LAYOUT = { crypt: "axial", temple: "axial", fortress: "keep", mine: "gallery", sewer: "grid", tower: "floors", cave: "organic", lair: "organic" };
/** Temas de roca viva: salas irregulares y casi sin puertas. */
const ORGANIC = new Set(["cave", "lair"]);
/** Qué temas son probables en cada terreno, cuando no se elige tema. */
export const THEMES_BY_TERRAIN = {
  plains: ["crypt", "fortress", "temple", "lair"], farmland: ["crypt", "sewer", "fortress"], forest: ["lair", "cave", "temple", "crypt"],
  jungle: ["temple", "lair", "cave"], hills: ["mine", "crypt", "cave", "fortress"], mountains: ["mine", "fortress", "cave", "lair"],
  tundra: ["cave", "crypt", "fortress", "lair"], swamp: ["crypt", "lair", "temple", "sewer"], desert: ["crypt", "temple", "tower"],
  volcano: ["lair", "mine", "temple"], coast: ["cave", "fortress", "sewer"], lake: ["cave", "temple", "tower"],
  city: ["sewer", "tower", "fortress", "crypt"], ruins: ["temple", "fortress", "crypt", "tower"]
};
/** Líquido que deja el terreno en algunas salas. */
const LIQUID = { swamp: "water", coast: "water", lake: "water", jungle: "water", volcano: "lava", tundra: "ice", mountains: "ice" };
export const DUNGEON_TERRAINS = Object.keys(THEMES_BY_TERRAIN);
/** Formas de sala por tema (se repite para dar peso); las pequeñas siempre son rectángulos. */
const SHAPES = {
  crypt: ["rect", "rect", "cross", "round", "L"], temple: ["rect", "rect", "round", "cross"], fortress: ["rect", "rect", "rect", "L"],
  mine: ["rect", "L"], sewer: ["rect", "round"], tower: ["round", "rect"], cave: ["rect"], lair: ["rect"]
};
/** Temas con pasillos de dos casillas (los de piedra labrada). */
const WIDE = new Set(["crypt", "temple", "fortress", "tower"]);
/** ¿Es suelo? 1 sala, 2 pasillo, 3 agua (4 es una columna y cuenta como muro). */
const isFloor = v => v === 1 || v === 2 || v === 3;
/** Estilos de muro a tinta: piedra labrada (sillares), roca natural, tierra y hielo. */
export const WALL_STYLES = ["stone", "natural", "earth", "ice"];
const WALL_BY_THEME = { crypt: "stone", temple: "stone", fortress: "stone", tower: "stone", sewer: "stone", mine: "earth", cave: "natural", lair: "natural" };
/** La piedra labrada no cambia; la roca y la tierra se vuelven hielo en la tundra y tierra en los terrenos blandos. */
export function wallStyleFor(theme, terrain) {
  const base = WALL_BY_THEME[theme] ?? "stone";
  if (base === "stone") return base;
  if (terrain === "tundra") return "ice";
  return ["swamp", "forest", "jungle", "farmland", "plains"].includes(terrain) ? "earth" : base;
}
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const EMPTY = /^(vacía|vacío|empty|nada|nothing)$/i;

/* ---------------- Arquitecturas ---------------- */

/** Ayuda para colocar salas rectangulares sin que se toquen (una casilla de roca entre ellas). */
function roomKit(W, H, rooms) {
  return (x, y, w, h, extra = {}) => {
    x = Math.round(x); y = Math.round(y); w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
    if (x < 1 || y < 1 || x + w > W - 1 || y + h > H - 1) return null;
    if (rooms.some(r => x - 1 <= r.x + r.w && x + w + 1 >= r.x && y - 1 <= r.y + r.h && y + h + 1 >= r.y)) return null;
    const r = { id: rooms.length, x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2), ...extra };
    rooms.push(r);
    return r;
  };
}

/**
 * Cada arquitectura devuelve las salas y, si las impone, las conexiones (pares de ids), las escaleras
 * (conexiones sin pasillo), la sala de entrada y la del jefe.
 */
const LAYOUTS = {
  /** Planta de iglesia: vestíbulo, nave larga, capillas simétricas a los lados y santuario al fondo. */
  axial(W, H, want, rng, theme) {
    const rooms = [], add = roomKit(W, H, rooms), edges = [];
    const mid = Math.floor(H / 2), naveH = theme === "temple" ? 3 : 2;
    const entry = add(1, mid - 1, 3, 3, { fixed: "vestibule" });
    const sanctW = Math.max(5, Math.round(W * 0.16)), sanctH = Math.min(H - 4, naveH + 6);
    // Una casilla de roca entre vestíbulo, nave y santuario (las salas no pueden tocarse)
    const naveX = 6, naveW = W - naveX - sanctW - 4;
    const nave = add(naveX, mid - Math.floor(naveH / 2), naveW, naveH, { fixed: "nave", shape: "rect", pillars: theme === "temple", niches: theme === "crypt" });
    const sanct = add(W - sanctW - 2, mid - Math.floor(sanctH / 2), sanctW, sanctH, { fixed: "sanctum", shape: theme === "temple" ? "round" : "rect", pillars: theme !== "temple" });
    edges.push([entry.id, nave.id], [nave.id, sanct.id]);
    // Capillas en pares, a la misma altura arriba y abajo
    const pairs = Math.max(1, Math.min(Math.floor((want - 3) / 2), Math.floor(naveW / 5)));
    const step = naveW / pairs;
    for (let i = 0; i < pairs; i++) {
      const transept = theme === "temple" && i === Math.floor(pairs * 0.6);
      // Capillas de 3 a 5 casillas: las grandes pueden salir en cruz o redondas
      const w = transept ? 5 : 3 + Math.floor(rng() * 3), h = transept ? Math.min(5, mid - naveH - 3) : Math.min(3 + Math.floor(rng() * 3), mid - naveH - 3);
      const x = naveX + step * i + (step - w) / 2;
      const gap = 2 + Math.floor(rng() * 2);
      const up = add(x, nave.y - gap - h, w, h, transept ? { fixed: "transept" } : {});
      const down = add(x, nave.y + naveH + gap, w, h, transept ? { fixed: "transept" } : {});
      for (const r of [up, down]) if (r) edges.push([nave.id, r.id]);
      // Algunas capillas se comunican con la de al lado (un bucle o un atajo)
      if (i && rng() < 0.35) {
        const prev = rooms.filter(r => r.y < nave.y && r.id !== up?.id && !r.fixed).pop();
        if (up && prev) edges.push([prev.id, up.id]);
      }
    }
    // Cripta bajo el santuario
    const crypt = add(sanct.x + 1, sanct.y + sanct.h + 2, Math.max(3, sanctW - 2), 3);
    if (crypt) edges.push([sanct.id, crypt.id]);
    return { rooms, edges, entry: entry.id, boss: sanct.id };
  },

  /** Fortaleza: puerta fortificada, patio de armas, torres en las esquinas, alas a los lados y torre del homenaje. */
  keep(W, H, want, rng) {
    const rooms = [], add = roomKit(W, H, rooms), edges = [];
    const cw = Math.round(W * 0.34), ch = Math.round(H * 0.36);
    // El patio, un poco a la izquierda para que quepan la puerta delante y el homenaje detrás
    const cx = Math.max(7, Math.round((W - cw) / 2) - 3), cy = Math.round((H - ch) / 2);
    const court = add(cx, cy, cw, ch, { fixed: "courtyard", shape: "rect", pillars: true });
    const gate = add(cx - 6, cy + Math.floor(ch / 2) - 1, 3, 3, { fixed: "gatehouse" });
    const kw = Math.min(Math.max(5, Math.round(W * 0.14)), W - 1 - (cx + cw + 4)), kh = Math.max(5, Math.round(H * 0.24));
    const keep = add(cx + cw + 4, cy + Math.floor((ch - kh) / 2), kw, kh, { fixed: "keep", shape: "rect", pillars: true });
    edges.push([gate.id, court.id], [court.id, keep.id]);
    // Torres de esquina y alas entre ellas, unidas en anillo por el adarve
    const ring = [];
    const T = (x, y) => add(x, y, 3, 3, { fixed: "tower", shape: "round" });
    const tl = T(cx - 4, cy - 5), tr = T(cx + cw + 1, cy - 5), br = T(cx + cw + 1, cy + ch + 2), bl = T(cx - 4, cy + ch + 2);
    const wingW = Math.max(3, cw - 4);
    const top = add(cx + 2, cy - 5, wingW, 3), bottom = add(cx + 2, cy + ch + 2, wingW, 3);
    for (const r of [tl, top, tr, br, bottom, bl]) if (r) ring.push(r);
    ring.forEach((r, i) => edges.push([r.id, ring[(i + 1) % ring.length].id]));
    for (const r of [top, bottom]) if (r) edges.push([court.id, r.id]);
    // Detrás del homenaje: tesoro o mazmorra; más salas si sobra sitio
    const vault = add(keep.x + kw + 2, keep.y + 1, 3, Math.max(3, kh - 2));
    if (vault) edges.push([keep.id, vault.id]);
    for (let tries = 0; rooms.length < want && tries < 80; tries++) {
      const r = add(1 + Math.floor(rng() * (W - 6)), 1 + Math.floor(rng() * (H - 6)), 3 + Math.floor(rng() * 3), 3);
      if (r) edges.push([r.id, [...rooms].filter(o => o.id !== r.id).sort((a, b) => Math.abs(a.cx - r.cx) + Math.abs(a.cy - r.cy) - Math.abs(b.cx - r.cx) - Math.abs(b.cy - r.cy))[0].id]);
    }
    return { rooms, edges, entry: gate.id, boss: keep.id };
  },

  /** Mina: bocamina, galería principal que serpentea y cámaras a los lados al final de ramales. */
  gallery(W, H, want, rng) {
    const rooms = [], add = roomKit(W, H, rooms), edges = [];
    let y = Math.floor(H / 2) - 1;
    const entry = add(1, y, 3, 3, { fixed: "adit" });
    let prev = entry, x = 6;
    const main = [entry];
    // Nudos de la galería principal: salas pequeñas en línea, cada una un poco más arriba o abajo
    while (x < W - 6 && main.length < Math.ceil(want * 0.55)) {
      y = Math.max(2, Math.min(H - 5, y + Math.round((rng() - 0.5) * 6)));
      const r = add(x, y, 3 + Math.floor(rng() * 2), 3);
      if (r) { edges.push([prev.id, r.id]); main.push(r); prev = r; }
      x += 6 + Math.floor(rng() * 3);
    }
    // Ramales hacia cámaras arriba y abajo, algunos sin salida
    for (let tries = 0; rooms.length < want && tries < 120; tries++) {
      const base = main[1 + Math.floor(rng() * Math.max(1, main.length - 1))] ?? main[0];
      const upward = rng() < 0.5;
      const h = 3 + Math.floor(rng() * 2), w = 3 + Math.floor(rng() * 4);
      const r = add(base.x - 1 + Math.floor(rng() * 3), upward ? base.y - h - 3 - Math.floor(rng() * 3) : base.y + base.h + 3 + Math.floor(rng() * 3), w, h);
      if (r) edges.push([base.id, r.id]);
    }
    return { rooms, edges, entry: entry.id, boss: main.at(-1).id };
  },

  /** Cloacas: cámaras en retícula unidas por canales; casi todo se comunica con todo. */
  grid(W, H, want, rng) {
    const rooms = [], add = roomKit(W, H, rooms), edges = [];
    const cols = Math.max(3, Math.round(Math.sqrt(want * W / H))), rows = Math.max(2, Math.ceil(want / cols));
    const cw = (W - 2) / cols, ch = (H - 2) / rows;
    const at = new Map();
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (rng() < 0.12 && rooms.length > 2) continue;
      const w = 2 + Math.floor(rng() * Math.min(4, cw - 3)), h = 2 + Math.floor(rng() * Math.min(3, ch - 3));
      const r = add(1 + i * cw + (cw - w) / 2, 1 + j * ch + (ch - h) / 2, w, h);
      if (r) at.set(`${i},${j}`, r);
    }
    // Árbol por la retícula y la mitad de los demás tramos: muchos bucles
    const tree = new Set(), all = [];
    for (const [k, r] of at) { const [i, j] = k.split(",").map(Number); for (const [di, dj] of [[1, 0], [0, 1]]) { const n = at.get(`${i + di},${j + dj}`); if (n) all.push([r.id, n.id]); } }
    const parent = rooms.map((_, i) => i), find = a => (parent[a] === a ? a : (parent[a] = find(parent[a])));
    for (const e of all.sort(() => rng() - 0.5)) { const [a, b] = e.map(find); if (a !== b) { parent[a] = b; tree.add(e); } }
    for (const e of all) if (tree.has(e) || rng() < 0.5) edges.push(e);
    // Islas que dejan las celdas vacías de la retícula: se unen por el par de cámaras más cercano
    for (let guard = 0; guard < rooms.length && new Set(rooms.map(r => find(r.id))).size > 1; guard++) {
      const root = find(rooms[0].id);
      let best = null;
      for (const a of rooms) if (find(a.id) === root) for (const b of rooms) if (find(b.id) !== root) { const dd = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy); if (!best || dd < best[2]) best = [a.id, b.id, dd]; }
      edges.push([best[0], best[1]]);
      parent[find(best[1])] = root;
    }
    // Lo que quedó suelto se une a la cámara más cercana
    for (const r of rooms) if (!edges.some(e => e.includes(r.id)) && rooms.length > 1) edges.push([r.id, rooms.filter(o => o.id !== r.id).sort((a, b) => Math.abs(a.cx - r.cx) + Math.abs(a.cy - r.cy) - Math.abs(b.cx - r.cx) - Math.abs(b.cy - r.cy))[0].id]);
    const entry = rooms.reduce((m, r) => (r.x + r.y < m.x + m.y ? r : m), rooms[0]);
    entry.fixed = "manhole";
    return { rooms, edges, entry: entry.id, channels: true };
  },

  /** Torre: varias plantas una al lado de otra; en cada una, una sala central con estancias encima y debajo, y escaleras entre plantas. */
  floors(W, H, want, rng) {
    const rooms = [], add = roomKit(W, H, rooms), edges = [], stairs = [];
    const n = Math.max(2, Math.min(4, Math.round(want / 4)));
    const fw = Math.floor((W - 2) / n);
    const halls = [];
    for (let f = 0; f < n; f++) {
      const x0 = 1 + f * fw, hw = Math.max(4, fw - 4), hh = Math.max(3, Math.min(5, Math.floor(H / 4)));
      const hy = Math.floor((H - hh) / 2);
      const hall = add(x0 + (fw - hw) / 2, hy, hw, hh, { floor: f + 1, fixed: f === 0 ? "groundHall" : f === n - 1 ? "topHall" : "", shape: "round" });
      if (!hall) continue;
      halls.push(hall);
      // Hasta dos estancias arriba y dos abajo, repartidas a lo ancho de la planta
      const per = Math.max(1, Math.min(4, Math.round((want - n) / n) + (rng() < 0.4 ? 1 : 0)));
      const sw = Math.max(2, Math.floor((hw - 1) / 2)), sh = Math.max(3, Math.min(4, hy - 4));
      const spots = [[hall.x, hy - sh - 2], [hall.x + hw - sw, hy - sh - 2], [hall.x, hy + hh + 2], [hall.x + hw - sw, hy + hh + 2]].sort(() => rng() - 0.5);
      for (const [sx, sy] of spots.slice(0, per)) { const r = add(sx, sy, sw, sh, { floor: f + 1 }); if (r) edges.push([hall.id, r.id]); }
    }
    for (let i = 1; i < halls.length; i++) stairs.push([halls[i - 1].id, halls[i].id]);
    return { rooms, edges, stairs, entry: halls[0].id, boss: halls.at(-1).id, floors: halls.length, floorW: fw };
  },

  /** Cuevas y guarida: salas irregulares al azar; la guarida tiene una gran cámara central. */
  organic(W, H, want, rng, theme) {
    const rooms = [], add = roomKit(W, H, rooms);
    let boss = null;
    if (theme === "lair") {
      const gw = Math.min(9 + Math.floor(rng() * 3), Math.round(W * 0.3)), gh = Math.min(7 + Math.floor(rng() * 2), Math.round(H * 0.34));
      boss = add((W - gw) / 2 - 2 + Math.floor(rng() * 4), (H - gh) / 2, gw, gh, { fixed: "greatCave", shape: "rect" })?.id ?? null;
    }
    for (let tries = 0; rooms.length < want && tries < want * 60; tries++) add(1 + Math.floor(rng() * (W - 9)), 1 + Math.floor(rng() * (H - 8)), 3 + Math.floor(rng() * 5), 3 + Math.floor(rng() * 4));
    return { rooms, edges: null, boss };
  }
};

/* ---------------- Plano ---------------- */

/** Mazmorra completa (con sus niveles, si se piden). */
export function dungeonPlan(rng = Math.random, { size = null, theme = null, terrain = null, levels = 1, wall = null } = {}) {
  const terrainKey = THEMES_BY_TERRAIN[terrain] ? terrain : null;
  const pool = terrainKey ? THEMES_BY_TERRAIN[terrainKey] : DUNGEON_THEMES;
  const themeKey = DUNGEON_THEMES.includes(theme) ? theme : pool[Math.floor(rng() * pool.length)];
  const n = Math.max(1, Math.min(3, Number(levels) || 1));
  const plans = [];
  for (let i = 0; i < n; i++) {
    // Los niveles hondos de una cripta o un templo acaban en cuevas: la roca manda
    const th = i > 0 && ["crypt", "temple", "fortress"].includes(themeKey) && rng() < 0.5 ? "cave" : themeKey;
    plans.push(levelPlan(rng, { size, theme: th, terrain: terrainKey, level: i + 1, last: i === n - 1, wall: WALL_STYLES.includes(wall) ? wall : wallStyleFor(th, terrainKey) }));
  }
  const top = plans[0];
  top.levels = plans.slice(1);
  top.levelCount = n;
  return top;
}

function levelPlan(rng, { size, theme: themeKey, terrain, level, last, wall = "stone" }) {
  const sizeKey = DUNGEON_SIZES[size] ? size : ["small", "average", "average", "large"][Math.floor(rng() * 4)];
  const [W, H, dice] = DUNGEON_SIZES[sizeKey];
  const want = rollDice(dice, rng);
  let layoutKind = LAYOUT[themeKey] ?? "organic";
  let L = null;
  // Si la arquitectura no cabe (mazmorra pequeña), cuevas: mejor algo irregular que nada
  try { L = LAYOUTS[layoutKind](W, H, want, rng, themeKey); } catch (e) { if (globalThis.AF_DEBUG) console.log(e.stack); L = null; }
  if (!L || L.rooms.length < 3) { layoutKind = "organic"; L = LAYOUTS.organic(W, H, want, rng, themeKey); }
  const rooms = L.rooms;
  // 0 = roca, 1 = sala, 2 = pasillo, 3 = agua, lava o hielo
  const grid = Array.from({ length: H }, () => new Uint8Array(W));
  const owner = Array.from({ length: H }, () => new Int16Array(W).fill(-1));
  // Forma de cada sala: la que fija la arquitectura o una al azar según el tema (las pequeñas, rectángulos)
  const pool = SHAPES[themeKey] ?? ["rect"];
  for (const r of rooms) {
    if (!r.shape) r.shape = r.w >= 5 && r.h >= 5 ? pool[Math.floor(rng() * pool.length)] : r.w >= 4 && r.h >= 4 && pool.includes("L") && rng() < 0.3 ? "L" : "rect";
    if (r.shape === "round" && (r.w < 4 || r.h < 4)) r.shape = "rect";
    if (r.shape === "L") r.notch = Math.floor(rng() * 4);
    for (const [i, j] of roomCells(r)) { grid[j][i] = 1; owner[j][i] = r.id; }
  }
  if (ORGANIC.has(themeKey)) erode(rooms, grid, owner, W, H, rng);

  // Conexiones: las de la arquitectura o, si no impone ninguna, árbol mínimo por distancia + bucles
  const dist = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
  let edges = L.edges ? L.edges.filter(([a, b]) => rooms[a] && rooms[b] && a !== b) : null;
  if (!edges) {
    edges = [];
    const inTree = new Set([0]);
    while (inTree.size < rooms.length) {
      let best = null;
      for (const a of inTree) for (const b of rooms) if (!inTree.has(b.id) && (!best || dist(rooms[a], b) < best.d)) best = { a, b: b.id, d: dist(rooms[a], b) };
      edges.push([best.a, best.b]); inTree.add(best.b);
    }
    const has = (a, b) => edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    for (const a of rooms) {
      if (rng() >= LOOPS[themeKey]) continue;
      const near = rooms.filter(b => b.id !== a.id && !has(a.id, b.id)).sort((p, q) => dist(a, p) - dist(a, q))[0];
      if (near && dist(a, near) < W / 2) edges.push([a.id, near.id]);
    }
  }
  const stairs = (L.stairs ?? []).filter(([a, b]) => rooms[a] && rooms[b]);

  // Pasillos en L; la puerta va en la primera casilla de pasillo junto a cada sala
  const doors = new Map();
  let edge = null;
  const addDoor = (x, y, dx, dy) => {
    const key = `${x},${y}`;
    if (doors.has(key) || grid[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => doors.has(`${x + a},${y + b}`))) return;
    const r = rng();
    const kind = ORGANIC.has(themeKey) || layoutKind === "grid" ? (r < 0.85 ? "arch" : r < 0.93 ? "secret" : "door")
      : layoutKind === "keep" ? (r < 0.45 ? "door" : r < 0.75 ? "locked" : r < 0.82 ? "trapped" : r < 0.88 ? "secret" : "arch")
        : layoutKind === "axial" && themeKey === "crypt" ? (r < 0.4 ? "door" : r < 0.65 ? "locked" : r < 0.78 ? "trapped" : r < 0.9 ? "secret" : "arch")
          : r < 0.55 ? "door" : r < 0.72 ? "locked" : r < 0.8 ? "trapped" : r < 0.88 ? "secret" : "arch";
    doors.set(key, { x, y, span: 1, kind, vertical: dx !== 0, edge });
  };
  const carve = (a, b) => {
    edge = [a.id, b.id];
    const path = [];
    let { cx: x, cy: y } = a;
    // En la planta axial se sale de la nave en horizontal hasta la capilla y luego se sube: el pasillo queda recto
    const horizFirst = layoutKind === "axial" ? true : rng() < 0.5;
    const step = (tx, ty) => { while (x !== tx || y !== ty) { if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); path.push([x, y]); } };
    if (horizFirst) { step(b.cx, a.cy); step(b.cx, b.cy); } else { step(a.cx, b.cy); step(b.cx, b.cy); }
    let prevRoom = a.id;
    path.forEach(([px, py], k) => {
      const o = owner[py][px];
      if (o === -1) {
        if (grid[py][px] === 0) grid[py][px] = 2;
        const [qx, qy] = k ? path[k - 1] : [a.cx, a.cy];
        if (prevRoom !== -1 && owner[qy][qx] === prevRoom) addDoor(px, py, px - qx, py - qy);
      } else if (prevRoom === -1) {
        const [qx, qy] = path[k - 1];
        addDoor(qx, qy, px - qx, py - qy);
      }
      prevRoom = o;
    });
    return path;
  };
  const wide = WIDE.has(themeKey);
  const dig = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1 && grid[y][x] === 0 && owner[y][x] === -1) grid[y][x] = 2; };
  for (const [a, b] of edges) {
    const path = carve(rooms[a], rooms[b]);
    // Pasillos de dos casillas en la piedra labrada: la segunda va siempre al mismo lado del avance
    if (wide) path.forEach(([px, py], k) => {
      const [qx, qy] = k ? path[k - 1] : [rooms[a].cx, rooms[a].cy];
      if (py === qy) dig(px, py + 1); else dig(px + 1, py);
      if (k && path[k + 1] && (path[k + 1][0] !== px) !== (px !== qx)) dig(px + 1, py + 1);
    });
    // Cuevas: el pasillo se ensancha aquí y allá, como una grieta
    if (ORGANIC.has(themeKey)) for (const [px, py] of path) if (rng() < 0.45) { const [ox, oy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rng() * 4)]; dig(px + ox, py + oy); }
    // Cloacas: el pasillo es un canal con agua y un andén al lado
    if (L.channels) for (const [px, py] of path) {
      if (owner[py][px] !== -1) continue;
      for (const [ox, oy] of [[0, 1], [1, 0]]) {
        const nx = px + ox, ny = py + oy;
        if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && grid[ny][nx] === 0 && owner[ny][nx] === -1) { grid[ny][nx] = 3; break; }
      }
    }
  }

  // Puertas en pasillos de dos casillas: la puerta tapa las dos (la pareja, en perpendicular al avance)
  for (const d of doors.values()) {
    const [ax, ay] = d.vertical ? [d.x, d.y + 1] : [d.x + 1, d.y], [bx, by] = d.vertical ? [d.x, d.y - 1] : [d.x - 1, d.y];
    if (grid[ay]?.[ax] === 2 && owner[ay][ax] === -1 && !doors.has(`${ax},${ay}`)) d.span = 2;
    else if (grid[by]?.[bx] === 2 && owner[by][bx] === -1 && !doors.has(`${bx},${by}`)) { d.span = 2; d.x = bx; d.y = by; }
    // La puerta va en el hueco del muro de la sala, no en mitad del pasillo (side: hacia qué lado está la sala)
    const [sx, sy] = d.vertical ? [1, 0] : [0, 1];
    d.side = (owner[d.y + sy]?.[d.x + sx] ?? -1) >= 0 ? 1 : (owner[d.y - sy]?.[d.x - sx] ?? -1) >= 0 ? -1 : 0;
  }
  const doorCells = new Set([...doors.values()].flatMap(d => d.span === 2 ? [`${d.x},${d.y}`, d.vertical ? `${d.x},${d.y + 1}` : `${d.x + 1},${d.y}`] : [`${d.x},${d.y}`]));
  const rockAt = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1 && grid[y][x] === 0 && owner[y][x] === -1;
  for (const r of rooms) {
    // Nichos funerarios: huecos de una casilla en las paredes largas, uno sí y otro no
    if (r.shape === "rect" && (r.niches || (themeKey === "crypt" && r.w >= 5 && rng() < 0.5))) {
      for (let i = r.x + 1; i < r.x + r.w - 1; i += 2) for (const [y, out] of [[r.y - 1, -1], [r.y + r.h, 1]]) {
        if ([-1, 0, 1].every(dx => rockAt(i + dx, y) && rockAt(i + dx, y + out))) { grid[y][i] = 1; owner[y][i] = r.id; }
      }
    }
    // Columnas: dos filas a una casilla de las paredes largas, sin tapar entradas ni el centro
    const long = r.w >= r.h;
    if (r.shape === "rect" && (r.pillars || (["temple", "crypt", "fortress"].includes(themeKey) && r.w >= 7 && r.h >= 5 && rng() < 0.45)) && Math.min(r.w, r.h) >= 4) {
      const cells = long ? [r.y + 1, r.y + r.h - 2].flatMap(y => Array.from({ length: Math.floor((r.w - 2) / 2) }, (_, k) => [r.x + 1 + k * 2, y]))
        : [r.x + 1, r.x + r.w - 2].flatMap(x => Array.from({ length: Math.floor((r.h - 2) / 2) }, (_, k) => [x, r.y + 1 + k * 2]));
      for (const [x, y] of cells) {
        if (grid[y][x] !== 1 || owner[y][x] !== r.id || x === r.cx || y === r.cy) continue;
        const nearDoor = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => { const v = grid[y + dy]?.[x + dx]; return (v === 2 && owner[y + dy][x + dx] === -1) || doorCells.has(`${x + dx},${y + dy}`); });
        if (!nearDoor) grid[y][x] = 4;
      }
    }
  }
  // Mobiliario según el tema y escombros por el suelo (sólo dibujo; no estorban el paso en la escena)
  const PROPS = { crypt: ["sarcophagus", "sarcophagus", "statue", "bones"], temple: ["altar", "statue", "brazier", "pews", "fountain"], fortress: ["table", "crates", "barrels", "bed", "rack"],
    mine: ["crates", "barrels", "cart"], sewer: ["grate", "barrels"], tower: ["table", "books", "circle"], cave: ["bones", "boulder", "mushrooms"], lair: ["bones", "boulder", "nest"] };
  const inner = (r, x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([dx, dy]) => grid[y + dy]?.[x + dx] === 1 && owner[y + dy][x + dx] === r.id);
  const rubble = [];
  for (const r of rooms) {
    r.props = [];
    const spots = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (inner(r, x, y) && (Math.abs(x - r.cx) > 0 || Math.abs(y - r.cy) > 0)) spots.push([x, y]);
    const want = r.w * r.h >= 30 ? 2 : r.w * r.h >= 12 ? 1 : 0;
    const kinds = PROPS[themeKey] ?? ["crates"];
    for (let k = 0; k < want && spots.length; k++) {
      const [x, y] = spots.splice(Math.floor(rng() * spots.length), 1)[0];
      r.props.push([kinds[Math.floor(rng() * kinds.length)], x - r.x, y - r.y]);
    }
    if (rng() < 0.4) for (let k = 0; k < 2 + Math.floor(rng() * 3); k++) rubble.push([r.x + rng() * r.w, r.y + rng() * r.h]);
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (grid[y][x] === 2 && rng() < 0.05) rubble.push([x + rng(), y + rng()]);

  // Profundidad desde la entrada (escaleras incluidas)
  const adj = rooms.map(() => []);
  for (const [a, b] of [...edges, ...stairs]) { adj[a].push(b); adj[b].push(a); }
  const entry = rooms[L.entry ?? -1] ?? rooms.reduce((m, r) => (r.x < m.x ? r : m), rooms[0]);
  const depth = rooms.map(() => Infinity);
  depth[entry.id] = 0;
  const queue = [entry.id];
  while (queue.length) { const a = queue.shift(); for (const b of adj[a]) if (depth[b] === Infinity) { depth[b] = depth[a] + 1; queue.push(b); } }
  for (const r of rooms) if (depth[r.id] === Infinity) depth[r.id] = 1;
  const order = [...rooms].sort((p, q) => depth[p.id] - depth[q.id] || p.x - q.x);
  order.forEach((r, i) => { r.n = i + 1; r.depth = depth[r.id]; });

  // Papeles: el jefe (o la bajada al nivel siguiente) en la sala que manda la arquitectura o en la más honda
  const byDepth = [...order].reverse();
  const role = new Map([[entry.id, level > 1 ? "arrival" : "entrance"]]);
  const bossRoom = rooms[L.boss ?? -1] && L.boss !== entry.id ? rooms[L.boss] : byDepth.find(r => !role.has(r.id));
  if (bossRoom) role.set(bossRoom.id, last ? "boss" : "descent");
  const treasure = adj[bossRoom?.id ?? -1]?.map(i => rooms[i]).find(r => !role.has(r.id) && r.depth >= bossRoom.depth - 1) ?? byDepth.find(r => !role.has(r.id));
  if (treasure) role.set(treasure.id, "treasure");
  const leaves = order.filter(r => adj[r.id].length === 1 && !role.has(r.id));
  if (leaves.length && rooms.length > 5) {
    const s = leaves[Math.floor(rng() * leaves.length)];
    role.set(s.id, "secret");
    for (const d of doors.values()) if (d.edge.includes(s.id)) d.kind = "secret";
  }
  const mid = order.filter(r => !role.has(r.id) && r.depth > 0);
  if (mid.length) role.set(mid[Math.floor(mid.length / 2)].id, "puzzle");
  const guard = order.find(r => !role.has(r.id) && r.depth === 1); if (guard) role.set(guard.id, "guard");

  // Mobiliario que cuenta qué es la sala: cofre del tesoro, trono o nido del jefe, pedestal de la prueba
  const used = r => new Set(r.props.map(([, x, y]) => `${r.x + x},${r.y + y}`));
  const placeIn = (r, kind, prefer = null) => {
    const taken = used(r);
    const free = [];
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (inner(r, x, y) && !taken.has(`${x},${y}`) && (x !== r.cx || y !== r.cy)) free.push([x, y]);
    if (!free.length) return;
    const [x, y] = prefer && free.some(([a, b]) => a === prefer[0] && b === prefer[1]) ? prefer : free[Math.floor(rng() * free.length)];
    r.props.push([kind, x - r.x, y - r.y]);
  };
  const crafted = !ORGANIC.has(themeKey);
  for (const r of rooms) {
    const ro = role.get(r.id);
    if (ro === "treasure") placeIn(r, "chest");
    if (ro === "boss") placeIn(r, crafted ? "throne" : "nest", [r.cx, r.y + 1]);
    if (ro === "puzzle") placeIn(r, "pedestal");
    if (ro === "secret") placeIn(r, "chest");
    // Antorchas en mitad de las paredes (luz en la escena); más en fortalezas y templos
    const pTorch = { fortress: 0.85, temple: 0.8, tower: 0.6, crypt: 0.35, mine: 0.5, sewer: 0.2 }[themeKey] ?? 0;
    if (ro === "entrance" || rng() < pTorch) {
      const taken = used(r);
      const spots = [[r.cx, r.y, 0], [r.cx, r.y + r.h - 1, 2], [r.x, r.cy, 3], [r.x + r.w - 1, r.cy, 1]].slice(0, r.w >= 7 || r.h >= 7 ? 4 : 2);
      for (const [x, y, dir] of spots) {
        const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
        if (grid[y]?.[x] !== 1 || owner[y][x] !== r.id || isFloor(grid[y + dy]?.[x + dx] ?? 0) || taken.has(`${x},${y}`)) continue;
        if (DIR4.some(([a, b]) => grid[y + b]?.[x + a] === 2 || doorCells.has(`${x + a},${y + b}`))) continue;
        r.props.push(["torch", x - r.x, y - r.y, dir]);
      }
    }
  }

  // Agua, lava o hielo según el terreno (y siempre agua en las cloacas): charcas de borde irregular que crecen
  // casilla a casilla, sin tapar mobiliario ni la boca de los pasillos
  const liquid = L.channels ? "water" : LIQUID[terrain] ?? null;
  const puddle = (r, frac) => {
    const taken = used(r);
    const ok = (i, j) => grid[j]?.[i] === 1 && owner[j][i] === r.id && !taken.has(`${i},${j}`) && !DIR4.some(([a, b]) => grid[j + b]?.[i + a] === 2 || doorCells.has(`${i + a},${j + b}`));
    const pool = [];
    for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) if (ok(i, j)) pool.push([i, j]);
    if (pool.length < 2) return;
    const target = Math.max(2, Math.round(pool.length * frac));
    const blob = [pool[Math.floor(rng() * pool.length)]], inB = new Set([blob[0].join()]);
    for (let it = 0; it < target * 12 && blob.length < target; it++) {
      const [i, j] = blob[Math.floor(rng() * blob.length)], [a, b] = DIR4[Math.floor(rng() * 4)];
      if (!inB.has(`${i + a},${j + b}`) && ok(i + a, j + b)) { inB.add(`${i + a},${j + b}`); blob.push([i + a, j + b]); }
    }
    for (const [i, j] of blob) grid[j][i] = 3;
    r.liquid = true;
  };
  if (liquid && !L.channels) for (const r of rooms) {
    if (role.get(r.id) === "entrance" || role.get(r.id) === "arrival" || r.w < 4 || r.h < 3 || rng() > 0.35) continue;
    puddle(r, 0.2 + rng() * 0.3);
  }
  // Si el terreno pide agua y ninguna sala la ha recibido, la más grande se encharca
  if (liquid && !L.channels && !rooms.some(r => r.liquid)) {
    const big = rooms.filter(r => !["entrance", "arrival"].includes(role.get(r.id))).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (big) puddle(big, 0.5);
  }

  // Facciones: dos grupos se reparten la mazmorra desde dos salas lejanas entre sí
  const T = k => roll(`dungeon.${themeKey}.${k}`, rng);
  const occupant = () => { for (let i = 0; i < 8; i++) { const o = T("occupant"); if (!EMPTY.test(o)) return o; } return T("occupant"); };
  let factions = [];
  const candidates = order.filter(r => !role.has(r.id));
  if (rooms.length >= 6 && candidates.length >= 2) {
    const a = candidates[Math.floor(candidates.length / 3)];
    const da = bfs(adj, a.id, rooms.length);
    const b = candidates.filter(r => r.id !== a.id).sort((p, q) => da[q.id] - da[p.id])[0];
    const db = bfs(adj, b.id, rooms.length);
    let nameA = occupant(), nameB = occupant();
    for (let i = 0; i < 6 && nameB === nameA; i++) nameB = occupant();
    factions = [{ name: nameA, base: a.id, dist: da }, { name: nameB, base: b.id, dist: db }];
    factions.relation = roll("dungeon.relation", rng);
  }

  // Contenido de cada sala
  const maxDepth = Math.max(...rooms.map(r => r.depth));
  for (const r of rooms) {
    r.role = role.get(r.id) ?? "";
    r.type = r.role === "entrance" ? t("Dungeon.Entrance") : r.role === "arrival" ? t("Dungeon.Arrival") : r.fixed ? t(`Dungeon.Fixed.${r.fixed}`) : T("room");
    r.feature = T("feature");
    if (terrain && (r.role === "entrance" || rng() < 0.3)) r.terrainFeature = roll(`dungeon.terrain.${terrain}`, rng);
    r.occupant = r.role === "boss" ? T("boss") : ["entrance", "arrival", "secret"].includes(r.role) ? "" : T("occupant");
    if (["guard", "descent"].includes(r.role) && EMPTY.test(r.occupant)) r.occupant = occupant();
    // Las salas de cada ala son de la facción más cercana; las dos bases siempre lo son
    if (factions.length && !["boss", "entrance", "arrival", "secret"].includes(r.role)) {
      const [fa, fb] = factions;
      const near = fa.dist[r.id] <= fb.dist[r.id] ? 0 : 1;
      if (r.id === fa.base || r.id === fb.base || rng() < 0.55) { r.occupant = factions[near].name; r.faction = near + 1; }
    }
    if (!["puzzle", "entrance", "arrival"].includes(r.role) && rng() < 0.18) {
      r.trap = rng() < 0.5 ? roll("dungeon.trap", rng) : t("Dungeon.TrapCombo", { action: roll("dungeon.trap.action", rng), object: roll("dungeon.trap.object", rng), result: roll("dungeon.trap.result", rng) });
      const deep = (r.depth / Math.max(1, maxDepth) + (level - 1) * 0.35);
      r.trapLevel = deep > 0.7 && rng() < 0.6 ? "deadly" : deep > 0.3 || rng() < 0.3 ? "dangerous" : "setback";
    } else r.trap = "";
    r.junk = rng() < 0.35 ? roll("dungeon.junk", rng) : "";
    r.puzzle = r.role === "puzzle" ? roll("dungeon.puzzle", rng) : "";
    r.secret = r.role === "secret" ? roll("dungeon.secret", rng) : "";
    r.treasure = ["treasure", "boss"].includes(r.role) || rng() < 0.15 ? roll("dungeon.treasure", rng) : "";
    r.exits = adj[r.id].length;
  }
  for (const [a, b] of stairs) { rooms[a].stairsUp = rooms[b].n; rooms[b].stairsDown = rooms[a].n; }
  rooms.sort((p, q) => p.n - q.n);
  // Recorte: fuera la roca que sobra alrededor, con una casilla de margen (escenas más pequeñas, sin vacío)
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  // En la torre se conserva el ancho para que los rótulos de planta sigan en su sitio
  if (L.floors) { x0 = 1; x1 = W - 2; }
  const ox = Math.max(0, x0 - 1), oy = Math.max(0, y0 - 1);
  const NW = Math.min(W, x1 + 2) - ox, NH = Math.min(H, y1 + 2) - oy;
  const cropped = Array.from({ length: NH }, (_, j) => Array.from(grid[j + oy].slice(ox, ox + NW)));
  for (const r of rooms) { r.x -= ox; r.y -= oy; r.cx -= ox; r.cy -= oy; }
  for (const dr of doors.values()) { dr.x -= ox; dr.y -= oy; }
  // Cómo se dibuja cada casilla: 0 recta, 1 dentro de una sala redonda (se pinta el círculo), 2 cueva (contorno irregular)
  const round = new Set(rooms.filter(r => r.shape === "round").map(r => r.id));
  const soft = Array.from({ length: NH }, (_, j) => Array.from({ length: NW }, (_, i) => {
    const o = owner[j + oy][i + ox];
    return ORGANIC.has(themeKey) || layoutKind === "organic" ? 2 : round.has(o) ? 1 : 0;
  }));
  const rubbleOut = rubble.map(([x, y]) => [+(x - ox).toFixed(2), +(y - oy).toFixed(2)]);
  return {
    v: 2, size: sizeKey, theme: themeKey, layout: layoutKind, terrain, level, W: NW, H: NH, liquid, wall, floors: L.floors ?? 0, floorW: L.floorW ?? 0, floorX: 1 - ox,
    grid: cropped, soft, rubble: rubbleOut, doors: [...doors.values()].map(({ edge: e, ...d }) => d),
    stairs: stairs.map(([a, b]) => [rooms.find(r => r.id === a).n, rooms.find(r => r.id === b).n]),
    rooms: rooms.map(({ cx, cy, ...r }) => ({ ...r, cx, cy })),
    factions: factions.map(f => ({ name: f.name, base: rooms.find(r => r.id === f.base).n })), relation: factions.relation ?? "",
    builder: roll("dungeon.builder", rng), motive: roll("dungeon.motive", rng), fate: roll("dungeon.fate", rng),
    sound: roll("dungeon.sound", rng), smell: roll("dungeon.smell", rng), light: roll("dungeon.light", rng),
    wandering: Array.from({ length: 6 }, () => T("occupant")).map(o => (EMPTY.test(o) ? t("Dungeon.NothingComes") : o))
  };
}

/** Casillas que ocupa una sala según su forma (rectángulo, redonda, cruz o L). */
function roomCells(r) {
  const out = [];
  const ccx = r.x + r.w / 2, ccy = r.y + r.h / 2, R = Math.min(r.w, r.h) / 2 + 0.15;
  const a = Math.max(1, Math.floor(r.w / 3)), b = Math.max(1, Math.floor(r.h / 3));
  const nw = Math.floor(r.w * 0.45), nh = Math.floor(r.h * 0.45);
  for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) {
    const lx = i - r.x, ly = j - r.y;
    if (r.shape === "round" && (i + 0.5 - ccx) ** 2 + (j + 0.5 - ccy) ** 2 > R * R) continue;
    if (r.shape === "cross" && (lx < a || lx >= r.w - a) && (ly < b || ly >= r.h - b)) continue;
    if (r.shape === "L") {
      const right = r.notch % 2 === 1, bottom = r.notch >= 2;
      if ((right ? lx >= r.w - nw : lx < nw) && (bottom ? ly >= r.h - nh : ly < nh)) continue;
    }
    out.push([i, j]);
  }
  return out;
}

function bfs(adj, from, n) {
  const d = Array(n).fill(Infinity); d[from] = 0;
  const q = [from];
  while (q.length) { const a = q.shift(); for (const b of adj[a]) if (d[b] === Infinity) { d[b] = d[a] + 1; q.push(b); } }
  return d.map(x => (x === Infinity ? 99 : x));
}

/** Cuevas: esquinas mordidas y salientes para que no parezcan habitaciones. */
function erode(rooms, grid, owner, W, H, rng) {
  const freeAround = (x, y) => [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([dx, dy]) => { const o = owner[y + dy]?.[x + dx]; return o === undefined || o === -1 || o === owner[y]?.[x]; });
  for (const r of rooms) {
    for (const [x, y] of [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]]) if (rng() < 0.6 && (x !== r.cx || y !== r.cy)) { grid[y][x] = 0; owner[y][x] = -1; }
    for (let k = 0; k < r.w + r.h; k++) {
      const side = Math.floor(rng() * 4);
      const x = side < 2 ? r.x + Math.floor(rng() * r.w) : side === 2 ? r.x - 1 : r.x + r.w;
      const y = side === 0 ? r.y - 1 : side === 1 ? r.y + r.h : r.y + Math.floor(rng() * r.h);
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || grid[y][x]) continue;
      const [ix, iy] = side === 0 ? [x, r.y] : side === 1 ? [x, r.y + r.h - 1] : side === 2 ? [r.x, y] : [r.x + r.w - 1, y];
      if (!grid[iy][ix]) continue;
      owner[y][x] = r.id;
      if (freeAround(x, y)) grid[y][x] = 1; else owner[y][x] = -1;
    }
  }
}

/** Todos los niveles de una mazmorra, empezando por el primero. */
export const allLevels = d => [d, ...(d.levels ?? [])];

/* ---------------- Plano SVG ---------------- */

let svgSeq = 0;
const INK = "#161412", PAPER = "#fbfaf6", SHADE = "#cbc7be", GRIDC = "#c4bfb3";
const LIQUID_FILL = { water: "#c3cfd5", lava: "#e3c0aa", ice: "#eef3f5" };
/** Azar fijo por casilla: el mismo plano se dibuja siempre igual. */
const hsh = (x, y, k = 0) => { let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(k, 1442695041)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; };

/** Segmentos de muro entre suelo y roca, unidos cuando siguen en línea. */
export function wallSegments(d) {
  // Las columnas no cuentan aquí: van como obstáculos pequeños en obstacleSegments
  const floor = (x, y) => { const v = d.grid[y]?.[x] ?? 0; return isFloor(v) || v === 4; };
  const segs = [];
  for (let y = 0; y <= d.H; y++) {
    let start = null;
    for (let x = 0; x <= d.W; x++) {
      const edge = x < d.W && floor(x, y) !== floor(x, y - 1);
      if (edge && start === null) start = x;
      if (!edge && start !== null) { segs.push([start, y, x, y]); start = null; }
    }
  }
  for (let x = 0; x <= d.W; x++) {
    let start = null;
    for (let y = 0; y <= d.H; y++) {
      const edge = y < d.H && floor(x, y) !== floor(x - 1, y);
      if (edge && start === null) start = y;
      if (!edge && start !== null) { segs.push([x, start, x, y]); start = null; }
    }
  }
  return segs;
}

/** Obstáculos que tapan la vista en la escena: columnas, estatuas, rocas y fuentes (un cuadrado pequeño cada uno). */
export function obstacleSegments(d) {
  const out = [];
  const sq = (x, y, a, b) => out.push([x + a, y + a, x + b, y + a], [x + b, y + a, x + b, y + b], [x + b, y + b, x + a, y + b], [x + a, y + b, x + a, y + a]);
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.grid[y][x] === 4) sq(x, y, 0.18, 0.82);
  for (const r of d.rooms) for (const [k, x, y] of r.props ?? []) if (["statue", "boulder", "fountain"].includes(k)) sq(r.x + x, r.y + y, 0.2, 0.8);
  return out;
}

/** Fuentes de luz del plano, en casillas: antorchas, braseros, círculos, hongos y lava. */
export function lightSources(d) {
  const out = [];
  for (const r of d.rooms) for (const [k, x, y, dir] of r.props ?? []) {
    const cx = r.x + x + 0.5, cy = r.y + y + 0.5;
    if (k === "torch") { const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir ?? 0]; out.push({ kind: "torch", x: cx + dx * 0.3, y: cy + dy * 0.3 }); }
    else if (["brazier", "circle", "mushrooms"].includes(k)) out.push({ kind: k, x: cx, y: cy });
  }
  if (d.liquid === "lava") for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.grid[y][x] === 3 && x % 3 === 1 && y % 3 === 1) out.push({ kind: "lava", x: x + 0.5, y: y + 0.5 });
  return out;
}

/** Cómo luce cada fuente en Foundry: luz viva y tenue en casillas, color y animación. */
const LIGHT_LOOK = {
  torch: { bright: 1, dim: 3.5, color: "#ff9d4a", animation: "torch" }, brazier: { bright: 2, dim: 4.5, color: "#ff8a3a", animation: "torch" },
  circle: { bright: 0.5, dim: 2.5, color: "#9a6bff", animation: "pulse" }, mushrooms: { bright: 0.3, dim: 2, color: "#7fd18a", animation: "pulse" },
  lava: { bright: 1, dim: 3, color: "#ff5a1f", animation: "fog" }
};

/**
 * Contorno de las cuevas por «marching squares» entre centros de casilla, con el corte movido al azar:
 * piezas (para pintar el suelo) y segmentos de muro (para la escena de Foundry), en casillas.
 */
export function caveOutline(d) {
  const pieces = [], segs = [];
  const solid = (x, y) => { const v = d.grid[y]?.[x] ?? 0; return isFloor(v) || v === 4; };
  const isCave = (x, y) => solid(x, y) && (d.soft?.[y]?.[x] ?? 0) === 2;
  if (!d.soft?.some(row => row.includes(2))) return { pieces, segs };
  const val = (x, y) => (isCave(x, y) ? 1 - hsh(x, y, 21) * 0.42 : hsh(x, y, 22) * 0.42);
  for (let y = -1; y < d.H; y++) for (let x = -1; x < d.W; x++) {
    const P = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
    const V = P.map(([a, b]) => val(a, b));
    if (V.every(v => v < 0.5)) continue;
    const pts = [], cuts = [];
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = P[k], [bx, by] = P[(k + 1) % 4], va = V[k], vb = V[(k + 1) % 4];
      if (va >= 0.5) pts.push([ax + 0.5, ay + 0.5]);
      if ((va >= 0.5) !== (vb >= 0.5)) { const tt = (0.5 - va) / (vb - va); const q = [ax + 0.5 + (bx - ax) * tt, ay + 0.5 + (by - ay) * tt]; pts.push(q); cuts.push(q); }
    }
    pieces.push(pts);
    // Dos cortes: un tramo de muro; cuatro (silla de montar): dos tramos
    for (let k = 0; k + 1 < cuts.length; k += 2) segs.push([...cuts[k], ...cuts[k + 1]]);
  }
  return { pieces, segs };
}

/** Mobiliario a tinta en la casilla (x, y), con c = tamaño de casilla. */
function propSVG(kind, x, y, c, salt, dir = 0) {
  const X = v => (x + v) * c, Y = v => (y + v) * c, sw = c * 0.06, st = `fill="${PAPER}" stroke="${INK}" stroke-width="${sw.toFixed(2)}"`;
  const rot = hsh(x, y, salt) < 0.5;
  const R = (a, b, w, h, extra = "") => rot ? `<rect x="${X(b)}" y="${Y(a)}" width="${h * c}" height="${w * c}" ${st}${extra}/>` : `<rect x="${X(a)}" y="${Y(b)}" width="${w * c}" height="${h * c}" ${st}${extra}/>`;
  const C = (a, b, r) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${r * c}" ${st}/>`;
  const L = (a, b, e, f) => `<line x1="${X(a)}" y1="${Y(b)}" x2="${X(e)}" y2="${Y(f)}" stroke="${INK}" stroke-width="${sw.toFixed(2)}"/>`;
  switch (kind) {
    case "sarcophagus": return R(0.22, 0.06, 0.56, 0.88) + R(0.32, 0.18, 0.36, 0.64);
    case "altar": return R(0.1, 0.28, 0.8, 0.44) + C(0.5, 0.5, 0.1);
    case "statue": return C(0.5, 0.5, 0.32) + C(0.5, 0.5, 0.14);
    case "brazier": return C(0.5, 0.5, 0.22) + [0, 1, 2, 3, 4, 5, 6, 7].map(k => { const a = k * Math.PI / 4; return L(0.5 + Math.cos(a) * 0.28, 0.5 + Math.sin(a) * 0.28, 0.5 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.4); }).join("");
    case "bones": return L(0.25, 0.3, 0.75, 0.7) + L(0.3, 0.72, 0.72, 0.28) + C(0.25, 0.3, 0.06) + C(0.75, 0.7, 0.06) + C(0.6, 0.45, 0.1);
    case "table": return R(0.15, 0.25, 0.7, 0.5) + R(0.02, 0.4, 0.1, 0.2) + R(0.88, 0.4, 0.1, 0.2);
    case "crates": return R(0.08, 0.08, 0.44, 0.44, "") + L(0.08, 0.08, 0.52, 0.52) + R(0.5, 0.48, 0.42, 0.42) + L(0.5, 0.48, 0.92, 0.9);
    case "barrels": return C(0.32, 0.36, 0.22) + C(0.32, 0.36, 0.1) + C(0.68, 0.66, 0.22) + C(0.68, 0.66, 0.1);
    case "bed": return R(0.2, 0.05, 0.6, 0.9) + R(0.27, 0.1, 0.46, 0.18);
    case "cart": return R(0.2, 0.2, 0.6, 0.6) + C(0.2, 0.5, 0.1) + C(0.8, 0.5, 0.1);
    case "grate": return R(0.15, 0.15, 0.7, 0.7) + [0.32, 0.5, 0.68].map(v => L(v, 0.15, v, 0.85) + L(0.15, v, 0.85, v)).join("");
    case "books": return R(0.05, 0.3, 0.9, 0.4) + [0.2, 0.35, 0.5, 0.65, 0.8].map(v => L(v, 0.3, v, 0.7)).join("");
    case "circle": return C(0.5, 0.5, 0.46) + C(0.5, 0.5, 0.36);
    case "nest": return C(0.5, 0.5, 0.38) + C(0.5, 0.5, 0.22) + L(0.2, 0.5, 0.8, 0.5);
    case "chest": return R(0.18, 0.28, 0.64, 0.44) + L(0.18, 0.42, 0.82, 0.42) + `<rect x="${X(0.45)}" y="${Y(0.4)}" width="${c * 0.1}" height="${c * 0.12}" fill="${INK}"/>`;
    case "throne": return R(0.15, 0.08, 0.7, 0.22) + R(0.22, 0.3, 0.56, 0.5) + R(0.12, 0.3, 0.12, 0.45) + R(0.76, 0.3, 0.12, 0.45);
    case "pedestal": return R(0.2, 0.2, 0.6, 0.6) + C(0.5, 0.5, 0.17);
    case "rack": return R(0.05, 0.55, 0.9, 0.18) + [0.2, 0.4, 0.6, 0.8].map(v => L(v, 0.55, v + 0.08, 0.12)).join("");
    case "pews": return R(0.06, 0.16, 0.88, 0.22) + R(0.06, 0.6, 0.88, 0.22);
    case "fountain": return C(0.5, 0.5, 0.44) + `<circle cx="${X(0.5)}" cy="${Y(0.5)}" r="${c * 0.32}" fill="#c3cfd5" stroke="${INK}" stroke-width="${sw.toFixed(2)}"/>` + C(0.5, 0.5, 0.09);
    case "mushrooms": return C(0.3, 0.35, 0.12) + C(0.62, 0.3, 0.09) + C(0.55, 0.66, 0.14) + C(0.25, 0.7, 0.06);
    case "torch": {
      // En la pared: punto negro con rayos hacia la sala
      const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir], tx = 0.5 + dx * 0.36, ty = 0.5 + dy * 0.36;
      return `<circle cx="${X(tx)}" cy="${Y(ty)}" r="${c * 0.1}" fill="${INK}"/>` + [-0.6, 0, 0.6].map(a => { const ang = Math.atan2(-dy, -dx) + a; return L(tx + Math.cos(ang) * 0.16, ty + Math.sin(ang) * 0.16, tx + Math.cos(ang) * 0.3, ty + Math.sin(ang) * 0.3); }).join("");
    }
    case "boulder": { const pts = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * Math.PI * 2, rr = 0.3 + hsh(x, y, salt + k) * 0.14; return `${X(0.5 + Math.cos(a) * rr).toFixed(1)},${Y(0.5 + Math.sin(a) * rr).toFixed(1)}`; }).join(" "); return `<polygon points="${pts}" ${st}/>`; }
    default: return "";
  }
}

/**
 * Plano a tinta en blanco y negro: roca rayada a haces junto a los muros con un halo gris, muros negros gruesos
 * (el contorno de la unión de salas, pasillos, salas redondas y cuevas), cuadrícula sólo en el suelo, agua,
 * columnas, mobiliario, escombros, escaleras, puertas y salas numeradas.
 */
export function dungeonSVG(d, { cell = 20, numbers = true, secrets = true } = {}) {
  if (d.v !== 2) return "";
  const c = cell, W = d.W * c, H = d.H * c, n1 = v => +v.toFixed(1);
  const solid = (x, y) => { const v = d.grid[y]?.[x] ?? 0; return isFloor(v) || v === 4; };
  const soft = (x, y) => d.soft?.[y]?.[x] ?? 0;
  // Formas del suelo: tiras de casillas rectas, círculos de las salas redondas y burbujas de cueva
  let runs = "";
  for (let y = 0; y < d.H; y++) {
    let run = null;
    for (let x = 0; x <= d.W; x++) {
      const on = x < d.W && solid(x, y) && soft(x, y) === 0;
      if (on && run === null) run = x;
      if (!on && run !== null) { runs += `M${run * c},${y * c}h${(x - run) * c}v${c}h${-(x - run) * c}z`; run = null; }
    }
  }
  let blobs = "";
  for (const r of d.rooms) if (r.shape === "round") blobs += `<circle cx="${n1((r.x + r.w / 2) * c)}" cy="${n1((r.y + r.h / 2) * c)}" r="${n1((Math.min(r.w, r.h) / 2 + 0.1) * c)}"/>`;
  // Casillas de sala redonda que el círculo no cubre (las del borde) se quedan como cuadrados pequeños
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
    if (!solid(x, y)) continue;
    if (soft(x, y) === 1) blobs += `<rect x="${x * c + c * 0.12}" y="${y * c + c * 0.12}" width="${c * 0.76}" height="${c * 0.76}"/>`;
  }
  // Cuevas: contorno quebrado (el mismo que usa la escena para los muros)
  const cave = caveOutline(d).pieces.map(pts => `M${pts.map(([a, b]) => `${n1(a * c)},${n1(b * c)}`).join("L")}z`).join("");
  const shapes = `<path d="${runs}${cave}"/>${blobs}`;
  // Textura de la roca según el estilo de muro, sólo cerca del suelo:
  // piedra y roca natural, haces de tres trazos; tierra, punteado; hielo, grietas rectas que se ramifican
  const style = WALL_STYLES.includes(d.wall) ? d.wall : d.soft?.some(row => row.includes(2)) ? "natural" : "stone";
  const pebble = (x, y, rr, seed) => `<polygon points="${Array.from({ length: 6 }, (_, k) => { const a = k / 6 * Math.PI * 2 + seed * 6, q = rr * (0.7 + hsh(k, Math.round(seed * 1e4), 5) * 0.5); return `${n1((x + Math.cos(a) * q) * c)},${n1((y + Math.sin(a) * q) * c)}`; }).join(" ")}"/>`;
  let hatch = "", dots = "", pebbles = "";
  const step = style === "earth" ? 0.13 : style === "ice" ? 0.4 : 0.24, reach = style === "ice" ? 0.75 : 0.55;
  for (let v = 0; v < d.H; v += step) for (let u = 0; u < d.W; u += step) {
    const h = k => hsh(Math.round(u * 100), Math.round(v * 100), k);
    const px = u + (h(7) - 0.5) * step * 0.5, py = v + (h(8) - 0.5) * step * 0.5;
    const cx0 = Math.floor(px), cy0 = Math.floor(py);
    if (solid(cx0, cy0)) continue;
    let dist = 9;
    for (let y = cy0 - 2; y <= cy0 + 2; y++) for (let x = cx0 - 2; x <= cx0 + 2; x++) if (solid(x, y)) dist = Math.min(dist, Math.hypot(Math.max(x - px, 0, px - x - 1), Math.max(y - py, 0, py - y - 1)));
    if (dist > reach + h(9) * 0.6) continue;
    if (style === "earth") {
      const rr = c * (0.015 + h(10) * 0.035) * Math.max(0.3, 1.2 - dist * 0.6);
      dots += `M${n1(px * c - rr)},${n1(py * c)}a${n1(rr)},${n1(rr)} 0 1,0 ${n1(rr * 2)},0a${n1(rr)},${n1(rr)} 0 1,0 ${n1(-rr * 2)},0`;
      if (h(12) < 0.025) pebbles += pebble(px, py, 0.06 + h(13) * 0.06, h(14));
      continue;
    }
    if (style === "ice") {
      // Grietas en ángulos de 60º, a veces con una rama
      const a = Math.floor(h(10) * 6) * Math.PI / 3 + (h(11) - 0.5) * 0.3, Ll = 0.18 + h(12) * 0.22;
      const ex = px + Math.cos(a) * Ll, ey = py + Math.sin(a) * Ll;
      hatch += `M${n1(px * c)},${n1(py * c)}L${n1(ex * c)},${n1(ey * c)}`;
      if (h(13) < 0.45) { const b = a + (h(14) < 0.5 ? 1 : -1) * Math.PI / 3; hatch += `M${n1(ex * c)},${n1(ey * c)}l${n1(Math.cos(b) * Ll * 0.6 * c)},${n1(Math.sin(b) * Ll * 0.6 * c)}`; }
      continue;
    }
    const a = h(10) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), Ll = 0.14 * (0.85 + h(11) * 0.3);
    for (const k of [-1, 0, 1]) {
      const ox = -sa * k * 0.075, oy = ca * k * 0.075;
      hatch += `M${n1((px + ox - ca * Ll) * c)},${n1((py + oy - sa * Ll) * c)}l${n1(ca * Ll * 2 * c)},${n1(sa * Ll * 2 * c)}`;
    }
    if (style === "natural" && h(12) < 0.04) pebbles += pebble(px, py, 0.05 + h(13) * 0.07, h(14));
  }
  // Piedra labrada: una hilera de sillares por fuera de cada muro recto y un anillo de dovelas en las salas redondas
  let blocks = "";
  if (style === "stone") {
    const rock = (x, y) => !solid(x, y);
    const B = (x, y, w, hh) => { blocks += `M${n1(x * c)},${n1(y * c)}h${n1(w * c)}v${n1(hh * c)}h${n1(-w * c)}z`; };
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
      if (!solid(x, y) || soft(x, y) !== 0) continue;
      const dep = 0.3 + hsh(x, y, 31) * 0.08, cut0 = 0.35 + hsh(x, y, 32) * 0.3;
      if (rock(x, y - 1)) { B(x, y - dep, cut0, dep); B(x + cut0, y - dep, 1 - cut0, dep); }
      if (rock(x, y + 1)) { B(x, y + 1, 1 - cut0, dep); B(x + 1 - cut0, y + 1, cut0, dep); }
      if (rock(x - 1, y)) { B(x - dep, y, dep, cut0); B(x - dep, y + cut0, dep, 1 - cut0); }
      if (rock(x + 1, y)) { B(x + 1, y, dep, 1 - cut0); B(x + 1, y + 1 - cut0, dep, cut0); }
      // Esquinas salientes: el sillar de la esquina
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (rock(x + sx, y) && rock(x, y + sy) && rock(x + sx, y + sy)) B(sx < 0 ? x - 0.34 : x + 1, sy < 0 ? y - 0.34 : y + 1, 0.34, 0.34);
    }
    for (const r of d.rooms) if (r.shape === "round") {
      const ox = r.x + r.w / 2, oy = r.y + r.h / 2, R0 = Math.min(r.w, r.h) / 2 + 0.1, R1 = R0 + 0.36, N = Math.max(12, Math.round(Math.PI * 2 * R0 / 0.55));
      const P = (rr, a) => `${n1((ox + Math.cos(a) * rr) * c)},${n1((oy + Math.sin(a) * rr) * c)}`;
      for (let k = 0; k < N; k++) { const a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; blocks += `M${P(R0, a0)}L${P(R1, a0)}L${P(R1, a1)}L${P(R0, a1)}z`; }
    }
  }
  const HALO = { stone: SHADE, natural: SHADE, earth: "#dcd6c8", ice: "#dfe5e8" }[style];
  // Agua, lava o hielo: charcas de orilla blanda (círculos unidos); en las cloacas, canales rectos
  const flat = d.theme === "sewer";
  let liqShapes = "";
  for (let y = 0; y < d.H; y++) {
    let run = null;
    for (let x = 0; x <= d.W; x++) {
      const on = x < d.W && d.grid[y][x] === 3;
      if (on && !flat) liqShapes += `<circle cx="${n1((x + 0.5 + (hsh(x, y, 41) - 0.5) * 0.2) * c)}" cy="${n1((y + 0.5 + (hsh(x, y, 42) - 0.5) * 0.2) * c)}" r="${n1((0.6 + hsh(x, y, 43) * 0.14) * c)}"/>`;
      if (!flat) continue;
      if (on && run === null) run = x;
      if (!on && run !== null) { liqShapes += `<rect x="${run * c}" y="${y * c}" width="${(x - run) * c}" height="${c}"/>`; run = null; }
    }
  }
  // Columnas: redondas en templos y torres, cuadradas en el resto
  const roundCols = ["temple", "tower"].includes(d.theme);
  let cols = "";
  for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) if (d.grid[y][x] === 4) {
    cols += roundCols ? `<circle cx="${(x + 0.5) * c}" cy="${(y + 0.5) * c}" r="${c * 0.32}"/>` : `<rect x="${x * c + c * 0.18}" y="${y * c + c * 0.18}" width="${c * 0.64}" height="${c * 0.64}"/>`;
  }
  // Mobiliario y escombros
  const props = d.rooms.flatMap(r => (r.props ?? []).map(([k, x, y], i) => propSVG(k, r.x + x, r.y + y, c, r.n * 7 + i, r.props[i][3] ?? 0))).join("");
  const rubble = (d.rubble ?? []).map(([x, y], i) => {
    const pts = Array.from({ length: 5 }, (_, k) => { const a = k / 5 * Math.PI * 2 + hsh(i, k, 3), rr = (0.05 + hsh(i, k, 4) * 0.06); return `${n1((x + Math.cos(a) * rr) * c)},${n1((y + Math.sin(a) * rr) * c)}`; }).join(" ");
    return `<polygon points="${pts}"/>`;
  }).join("");
  // Puertas en el hueco del muro de la sala, con jambas de piedra a los lados (en roca viva, sin jambas)
  const doorMark = dr => {
    // En roca viva el muro es quebrado: la puerta se queda en mitad de la casilla, como en la escena
    const rough = (d.soft?.[dr.y]?.[dr.x] ?? 0) === 2;
    const span = dr.span ?? 1, side = rough ? 0 : dr.side ?? 0, k = ((dr.vertical ? dr.x : dr.y) + 0.5 + side * 0.5) * c;
    const a0 = (dr.vertical ? dr.y : dr.x) * c, a1 = a0 + span * c, am = (a0 + a1) / 2;
    const P = (a, o) => (dr.vertical ? [k + o, a] : [a, k + o]);
    const box = (b0, b1, th, attrs) => { const [x0, y0] = P(b0, -th / 2), [x1, y1] = P(b1, th / 2); return `<rect x="${n1(Math.min(x0, x1))}" y="${n1(Math.min(y0, y1))}" width="${n1(Math.abs(x1 - x0))}" height="${n1(Math.abs(y1 - y0))}" ${attrs}/>`; };
    const line = (b0, o0, b1, o1, w) => { const [x0, y0] = P(b0, o0), [x1, y1] = P(b1, o1); return `<line x1="${n1(x0)}" y1="${n1(y0)}" x2="${n1(x1)}" y2="${n1(y1)}" stroke="${INK}" stroke-width="${n1(w)}"/>`; };
    const jambs = rough ? "" : box(a0 - c * 0.1, a0 + c * 0.12, c * 0.44, `fill="${INK}"`) + box(a1 - c * 0.12, a1 + c * 0.1, c * 0.44, `fill="${INK}"`);
    if (dr.kind === "arch") return jambs;
    if (dr.kind === "secret") {
      // En la escena se ve como muro; en el plano del director, muro con una S del lado del pasillo
      const wall = box(a0, a1, c * 0.24, `fill="${INK}"`);
      if (rough) { const [tx, ty] = P(am, 0); return !secrets ? "" : `<text x="${n1(tx)}" y="${n1(ty + c * 0.2)}" font-size="${n1(c * 0.55)}" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Signika, sans-serif">S</text>`; }
      if (!secrets) return wall;
      const [tx, ty] = P(am, -side * c * 0.5);
      return wall + `<text x="${n1(tx)}" y="${n1(ty + c * 0.2)}" font-size="${n1(c * 0.55)}" font-weight="700" text-anchor="middle" fill="${INK}" font-family="Signika, sans-serif">S</text>`;
    }
    const th = c * 0.26;
    let out = jambs + box(a0 + c * 0.12, a1 - c * 0.12, th, `fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.07)}"`);
    if (span > 1) out += line(am, -th / 2, am, th / 2, c * 0.07);
    if (dr.kind === "locked") out += box(am - c * 0.08, am + c * 0.08, c * 0.16, `fill="${INK}"`);
    if (dr.kind === "trapped") out += line(am - c * 0.16, -th / 2, am + c * 0.16, th / 2, c * 0.06) + line(am - c * 0.16, th / 2, am + c * 0.16, -th / 2, c * 0.06);
    return out;
  };
  // Escaleras: peldaños que se estrechan, en la esquina de la sala
  const stairRooms = d.rooms.filter(r => ["boss", "descent", "arrival"].includes(r.role) || r.stairsUp || r.stairsDown);
  const stairs = stairRooms.map(r => {
    let sx = r.x + r.w - 1, sy = r.y + r.h - 1;
    for (let k = 0; k < r.w * r.h && !isFloor(d.grid[sy]?.[sx] ?? 0); k++) { sx = r.x + (k % r.w); sy = r.y + Math.floor(k / r.w); }
    const x = sx * c, y = sy * c;
    return `<rect x="${x + c * 0.08}" y="${y + c * 0.08}" width="${c * 0.84}" height="${c * 0.84}" fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.06)}"/>` + Array.from({ length: 5 }, (_, i) => `<line x1="${n1(x + c * (0.12 + i * 0.04))}" y1="${n1(y + c * (0.22 + i * 0.14))}" x2="${n1(x + c * (0.88 - i * 0.04))}" y2="${n1(y + c * (0.22 + i * 0.14))}" stroke="${INK}" stroke-width="${n1(c * 0.05)}"/>`).join("");
  }).join("");
  const floorsLbl = d.floors ? Array.from({ length: d.floors }, (_, f) => `<text x="${((d.floorX ?? 1) + f * d.floorW + d.floorW / 2) * c}" y="${c * 0.8}" font-size="${c * 0.6}" text-anchor="middle" fill="${INK}" font-family="Signika, sans-serif" font-weight="700">${escapeHTML(t("Dungeon.FloorN", { n: f + 1 }))}</text>`).join("") : "";
  const nums = numbers ? d.rooms.map(r => {
    const x = (r.x + r.w / 2) * c, y = (r.y + r.h / 2) * c, rr = c * 0.5;
    const ring = r.role === "boss" ? "#8e2a1e" : r.faction === 1 ? "#24476b" : r.faction === 2 ? "#5e2f5e" : INK;
    return `<circle cx="${x}" cy="${y}" r="${rr}" fill="${PAPER}" stroke="${ring}" stroke-width="${n1(c * 0.09)}"/><text x="${x}" y="${n1(y + rr * 0.38)}" font-size="${n1(rr * 1.05)}" font-weight="700" text-anchor="middle" fill="${ring}" font-family="Signika, sans-serif">${r.n}</text>`;
  }).join("") : "";
  // Id propio por dibujo: varios planos en la misma página (niveles, historial) no deben compartir máscaras
  const id = `afdg${++svgSeq}x${Math.floor(hsh(d.W, d.H, d.rooms.length) * 1e4)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="af-dungeon-map" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeHTML(t("Dungeon.Map"))}">
<defs><clipPath id="${id}-f">${shapes}</clipPath>
${liqShapes ? `<filter id="${id}-goo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${n1(c * (flat ? 0.02 : 0.3))}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${flat ? "1 0" : "16 -7"}"/></filter>
<filter id="${id}-gooo" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${n1(c * (flat ? 0.02 : 0.3))}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 ${flat ? "1 0" : "16 -7"}"/><feMorphology operator="dilate" radius="${n1(c * 0.06)}"/></filter>
<mask id="${id}-l" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g fill="#fff" filter="url(#${id}-goo)">${liqShapes}</g></mask>
<mask id="${id}-lo" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g fill="#fff" filter="url(#${id}-gooo)">${liqShapes}</g></mask>` : ""}
<pattern id="${id}-g" width="${c}" height="${c}" patternUnits="userSpaceOnUse"><path d="M${c},0H0V${c}" fill="none" stroke="${GRIDC}" stroke-width="${n1(c * 0.035)}"/></pattern>
<pattern id="${id}-water" width="${c}" height="${c / 2}" patternUnits="userSpaceOnUse"><path d="M0,${c / 4}q${c / 4},${-c / 6} ${c / 2},0t${c / 2},0" fill="none" stroke="rgba(22,20,18,.35)" stroke-width="${n1(c * 0.045)}"/></pattern>
<pattern id="${id}-lava" width="${c * 0.7}" height="${c * 0.7}" patternUnits="userSpaceOnUse"><circle cx="${n1(c * 0.2)}" cy="${n1(c * 0.25)}" r="${n1(c * 0.08)}" fill="none" stroke="rgba(22,20,18,.45)" stroke-width="${n1(c * 0.04)}"/><circle cx="${n1(c * 0.52)}" cy="${n1(c * 0.55)}" r="${n1(c * 0.05)}" fill="rgba(22,20,18,.4)"/></pattern>
<pattern id="${id}-ice" width="${c}" height="${c}" patternUnits="userSpaceOnUse"><path d="M${n1(c * 0.1)},${n1(c * 0.8)}L${n1(c * 0.45)},${n1(c * 0.35)}L${n1(c * 0.9)},${n1(c * 0.25)}M${n1(c * 0.45)},${n1(c * 0.35)}L${n1(c * 0.55)},${n1(c * 0.05)}" fill="none" stroke="rgba(22,20,18,.3)" stroke-width="${n1(c * 0.035)}"/></pattern></defs>
<rect width="${W}" height="${H}" fill="${PAPER}"/>
<path d="${hatch}" stroke="${INK}" stroke-width="${n1(c * (style === "ice" ? 0.04 : 0.05))}" stroke-linecap="round" fill="none"/>
${dots ? `<path d="${dots}" fill="${INK}"/>` : ""}${pebbles ? `<g fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.04)}">${pebbles}</g>` : ""}
<g fill="${HALO}" stroke="${HALO}" stroke-width="${n1(c * 0.7)}" stroke-linejoin="round">${shapes}</g>
${blocks ? `<path d="${blocks}" fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.045)}"/>` : ""}
<g fill="${INK}" stroke="${INK}" stroke-width="${n1(c * (style === "earth" ? 0.2 : 0.24))}" stroke-linejoin="round">${shapes}</g>
<g fill="${PAPER}">${shapes}</g>
${liqShapes ? `<g clip-path="url(#${id}-f)"><rect width="${W}" height="${H}" fill="${INK}" mask="url(#${id}-lo)"/><rect width="${W}" height="${H}" fill="${LIQUID_FILL[d.liquid] ?? LIQUID_FILL.water}" mask="url(#${id}-l)"/><rect width="${W}" height="${H}" fill="url(#${id}-${LIQUID_FILL[d.liquid] ? d.liquid : "water"})" mask="url(#${id}-l)"/></g>` : ""}
<rect width="${W}" height="${H}" fill="url(#${id}-g)" clip-path="url(#${id}-f)"/>
<g fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.1)}">${cols}</g>
<g fill="${PAPER}" stroke="${INK}" stroke-width="${n1(c * 0.035)}">${rubble}</g>
${props}${d.doors.map(doorMark).join("")}${stairs}${floorsLbl}${nums}</svg>`;
}

/* ---------------- Texto ---------------- */

/** Descripción de una sala en frases cortas. */
export function roomLines(r, d = null) {
  const out = [];
  if (r.role) out.push([t(`Dungeon.Role.${r.role}`), ""]);
  if (r.floor) out.push([t("Dungeon.FloorN", { n: r.floor }), ""]);
  if (r.feature) out.push([t("Dungeon.Feature"), cap(r.feature)]);
  if (r.terrainFeature) out.push([t("Dungeon.TerrainFeature"), cap(r.terrainFeature)]);
  if (r.liquid && d?.liquid) out.push([t(`Dungeon.Liquid.${d.liquid}`), ""]);
  if (r.occupant && !EMPTY.test(r.occupant)) out.push([t("Dungeon.Occupant"), cap(r.occupant) + (r.faction && d?.factions?.length ? ` (${t("Dungeon.FactionN", { n: r.faction })})` : "")]);
  if (r.trap) out.push([t("Dungeon.Trap"), `${cap(r.trap)} (${t(`Dungeon.TrapLevel.${r.trapLevel ?? "dangerous"}`)})`]);
  if (r.puzzle) out.push([t("Dungeon.Puzzle"), cap(r.puzzle)]);
  if (r.secret) out.push([t("Dungeon.Secret"), cap(r.secret)]);
  if (r.treasure) out.push([t("Dungeon.Treasure"), cap(r.treasure)]);
  if (r.junk) out.push([t("Dungeon.Junk"), cap(r.junk)]);
  if (r.stairsUp) out.push([t("Dungeon.StairsTo", { n: r.stairsUp }), ""]);
  if (r.stairsDown) out.push([t("Dungeon.StairsFrom", { n: r.stairsDown }), ""]);
  out.push([t("Dungeon.Exits"), String(r.exits)]);
  return out;
}
const roomHTML = (r, d) => `<ul>${roomLines(r, d).map(([k, v]) => `<li><strong>${escapeHTML(k)}</strong>${v ? `: ${escapeHTML(v)}` : ""}</li>`).join("")}</ul>`;
const roomName = (r, d) => `${d.levelCount > 1 || d.level > 1 ? `${t("Dungeon.LevelShort", { n: d.level })} · ` : ""}${r.n}. ${cap(r.type)}`;

/** Facciones de un nivel, en una frase. */
export const factionLine = d => d.factions?.length === 2 ? t("Dungeon.Factions", { a: cap(d.factions[0].name), na: d.factions[0].base, b: d.factions[1].name, nb: d.factions[1].base, rel: d.relation }) : "";

/** Resumen y tabla de monstruos errantes, en HTML. */
export function overviewHTML(d, title, mapSrc = "") {
  const fl = factionLine(d);
  return `${mapSrc ? `<p><img src="${mapSrc}" alt="${escapeHTML(title)}"></p>` : ""}<p>${escapeHTML(t("Dungeon.Story", { builder: d.builder, motive: d.motive, fate: d.fate }))}</p>
<ul><li><strong>${escapeHTML(t("Dungeon.Theme"))}:</strong> ${escapeHTML(t(`Dungeon.ThemeName.${d.theme}`))}</li>${d.terrain ? `<li><strong>${escapeHTML(t("Realm.Terrain"))}:</strong> ${escapeHTML(t(`Realm.TerrainName.${d.terrain}`))}</li>` : ""}${d.wall ? `<li><strong>${escapeHTML(t("Dungeon.WallLabel"))}:</strong> ${escapeHTML(t(`Dungeon.Wall.${d.wall}`))}</li>` : ""}<li><strong>${escapeHTML(t("Dungeon.Light"))}:</strong> ${escapeHTML(cap(d.light))}</li>
<li><strong>${escapeHTML(t("Dungeon.Sound"))}:</strong> ${escapeHTML(cap(d.sound))}</li><li><strong>${escapeHTML(t("Dungeon.Smell"))}:</strong> ${escapeHTML(cap(d.smell))}</li>${d.levelCount > 1 ? `<li><strong>${escapeHTML(t("Dungeon.LevelsLabel"))}:</strong> ${d.levelCount}</li>` : ""}</ul>
${fl ? `<h3>${escapeHTML(t("Dungeon.FactionsTitle"))}</h3><p>${escapeHTML(fl)}</p>` : ""}
<h3>${escapeHTML(t("Dungeon.Wandering"))}</h3><p>${escapeHTML(t("Dungeon.WanderingRule"))}</p><ol>${d.wandering.map(w => `<li>${escapeHTML(cap(w))}</li>`).join("")}</ol>
<h3>${escapeHTML(t("Dungeon.Traps"))}</h3><p>${escapeHTML(t("Dungeon.TrapGuide"))}</p>
<h3>${escapeHTML(t("Dungeon.Key"))}</h3><p>${escapeHTML(t("Dungeon.KeyText"))}</p>`;
}

/* ---------------- Crear en Foundry ---------------- */

/**
 * Crea un diario (resumen + una página por sala de cada nivel) y, si se pide, una escena por nivel con el plano,
 * muros, puertas y notas en cada sala. Devuelve { journal, scene, scenes }.
 */
export async function createDungeon(d, title, { scene = true, grid = 100 } = {}) {
  const levels = allLevels(d).map(l => ({ ...l, levelCount: d.levelCount ?? 1 }));
  const srcs = [];
  if (scene) {
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    const dir = `worlds/${game.world.id}/adventure-forge`;
    try { await FP.createDirectory("data", dir); } catch { /* ya existe */ }
    for (const l of levels) {
      const file = new File([dungeonSVG(l, { cell: grid, numbers: true, secrets: false })], `dungeon-${Date.now()}-${l.level}.svg`, { type: "image/svg+xml" });
      const up = await FP.upload("data", dir, file, {}, { notify: false });
      srcs.push(up?.path ?? "");
    }
  }
  const levelTitle = l => (levels.length > 1 ? `${title} — ${t("Dungeon.LevelN", { n: l.level })}` : title);
  const pages = [];
  levels.forEach((l, i) => {
    pages.push({ name: levelTitle(l), type: "text", text: { content: overviewHTML(l, levelTitle(l), srcs[i] ?? ""), format: 1 }, sort: i * 10000 });
    for (const r of l.rooms) pages.push({ name: roomName(r, l), type: "text", text: { content: roomHTML(r, l), format: 1 }, sort: i * 10000 + r.n * 100 });
  });
  const journal = await JournalEntry.create({ name: title, pages, flags: { "adventure-forge": { generated: true, dungeon: true } } });
  if (!scene || !srcs.some(Boolean)) return { journal, scene: null, scenes: [] };
  const DOOR = CONST.WALL_DOOR_TYPES ?? { NONE: 0, DOOR: 1, SECRET: 2 }, STATE = CONST.WALL_DOOR_STATES ?? { CLOSED: 0, LOCKED: 2 };
  const pageOf = new Map(journal.pages.contents.map(p => [p.name, p.id]));
  const scenes = [];
  for (const [i, l] of levels.entries()) {
    if (!srcs[i]) continue;
    // Cuevas: muros siguiendo el contorno quebrado del dibujo; piedra labrada: muros rectos de la retícula
    const cave = caveOutline(l).segs;
    const base = cave.length ? cave : wallSegments(l);
    const walls = [...base, ...obstacleSegments(l)].map(([a, b, c, e]) => ({ c: [a, b, c, e].map(v => Math.round(v * grid)) }));
    for (const dr of l.doors) {
      if (dr.kind === "arch") continue;
      const off = (0.5 + ((l.soft?.[dr.y]?.[dr.x] ?? 0) === 2 ? 0 : dr.side ?? 0) * 0.5) * grid, mx = dr.x * grid + off, my = dr.y * grid + off;
      const sp = dr.span ?? 1;
      const c = dr.vertical ? [mx, dr.y * grid, mx, (dr.y + sp) * grid] : [dr.x * grid, my, (dr.x + sp) * grid, my];
      walls.push({ c, door: dr.kind === "secret" ? DOOR.SECRET : DOOR.DOOR, ds: dr.kind === "locked" ? STATE.LOCKED : STATE.CLOSED });
    }
    const notes = l.rooms.map(r => ({ entryId: journal.id, pageId: pageOf.get(roomName(r, l)), x: (r.x + r.w / 2) * grid, y: (r.y + r.h / 2) * grid, text: String(r.n), iconSize: 32 }));
    const sc = await Scene.create({
      name: levelTitle(l), width: l.W * grid, height: l.H * grid, padding: 0.1, grid: { size: grid, type: 1 },
      background: { src: srcs[i] }, tokenVision: true, fog: { exploration: true },
      environment: { globalLight: { enabled: false } }, flags: { "adventure-forge": { dungeon: true, level: l.level } }
    });
    await sc.createEmbeddedDocuments("Wall", walls);
    await sc.createEmbeddedDocuments("Note", notes);
    // Luces: antorchas, braseros, círculos mágicos, hongos y lava (radios en casillas, pasados a la unidad de la escena)
    const unit = sc.grid?.distance ?? globalThis.canvas?.scene?.grid?.distance ?? 5;
    const lights = lightSources(l).map(s => { const L = LIGHT_LOOK[s.kind]; return { x: Math.round(s.x * grid), y: Math.round(s.y * grid), walls: true, config: { bright: L.bright * unit, dim: L.dim * unit, color: L.color, alpha: 0.45, animation: { type: L.animation, speed: 3, intensity: 3 } } }; });
    if (lights.length) await sc.createEmbeddedDocuments("AmbientLight", lights);
    scenes.push(sc);
  }
  return { journal, scene: scenes[0] ?? null, scenes };
}
