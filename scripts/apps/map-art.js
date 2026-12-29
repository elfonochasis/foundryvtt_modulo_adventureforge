/**
 * Arte vectorial del mapa del reino: símbolos SVG reutilizables (árboles, picos, olas, casas…),
 * decoración procedural de cada hexágono según el estilo del terreno y piezas de la vista de ciudad.
 * Todo devuelve texto SVG; el mapa lo inserta en su <svg>.
 */

/** <defs> comunes: degradados de relieve y símbolos. Se insertan una vez por dibujo. */
export const MAP_DEFS = `
<radialGradient id="af-shade" cx="35%" cy="28%" r="80%">
  <stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity="0.38"/>
</radialGradient>
<linearGradient id="af-tile" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#000" stop-opacity="0.25"/>
</linearGradient>
<pattern id="af-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
  <rect width="8" height="8" fill="#e0b040" opacity="0.25"/><line x1="0" y1="0" x2="0" y2="8" stroke="#2a2010" stroke-width="3" opacity="0.45"/>
</pattern>
<pattern id="af-stripes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
  <line x1="0" y1="0" x2="0" y2="6" stroke="#fff" stroke-width="2" opacity="0.35"/>
</pattern>
<filter id="af-drop" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1" flood-color="#000" flood-opacity="0.55"/></filter>
<symbol id="af-s-tree" viewBox="-10 -16 20 20"><rect x="-1.2" y="-2" width="2.4" height="5" fill="#5a3b1e"/><circle cx="0" cy="-7" r="6" fill="#2f5e2a"/><circle cx="-2" cy="-9" r="3.2" fill="#4c8a3e"/><circle cx="2.6" cy="-6" r="2.4" fill="#26501f"/></symbol>
<symbol id="af-s-pine" viewBox="-10 -18 20 22"><rect x="-1" y="0" width="2" height="3" fill="#4a3018"/><path d="M0 -17 L6 -7 H3 L8 0 H-8 L-3 -7 H-6 Z" fill="#24513a"/><path d="M0 -17 L-6 -7 H-3 L-8 0 H0 Z" fill="#336b4b"/></symbol>
<symbol id="af-s-snowpine" viewBox="-10 -18 20 22"><rect x="-1" y="0" width="2" height="3" fill="#4a3018"/><path d="M0 -17 L6 -7 H3 L8 0 H-8 L-3 -7 H-6 Z" fill="#2f5546"/><path d="M0 -17 L3 -12 L1 -11 L-1 -12.5 L-3 -12 Z M-3 -7 L3 -7 L5 -4 L1 -5 L-2 -4 L-5 -4 Z" fill="#f4f8fb"/></symbol>
<symbol id="af-s-palm" viewBox="-10 -18 20 22"><path d="M0 3 C1 -4 0 -9 -1 -12" stroke="#6b4a22" stroke-width="1.8" fill="none"/><path d="M-1 -12 C-6 -15 -9 -11 -10 -8 C-6 -11 -3 -11 -1 -12 Z M-1 -12 C4 -16 8 -12 9 -9 C5 -12 2 -12 -1 -12 Z M-1 -12 C-3 -17 1 -18 3 -17 C0 -16 -1 -14 -1 -12 Z" fill="#2f7a3a"/><circle cx="-1" cy="-12" r="1.2" fill="#6b4a22"/></symbol>
<symbol id="af-s-peak" viewBox="-14 -20 28 22"><path d="M0 -19 L13 2 H-13 Z" fill="#7d7d84"/><path d="M0 -19 L13 2 H2 L3 -6 Z" fill="#5d5d64"/><path d="M0 -19 L4.6 -11.6 L2 -10 L0 -12 L-2 -9.6 L-4.6 -11.6 Z" fill="#f4f6f8"/></symbol>
<symbol id="af-s-hill" viewBox="-12 -9 24 10"><path d="M-11 1 C-7 -9 7 -9 11 1 Z" fill="#8f7a45"/><path d="M-8 -2 C-5 -7 1 -8 4 -6" stroke="#c9b27a" stroke-width="1.4" fill="none" stroke-linecap="round"/></symbol>
<symbol id="af-s-tuft" viewBox="-5 -6 10 7"><path d="M-3 1 L-2 -4 M0 1 L0 -5 M3 1 L2 -4" stroke="#5f7f2a" stroke-width="1.2" stroke-linecap="round"/></symbol>
<symbol id="af-s-field" viewBox="-10 -6 20 12"><path d="M-9 -5 H9 L7 5 H-11 Z" fill="#d4c068"/><path d="M-8 -2.5 H8.5 M-9 0 H8 M-10 2.5 H7.5" stroke="#a08a38" stroke-width="0.9"/></symbol>
<symbol id="af-s-reed" viewBox="-6 -10 12 11"><ellipse cx="0" cy="0" rx="6" ry="1.6" fill="#3c5e64" opacity="0.8"/><path d="M-2 0 V-7 M0 0 V-9 M2 0 V-6" stroke="#6b7a3a" stroke-width="0.9"/><rect x="-0.7" y="-10" width="1.4" height="3" rx="0.7" fill="#6b4a22"/></symbol>
<symbol id="af-s-dune" viewBox="-10 -4 20 5"><path d="M-10 1 C-5 -4 3 -4 10 1" stroke="#b39a5a" stroke-width="1.3" fill="none"/><path d="M-6 0.5 C-2 -2 2 -2 5 0.5" stroke="#ecdcaa" stroke-width="0.9" fill="none"/></symbol>
<symbol id="af-s-wave" viewBox="-8 -3 16 4"><path d="M-8 0 Q-6 -2.4 -4 0 T0 0 T4 0 T8 0" stroke="#d7ecff" stroke-width="1.1" fill="none" stroke-linecap="round" opacity="0.85"/></symbol>
<symbol id="af-s-house" viewBox="-7 -10 14 11"><rect x="-5" y="-5" width="10" height="6" fill="#e4d4b4"/><path d="M-6.5 -4.5 L0 -10 L6.5 -4.5 Z" fill="#a8452f"/><rect x="-1.2" y="-2" width="2.4" height="3" fill="#5a3b1e"/></symbol>
<symbol id="af-s-tower" viewBox="-5 -15 10 16"><rect x="-3.5" y="-11" width="7" height="12" fill="#cfc6b6"/><path d="M-4.5 -11 V-14 H-2.5 V-12.5 H-1 V-14 H1 V-12.5 H2.5 V-14 H4.5 V-11 Z" fill="#b2a896"/><rect x="-1" y="-8" width="2" height="3" fill="#3a2a1a"/></symbol>
<symbol id="af-s-volcano" viewBox="-14 -20 28 22"><path d="M-13 2 L-4 -14 H4 L13 2 Z" fill="#4a3530"/><path d="M4 -14 L13 2 H3 Z" fill="#33231f"/><path d="M-4 -14 H4 L2 -11 L0 -13 L-2 -11 Z" fill="#ff6a2a"/><circle cx="1" cy="-18" r="2.4" fill="#9a9090" opacity="0.6"/><circle cx="4" cy="-20" r="1.8" fill="#9a9090" opacity="0.45"/></symbol>
<symbol id="af-s-ruin" viewBox="-8 -12 16 13"><rect x="-6" y="-8" width="3" height="9" fill="#c4baa8"/><rect x="3" y="-11" width="3" height="12" fill="#c4baa8"/><path d="M-1 1 V-4 L1 -5 V1 Z" fill="#a79c88"/><rect x="-7" y="0" width="14" height="1.6" fill="#8a7f6c"/></symbol>
<symbol id="af-s-rock" viewBox="-5 -4 10 5"><path d="M-4.5 1 L-2.5 -3 L1.5 -3.6 L4.5 1 Z" fill="#8a8a8a"/><path d="M1.5 -3.6 L4.5 1 H1 Z" fill="#666"/></symbol>
<symbol id="af-s-flake" viewBox="-3 -3 6 6"><path d="M0 -2.6 V2.6 M-2.2 -1.3 L2.2 1.3 M-2.2 1.3 L2.2 -1.3" stroke="#fff" stroke-width="0.8" stroke-linecap="round"/></symbol>
<symbol id="af-s-boat" viewBox="-6 -8 12 9"><path d="M-5 -1 H5 L3 1 H-3 Z" fill="#6b4a22"/><path d="M0 -8 V-1 M0 -8 L4 -2 H0" stroke="#3a2a1a" stroke-width="0.6" fill="#f4ecd8"/></symbol>
<symbol id="af-s-skull" viewBox="-6 -6 12 12"><path d="M0 -5.5 C4 -5.5 5 -2.5 5 -0.5 C5 1.5 3.6 2 3.6 3.4 H-3.6 C-3.6 2 -5 1.5 -5 -0.5 C-5 -2.5 -4 -5.5 0 -5.5 Z" fill="#f2ede4"/><circle cx="-2" cy="-0.6" r="1.4" fill="#2a2020"/><circle cx="2" cy="-0.6" r="1.4" fill="#2a2020"/><path d="M-1.6 3.4 V5 M0 3.4 V5 M1.6 3.4 V5" stroke="#f2ede4" stroke-width="1"/></symbol>
<symbol id="af-s-lock" viewBox="-6 -7 12 13"><path d="M-3 -1 V-3.5 A3 3 0 0 1 3 -3.5 V-1" stroke="#cfc6b6" stroke-width="1.5" fill="none"/><rect x="-4.5" y="-1" width="9" height="7" rx="1.2" fill="#cfc6b6"/><circle cx="0" cy="2" r="1.1" fill="#3a332c"/></symbol>
`;

