/**
 * Genera los iconos del módulo (assets/icons) a partir de game-icons.net (CC BY 3.0).
 * Uso: npm i @iconify-json/game-icons && node tools/build-icons.mjs [ruta a icons.json]
 * Estilos: «badge» (ficha con fondo degradado y glifo claro) y «glyph» (sólo glifo claro con contorno).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = process.argv[2] ?? path.join(ROOT, "node_modules/@iconify-json/game-icons/icons.json");
const ICONS = JSON.parse(fs.readFileSync(SRC, "utf8")).icons;

const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map(c => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k)));
  return `#${ch.map(c => c.toString(16).padStart(2, "0")).join("")}`;
};
const body = name => {
  const ic = ICONS[name];
  if (!ic) throw new Error(`Falta el icono ${name}`);
  return ic.body.replace(/fill="(#fff|#000|currentColor)"/g, "");
};

/** Ficha: fondo con degradado radial, bisel y glifo con sombra. */
function badge(name, color, glyph = "#f6ead0") {
  const id = name.replace(/[^a-z0-9]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><radialGradient id="g${id}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(color, 0.28)}"/><stop offset="0.6" stop-color="${color}"/><stop offset="1" stop-color="${shade(color, -0.55)}"/></radialGradient>
<filter id="s${id}" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#000" flood-opacity="0.55"/></filter></defs>
<rect x="8" y="8" width="496" height="496" rx="84" fill="url(#g${id})"/>
<rect x="22" y="22" width="468" height="468" rx="72" fill="none" stroke="#fff" stroke-opacity="0.16" stroke-width="6"/>
<rect x="8" y="8" width="496" height="496" rx="84" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="10"/>
<g transform="translate(76 70) scale(0.7)" fill="${glyph}" filter="url(#s${id})">${body(name)}</g>
</svg>`;
}

/** Glifo claro con contorno oscuro, fondo transparente (para fichas de color: edificios, estandartes). */
function glyph(name, color = "#fbf1d6") {
  const b = body(name);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<g transform="translate(36 36) scale(0.86)"><g fill="#1c130a" stroke="#1c130a" stroke-width="34" stroke-linejoin="round" opacity="0.85">${b}</g><g fill="${color}">${b}</g></g>
</svg>`;
}

const STEEL = "#3e5068", CRIMSON = "#7a2222", PARCH = "#8a6a3a";
const CATALOG = {
  units: { style: "badge", color: STEEL, items: {
    levy: "pitchfork", spearmen: "pikeman", swordsmen: "swordman", archers: "bowman", crossbowmen: "crossbow", lightCavalry: "cavalry", knights: "mounted-knight",
    catapult: "catapult", ogre: "ogre", mage: "wizard-face", dragon: "dragon-head", warship: "galleon", elephant: "elephant", griffin: "griffin-symbol",
    skeletons: "skeleton", scouts: "hood", berserkers: "barbarian", heavyInfantry: "visored-helm", ram: "spiked-wall", axemen: "battle-axe"
  } },
  buildings: { style: "glyph", items: {
    farm: "barn", largeFarm: "farmer", mill: "windmill", market: "shop", bazaar: "coins-pile", harbour: "anchor", mine: "mining", barracks: "barracks-tent",
    keep: "castle", watchtower: "watchtower", temple: "church", library: "bookshelf", theatre: "drama-masks", workshop: "anvil", tavern: "tavern-sign",
    granary: "granary", lighthouse: "lighthouse", hospital: "hospital", graveyard: "graveyard", fountain: "fountain", obelisk: "obelisk", walls: "stone-wall",
    palisade: "palisade", bank: "bank", guild: "scroll-unfurled", sawmill: "circular-saw", quarry: "stone-pile", portal: "magic-portal", academy: "open-book",
    stable: "horse-head", house: "house", hut: "hut", shrine: "greek-temple", pavilion: "medieval-pavilion", ruins: "castle-ruins", gate: "drawbridge",
    tower: "stone-tower", alchemist: "cauldron", camp: "campfire"
  } },
  threats: { style: "badge", items: {
    bandits: ["hood", "#7a3d1e"], monsters: ["troll", "#5a2a6a"], rebels: ["revolt", "#8a2a1a"], plague: ["plague-doctor-profile", "#4a5a1a"],
    undead: ["raise-zombie", "#3a4a5a"], invasion: ["battle-axe", "#6a1a1a"], cult: ["cultist", "#3a1a4a"], custom: ["hazard-sign", "#7a5a1a"],
    dragon: ["dragon-head", "#7a1a1a"], goblins: ["goblin-head", "#3a5a2a"], orcs: ["orc-head", "#4a3a1a"], hydra: ["hydra", "#1a4a4a"], kraken: ["kraken-tentacle", "#1a3a5a"]
  } },
  resources: { style: "badge", items: {
    gold: ["coins", "#b8862a"], grain: ["wheat", "#7a9a2a"], timber: ["wood-pile", "#6a4526"], stone: ["stone-block", "#66666c"], influence: ["crown", "#6a3d8a"],
    unrest: ["angry-eyes", "#9a2a2a"], supplies: ["knapsack", "#7a5a32"], water: ["water-drop", "#2a5f9e"], torches: ["torch", "#b8662a"], morale: ["heart-plus", "#a2324a"],
    mana: ["crystal-ball", "#2f4ab5"], sanity: ["brain", "#5a2f8a"], inspiration: ["sun", "#c0902a"], renown: ["laurel-crown", "#a0662a"], iron: ["metal-bar", "#4a5868"],
    gems: ["gems", "#1a8a8a"], goldBars: ["gold-bar", "#b8862a"], food: ["bread", "#a8783a"], meat: ["meat", "#8a3a2a"], ore: ["ore", "#5a4a3a"]
  } },
  banners: { style: "glyph", items: {
    castle: "castle", tower: "stone-tower", lion: "lion", eagle: "eagle-emblem", wolf: "wolf-head", stag: "deer", raven: "raven", dragon: "dragon-head",
    griffin: "griffin-symbol", unicorn: "unicorn", bear: "bear-head", boar: "boar", rose: "rose", fleur: "fleur-de-lys", sun: "heraldic-sun", moon: "moon",
    oak: "oak", swords: "crossed-swords", crown: "crown", shield: "checked-shield"
  } },
  presets: { style: "badge", items: {
    quest: ["scroll-unfurled", PARCH], faction: ["flag-objective", "#3a4a7a"], achievement: ["trophy-cup", "#a07a1a"], rumor: ["quill-ink", "#4a3a5a"],
    blacksmith: ["anvil-impact", "#4a4a52"], apothecary: ["potion-ball", "#2a6a4a"], tavern: ["beer-stein", "#8a5a2a"], blackMarket: ["price-tag", "#2a2a32"],
    temple: ["church", "#6a5a3a"], chest: ["chest", "#6a4a26"], lockedChest: ["locked-chest", "#5a4a3a"], trappedChest: ["trap-mask", "#6a2a2a"],
    supplies: ["barrel", "#6a4a2a"], stash: ["knapsack", "#4a4a3a"], hiddenCache: ["open-chest", "#3a3a4a"], mimic: ["mimic-chest", "#5a1a2a"],
    clock: ["sands-of-time", "#5a3a6a"], calendar: ["sundial", "#4a5a6a"], map: ["treasure-map", "#7a6a3a"], travel: ["compass", "#2a5a6a"],
    battle: ["sword-clash", CRIMSON], army: ["flag-objective", STEEL], realm: ["throne-king", "#6a3d8a"], recipe: ["cauldron", "#3a5a3a"],
    downtime: ["campfire", "#8a4a1a"], bank: ["two-coins", "#8a6a1a"], board: ["hanging-sign", "#6a4a2a"], network: ["eagle-emblem", "#3a4a5a"]
  } }
};

const out = path.join(ROOT, "assets/icons");
const catalog = {};
let n = 0;
for (const [folder, def] of Object.entries(CATALOG)) {
  fs.mkdirSync(path.join(out, folder), { recursive: true });
  catalog[folder] = [];
  for (const [key, spec] of Object.entries(def.items)) {
    const [name, color] = Array.isArray(spec) ? spec : [spec, def.color];
    const svg = def.style === "badge" ? badge(name, color) : glyph(name);
    fs.writeFileSync(path.join(out, folder, `${key}.svg`), svg.replace(/\n/g, ""));
    catalog[folder].push(key);
    n++;
  }
}
fs.writeFileSync(path.join(out, "catalog.json"), JSON.stringify(catalog, null, 1));
console.log(`${n} iconos en ${out}`);
