/**
 * Pixel art del mapa (estilo Heroes / Civilization clásicos):
 *  - sprites dibujados a mano, con contorno, que sustituyen a los símbolos vectoriales con el mismo id;
 *  - texturas de suelo por terreno (sin costuras), generadas del color de cada terreno;
 *  - piezas para el relieve 2,5D (paredes bajo los hexágonos) y la vista de ciudad.
 * Todo es SVG con shape-rendering="crispEdges": nítido a cualquier zoom y sin imágenes nuevas.
 */
import { shade, safeColor } from "./map-art.js";

/* ---------------- Sprites ---------------- */

// Paletas compartidas (una letra = un color; "." = transparente)
const P = {
  k: "#1b1712", // contorno
  G: "#4f8a2e", g: "#7cb342", d: "#2f5e1c", l: "#a5d65a", // hojas
  b: "#6b4423", B: "#4a2e16", // tronco, madera
  P: "#2e6046", p: "#3f7d5a", q: "#1d4532", // pino
  s: "#f4f7fb", S: "#c9d6e6", // nieve
  m: "#8d8f96", M: "#6a6c74", n: "#b4b6bc", N: "#4c4d54", // roca
  h: "#9c8a4e", H: "#c8b678", j: "#6f6234", // colina
  y: "#e0c95a", Y: "#b39a35", // trigo
  w: "#e9dcc0", W: "#c9b89a", // pared de casa
  r: "#b44a32", R: "#82301f", // tejado rojo
  u: "#4c6fb4", U: "#2f4b86", // tejado azul
  c: "#c9c3b6", C: "#9d978a", // piedra clara
  o: "#ff8a2a", O: "#ffd25a", // lava, fuego, ventana
  a: "#d8c48a", A: "#b39a5a", // arena
  e: "#5a8a3a", // hierba de la caña
  x: "#3a5e64", // agua turbia
  z: "#dbeeff", Z: "#8fc3f0", // espuma, ola
  t: "#e8e0cc", // vela
  v: "#3b3f46" // piedra oscura
};

