/**
 * Generador de mazmorras (v2.26): plano de casillas con salas, pasillos, bucles y puertas
 * (normales, cerradas, secretas y con trampa); papel de cada sala según su profundidad
 * (entrada, guardián, prueba, secreto, tesoro, jefe); contenido por tema; plano SVG y,
 * al crearla, escena de Foundry con muros, puertas y notas enlazadas a un diario.
 */
import { t, escapeHTML } from "../core/utils.js";
import { roll, rollDice } from "./generators.js";

export const DUNGEON_THEMES = ["crypt", "cave", "mine", "temple", "fortress", "lair", "sewer", "tower"];
/** Tamaño: casillas de ancho y alto, número de salas y probabilidad de bucles. */
export const DUNGEON_SIZES = { small: [26, 18, "1d3+4"], average: [34, 24, "1d4+7"], large: [44, 30, "2d4+10"], huge: [56, 38, "3d4+14"] };
const LOOPS = { crypt: 0.12, cave: 0.3, mine: 0.25, temple: 0.15, fortress: 0.2, lair: 0.1, sewer: 0.35, tower: 0.08 };
/** Temas de roca viva: salas irregulares y casi sin puertas. */
const ORGANIC = new Set(["cave", "lair"]);
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const EMPTY = /^(vacía|empty|nada|nothing)$/i;

/* ---------------- Plano ---------------- */

