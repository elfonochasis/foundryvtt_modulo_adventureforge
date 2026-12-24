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
    skeletons: "skeleton", scouts: "hood", berserkers: "barbarian", heavyInfantry: "visored-helm", ram: "spiked-wall", axemen: "battle-axe",
    militia: "spear-hook", pikemen: "spears", halberdiers: "halberd", marines: "pirate-hat", templars: "templar-shield", guards: "guards", mercenaries: "hooded-assassin",
    samurai: "samurai-helmet", ninjas: "ninja-head", pirates: "pirate-captain", dwarfWarriors: "dwarf-helmet", elfWardens: "elf-helmet", orcWarband: "orc-head",
    goblinHorde: "goblin-head", longbowmen: "high-shot", slingers: "sling", javelineers: "thrown-spear", battleMages: "wizard-staff", clerics: "prayer",
    heavyCavalry: "black-knight-helm", horseArchers: "cloaked-figure-on-horseback", camelRiders: "camel-head", wolfRiders: "wolf-head", chariots: "chariot",
    pegasusKnights: "pegasus", ballista: "ballista", trebuchet: "trebuchet", siegeTower: "siege-tower", sappers: "mining", longships: "drakkar", galleys: "drakkar-dragon",
    warDogs: "sitting-dog", trolls: "troll", giants: "giant", minotaurs: "minotaur", centaurs: "centaur", harpies: "harpy", wyverns: "wyvern", golems: "rock-golem",
    treants: "tree-face", zombies: "shambling-zombie", ghosts: "ghost", werewolves: "werewolf", hydra: "hydra",
    hoplites: "spartan-helmet", legionaries: "roman-shield", vikings: "viking-helmet", assassins: "backstab", rangers: "bow-arrow", musketeers: "musket",
    cannons: "cannon", bearRiders: "bear-head", mammothRiders: "mammoth", lizardmen: "lizardman", gnolls: "wolf-howl", giantSpiders: "spider-alt",
    necromancers: "skull-staff", vampires: "vampire-dracula", fireElementals: "fire-silhouette", angels: "angel-wings", demons: "devil-mask",
    kraken: "kraken-tentacle", seaSerpent: "sea-serpent", druids: "oak-leaf"
  } },
  buildings: { style: "glyph", items: {
    farm: "barn", largeFarm: "farmer", mill: "windmill", market: "shop", bazaar: "coins-pile", harbour: "anchor", mine: "mining", barracks: "barracks-tent",
    keep: "castle", watchtower: "watchtower", temple: "church", library: "bookshelf", theatre: "drama-masks", workshop: "anvil", tavern: "tavern-sign",
    granary: "granary", lighthouse: "lighthouse", hospital: "hospital", graveyard: "graveyard", fountain: "fountain", obelisk: "obelisk", walls: "stone-wall",
    palisade: "palisade", bank: "bank", guild: "scroll-unfurled", sawmill: "circular-saw", quarry: "stone-pile", portal: "magic-portal", academy: "open-book",
    stable: "horse-head", house: "house", hut: "hut", shrine: "greek-temple", pavilion: "medieval-pavilion", ruins: "castle-ruins", gate: "drawbridge",
    tower: "stone-tower", alchemist: "cauldron", camp: "campfire",
    pasture: "sheep", orchard: "fruit-tree", vineyard: "grapes", apiary: "honeycomb", fishery: "fishing-boat", watermill: "water-mill", lumberCamp: "axe-in-log",
    goldMine: "gold-mine", saltworks: "salt-shaker", smelter: "furnace", blacksmith: "anvil-impact", tannery: "leather-armor", weaver: "spinning-wheel",
    jeweler: "gem-pendant", brewery: "beer-stein", tradingPost: "two-coins", caravanserai: "desert-camp", shipyard: "ship-wheel", bridge: "stone-bridge",
    aqueduct: "arch-bridge", bathhouse: "bathtub", arena: "sword-clash", monastery: "prayer", mageTower: "wizard-staff", observatory: "telescope",
    embassy: "conversation", courthouse: "scales", prison: "imprisoned", fortress: "locked-fortress", archeryRange: "archery-target",
    warehouse: "warehouse", bakery: "bread", butchery: "meat", greenhouse: "greenhouse", herbGarden: "herbs-bundle", well: "well", manor: "family-house",
    school: "graduate-cap", mint: "coins", mausoleum: "tombstone", thievesGuild: "domino-mask", mercenaryGuild: "crossed-swords", kennels: "dog-house",
    falconry: "hawk-emblem", clocktower: "sundial", foundry: "stone-crafting", throneHall: "throne-king", beacon: "torch"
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
    gems: ["gems", "#1a8a8a"], goldBars: ["gold-bar", "#b8862a"], food: ["bread", "#a8783a"], meat: ["meat", "#8a3a2a"], ore: ["ore", "#5a4a3a"],
    salt: ["salt-shaker", "#6a6a72"], spices: ["hot-spices", "#9a3a1e"], wine: ["wine-bottle", "#6a1a32"], cloth: ["rolled-cloth", "#4a3a7a"], wool: ["wool", "#8a7a5a"],
    horses: ["horse-head", "#6a4526"], furs: ["fur-shirt", "#5a3a22"], fish: ["fish-cooked", "#2a5f8e"], honey: ["honey-jar", "#a8781a"], silk: ["sewing-string", "#8a2a5a"],
    ivory: ["ivory-tusks", "#8a7a5a"], pearls: ["pearl-necklace", "#4a6a7a"], incense: ["incense", "#5a3a6a"], dyes: ["paint-bucket", "#2a3a8a"], coal: ["coal-wagon", "#2a2a2e"],
    mithril: ["gem-chain", "#4a6a9a"], arrows: ["arrow-cluster", "#6a4a2a"], weapons: ["crossed-swords", "#4a4a5a"], tools: ["toolbox", "#6a4a2a"], recruits: ["guards", "#3e5068"],
    faith: ["prayer", "#a0801a"], knowledge: ["book-cover", "#2a4a8a"], prestige: ["laurel-crown", "#8a5a1a"], arcana: ["magic-swirl", "#4a2a7a"], medicine: ["health-potion", "#2a7a4a"],
    timber: ["wood-pile", "#7a4a22"], olive: ["olive", "#6a6a22"], beer: ["beer-stein", "#a8781a"], amber: ["amber-mosquito", "#b8661a"], porcelain: ["porcelain-vase", "#3a5a8a"],
    saltpeter: ["powder", "#6a6a5a"], warhorses: ["horse-head", "#4a2a1a"], glory: ["laurel-crown", "#b8862a"], secrets: ["secret-book", "#4a2a5a"]
  } },
  banners: { style: "glyph", items: {
    castle: "castle", tower: "stone-tower", lion: "lion", eagle: "eagle-emblem", wolf: "wolf-head", stag: "deer", raven: "raven", dragon: "dragon-head",
    griffin: "griffin-symbol", unicorn: "unicorn", bear: "bear-head", boar: "boar", rose: "rose", fleur: "fleur-de-lys", sun: "heraldic-sun", moon: "moon",
    oak: "oak", swords: "crossed-swords", crown: "crown", shield: "checked-shield",
    skull: "death-skull", anvil: "anvil", star: "flat-star", medusa: "medusa-head", phoenix: "egyptian-bird", horse: "horse-head"
  } },
  presets: { style: "badge", items: {
    quest: ["scroll-unfurled", PARCH], faction: ["flag-objective", "#3a4a7a"], achievement: ["trophy-cup", "#a07a1a"], rumor: ["quill-ink", "#4a3a5a"],
    blacksmith: ["anvil-impact", "#4a4a52"], apothecary: ["potion-ball", "#2a6a4a"], tavern: ["beer-stein", "#8a5a2a"], blackMarket: ["price-tag", "#2a2a32"],
    temple: ["church", "#6a5a3a"], chest: ["chest", "#6a4a26"], lockedChest: ["locked-chest", "#5a4a3a"], trappedChest: ["trap-mask", "#6a2a2a"],
    supplies: ["barrel", "#6a4a2a"], stash: ["knapsack", "#4a4a3a"], hiddenCache: ["open-chest", "#3a3a4a"], mimic: ["mimic-chest", "#5a1a2a"],
    clock: ["sands-of-time", "#5a3a6a"], calendar: ["sundial", "#4a5a6a"], map: ["treasure-map", "#7a6a3a"], travel: ["compass", "#2a5a6a"],
    battle: ["sword-clash", CRIMSON], army: ["flag-objective", STEEL], realm: ["throne-king", "#6a3d8a"], recipe: ["cauldron", "#3a5a3a"],
    downtime: ["campfire", "#8a4a1a"], bank: ["two-coins", "#8a6a1a"], board: ["hanging-sign", "#6a4a2a"], network: ["eagle-emblem", "#3a4a5a"],
    npc: ["cowled", "#4a4a6a"], settlement: ["village", "#6a5a3a"], site: ["crypt-entrance", "#4a3a3a"], encounter: ["duel", CRIMSON],
    inn: ["tavern-sign", "#8a5a2a"], event: ["burning-meteor", "#8a4a1a"], party: ["walking-scout", "#2a5a4a"],
    generalStore: ["shop", "#6a5a2a"], armorer: ["breastplate", STEEL], bowyer: ["bow-arrow", "#5a4a2a"], jeweler: ["gem-pendant", "#2a5a7a"], magicShop: ["magic-swirl", "#3a2a7a"],
    stable: ["horse-head", "#6a4a2a"], shipwright: ["ship-wheel", "#2a4a6a"], tailor: ["sewing-needle", "#6a3a5a"], scribe: ["scroll-quill", "#4a3a5a"], herbalist: ["herbs-bundle", "#3a5a2a"],
    mapmaker: ["treasure-map", "#7a6a3a"], moneychanger: ["two-coins", "#8a6a1a"], butcher: ["meat-cleaver", "#7a2a2a"], baker: ["bread", "#8a5a2a"], leatherworker: ["leather-armor", "#6a4a2a"],
    carpenter: ["hand-saw", "#7a5a2a"], alchemist: ["bubbling-flask", "#2a6a4a"], fletcher: ["arrow-cluster", "#5a4a2a"], bookshop: ["book-pile", "#4a3a2a"], caravan: ["camel", "#8a6a3a"],
    fence: ["hooded-assassin", "#2a2a32"]
  } },
  pois: { style: "badge", items: {
    ruin: ["castle-ruins", "#6a6052"], cave: ["cave-entrance", "#4a4038"], tower: ["stone-tower", "#5a5a68"], shrine: ["greek-temple", "#7a6a3a"],
    camp: ["camping-tent", "#7a5226"], dungeon: ["dungeon-gate", "#3a3240"], monolith: ["menhir", "#5a6a6a"], grave: ["tombstone", "#4a4a4a"],
    village: ["huts-village", "#7a6a3a"], battlefield: ["crossed-swords", "#7a2a2a"], lair: ["animal-skull", "#5a3a2a"], spring: ["water-fountain", "#2a5f8e"],
    bridge: ["stone-bridge", "#5a5a52"], mine: ["mining", "#5a4a3a"], oddity: ["eye-of-horus", "#5a2a6a"]
  } },
  weather: { style: "badge", items: {
    clear: ["sun", "#c08a2a"], cloudy: ["sun-cloud", "#5a6a7a"], rain: ["heavy-rain", "#2a4a7a"], storm: ["lightning-storm", "#3a2a5a"], fog: ["fog", "#6a7078"],
    wind: ["wind-slap", "#4a6a6a"], heat: ["heat-haze", "#a04a1a"], snow: ["snowing", "#5a7a9a"], blizzard: ["tornado", "#3a4a6a"]
  } },
  crafts: { style: "badge", items: {
    foraging: ["herbs-bundle", "#4a6a2a"], hunting: ["hunting-horn", "#6a4a2a"], fishing: ["fishing-pole", "#2a5a7a"], mining: ["mining", "#5a4a3a"],
    woodcutting: ["pine-tree", "#2e5a32"], alchemy: ["cauldron", "#4a2a6a"], cooking: ["cooking-pot", "#8a5a2a"], smithing: ["anvil-impact", STEEL],
    leatherworking: ["leather-armor", "#6a4a2a"], carpentry: ["hand-saw", "#7a5a2a"], jewelcrafting: ["gem-pendant", "#2a5a7a"], tailoring: ["sewing-needle", "#6a3a5a"],
    enchanting: ["magic-swirl", "#3a2a7a"], harvest: ["meat-cleaver", "#7a2a2a"], material: ["ore", "#5a5a5a"], quality: ["diamond-ring", "#8a6a1a"],
    project: ["toolbox", "#6a4a2a"], guild: ["knight-banner", "#2a4a6a"], durability: ["broken-axe", "#6a3a2a"], repair: ["hammer-nails", STEEL],
    workshop: ["anvil", "#5a4a3a"], component: ["heart-organ", "#7a2a3a"], herb: ["herbs-bundle", "#4a6a2a"], fish: ["fishbone", "#2a5a7a"],
    hide: ["leather-armor", "#6a4a2a"], wood: ["log", "#6a4a2a"], ore: ["ore", "#5a4a3a"], gem: ["emerald", "#2a6a4a"], meat: ["knife-fork", "#7a3a2a"], stone: ["stone-block", "#5a5a5a"]
  } },
  gens: { style: "badge", items: {
    darkGift: ["pentacle", "#4a1a2a"], vignette: ["forest-camp", "#2e5a32"], dungeon: ["dungeon-gate", "#3a3240"], stronghold: ["castle", "#4a4a5a"],
    trap: ["spiky-pit", "#5a2a22"], itemHistory: ["ancient-sword", "#5a4a2a"], blackMarket: ["cloak-dagger", "#2a2a32"], dread: ["haunting", "#2a3a3a"], companion: ["paw-heart", "#5a4a2a"],
    catastrophe: ["flood", "#2a4a6a"], injury: ["arm-bandage", "#6a2a2a"], curse: ["cursed-star", "#3a1a4a"], plot: ["drama-masks", "#5a3a5a"],
    merchant: ["shop", "#6a5a2a"], hoard: ["open-treasure-chest", "#8a6a1a"], tavern: ["beer-stein", "#7a5a2a"], festival: ["party-flags", "#7a3a3a"], clock: ["hourglass", "#3a4a5a"], vassal: ["knight-banner", "#4a3a6a"],
    pockets: ["swap-bag", "#5a4a3a"], search: ["magnifying-glass", "#3a4a5a"], overheard: ["talk", "#6a4a2a"], oddjob: ["hanging-sign", "#5a5a2a"], notice: ["pin", "#6a3a2a"], chase: ["running-ninja", "#3a3a5a"],
    family: ["family-tree", "#4a5a3a"], mail: ["envelope", "#5a4a2a"], seed: ["seedling", "#2e5a32"], share: ["share", "#2a4a6a"], phase: ["sundial", "#5a4a3a"], herbs: ["herbs-bundle", "#3a5a2a"]
  } },
  companions: { style: "badge", items: {
    companion: ["paw", "#5a4a2a"], dog: ["sitting-dog", "#6a4a2a"], wolf: ["wolf-head", "#4a4a52"], cat: ["cat", "#5a4a3a"], bigcat: ["lion", "#8a6a1a"],
    bear: ["bear-head", "#5a3a22"], horse: ["horse-head", "#6a4a2a"], mule: ["donkey", "#6a5a3a"], hawk: ["hawk-emblem", "#5a4a2a"], owl: ["barn-owl", "#5a4a3a"],
    raven: ["raven", "#2a2a32"], snake: ["snake", "#3a5a2a"], boar: ["boar", "#5a3a2a"], ferret: ["seated-mouse", "#6a5a4a"], lizard: ["gecko", "#3a5a3a"]
  } },
  war: { style: "badge", items: {
    siege: ["siege-tower", "#5a3a2a"], fortress: ["locked-fortress", STEEL], upgrade: ["armor-upgrade", STEEL], poison: ["poison-bottle", "#3a5a2a"],
    ship: ["galleon", "#2a4a6a"], schematic: ["scroll-unfurled", "#6a5a3a"], room: ["castle", "#5a4a3a"], meal: ["meal", "#8a5a2a"], bounty: ["wanted-reward", "#6a3a2a"], castle: ["castle-ruins", STEEL], monster: ["spiked-dragon-head", "#5a2a2a"], artifact: ["crystal-ball", "#4a2a6a"]
  } },
  roles: { style: "badge", items: {
    guide: ["compass", "#2a5a6a"], watch: ["eye-target", "#5a3a2a"], forager: ["basket", "#5a6a2a"], hunter: ["bow-arrow", "#6a4a2a"], scout: ["binoculars", "#3a4a5a"],
    ruler: ["crown", "#8a6a1a"], counselor: ["scroll-quill", "#4a3a5a"], general: ["shield-reflect", STEEL], treasurer: ["coins", "#8a6a1a"],
    diplomat: ["conversation", "#2a5a6a"], priest: ["prayer", "#6a5a3a"], marshal: ["horse-head", "#5a3a2a"], spymaster: ["hood", "#2a2a32"], steward: ["wheat", "#6a7a2a"]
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