/** Cada sprite: filas de igual ancho (el ancho y alto salen de ellas). */
const SPRITES = {
  "af-s-tree": [
    "......kkkk......",
    "....kkggGGkk....",
    "...kgllgGGGGk...",
    "..kgllgGGGGGGk..",
    "..kglgGGGGgGGk..",
    ".kGggGGGGGggGGk.",
    ".kGGGGGgGGGGGdk.",
    ".kGGGGggGGGGddk.",
    ".kdGGGGGGGGdddk.",
    "..kddGGGGGddddk.",
    "..kkddddddddkk..",
    "....kkkbbkkk....",
    "......kbBk......",
    "......kbBk......",
    ".....kkbBkk....."
  ],
  "af-s-pine": [
    ".......kk.......",
    "......kpPk......",
    ".....kppPPk.....",
    "....kppPPPqk....",
    ".....kpPPqk.....",
    "....kppPPPqk....",
    "...kppPPPPqqk...",
    "....kpPPPPqk....",
    "...kppPPPPPqk...",
    "..kppPPPPPPqqk..",
    ".kppPPPPPPPPqqk.",
    "..kkkkkbbkkkkk..",
    "......kbBk......",
    ".....kkbBkk....."
  ],
  "af-s-snowpine": [
    ".......kk.......",
    "......kssk......",
    ".....ksSPPk.....",
    "....kssPPPqk....",
    ".....kpPPqk.....",
    "....ksssSPqk....",
    "...kpPPPPPqqk...",
    "....kpPPPPqk....",
    "...ksssSSPPqk...",
    "..kppPPPPPPqqk..",
    ".kssssSSPPPPqqk.",
    "..kkkkkbbkkkkk..",
    "......kbBk......",
    ".....kkbBkk....."
  ],
  "af-s-palm": [
    "..kk......kk....",
    ".kggk...kkggk...",
    "kgGGgk.kgGGGgk..",
    ".kkGGgkgGGkkk...",
    "...kkGGGGk......",
    "..kgGGkbGGgk....",
    ".kgGk.kb.kGgk...",
    ".kk...kbk..kk...",
    "......kbk.......",
    ".......kbk......",
    ".......kbk......",
    ".......kbBk.....",
    "......kkbBkk...."
  ],
  "af-s-peak": [
    "...........kk...........",
    "..........kssk..........",
    ".........kssSSk.........",
    "........ksssSSMk........",
    ".......kssnsSSMMk.......",
    "......ksnnmsMSMMMk......",
    ".....knnmmmMMMMMMNk.....",
    "....knnmmmmMMMMMMNNk....",
    "...knnmmnmmmMMMMNNNNk...",
    "..knnmmnmmmmmMMMNNNNNk..",
    ".knnmmmmmmmmmMMMNNNNNNk.",
    "knnmmmmmmmmmmmMMMNNNNNNk",
    "kkkkkkkkkkkkkkkkkkkkkkkk"
  ],
  "af-s-hill": [
    "......kkkkkk......",
    "....kkHHhhhhkk....",
    "...kHHHhhhhhhjk...",
    "..kHHhhhhhhhhjjk..",
    ".kHhhhhhhhhhhjjjk.",
    "kkkkkkkkkkkkkkkkkk"
  ],
  "af-s-tuft": [
    "k.k.k",
    "lkgkl",
    "gegeg",
    ".kkk."
  ],
  "af-s-field": [
    ".kkkkkkkkkkkkkkkk.",
    "kyYyYyYyYyYyYyYyYk",
    "kYyYyYyYyYyYyYyYyk",
    "kjjjjjjjjjjjjjjjjk",
    "kyYyYyYyYyYyYyYyYk",
    "kYyYyYyYyYyYyYyYyk",
    "kjjjjjjjjjjjjjjjjk",
    "kyYyYyYyYyYyYyYyYk",
    ".kkkkkkkkkkkkkkkk."
  ],
  "af-s-reed": [
    "...kbk.....",
    "..kbBk.kbk.",
    "..kbk.kbBk.",
    ".k.e.k.ke..",
    "..kekekek..",
    ".kxxxxxxxk.",
    "kxxZxxxZxxk",
    ".kkkkkkkkk."
  ],
  "af-s-dune": [
    "......kkkkk.......",
    "...kkkaaaaAkkk....",
    ".kkaaaaaaaAAAAkk..",
    "kAAAAAAAAAAAAAAAkk"
  ],
  "af-s-wave": [
    "..zz......zz....",
    ".zZZz....zZZz...",
    "zZ..Zz..zZ..Zz.."
  ],
  "af-s-house": [
    "......kkk.......",
    ".....krrrk......",
    "....krrrrrk.....",
    "...krrrRRrrk....",
    "..krrrRRRRrrk...",
    ".kkkkkkkkkkkkk..",
    "..kwwBwwwBwwk...",
    "..kwwBwOwBwwk...",
    "..kBBBBBBBBBk...",
    "..kwwwkbkwwWk...",
    "..kwwwkbkwWWk...",
    "..kkkkkkkkkkk..."
  ],
  "af-s-tower": [
    "......kk......",
    ".....kuuk.....",
    "....kuuUUk....",
    "....kuuUUk....",
    "...kuuuUUUk...",
    "..kuuuuUUUUk..",
    "..kkkkkkkkkk..",
    "...kccccCCk...",
    "...kccOcCCk...",
    "...kccccCCk...",
    "...kcccCCCk...",
    "...kccOcCCk...",
    "...kccccCCk...",
    "..kccckbkCCk..",
    "..kkkkkkkkkk.."
  ],
  "af-s-castle": [
    "..kk.........kk.........kk..",
    ".krrk.......krrk.......krrk.",
    "krrRRk.....krrRRk.....krrRRk",
    "kkkkkk.....kkkkkk.....kkkkkk",
    "kcccCk.....kcccCk.....kcccCk",
    "kcOcCk.k.k.kcOcCk.k.k.kcOcCk",
    "kcccCkkckckkcccCkkckckkcccCk",
    "kcccCcccccccccccccccccccccCk",
    "kccccccccCCccccccccCCcccccCk",
    "kcOccccccccccOOccccccccccOCk",
    "kcccccccccccOOOOcccccccccCCk",
    "kccccccccccckbbkcccccccccCCk",
    "kccccccccccckbbkccccccccCCCk",
    "kkkkkkkkkkkkkkkkkkkkkkkkkkkk"
  ],
  "af-s-volcano": [
    "........kOOOk.........",
    ".........kok..........",
    ".......kkoookk........",
    "......kvvooooNk.......",
    ".....kvvvoovvNNk......",
    "....kvvvvovvvvNNk.....",
    "...kvvvvvovvvvNNNk....",
    "..kvvvvvvvovvvvNNNk...",
    ".kvvvvvvvvvvvvvNNNNk..",
    "kvvvvvvvvvvvvvvvNNNNk.",
    "kkkkkkkkkkkkkkkkkkkkkk"
  ],
  "af-s-ruin": [
    "...kk.........kk",
    "..kcCk.......kcC",
    "..kcCk..kk...kcC",
    "..kcCk.kcCk..kcC",
    "..kcCk.kcCk..kcC",
    "..kcCk.kcCkkkkcC",
    "..kcCk.kcCkcCkcC",
    "kkkkkkkkkkkkkkkk",
    "kmmmmMMmmmmMMmmk",
    "kkkkkkkkkkkkkkkk"
  ],
  "af-s-rock": [
    "...kkkk...",
    "..knnmMk..",
    ".knmmmMMk.",
    "kkkkkkkkkk"
  ],
  "af-s-flake": [
    "s.s",
    ".S.",
    "s.s"
  ],
  "af-s-boat": [
    "....kk......",
    "....ktk.....",
    "....kttk....",
    "....ktttk...",
    "....kttttk..",
    "....kkkkkk..",
    "kkkkkkkkkkkk",
    ".kbbbbbbbbk.",
    "..kkkkkkkk.."
  ]
};