/** Mazmorra completa a partir de un generador de números (rng). */
export function dungeonPlan(rng = Math.random, { size = null, theme = null } = {}) {
  const sizeKey = DUNGEON_SIZES[size] ? size : ["small", "average", "average", "large"][Math.floor(rng() * 4)];
  const themeKey = DUNGEON_THEMES.includes(theme) ? theme : DUNGEON_THEMES[Math.floor(rng() * DUNGEON_THEMES.length)];
  const [W, H, dice] = DUNGEON_SIZES[sizeKey];
  const want = rollDice(dice, rng);
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
  // 0 = roca, 1 = sala, 2 = pasillo
  const grid = Array.from({ length: H }, () => new Uint8Array(W));
  const owner = Array.from({ length: H }, () => new Int16Array(W).fill(-1));
  const rooms = [];
  for (let tries = 0; rooms.length < want && tries < want * 60; tries++) {
    const w = ri(3, themeKey === "cave" ? 7 : 8), h = ri(3, 6);
    const x = ri(1, W - w - 2), y = ri(1, H - h - 2);
    // Una casilla de roca alrededor de cada sala
    if (rooms.some(r => x - 1 <= r.x + r.w && x + w + 1 >= r.x && y - 1 <= r.y + r.h && y + h + 1 >= r.y)) continue;
    const r = { id: rooms.length, x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) };
    rooms.push(r);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { grid[j][i] = 1; owner[j][i] = r.id; }
  }
  // Cuevas: esquinas mordidas y salientes para que no parezcan habitaciones
  if (ORGANIC.has(themeKey)) {
    const freeAround = (x, y) => [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([dx, dy]) => { const o = owner[y + dy]?.[x + dx]; return o === undefined || o === -1 || o === owner[y]?.[x]; });
    for (const r of rooms) {
      for (const [x, y] of [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]]) if (rng() < 0.6 && (x !== r.cx || y !== r.cy)) { grid[y][x] = 0; owner[y][x] = -1; }
      for (let k = 0; k < r.w + r.h; k++) {
        const side = Math.floor(rng() * 4);
        const x = side < 2 ? r.x + Math.floor(rng() * r.w) : side === 2 ? r.x - 1 : r.x + r.w;
        const y = side === 0 ? r.y - 1 : side === 1 ? r.y + r.h : r.y + Math.floor(rng() * r.h);
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || grid[y][x]) continue;
        // El saliente tiene que tocar suelo de la propia sala
        const [ix, iy] = side === 0 ? [x, r.y] : side === 1 ? [x, r.y + r.h - 1] : side === 2 ? [r.x, y] : [r.x + r.w - 1, y];
        if (!grid[iy][ix]) continue;
        owner[y][x] = r.id;
        if (freeAround(x, y)) grid[y][x] = 1; else owner[y][x] = -1;
      }
    }
  }
  // Conexiones: árbol mínimo por distancia + algunos bucles
  const dist = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
  const edges = [], inTree = new Set([0]);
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
  // Pasillos en L; la puerta va en la primera casilla de pasillo junto a cada sala
  const doors = new Map();
  let edge = null;
  const carve = (a, b) => {
    edge = [a.id, b.id];
    const path = [];
    let { cx: x, cy: y } = a;
    const horizFirst = rng() < 0.5;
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
  };
  const addDoor = (x, y, dx, dy) => {
    const key = `${x},${y}`;
    // Nunca dos puertas seguidas en un pasillo corto
    if (doors.has(key) || grid[y][x] !== 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => doors.has(`${x + a},${y + b}`))) return;
    const r = rng();
    const kind = ORGANIC.has(themeKey) ? (r < 0.85 ? "arch" : r < 0.93 ? "secret" : "door")
      : r < 0.55 ? "door" : r < 0.72 ? "locked" : r < 0.8 ? "trapped" : r < 0.88 ? "secret" : "arch";
    doors.set(key, { x, y, kind, vertical: dx !== 0, edge });
  };
  for (const [a, b] of edges) carve(rooms[a], rooms[b]);

  // Profundidad desde la entrada (la sala más cercana al borde izquierdo)
  const adj = rooms.map(() => []);
  for (const [a, b] of edges) { adj[a].push(b); adj[b].push(a); }
  const entry = rooms.reduce((m, r) => (r.x < m.x ? r : m), rooms[0]);
  const depth = rooms.map(() => Infinity);
  depth[entry.id] = 0;
  const queue = [entry.id];
  while (queue.length) { const a = queue.shift(); for (const b of adj[a]) if (depth[b] === Infinity) { depth[b] = depth[a] + 1; queue.push(b); } }
  // Numeración por profundidad: la 1 es la entrada
  const order = [...rooms].sort((p, q) => depth[p.id] - depth[q.id] || p.x - q.x);
  order.forEach((r, i) => { r.n = i + 1; r.depth = depth[r.id]; });
  // Papeles: jefe en la más honda; tesoro al lado; prueba a media profundidad; secreto en una hoja
  const byDepth = [...order].reverse();
  const role = new Map([[entry.id, "entrance"]]);
  const boss = byDepth.find(r => !role.has(r.id)); if (boss) role.set(boss.id, "boss");
  const treasure = adj[boss?.id ?? -1]?.map(i => rooms[i]).find(r => !role.has(r.id) && r.depth >= boss.depth - 1) ?? byDepth.find(r => !role.has(r.id));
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

  // Contenido de cada sala
  const T = k => roll(`dungeon.${themeKey}.${k}`, rng);
  const maxDepth = Math.max(...rooms.map(r => r.depth));
  for (const r of rooms) {
    r.role = role.get(r.id) ?? "";
    r.type = r.role === "entrance" ? t("Dungeon.Entrance") : T("room");
    r.feature = T("feature");
    r.occupant = r.role === "boss" ? T("boss") : r.role === "entrance" || r.role === "secret" ? "" : T("occupant");
    if (r.role === "guard" && EMPTY.test(r.occupant)) r.occupant = T("occupant");
    if (!["puzzle", "entrance"].includes(r.role) && rng() < 0.18) {
      // Mitad clásicas, mitad compuestas (quién hace qué con qué y qué pasa); más mortales cuanto más hondo
      r.trap = rng() < 0.5 ? roll("dungeon.trap", rng) : t("Dungeon.TrapCombo", { action: roll("dungeon.trap.action", rng), object: roll("dungeon.trap.object", rng), result: roll("dungeon.trap.result", rng) });
      const deep = r.depth / Math.max(1, maxDepth);
      r.trapLevel = deep > 0.7 && rng() < 0.6 ? "deadly" : deep > 0.3 || rng() < 0.3 ? "dangerous" : "setback";
    } else r.trap = "";
    r.junk = rng() < 0.35 ? roll("dungeon.junk", rng) : "";
    r.puzzle = r.role === "puzzle" ? roll("dungeon.puzzle", rng) : "";
    r.secret = r.role === "secret" ? roll("dungeon.secret", rng) : "";
    r.treasure = ["treasure", "boss"].includes(r.role) || rng() < 0.15 ? roll("dungeon.treasure", rng) : "";
    r.exits = adj[r.id].length;
  }
  rooms.sort((p, q) => p.n - q.n);
  return {
    v: 2, size: sizeKey, theme: themeKey, W, H, grid: grid.map(row => Array.from(row)), doors: [...doors.values()].map(({ edge: e, ...d }) => d),
    rooms: rooms.map(({ cx, cy, ...r }) => ({ ...r, cx, cy })),
    builder: roll("dungeon.builder", rng), motive: roll("dungeon.motive", rng), fate: roll("dungeon.fate", rng),
    sound: roll("dungeon.sound", rng), smell: roll("dungeon.smell", rng), light: roll("dungeon.light", rng),
    wandering: Array.from({ length: 6 }, () => T("occupant")).map(o => (EMPTY.test(o) ? t("Dungeon.NothingComes") : o))
  };
}

/* ---------------- Plano SVG ---------------- */

