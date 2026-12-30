/**
 * Adventure Forge - Mapa pintado: losetas de assets/tiles (arte de The Battle for Wesnoth, GPL-2.0-or-later,
 * compuestas con tools/tiles-wesnoth.py). Cada juego de terreno tiene VARIANTS losetas; la casilla elige una fija.
 */
import { ISO } from "./iso-layout.js";

const DIR = "modules/adventure-forge/assets/tiles";
const VARIANTS = 3;
const SETS = new Set(["plains", "steppe", "farmland", "forest", "taiga", "jungle", "hills", "badlands", "mountains", "tundra", "glacier",
  "swamp", "desert", "volcano", "coast", "lake", "city", "ruins"]);
// Caja de la loseta en radios de hexágono (lienzo de 176×208 px con el centro en 88,136 y radio 64)
const BOX = { x: -88 / 64, y: -136 / 64, w: 176 / 64, h: 208 / 64 };
const hash = (q, r) => ((q * 73856093) ^ (r * 19349663) ^ 0x5bd1e995) >>> 0;

/** Juego de losetas de un terreno: su estilo y, para los que comparten estilo (estepa, taiga, glaciar…), su color. */
export function tileSet(pattern, color) {
  const m = /^#?([0-9a-f]{6})$/i.exec(color ?? "");
  if (m) {
    const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (pattern === "plains" && r > g * 0.93) return "steppe";
    if (pattern === "forest" && b > r * 1.15) return "taiga";
    if (pattern === "hills" && r > g * 1.3) return "badlands";
    if (pattern === "tundra" && Math.min(r, g, b) > 232) return "glacier";
  }
  return SETS.has(pattern) ? pattern : "plains";
}

/** Atributos del <image> de una casilla centrada en (x, y) con hexágonos de radio size. */
export function tileImage(pattern, color, q, r, x, y, size) {
  return { href: `${DIR}/${tileSet(pattern, color)}-${hash(q, r) % VARIANTS}.webp`, x: (x + BOX.x * size).toFixed(1), y: (y + BOX.y * size).toFixed(1),
    width: (BOX.w * size).toFixed(1), height: (BOX.h * size).toFixed(1), class: "af-pt-tile" };
}

/** Castillo de las capitales, con la misma caja que una loseta. */
export const castleImage = (x, y, size) => ({ href: `${DIR}/castle.webp`, x: (x + BOX.x * size).toFixed(1), y: (y + BOX.y * size).toFixed(1),
  width: (BOX.w * size).toFixed(1), height: (BOX.h * size).toFixed(1), class: "af-pt-tile af-pt-castle" });

/* ---------------- Ciudades ---------------- */

// Icono del plano (assets/icons/buildings/<id>.svg) → edificio pintado (assets/tiles/bld/<clave>.webp)
const BLD = {
  academy: "school", alchemist: "distillery", apiary: "apiary", aqueduct: "well", archeryRange: "barracks", arena: "tent", bakery: "bakery", bank: "townhouse",
  barracks: "barracks", bathhouse: "bath", bazaar: "stall", beacon: "beacon", blacksmith: "smithy", brewery: "brewery", butchery: "butchery", camp: "camp",
  caravanserai: "depot", clocktower: "lighthouse", courthouse: "temple", embassy: "estate", falconry: "hunter", farm: "farm", fishery: "fishery", fortress: "keep",
  foundry: "foundry", fountain: "well", gate: "keep", goldMine: "mine", granary: "storehouse", graveyard: "mausoleum", greenhouse: "herbs", guild: "townhouse",
  harbour: "harbour", herbGarden: "herbs", hospital: "hospital", house: "house", hut: "hut", jeweler: "shop", keep: "keep", kennels: "hunter", largeFarm: "field",
  library: "school", lighthouse: "lighthouse", lumberCamp: "lumber", mageTower: "lighthouse", manor: "estate", market: "market", mausoleum: "mausoleum",
  mercenaryGuild: "armoury", mill: "windmill", mine: "mine", mint: "smelter", monastery: "church", obelisk: "obelisk", observatory: "lighthouse", orchard: "vineyard",
  palisade: "watchtower", pasture: "pasture", pavilion: "pavilion", portal: "portal", prison: "mason", quarry: "quarry", ruins: "ruin", saltworks: "saltworks",
  sawmill: "lumber", school: "school", shipyard: "shipyard", shrine: "chapel", smelter: "charcoal", stable: "cattle", tannery: "weaver", tavern: "tavern",
  temple: "church", theatre: "pavilion", thievesGuild: "shop", throneHall: "temple", tower: "watchtower", tradingPost: "depot", vineyard: "vineyard", walls: "keep",
  warehouse: "warehouse", watchtower: "watchtower", watermill: "windmill", weaver: "weaver", well: "well", workshop: "mason"
};