/** Un sprite como <symbol>: una fila de rectángulos por cada tramo de color. */
function spriteSymbol(id, rows) {
  const h = rows.length, w = rows[0].length;
  let rects = "";
  rows.forEach((row, y) => {
    let x = 0;
    while (x < w) {
      const ch = row[x];
      if (ch === "." || !P[ch]) { x++; continue; }
      let len = 1;
      while (x + len < w && row[x + len] === ch) len++;
      rects += `<rect x="${x}" y="${y}" width="${len}" height="1" fill="${P[ch]}"/>`;
      x += len;
    }
  });
  // El viewBox deja abajo el mismo margen que los símbolos vectoriales para que se apoyen igual en el suelo
  return `<symbol id="${id}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges">${rects}</symbol>`;
}

export const PIXEL_IDS = Object.keys(SPRITES);
export const PIXEL_SPRITES = PIXEL_IDS.map(id => spriteSymbol(id, SPRITES[id])).join("");

/** Quita de las definiciones vectoriales los símbolos que tienen versión pixelada (mismo id). */
export function withPixelSprites(vectorDefs) {
  let out = vectorDefs;
  for (const id of PIXEL_IDS) out = out.replace(new RegExp(`<symbol id="${id}"[\\s\\S]*?</symbol>`), "");
  return out + PIXEL_SPRITES;
}

/* ---------------- Color ---------------- */