const INK = "#2b2a33", PAPER = "#f3eee2", GRIDC = "#9fb7cf", ROCK = "#c9c2b2";

/** Segmentos de muro entre suelo y roca, unidos cuando siguen en línea. */
export function wallSegments(d) {
  const floor = (x, y) => (d.grid[y]?.[x] ?? 0) > 0;
  const segs = [];
  // Horizontales: borde superior de cada fila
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

/** Plano con aspecto de mapa clásico: papel, retícula azul, roca rayada, puertas y salas numeradas. */
export function dungeonSVG(d, { cell = 20, numbers = true, secrets = true } = {}) {
  if (d.v !== 2) return "";
  const W = d.W * cell, H = d.H * cell;
  let floor = "";
  for (let y = 0; y < d.H; y++) {
    let run = null;
    for (let x = 0; x <= d.W; x++) {
      const f = x < d.W && d.grid[y][x] > 0;
      if (f && run === null) run = x;
      if (!f && run !== null) { floor += `M${run * cell},${y * cell}h${(x - run) * cell}v${cell}h${-(x - run) * cell}z`; run = null; }
    }
  }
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
  const stairs = d.rooms.filter(r => r.role === "boss").map(r => {
    const x = (r.x + r.w - 1) * cell, y = (r.y + r.h - 1) * cell;
    return Array.from({ length: 4 }, (_, i) => `<line x1="${x + 2}" y1="${y + 3 + i * cell / 4.5}" x2="${x + cell - 2}" y2="${y + 3 + i * cell / 4.5}" stroke="${INK}" stroke-width="${cell * 0.07}"/>`).join("");
  }).join("");
  const nums = numbers ? d.rooms.map(r => {
    const x = (r.x + r.w / 2) * cell, y = (r.y + r.h / 2) * cell, rr = cell * 0.55;
    const ring = r.role === "boss" ? "#b0412e" : INK;
    return `<circle cx="${x}" cy="${y}" r="${rr}" fill="${PAPER}" stroke="${ring}" stroke-width="${cell * 0.09}"/><text x="${x}" y="${y + rr * 0.38}" font-size="${rr * 1.05}" font-weight="700" text-anchor="middle" fill="${ring}" font-family="Signika, sans-serif">${r.n}</text>`;
  }).join("") : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" class="af-dungeon-map" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${escapeHTML(t("Dungeon.Map"))}">
<defs><pattern id="afdg-rock" width="${cell / 2}" height="${cell / 2}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${cell / 2}" height="${cell / 2}" fill="${ROCK}"/><line x1="0" y1="0" x2="0" y2="${cell / 2}" stroke="#a79f8e" stroke-width="${cell * 0.06}"/></pattern>
<pattern id="afdg-grid" width="${cell}" height="${cell}" patternUnits="userSpaceOnUse"><path d="M${cell},0H0V${cell}" fill="none" stroke="${GRIDC}" stroke-width="${cell * 0.04}"/></pattern></defs>
<rect width="${W}" height="${H}" fill="url(#afdg-rock)"/><path d="${floor}" fill="${PAPER}"/><path d="${floor}" fill="url(#afdg-grid)"/>
<path d="${walls}" stroke="${INK}" stroke-width="${cell * 0.16}" stroke-linecap="square" fill="none"/>${d.doors.map(doorMark).join("")}${stairs}${nums}</svg>`;
}

/* ---------------- Texto ---------------- */

/** Descripción de una sala en frases cortas. */
export function roomLines(r) {
  const out = [];
  if (r.role) out.push([t(`Dungeon.Role.${r.role}`), ""]);
  if (r.feature) out.push([t("Dungeon.Feature"), cap(r.feature)]);
  if (r.occupant && !EMPTY.test(r.occupant)) out.push([t("Dungeon.Occupant"), cap(r.occupant)]);
  if (r.trap) out.push([t("Dungeon.Trap"), `${cap(r.trap)} (${t(`Dungeon.TrapLevel.${r.trapLevel ?? "dangerous"}`)})`]);
  if (r.puzzle) out.push([t("Dungeon.Puzzle"), cap(r.puzzle)]);
  if (r.secret) out.push([t("Dungeon.Secret"), cap(r.secret)]);
  if (r.treasure) out.push([t("Dungeon.Treasure"), cap(r.treasure)]);
  if (r.junk) out.push([t("Dungeon.Junk"), cap(r.junk)]);
  out.push([t("Dungeon.Exits"), String(r.exits)]);
  return out;
}
const roomHTML = r => `<ul>${roomLines(r).map(([k, v]) => `<li><strong>${escapeHTML(k)}</strong>${v ? `: ${escapeHTML(v)}` : ""}</li>`).join("")}</ul>`;
const roomName = r => `${r.n}. ${cap(r.type)}`;

/** Resumen y tabla de monstruos errantes, en HTML. */
export function overviewHTML(d, title, mapSrc = "") {
  return `${mapSrc ? `<p><img src="${mapSrc}" alt="${escapeHTML(title)}"></p>` : ""}<p>${escapeHTML(t("Dungeon.Story", { builder: d.builder, motive: d.motive, fate: d.fate }))}</p>
<ul><li><strong>${escapeHTML(t("Dungeon.Theme"))}:</strong> ${escapeHTML(t(`Dungeon.ThemeName.${d.theme}`))}</li><li><strong>${escapeHTML(t("Dungeon.Light"))}:</strong> ${escapeHTML(cap(d.light))}</li>
<li><strong>${escapeHTML(t("Dungeon.Sound"))}:</strong> ${escapeHTML(cap(d.sound))}</li><li><strong>${escapeHTML(t("Dungeon.Smell"))}:</strong> ${escapeHTML(cap(d.smell))}</li></ul>
<h3>${escapeHTML(t("Dungeon.Wandering"))}</h3><p>${escapeHTML(t("Dungeon.WanderingRule"))}</p><ol>${d.wandering.map(w => `<li>${escapeHTML(cap(w))}</li>`).join("")}</ol>
<h3>${escapeHTML(t("Dungeon.Traps"))}</h3><p>${escapeHTML(t("Dungeon.TrapGuide"))}</p>
<h3>${escapeHTML(t("Dungeon.Key"))}</h3><p>${escapeHTML(t("Dungeon.KeyText"))}</p>`;
}

/* ---------------- Crear en Foundry ---------------- */

/**
 * Crea un diario (resumen + una página por sala) y, si se pide, una escena con el plano,
 * muros, puertas y notas en cada sala. Devuelve { journal, scene }.
 */
export async function createDungeon(d, title, { scene = true, grid = 100 } = {}) {
  let mapSrc = "";
  if (scene) {
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    const dir = `worlds/${game.world.id}/adventure-forge`;
    try { await FP.createDirectory("data", dir); } catch { /* ya existe */ }
    const file = new File([dungeonSVG(d, { cell: grid, numbers: true, secrets: false })], `dungeon-${Date.now()}.svg`, { type: "image/svg+xml" });
    const up = await FP.upload("data", dir, file, {}, { notify: false });
    mapSrc = up?.path ?? "";
  }
  const pages = [{ name: title, type: "text", text: { content: overviewHTML(d, title, mapSrc), format: 1 }, sort: 0 },
    ...d.rooms.map(r => ({ name: roomName(r), type: "text", text: { content: roomHTML(r), format: 1 }, sort: r.n * 100 }))];
  const journal = await JournalEntry.create({ name: title, pages, flags: { "adventure-forge": { generated: true, dungeon: true } } });
  if (!scene || !mapSrc) return { journal, scene: null };
  const DOOR = CONST.WALL_DOOR_TYPES ?? { NONE: 0, DOOR: 1, SECRET: 2 }, STATE = CONST.WALL_DOOR_STATES ?? { CLOSED: 0, LOCKED: 2 };
  const walls = wallSegments(d).map(([a, b, c, e]) => ({ c: [a * grid, b * grid, c * grid, e * grid] }));
  for (const dr of d.doors) {
    if (dr.kind === "arch") continue;
    const mx = dr.x * grid + grid / 2, my = dr.y * grid + grid / 2;
    // La puerta cruza el pasillo de pared a pared
    const c = dr.vertical ? [mx, dr.y * grid, mx, dr.y * grid + grid] : [dr.x * grid, my, dr.x * grid + grid, my];
    walls.push({ c, door: dr.kind === "secret" ? DOOR.SECRET : DOOR.DOOR, ds: dr.kind === "locked" ? STATE.LOCKED : STATE.CLOSED });
  }
  const pageOf = new Map(journal.pages.contents.map(p => [p.name, p.id]));
  const notes = d.rooms.map(r => ({ entryId: journal.id, pageId: pageOf.get(roomName(r)), x: (r.x + r.w / 2) * grid, y: (r.y + r.h / 2) * grid, text: String(r.n), iconSize: 32 }));
  const sc = await Scene.create({
    name: title, width: d.W * grid, height: d.H * grid, padding: 0.1, grid: { size: grid, type: 1 },
    background: { src: mapSrc }, tokenVision: true, fog: { exploration: true },
    environment: { globalLight: { enabled: false } }, flags: { "adventure-forge": { dungeon: true } }
  });
  await sc.createEmbeddedDocuments("Wall", walls);
  await sc.createEmbeddedDocuments("Note", notes);
  return { journal, scene: sc };
}