/** Qué símbolos lleva cada estilo: [símbolo, cuántos, tamaño relativo]. */
const DECOR = {
  plains: [["af-s-tuft", 7, 0.13], ["af-s-tree", 1, 0.22]],
  farmland: [["af-s-field", 4, 0.28], ["af-s-house", 1, 0.2], ["af-s-tuft", 2, 0.12]],
  forest: [["af-s-tree", 7, 0.3], ["af-s-pine", 4, 0.3]],
  jungle: [["af-s-palm", 7, 0.32], ["af-s-tree", 3, 0.28]],
  hills: [["af-s-hill", 5, 0.34], ["af-s-tuft", 2, 0.12]],
  mountains: [["af-s-peak", 4, 0.48], ["af-s-rock", 2, 0.14]],
  tundra: [["af-s-snowpine", 4, 0.28], ["af-s-flake", 6, 0.08], ["af-s-rock", 2, 0.13]],
  swamp: [["af-s-reed", 6, 0.2], ["af-s-tree", 1, 0.22]],
  desert: [["af-s-dune", 6, 0.32], ["af-s-rock", 1, 0.13]],
  volcano: [["af-s-volcano", 1, 0.62], ["af-s-rock", 4, 0.14]],
  coast: [["af-s-wave", 5, 0.26], ["af-s-boat", 1, 0.2], ["af-s-tuft", 2, 0.12]],
  lake: [["af-s-wave", 8, 0.28], ["af-s-boat", 1, 0.2]],
  city: [["af-s-house", 7, 0.22], ["af-s-tower", 2, 0.24]],
  ruins: [["af-s-ruin", 3, 0.3], ["af-s-rock", 3, 0.13], ["af-s-tuft", 2, 0.12]],
  none: []
};

