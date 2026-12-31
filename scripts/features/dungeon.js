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
    const nave = add(naveX, mid - Math.floor(naveH / 2), naveW, naveH, { fixed: "nave" });
    const sanct = add(W - sanctW - 2, mid - Math.floor(sanctH / 2), sanctW, sanctH, { fixed: "sanctum" });
    edges.push([entry.id, nave.id], [nave.id, sanct.id]);
    // Capillas en pares, a la misma altura arriba y abajo
    const pairs = Math.max(1, Math.min(Math.floor((want - 3) / 2), Math.floor(naveW / 5)));
    const step = naveW / pairs;
    for (let i = 0; i < pairs; i++) {
      const transept = theme === "temple" && i === Math.floor(pairs * 0.6);
      const w = transept ? 5 : 3 + Math.floor(rng() * 2), h = transept ? Math.min(5, mid - naveH - 3) : 3 + Math.floor(rng() * 2);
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
    const court = add(cx, cy, cw, ch, { fixed: "courtyard" });
    const gate = add(cx - 6, cy + Math.floor(ch / 2) - 1, 3, 3, { fixed: "gatehouse" });
    const kw = Math.min(Math.max(5, Math.round(W * 0.14)), W - 1 - (cx + cw + 4)), kh = Math.max(5, Math.round(H * 0.24));
    const keep = add(cx + cw + 4, cy + Math.floor((ch - kh) / 2), kw, kh, { fixed: "keep" });
    edges.push([gate.id, court.id], [court.id, keep.id]);
    // Torres de esquina y alas entre ellas, unidas en anillo por el adarve
    const ring = [];
    const T = (x, y) => add(x, y, 3, 3, { fixed: "tower" });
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
      const hall = add(x0 + (fw - hw) / 2, hy, hw, hh, { floor: f + 1, fixed: f === 0 ? "groundHall" : f === n - 1 ? "topHall" : "" });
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
      boss = add((W - gw) / 2 - 2 + Math.floor(rng() * 4), (H - gh) / 2, gw, gh, { fixed: "greatCave" })?.id ?? null;
    }
    for (let tries = 0; rooms.length < want && tries < want * 60; tries++) add(1 + Math.floor(rng() * (W - 9)), 1 + Math.floor(rng() * (H - 8)), 3 + Math.floor(rng() * 5), 3 + Math.floor(rng() * 4));
    return { rooms, edges: null, boss };
  }
};

/* ---------------- Plano ---------------- */

/** Mazmorra completa (con sus niveles, si se piden). */
export function dungeonPlan(rng = Math.random, { size = null, theme = null, terrain = null, levels = 1 } = {}) {
  const terrainKey = THEMES_BY_TERRAIN[terrain] ? terrain : null;
  const pool = terrainKey ? THEMES_BY_TERRAIN[terrainKey] : DUNGEON_THEMES;
  const themeKey = DUNGEON_THEMES.includes(theme) ? theme : pool[Math.floor(rng() * pool.length)];
  const n = Math.max(1, Math.min(3, Number(levels) || 1));
  const plans = [];
  for (let i = 0; i < n; i++) {
    // Los niveles hondos de una cripta o un templo acaban en cuevas: la roca manda
    const th = i > 0 && ["crypt", "temple", "fortress"].includes(themeKey) && rng() < 0.5 ? "cave" : themeKey;
    plans.push(levelPlan(rng, { size, theme: th, terrain: terrainKey, level: i + 1, last: i === n - 1 }));
  }
  const top = plans[0];
  top.levels = plans.slice(1);
  top.levelCount = n;
  return top;
}