/** Imagen pintada de un edificio a partir del icono de su plano; null si el plano usa otra imagen. */
export function buildingSprite(img) {
  const m = /icons\/buildings\/(\w+)\.svg$/.exec(img ?? "");
  return m && BLD[m[1]] ? `${DIR}/bld/${BLD[m[1]]}.webp` : null;
}

/** Ayuntamiento de la vista isométrica: crece con el desarrollo (campamento, plaza de madera, de entramado, de piedra). */
export const hallSprite = dev => `hall-${Math.max(0, Math.min(3, Math.ceil(dev / 2) - 1))}`;
export const GROUND = `${DIR}/ground`;

/* ---------------- Vista isométrica (tools/tiles-iso.py) ---------------- */
export { ISO };
export const ISO_ART = { ground: `${DIR}/iso/ground.webp`, front: `${DIR}/iso/front.webp`, wallBack: `${DIR}/iso/wall-back.webp`, wallFront: `${DIR}/iso/wall-front.webp` };
// Los de Wesnoth no son isométricos: se apoyan como si ocuparan dos casillas
const FLAT = new Set(["temple", "lighthouse", "mausoleum", "well", "mine", "tent", "obelisk", "portal", "stall", "ruin", "keep"]);
/**
 * Edificio isométrico a tamaño original: { href, w, h, n }, con n las casillas de lado que ocupa (su pie queda a n·16 px
 * bajo el centro de la manzana). Acepta la ruta del icono del plano o una clave («hall-2»). null si no hay imagen pintada.
 */
export function isoSprite(img) {
  const m = /icons\/buildings\/(\w+)\.svg$/.exec(img ?? "");
  const key = m ? BLD[m[1]] : img;
  const size = key && ISO.sizes[key];
  if (!size) return null;
  return { href: `${DIR}/iso/${key}.webp`, w: size[0], h: size[1], n: key.startsWith("hall-") ? 6 : FLAT.has(key) ? 2 : Math.max(1, Math.round(size[0] / ISO.TW)) };
}

const GROUND_OF = { desert: "sand", tundra: "snow", mountains: "rock", volcano: "rock", ruins: "dirt", swamp: "dirt" };
const pat = (id, name, w = 54, h = 36) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}"><image href="${DIR}/ground/${name}.webp" width="${w}" height="${h}" preserveAspectRatio="none"/></pattern>`;

/** Texturas de ciudad con los mismos id que las de pixel art, para que el resto del dibujo no cambie. */
export const cityDefs = pattern => pat("af-g-cityground", GROUND_OF[pattern] ?? "grass") + pat("af-g-citybase", "cobble") + pat("af-px-road", "cobble") + pat("af-px-plaza", "plaza")
  + pat("af-px-water", "water") + pat("af-px-wall", "rock") + pat("af-px-garden", "grass") + pat("af-px-blocked", "rock");

/** Casilla especial (calle, plaza, agua, muralla, jardín o roca) con su textura pintada. */
export function paintedCell(type, x, y, s) {
  const id = { road: "af-px-road", plaza: "af-px-plaza", water: "af-px-water", wall: "af-px-wall", garden: "af-px-garden", blocked: "af-px-blocked" }[type];
  if (!id) return "";
  const dark = type === "wall" ? 0.25 : type === "blocked" ? 0.5 : 0;
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="url(#${id})"/>${dark ? `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="#000" opacity="${dark}"/>` : ""}`;
}