/** Paleta de pixel art: los colores pastel de los terrenos ganan saturación y algo de profundidad. */
export function rich(hex) {
  const m = String(hex ?? "").match(/^#?([0-9a-f]{6})$/i);
  if (!m) return safeColor(hex);
  const n = parseInt(m[1], 16);
  let [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  // Las nieves y arenas muy claras se quedan claras; el resto se satura y se oscurece un poco
  s = Math.min(1, s * 1.45 + (s > 0.08 ? 0.1 : 0));
  l = l > 0.85 ? l * 0.96 : Math.max(0.18, l * 0.86);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p2 = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p2 + (q - p2) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p2 + (q - p2) * (2 / 3 - t) * 6 : p2; };
  return `#${[f(h + 1 / 3), f(h), f(h - 1 / 3)].map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** ¿Es agua para el relieve? Lagos y mares, y las costas de color azulado. */
export function isWater(pattern, color) {
  if (pattern === "lake") return true;
  if (pattern !== "coast") return false;
  const n = parseInt(String(color ?? "").replace("#", ""), 16);
  if (!Number.isFinite(n)) return false;
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255];
  return b > r + 20 && b >= g;
}

/** Tamaño y densidad de la decoración en pixel art: bosques y montañas llenan el hexágono, como en los Heroes. */
export const PIXEL_DECOR = {
  forest: { dense: 1.8, scale: 1.55 }, jungle: { dense: 1.6, scale: 1.55 }, mountains: { dense: 1.5, scale: 1.75 },
  hills: { dense: 1.3, scale: 1.5 }, tundra: { dense: 1.3, scale: 1.5 }, swamp: { dense: 1.2, scale: 1.4 },
  city: { dense: 1.3, scale: 1.6 }, ruins: { dense: 1.2, scale: 1.5 }, farmland: { dense: 1.1, scale: 1.4 },
  desert: { dense: 1, scale: 1.3 }, plains: { dense: 1, scale: 1.4 }, volcano: { dense: 1, scale: 1.4 },
  coast: { dense: 1, scale: 1.3 }, lake: { dense: 0.8, scale: 1.3 }
};

/* ---------------- Texturas de suelo ---------------- */

const TILE = 16; // píxeles por lado de la textura
export const PX = 3; // unidades de SVG por píxel del suelo

/** Ruido determinista que se repite cada TILE píxeles (la textura no tiene costuras). */
function noise(seed) {
  const h = (x, y) => {
    let n = (((x % TILE) + TILE) % TILE) * 374761393 + (((y % TILE) + TILE) % TILE) * 668265263 + seed * 2147483647;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  // Manchas grandes: ruido de valor sobre una retícula de 4×4 que también se repite
  const L = 4, cell = TILE / L;
  const lat = (i, j) => h(((i % L) + L) % L * 7 + 101, ((j % L) + L) % L * 13 + 57);
  const blob = (x, y) => {
    const gx = x / cell, gy = y / cell, i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const s = t => t * t * (3 - 2 * t);
    const a = lat(i, j), b = lat(i + 1, j), c = lat(i, j + 1), d = lat(i + 1, j + 1);
    return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
  };
  return { h, blob };
}

const strSeed = s => { let x = 7; for (const ch of String(s)) x = (Math.imul(x, 31) + ch.charCodeAt(0)) | 0; return Math.abs(x) % 9973; };

/** Color de cada píxel de la textura según el estilo del terreno. */
function groundPixels(pattern, base) {
  const c = k => shade(base, k);
  const pal = [c(-0.26), c(-0.12), base, c(0.12), c(0.26)];
  const { h, blob } = noise(strSeed(pattern) + 3);
  const px = [];
  for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
    const r = h(x, y), b = blob(x, y);
    let i = b < 0.33 ? 1 : b > 0.7 ? 3 : 2;
    switch (pattern) {
      case "lake": {
        i = b < 0.4 ? 1 : 2;
        // Destellos de ola en fila escalonada
        const row = (y + Math.floor(x / 8) * 4) % 8;
        if (row === 0 && (x % 8) < 3) i = 4;
        else if (row === 1 && (x % 8) === 3) i = 3;
        break;
      }
      case "desert": case "coast": {
        i = r < 0.06 ? 4 : r > 0.94 ? 1 : 2;
        if ((y + Math.floor(x / 5)) % 7 === 0 && r < 0.7) i = 1; // ondas de viento
        if (pattern === "coast" && b > 0.78) i = 3;
        break;
      }
      case "tundra": i = r < 0.05 ? 4 : b < 0.3 ? 1 : r > 0.96 ? 0 : 2; break;
      case "mountains": case "hills": {
        i = b < 0.35 ? 1 : b > 0.68 ? 3 : 2;
        if (r < 0.06) i = 0; else if (r > 0.95) i = 4;
        break;
      }
      case "forest": case "jungle": i = b < 0.45 ? 0 : b > 0.75 ? 2 : 1; if (r > 0.93) i = 3; break;
      case "swamp": i = b < 0.32 ? -1 : r > 0.9 ? 3 : b > 0.7 ? 2 : 1; break;
      case "volcano": i = r < 0.04 ? -2 : b < 0.4 ? 0 : r > 0.92 ? 3 : 1; break;
      case "city": i = (y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 2) % 4 === 0) ? 1 : r < 0.1 ? 3 : 2; break;
      case "ruins": i = r < 0.07 ? 0 : b > 0.72 ? 3 : 2; break;
      case "farmland": i = (y % 4 === 0) ? 1 : b > 0.65 ? 3 : 2; if (r > 0.95) i = 4; break;
      default: {
        // Hierba: matas claras con sombra debajo
        if (r > 0.9) i = 4; else if (r < 0.08) i = 1;
        if (h(x, y - 1) > 0.9) i = Math.min(i, 1);
      }
    }
    px.push(i === -1 ? "#3c5a4e" : i === -2 ? "#ff7a2a" : pal[Math.max(0, Math.min(4, i))]);
  }
  return px;
}

/** <pattern> de suelo para un terreno. */
export function groundPattern(id, pattern, color) {
  const px = groundPixels(pattern, color);
  let rects = "";
  for (let y = 0; y < TILE; y++) {
    let x = 0;
    while (x < TILE) {
      const col = px[y * TILE + x];
      let len = 1;
      while (x + len < TILE && px[y * TILE + x + len] === col) len++;
      rects += `<rect x="${x * PX}" y="${y * PX}" width="${len * PX}" height="${PX}" fill="${col}"/>`;
      x += len;
    }
  }
  return `<pattern id="${id}" width="${TILE * PX}" height="${TILE * PX}" patternUnits="userSpaceOnUse" shape-rendering="crispEdges">${rects}</pattern>`;
}

/** Texturas de las paredes 2,5D: estratos de tierra y agua profunda. */
export const SIDE_DEFS = (() => {
  const strata = ["#5b4632", "#4b3a2a", "#5b4632", "#3e2f22", "#4b3a2a", "#34281d"];
  let earth = "";
  strata.forEach((c, i) => { earth += `<rect x="0" y="${i * PX * 2}" width="${TILE * PX}" height="${PX * 2}" fill="${c}"/>`; });
  for (let i = 0; i < 10; i++) earth += `<rect x="${((i * 37) % TILE) * PX}" y="${((i * 23) % 12) * PX}" width="${PX * 2}" height="${PX}" fill="#6e5a44"/>`;
  let deep = `<rect width="${TILE * PX}" height="${12 * PX}" fill="#173a6e"/>`;
  for (let i = 0; i < 8; i++) deep += `<rect x="${((i * 5) % TILE) * PX}" y="${((i * 7) % 12) * PX}" width="${PX}" height="${PX * 3}" fill="#235092"/>`;
  return `<pattern id="af-px-earth" width="${TILE * PX}" height="${12 * PX}" patternUnits="userSpaceOnUse" shape-rendering="crispEdges">${earth}</pattern>
<pattern id="af-px-deep" width="${TILE * PX}" height="${12 * PX}" patternUnits="userSpaceOnUse" shape-rendering="crispEdges">${deep}</pattern>`;
})();

/**
 * Paredes visibles bajo un hexágono de punta arriba: las dos caras de abajo, extruidas hacia abajo.
 * Devuelve [cara izquierda, cara derecha] como listas de puntos.
 */
export function hexSides(cx, cy, size, depth) {
  const c = a => [cx + size * Math.cos((Math.PI / 180) * a), cy + size * Math.sin((Math.PI / 180) * a)];
  const [r, m, l] = [c(30), c(90), c(150)];
  const f = pts => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return [f([l, m, [m[0], m[1] + depth], [l[0], l[1] + depth]]), f([m, r, [r[0], r[1] + depth], [m[0], m[1] + depth]])];
}

/* ---------------- Ciudad ---------------- */

/** Casillas especiales de la ciudad en pixel art. */
export function pixelCell(type, x, y, s) {
  const id = { road: "af-px-road", plaza: "af-px-plaza", water: "af-px-water", wall: "af-px-wall", garden: "af-px-garden", blocked: "af-px-blocked" }[type];
  if (!id) return "";
  const extra = type === "garden" ? `<use href="#af-s-tree" x="${x + s * 0.12}" y="${y + s * 0.05}" width="${s * 0.42}" height="${s * 0.42}"/><use href="#af-s-tree" x="${x + s * 0.46}" y="${y + s * 0.45}" width="${s * 0.42}" height="${s * 0.42}"/>`
    : type === "blocked" ? `<use href="#af-s-rock" x="${x + s * 0.2}" y="${y + s * 0.35}" width="${s * 0.6}" height="${s * 0.35}"/>` : "";
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="url(#${id})" shape-rendering="crispEdges"/>${extra}`;
}

/** Texturas de las casillas de ciudad (adoquines, losas, agua, muro, jardín, roca). */
export const CITY_DEFS = [
  groundPattern("af-px-road", "city", "#8b8170"),
  groundPattern("af-px-plaza", "city", "#c9b994"),
  groundPattern("af-px-water", "lake", "#3d78b5"),
  groundPattern("af-px-wall", "city", "#6a645c"),
  groundPattern("af-px-garden", "plains", "#5f9a4a"),
  groundPattern("af-px-blocked", "mountains", "#3a3530")
].join("");

/** Bisel de pixel art (luz arriba e izquierda, sombra abajo y derecha) para baldosas rectangulares. */
export function bevel(x, y, w, h, color, t = 3) {
  const hi = shade(color, 0.3), lo = shade(color, -0.35);
  return `<g shape-rendering="crispEdges"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${safeColor(color)}"/>`
    + `<rect x="${x}" y="${y}" width="${w}" height="${t}" fill="${hi}"/><rect x="${x}" y="${y}" width="${t}" height="${h}" fill="${hi}"/>`
    + `<rect x="${x}" y="${y + h - t}" width="${w}" height="${t}" fill="${lo}"/><rect x="${x + w - t}" y="${y}" width="${t}" height="${h}" fill="${lo}"/>`
    + `<rect x="${x - 1}" y="${y - 1}" width="${w + 2}" height="${h + 2}" fill="none" stroke="${P.k}" stroke-width="1.5"/></g>`;
}

/** Cielo por bandas (sin degradado suave) y montañas escalonadas para la vista de ciudad tipo Heroes. */
export function heroesBackdrop(W, H, sky, tc) {
  let out = `<g shape-rendering="crispEdges">`;
  const bands = 10, top = 400;
  const mix = (a, b, t) => {
    const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const [x, y] = [p(a), p(b)];
    return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
  };
  for (let i = 0; i < bands; i++) out += `<rect x="0" y="${(top / bands) * i}" width="${W}" height="${top / bands + 1}" fill="${mix(sky[0], sky[1], i / (bands - 1))}"/>`;
  // Dos cordilleras escalonadas en columnas de 12 unidades
  const ridge = (base, amp, freq, phase, color) => {
    let r = "";
    for (let x = 0; x < W; x += 12) {
      const hgt = Math.round((amp * (0.55 + 0.45 * Math.sin(x * freq + phase) * Math.cos(x * freq * 0.37 + phase * 2))) / 6) * 6;
      r += `<rect x="${x}" y="${base - hgt}" width="12" height="${hgt + 40}" fill="${color}"/>`;
      if (amp > 100 && hgt > amp * 0.72) r += `<rect x="${x}" y="${base - hgt}" width="12" height="12" fill="#eef3f8"/>`;
    }
    return r;
  };
  out += ridge(330, 150, 0.011, 1.3, shade(tc, -0.5));
  out += ridge(375, 70, 0.02, 0.4, shade(tc, -0.28));
  // Suelo por bandas
  const g = [shade(tc, 0.08), shade(tc, -0.05), shade(tc, -0.18), shade(tc, -0.3)];
  g.forEach((c, i) => { out += `<rect x="0" y="${390 + i * ((H - 390) / g.length)}" width="${W}" height="${(H - 390) / g.length + 1}" fill="${c}"/>`; });
  return out + "</g>";
}