function levelPlan(rng, { size, theme: themeKey, terrain, level, last }) {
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
  for (const r of rooms) for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) { grid[j][i] = 1; owner[j][i] = r.id; }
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
    doors.set(key, { x, y, kind, vertical: dx !== 0, edge });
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
  for (const [a, b] of edges) {
    const path = carve(rooms[a], rooms[b]);
    // Cloacas: el pasillo es un canal con agua y un andén al lado
    if (L.channels) for (const [px, py] of path) {
      if (owner[py][px] !== -1) continue;
      for (const [ox, oy] of [[0, 1], [1, 0]]) {
        const nx = px + ox, ny = py + oy;
        if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && grid[ny][nx] === 0 && owner[ny][nx] === -1) { grid[ny][nx] = 3; break; }
      }
    }
  }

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

  // Agua, lava o hielo según el terreno (y siempre agua en las cloacas)
  const liquid = L.channels ? "water" : LIQUID[terrain] ?? null;
  if (liquid && !L.channels) for (const r of rooms) {
    if (role.get(r.id) === "entrance" || role.get(r.id) === "arrival" || r.w < 4 || r.h < 3 || rng() > 0.35) continue;
    // Una charca o un reguero que deja al menos el borde de la sala transitable
    const px = r.x + 1 + Math.floor(rng() * Math.max(1, r.w - 3)), py = r.y + 1 + Math.floor(rng() * Math.max(1, r.h - 2));
    const pw = Math.max(1, Math.min(r.w - 2, 1 + Math.floor(rng() * 3))), ph = Math.max(1, Math.min(r.h - 2, 1 + Math.floor(rng() * 2)));
    for (let j = py; j < Math.min(py + ph, r.y + r.h - 1); j++) for (let i = px; i < Math.min(px + pw, r.x + r.w - 1); i++) grid[j][i] = 3;
    r.liquid = true;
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
  return {
    v: 2, size: sizeKey, theme: themeKey, layout: layoutKind, terrain, level, W: NW, H: NH, liquid, floors: L.floors ?? 0, floorW: L.floorW ?? 0, floorX: 1 - ox,
    grid: cropped, doors: [...doors.values()].map(({ edge: e, ...d }) => d),
    stairs: stairs.map(([a, b]) => [rooms.find(r => r.id === a).n, rooms.find(r => r.id === b).n]),
    rooms: rooms.map(({ cx, cy, ...r }) => ({ ...r, cx, cy })),
    factions: factions.map(f => ({ name: f.name, base: rooms.find(r => r.id === f.base).n })), relation: factions.relation ?? "",
    builder: roll("dungeon.builder", rng), motive: roll("dungeon.motive", rng), fate: roll("dungeon.fate", rng),
    sound: roll("dungeon.sound", rng), smell: roll("dungeon.smell", rng), light: roll("dungeon.light", rng),
    wandering: Array.from({ length: 6 }, () => T("occupant")).map(o => (EMPTY.test(o) ? t("Dungeon.NothingComes") : o))
  };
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

const INK = "#2b2a33", PAPER = "#f3eee2", GRIDC = "#9fb7cf", ROCK = "#c9c2b2";
const LIQUID_FILL = { water: "#8fb7d8", lava: "#d9663a", ice: "#d8ecf4" };

/** Segmentos de muro entre suelo y roca, unidos cuando siguen en línea. */
export function wallSegments(d) {
  const floor = (x, y) => (d.grid[y]?.[x] ?? 0) > 0;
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

/** Plano con aspecto de mapa clásico: papel, retícula azul, roca rayada, agua, puertas, escaleras y salas numeradas. */
export function dungeonSVG(d, { cell = 20, numbers = true, secrets = true } = {}) {
  if (d.v !== 2) return "";
  const W = d.W * cell, H = d.H * cell;
  const runs = test => {
    let p = "";
    for (let y = 0; y < d.H; y++) {
      let run = null;
      for (let x = 0; x <= d.W; x++) {
        const f = x < d.W && test(d.grid[y][x]);
        if (f && run === null) run = x;
        if (!f && run !== null) { p += `M${run * cell},${y * cell}h${(x - run) * cell}v${cell}h${-(x - run) * cell}z`; run = null; }
      }
    }
    return p;
  };
  const floor = runs(v => v > 0), liquid = runs(v => v === 3);
  const walls = wallSegments(d).map(([a, b, c, e]) => `M${a * cell},${b * cell}L${c * cell},${e * cell}`).join("");
  const doorMark = dr => {
    if (dr.kind === "arch") return "";
    if (dr.kind === "secret" && !secrets) return "";
    const cx = dr.x * cell + cell / 2, cy = dr.y * cell + cell / 2, l = cell * 0.7, s = cell * 0.28;
    const [w, h] = dr.vertical ? [s, l] : [l, s];
    if (dr.kind === "secret") return `<text x="${cx}" y="${cy + cell * 0.22}" font-size="${cell * 0.62}" font-weight="700" text-anchor="middle" fill="${INK}">S</text>`;
    const fill = dr.kind === "trapped" ? "#b0412e" : PAPER;
    const dot = dr.kind === "locked" ? `<circle cx="${cx}" cy="${cy}" r="${cell * 0.08}" fill="${INK}"/>` : "";
    return `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="${cell * 0.08}"/>${dot}`;
  };
  // Escaleras: en la sala de bajada, en la del jefe y en las salas unidas por escaleras (torres)
  const stairRooms = d.rooms.filter(r => ["boss", "descent", "arrival"].includes(r.role) || r.stairsUp || r.stairsDown);
  const stairs = stairRooms.map(r => {
    const x = (r.x + r.w - 1) * cell, y = (r.y + r.h - 1) * cell;
    return Array.from({ length: 4 }, (_, i) => `<line x1="${x + 2}" y1="${y + 3 + i * cell / 4.5}" x2="${x + cell - 2}" y2="${y + 3 + i * cell / 4.5}" stroke="${INK}" stroke-width="${cell * 0.07}"/>`).join("");
  }).join("");
  // Torre: rótulo de cada planta
  const floorsLbl = d.floors ? Array.from({ length: d.floors }, (_, f) => `<text x="${((d.floorX ?? 1) + f * d.floorW + d.floorW / 2) * cell}" y="${cell * 0.8}" font-size="${cell * 0.6}" text-anchor="middle" fill="${INK}" font-family="Signika, sans-serif" font-weight="700">${escapeHTML(t("Dungeon.FloorN", { n: f + 1 }))}</text>`).join("") : "";
  const nums = numbers ? d.rooms.map(r => {
    const x = (r.x + r.w / 2) * cell, y = (r.y + r.h / 2) * cell, rr = cell * 0.55;
    const ring = r.role === "boss" ? "#b0412e" : r.faction === 1 ? "#2f5d8a" : r.faction === 2 ? "#7a3d7a" : INK;
    return `<circle cx="${x}" cy="${y}" r="${rr}" fill="${PAPER}" stroke="${ring}" stroke-width="${cell * 0.09}"/><text x="${x}" y="${y + rr * 0.38}" font-size="${rr * 1.05}" font-weight="700" text-anchor="middle" fill="${ring}" font-family="Signika, sans-serif">${r.n}</text>`;
  }).join("") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="af-dungeon-map" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeHTML(t("Dungeon.Map"))}">
<defs><pattern id="afdg-rock" width="${cell / 2}" height="${cell / 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${cell / 2}" height="${cell / 2}" fill="${ROCK}"/><line x1="0" y1="0" x2="0" y2="${cell / 2}" stroke="#a79f8e" stroke-width="${cell * 0.06}"/></pattern>
<pattern id="afdg-grid" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><path d="M${cell},0H0V${cell}" fill="none" stroke="${GRIDC}" stroke-width="${cell * 0.04}"/></pattern>
<pattern id="afdg-wave" width="${cell}" height="${cell / 2}" patternUnits="userSpaceOnUse"><path d="M0,${cell / 4}q${cell / 4},${-cell / 6} ${cell / 2},0t${cell / 2},0" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="${cell * 0.05}"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#afdg-rock)"/><path d="${floor}" fill="${PAPER}"/>${liquid ? `<path d="${liquid}" fill="${LIQUID_FILL[d.liquid] ?? LIQUID_FILL.water}"/><path d="${liquid}" fill="url(#afdg-wave)"/>` : ""}<path d="${floor}" fill="url(#afdg-grid)"/>
<path d="${walls}" stroke="${INK}" stroke-width="${cell * 0.16}" stroke-linecap="square" fill="none"/>${d.doors.map(doorMark).join("")}${stairs}${floorsLbl}${nums}</svg>`;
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
<ul><li><strong>${escapeHTML(t("Dungeon.Theme"))}:</strong> ${escapeHTML(t(`Dungeon.ThemeName.${d.theme}`))}</li>${d.terrain ? `<li><strong>${escapeHTML(t("Realm.Terrain"))}:</strong> ${escapeHTML(t(`Realm.TerrainName.${d.terrain}`))}</li>` : ""}<li><strong>${escapeHTML(t("Dungeon.Light"))}:</strong> ${escapeHTML(cap(d.light))}</li>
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
    const walls = wallSegments(l).map(([a, b, c, e]) => ({ c: [a * grid, b * grid, c * grid, e * grid] }));
    for (const dr of l.doors) {
      if (dr.kind === "arch") continue;
      const mx = dr.x * grid + grid / 2, my = dr.y * grid + grid / 2;
      const c = dr.vertical ? [mx, dr.y * grid, mx, dr.y * grid + grid] : [dr.x * grid, my, dr.x * grid + grid, my];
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
    scenes.push(sc);
  }
  return { journal, scene: scenes[0] ?? null, scenes };
}