/** Generador pseudoaleatorio determinista (el mismo hexágono siempre se dibuja igual). */
function rand(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (q, r) => ((q * 73856093) ^ (r * 19349663) ^ 0x5bd1e995) >>> 0;

/**
 * Decoración de un hexágono (sin el fondo). Deja libre el centro (fichas) y la franja del nombre.
 * Devuelve texto SVG de <use> ordenados por profundidad.
 */
export function hexDecor(pattern, cx, cy, size, q, r, { dense = 1, scale = 1 } = {}) {
  const spec = DECOR[pattern] ?? DECOR.plains;
  const rnd = rand(hash(q, r));
  const items = [];
  for (const [sym, count, rel] of spec) {
    const n = Math.max(0, Math.round(count * dense));
    for (let i = 0, tries = 0; i < n && tries < 40; tries++) {
      // Punto dentro del hexágono interior
      const ang = rnd() * Math.PI * 2, rad = Math.sqrt(rnd()) * size * 0.7;
      const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad * 0.92;
      if (Math.abs(x) > size * 0.78 || Math.abs(y) > size * 0.66 || Math.abs(x) * 0.577 + Math.abs(y) > size * 0.78) continue;
      if (Math.hypot(x, y + size * 0.05) < size * 0.26 && sym !== "af-s-volcano") continue; // centro libre (fichas)
      if (y > size * 0.26 && y < size * 0.58 && Math.abs(x) < size * 0.55) continue; // nombre
      const s = size * rel * scale * (0.8 + rnd() * 0.4);
      items.push({ sym, x: cx + x, y: cy + y, s });
      i++;
    }
  }
  if (pattern === "volcano") { items.length = 0; items.push({ sym: "af-s-volcano", x: cx, y: cy - size * 0.12, s: size * 0.62 * scale }); }
  items.sort((a, b) => a.y - b.y);
  return items.map(it => `<use href="#${it.sym}" x="${(it.x - it.s / 2).toFixed(1)}" y="${(it.y - it.s * 0.85).toFixed(1)}" width="${it.s.toFixed(1)}" height="${it.s.toFixed(1)}"/>`).join("");
}

/** Mezcla un color #rrggbb con blanco (k>0) o negro (k<0). */
// Los colores llegan de datos editables o importados y acaban dentro de atributos SVG: sólo se dejan pasar caracteres de color CSS
export const safeColor = c => /^[#\w(),.%\s-]+$/.test(String(c ?? "")) ? String(c) : "#6a6a6a";

export function shade(hex, k) {
  const m = String(hex ?? "").match(/^#?([0-9a-f]{6})$/i);
  if (!m) return safeColor(hex);
  const n = parseInt(m[1], 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map(c => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
  return `#${ch.map(c => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Contenido de una casilla especial de la ciudad (calle, plaza, agua…). */
export function cellArt(type, x, y, s) {
  const c = { x: x + s / 2, y: y + s / 2 };
  switch (type) {
    case "road": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#8b8170"/><line x1="${x + 4}" y1="${c.y}" x2="${x + s - 4}" y2="${c.y}" stroke="#d8cfb8" stroke-width="1.5" stroke-dasharray="4 4"/>`;
    case "plaza": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#c9b994"/><path d="M${x} ${c.y} H${x + s} M${c.x} ${y} V${y + s}" stroke="#a8977a" stroke-width="1"/><circle cx="${c.x}" cy="${c.y}" r="${s * 0.14}" fill="#7aa6c8" stroke="#a8977a"/>`;
    case "water": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#3d78b5"/><use href="#af-s-wave" x="${x + s * 0.15}" y="${y + s * 0.2}" width="${s * 0.6}" height="${s * 0.3}"/><use href="#af-s-wave" x="${x + s * 0.3}" y="${y + s * 0.55}" width="${s * 0.6}" height="${s * 0.3}"/>`;
    case "wall": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#5f5a55"/><path d="M${x} ${y + s * 0.3} h${s / 6} v-${s * 0.15} h${s / 6} v${s * 0.15} h${s / 6} v-${s * 0.15} h${s / 6} v${s * 0.15} h${s / 6} v-${s * 0.15} h${s / 6}" fill="none" stroke="#8a847c" stroke-width="2"/>`;
    case "garden": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#5f9a4a"/><use href="#af-s-tree" x="${x + s * 0.15}" y="${y + s * 0.1}" width="${s * 0.4}" height="${s * 0.4}"/><use href="#af-s-tree" x="${x + s * 0.5}" y="${y + s * 0.45}" width="${s * 0.4}" height="${s * 0.4}"/>`;
    case "blocked": return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#2e2a26"/><use href="#af-s-rock" x="${x + s * 0.2}" y="${y + s * 0.35}" width="${s * 0.6}" height="${s * 0.35}"/>`;
    default: return "";
  }
}
