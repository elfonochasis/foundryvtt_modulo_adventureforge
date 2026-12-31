/**
 * Generadores aleatorios: PNJ, asentamientos, ganchos, rumores, facciones, lugares de interés,
 * lugares de aventura, encuentros por terreno, sucesos de reino y mapas procedurales.
 *
 * Las listas vienen de scripts/data/gen-<idioma>.js y el GM puede sustituir cualquiera
 * (ajuste «generatorLists»). Las tiradas aceptan semilla para poder repetir un resultado.
 */
import { t, randomId, escapeHTML, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { dungeonPlan, dungeonSVG, roomLines, allLevels, factionLine, loadDungeonArt } from "./dungeon.js";
import { TERRAIN_PACK, newTerritory, newRealm, hexKey, HEX_DIRS, REALM_BANNERS, addTerrainPack } from "./realms.js";
const scaleDC = dc => Math.round((Number(dc) || 0) * (Number(setting("dcScale")) || 1) + (Number(setting("dcOffset")) || 0));

/* ---------------- Azar con semilla ---------------- */

/** Generador pseudoaleatorio mulberry32: la misma semilla da la misma secuencia. */
export function makeRng(seed = Date.now()) {
  let a = typeof seed === "number" ? seed >>> 0 : hashString(String(seed));
  const rng = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (min, max) => min + Math.floor(rng() * (max - min + 1));
  rng.pick = arr => arr[Math.floor(rng() * arr.length)];
  rng.seen = new Set();
  return rng;
}
export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const randomSeed = () => Math.floor(Math.random() * 1e9);

/** Tira «2d6+1» con el generador dado (sin chat). */
export function rollDice(formula, rng = Math.random) {
  const m = String(formula).replace(/\s+/g, "").match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) return Number(formula) || 0;
  const n = Number(m[1] || 1), f = Number(m[2]);
  let total = Number(m[3] || 0);
  for (let i = 0; i < Math.min(n, 100); i++) total += 1 + Math.floor(rng() * f);
  return total;
}

/* ---------------- Listas ---------------- */

let DEFAULTS = null;
let DEFAULTS_LANG = null;

/** Carga las listas por defecto del idioma activo (es o en). */
export async function loadDefaults() {
  const lang = String(game.i18n?.lang ?? "es").startsWith("es") ? "es" : "en";
  if (DEFAULTS && DEFAULTS_LANG === lang) return DEFAULTS;
  DEFAULTS = (await import(`../data/gen-${lang}.js`)).default;
  DEFAULTS_LANG = lang;
  return DEFAULTS;
}
/** Para pruebas: fija las listas por defecto. */
export function setDefaults(data, lang = "es") { DEFAULTS = data; DEFAULTS_LANG = lang; }

/** Sustituciones del GM: { clave: "una entrada por línea" }. */
export const listOverrides = () => setting("generatorLists") ?? {};

/** Entradas de una lista, ya con las sustituciones del GM. */
export function listEntries(key) {
  const over = listOverrides()[key];
  if (typeof over === "string" && over.trim()) return over.split("\n").map(s => s.trim()).filter(Boolean);
  return DEFAULTS?.[key] ?? [];
}
/** Claves de todas las listas (por defecto + creadas por el GM), ordenadas. */
export function listKeys() {
  return [...new Set([...Object.keys(DEFAULTS ?? {}), ...Object.keys(listOverrides())])].sort();
}
export async function saveListOverride(key, text) {
  const all = { ...listOverrides() };
  if (text === null || text === undefined || !String(text).trim()) delete all[key];
  else all[key] = String(text);
  await game.settings.set("adventure-forge", "generatorLists", all);
}

/** «3|texto => stab:+2» → { weight: 3, text: "texto", effects: {stab: 2} } */
export function parseEntry(raw) {
  let s = String(raw), weight = 1, effects = {};
  const w = s.match(/^(\d+(?:\.\d+)?)\|(.*)$/s);
  if (w) { weight = Number(w[1]); s = w[2]; }
  const e = s.split("=>");
  if (e.length > 1) {
    s = e[0];
    for (const part of e.slice(1).join("=>").split(",")) {
      const [k, v] = part.split(":").map(x => x?.trim());
      if (!k) continue;
      effects[k] = v !== undefined && /^[+-]?\d+(\.\d+)?$/.test(v) ? Number(v) : (v ?? true);
    }
  }
  return { weight, text: s.trim(), effects };
}

/** Elige una entrada ponderada de una lista. */
export function pickEntry(key, rng = Math.random) {
  const all = listEntries(key).map(parseEntry);
  if (!all.length) return null;
  // Dentro de un mismo resultado (mismo rng) no se repite una entrada mientras queden otras sin usar
  const seen = rng.seen;
  const fresh = seen ? all.filter(e => !seen.has(e.text)) : all;
  const entries = fresh.length ? fresh : all;
  const total = entries.reduce((a, e) => a + e.weight, 0);
  let r = rng() * total, pick = entries.at(-1);
  for (const e of entries) { r -= e.weight; if (r <= 0) { pick = e; break; } }
  if (seen && !key.startsWith("name.")) seen.add(pick.text);
  return pick;
}

/** Expande {clave}, {d:2d6}, {name}, {nameM}, {nameF} recursivamente. */
export function expand(text, rng = Math.random, depth = 0, vars = {}) {
  // Una lista que se cita a sí misma se corta aquí, sin dejar llaves sueltas en el texto
  if (depth > 6) return String(text).replace(/\{[^{}]*\}/g, "").replace(/\s{2,}/g, " ").trim();
  return String(text).replace(/\{([^{}]+)\}/g, (all, key) => {
    key = key.trim();
    if (key in vars) return vars[key];
    if (key.startsWith("d:")) return String(rollDice(key.slice(2), rng));
    // {o|a}: forma masculina o femenina según vars.g ("m" por defecto)
    if (key.includes("|")) { const [m, f] = key.split("|"); return vars.g === "f" ? f : m; }
    if (key === "name") return personName(rng);
    if (key === "nameM") return personName(rng, "m");
    if (key === "nameF") return personName(rng, "f");
    const e = pickEntry(key, rng);
    return e ? expand(e.text, rng, depth + 1, vars) : all;
  });
}
/** Tira en una lista y expande el resultado. */
export function roll(key, rng = Math.random, vars = {}) {
  const e = pickEntry(key, rng);
  return e ? expand(e.text, rng, 0, vars) : "";
}

/** Nombre de persona por sílabas. */
export function personName(rng = Math.random, gender = rng() < 0.5 ? "m" : "f") {
  const s = roll("name.start", rng) + roll("name.mid", rng) + roll(gender === "f" ? "name.endF" : "name.endM", rng);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------------- Generadores con resultado estructurado ---------------- */

const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
/** «Nombre, oficio (rasgo)» con el oficio y el rasgo en el género del nombre. */
function notable(rng, withRole = true) {
  const g = rng() < 0.5 ? "m" : "f";
  return `${personName(rng, g)}${withRole ? `, ${roll("npc.role", rng, { g })}` : ""} (${roll("npc.trait", rng, { g })})`;
}

/** Varias entradas distintas de una lista (sin repetir), ya expandidas. */
function pickDistinct(key, n, rng) {
  const out = new Set();
  for (let i = 0; i < n * 6 && out.size < n; i++) out.add(roll(key, rng));
  return [...out];
}

/**
 * Oficios y comercios de un asentamiento de «pop» habitantes. Cada oficio necesita cierta población para vivir
 * de él (lista «settlement.trade»: «nombre|plural :: habitantes»): 1200 vecinos dan unos 8 zapateros pero ningún
 * librero. Se tira un poco al azar (±30 %) y salen los más numerosos.
 */
export function tradeCounts(pop, rng = Math.random) {
  return listEntries("settlement.trade").map(e => {
    const [names, sv] = String(e).replace(/^\d+\|(?=\D)/, "").split(" :: ");
    const [one, many = one] = names.split("|");
    const n = Math.floor((Number(pop) || 0) / (Number(sv) || 1e9) * (0.7 + rng() * 0.6));
    return { one, many, n };
  }).filter(x => x.n > 0).sort((a, b) => b.n - a.n);
}
function tradesFor(pop, rng) {
  const list = tradeCounts(pop, rng);
  if (!list.length) return t("Gen.TradesNone");
  const shown = list.slice(0, 10).map(x => `${x.n} ${x.n === 1 ? x.one : x.many}`).join(", ");
  return list.length > 10 ? t("Gen.TradesMore", { list: shown, n: list.length - 10 }) : shown;
}

/**
 * Preparación de la sesión a la manera del «Lazy Dungeon Master»: personajes, comienzo fuerte, escenas posibles,
 * diez secretos y pistas, lugares fantásticos, PNJ, rivales y recompensas. Los secretos salen primero de la partida
 * (misiones abiertas, amenazas, facciones y rumores) y se completan con la tabla «prep.secret».
 */
async function sessionPrepFields(rng) {
  const F = (key, value) => ({ key, label: t(`Gen.Field.${key}`), value: String(value ?? "") });
  const world = [];
  if (game.journal) try {
    const { getQuests } = await import("./quests.js");
    for (const q of getQuests().filter(x => ["active", "available"].includes(x.status))) {
      const o = (q.objectives ?? []).find(x => !x.done);
      world.push(t("Gen.PrepFromQuest", { quest: q.title, step: o?.text ?? q.title }));
    }
  } catch { /* sin misiones */ }
  for (const th of Array.from(getList("threats") ?? [])) world.push(t("Gen.PrepFromThreat", { name: th.name, level: th.level ?? 1 }));
  for (const f of Array.from(getList("factions") ?? [])) if (f.name) world.push(t("Gen.PrepFromFaction", { name: f.name, goal: f.goal || f.description || "—" }));
  for (const r of Array.from(getList("rumors") ?? [])) if (r.text && !r.public) world.push(r.text);
  const mine = [];
  while (world.length && mine.length < 6) mine.push(world.splice(Math.floor(rng() * world.length), 1)[0]);
  const secrets = [...mine, ...pickDistinct("prep.secret", 10 - mine.length, rng).map(cap)];
  const party = (game.actors ?? []).filter(a => a.hasPlayerOwner && a.type !== "base").map(a => a.name);
  const foes = Array.from(getList("threats") ?? []).slice(0, 3).map(x => x.name);
  for (let i = foes.length; i < 3; i++) foes.push(cap(`${roll("monster.form", rng)} ${roll("monster.trait", rng)}`));
  const list = arr => arr.map((x, i) => `${i + 1}. ${x}`).join(" · ");
  return [
    F("prepParty", party.length ? party.join(", ") : t("Gen.PrepNoParty")),
    F("prepStart", cap(roll("prep.start", rng))),
    F("prepScenes", list([roll("scene.common", rng), roll("scene.urban", rng), roll("scene.road", rng)].map(cap))),
    F("prepSecrets", list(secrets.map(s => `☐ ${s}`))),
    F("prepPlaces", list([0, 1, 2].map(() => `${roll("place.one", rng)}, ${roll("prep.aspect", rng)}`))),
    F("prepNpcs", list([0, 1, 2].map(() => notable(rng)))),
    F("prepFoes", list(foes)),
    F("prepRewards", list([roll("hoard.gem", rng), roll("hoard.art", rng), roll("hoard.item", rng)].map(cap)))
  ];
}

/** Catálogo de generadores (icono, campos y forma de crear algo con el resultado). */
export const GEN_GROUPS = ["people", "places", "adventure", "danger", "treasure", "world"];
export const GENERATORS = {
  npc: { group: "people", icon: "fa-user", img: "presets/npc", create: "actor" },
  settlement: { group: "places", icon: "fa-house-chimney", img: "presets/settlement", create: "journal" },
  hook: { group: "adventure", icon: "fa-scroll", img: "presets/quest", create: "quest" },
  site: { group: "places", icon: "fa-dungeon", img: "presets/site", create: "journal" },
  poi: { group: "places", icon: "fa-location-dot", img: "pois/ruin", create: "poi" },
  encounter: { group: "danger", icon: "fa-dragon", img: "presets/encounter", create: null },
  rumor: { group: "adventure", icon: "fa-ear-listen", img: "presets/rumor", create: "rumor" },
  faction: { group: "people", icon: "fa-people-group", img: "presets/faction", create: "faction" },
  inn: { group: "places", icon: "fa-beer-mug-empty", img: "presets/inn", create: "journal" },
  realmName: { group: "places", icon: "fa-chess-rook", img: "banners/castle", create: null },
  weather: { group: "world", icon: "fa-cloud-sun", img: "weather/clear", create: null },
  realmEvent: { group: "world", icon: "fa-bolt", img: "presets/event", create: null },
  dungeon: { group: "places", icon: "fa-dungeon", img: "gens/dungeon", create: "dungeon" },
  commoner: { group: "people", icon: "fa-person", img: "presets/npc", create: "actor" },
  hireling: { group: "people", icon: "fa-person-walking-luggage", img: "presets/npc", create: "hireling" },
  factionTrace: { group: "world", icon: "fa-flag", img: "presets/faction", create: null },
  creep: { group: "danger", icon: "fa-shoe-prints", img: "presets/encounter", create: null },
  regionSeed: { group: "world", icon: "fa-mountain-sun", img: "presets/settlement", create: "journal" },
  scene: { group: "adventure", icon: "fa-eye", img: "gens/vignette", create: null },
  darkGift: { group: "danger", icon: "fa-hand-holding-droplet", img: "gens/darkGift", create: "journal" },
  stronghold: { group: "places", icon: "fa-chess-rook", img: "gens/stronghold", create: null },
  trap: { group: "danger", icon: "fa-triangle-exclamation", img: "gens/trap", create: "journal" },
  itemHistory: { group: "treasure", icon: "fa-scroll", img: "gens/itemHistory", create: "journal" },
  blackMarket: { group: "treasure", icon: "fa-mask", img: "gens/blackMarket", create: null },
  dread: { group: "danger", icon: "fa-ghost", img: "gens/dread", create: null },
  companion: { group: "people", icon: "fa-paw", img: "gens/companion", create: "companion" },
  catastrophe: { group: "danger", icon: "fa-house-flood-water", img: "gens/catastrophe", create: null },
  injury: { group: "danger", icon: "fa-user-injured", img: "gens/injury", create: "injury" },
  curse: { group: "danger", icon: "fa-skull", img: "gens/curse", create: null },
  plot: { group: "adventure", icon: "fa-masks-theater", img: "gens/plot", create: "quest" },
  merchant: { group: "people", icon: "fa-store", img: "gens/merchant", create: "shop" },
  hoard: { group: "treasure", icon: "fa-gem", img: "gens/hoard", create: "container" },
  bounty: { group: "adventure", icon: "fa-sack-dollar", img: "war/bounty", create: "bounty" },
  castle: { group: "places", icon: "fa-chess-rook", img: "war/castle", create: "journal" },
  monster: { group: "danger", icon: "fa-dragon", img: "war/monster", create: "journal" },
  artifact: { group: "treasure", icon: "fa-ring", img: "war/artifact", create: "journal" },
  pockets: { group: "treasure", icon: "fa-sack-xmark", img: "gens/pockets", create: "container" },
  search: { group: "places", icon: "fa-magnifying-glass", img: "gens/search", create: "container" },
  overheard: { group: "adventure", icon: "fa-comment-dots", img: "gens/overheard", create: "rumor" },
  oddjob: { group: "adventure", icon: "fa-person-digging", img: "gens/oddjob", create: "quest" },
  notice: { group: "adventure", icon: "fa-thumbtack", img: "gens/notice", create: "rumor" },
  chase: { group: "adventure", icon: "fa-person-running", img: "gens/chase", create: null },
  festival: { group: "world", icon: "fa-masks-theater", img: "gens/festival", create: "journal" },
  // v2.39: a partir de Engineering Towns y Gygaxian Fantasy Worlds
  townEncounter: { group: "places", icon: "fa-people-arrows", img: "presets/encounter", create: null },
  peopleNames: { group: "people", icon: "fa-signature", img: "presets/npc", create: null },
  unitName: { group: "people", icon: "fa-flag", img: "banners/swords", create: null },
  cant: { group: "people", icon: "fa-user-secret", img: "presets/fence", create: null },
  religion: { group: "world", icon: "fa-place-of-worship", img: "roles/priest", create: "journal" },
  omen: { group: "world", icon: "fa-meteor", img: "banners/star", create: null },
  plane: { group: "world", icon: "fa-door-open", img: "banners/moon", create: "journal" },
  // v2.40: Return of the Lazy Dungeon Master, Codex of Chaos, Great Book of Random Tables y los toolkits de Eduardo Camps
  sessionPrep: { group: "adventure", icon: "fa-list-check", img: "presets/quest", create: "journal" },
  complication: { group: "adventure", icon: "fa-shuffle", img: "gens/plot", create: null },
  carousing: { group: "adventure", icon: "fa-beer-mug-empty", img: "presets/tavern", create: null },
  pcAbsent: { group: "adventure", icon: "fa-user-clock", img: "presets/party", create: null },
  heist: { group: "adventure", icon: "fa-mask", img: "presets/fence", create: "journal" },
  district: { group: "places", icon: "fa-city", img: "presets/settlement", create: "journal" },
  village: { group: "places", icon: "fa-house-chimney", img: "pois/village", create: "journal" },
  dungeonMood: { group: "places", icon: "fa-dungeon", img: "pois/dungeon", create: null },
  haunt: { group: "danger", icon: "fa-ghost", img: "gens/dread", create: "journal" },
  cult: { group: "danger", icon: "fa-hand-sparkles", img: "pois/shrine", create: "journal" },
  critical: { group: "danger", icon: "fa-burst", img: "war/upgrade", create: null },
  wildMagic: { group: "danger", icon: "fa-wand-sparkles", img: "presets/magicShop", create: null },
  tome: { group: "treasure", icon: "fa-book", img: "presets/bookshop", create: null },
  pirateShip: { group: "people", icon: "fa-skull-crossbones", img: "war/ship", create: "journal" },
  martialSchool: { group: "people", icon: "fa-hand-fist", img: "banners/swords", create: "journal" }
};

/** Lugares que se pueden registrar con el generador «search». */
export const SEARCH_PLACES = ["wizard", "alchemist", "cottage", "hideout", "office", "warehouse", "tomb", "bedchamber", "captain", "kitchen", "camp", "corpse", "portmaster", "goblin", "desk"];
export const POCKET_CLASSES = ["poor", "modest", "rich", "noble"];

/**
 * Ejecuta un generador. Devuelve { kind, title, img, fields: [{label, value}], text, data }.
 * opts.terrain: clave de terreno para encuentros y lugares; opts.season para el clima.
 */
export async function generate(kind, opts = {}) {
  await loadDefaults();
  const seed = opts.seed ?? randomSeed();
  const rng = makeRng(seed);
  const F = (k, v) => ({ key: k, label: t(`Gen.Field.${k}`), value: v });
  const imgOf = p => `modules/adventure-forge/assets/icons/${p}.svg`;
  let out;
  switch (kind) {
    case "npc": {
      const gender = opts.gender ?? (rng() < 0.5 ? "m" : "f");
      const name = `${personName(rng, gender)} ${roll("name.surname", rng)}`;
      const g = { g: gender };
      out = { title: name, fields: [F("role", cap(roll("npc.role", rng, g))), F("look", cap(roll("npc.look", rng, g))), F("trait", cap(roll("npc.trait", rng, g))), F("want", cap(roll("npc.want", rng, g))), F("secret", cap(roll("npc.secret", rng, g))), F("quirk", cap(roll("npc.quirk", rng, g))), F("archetype", `${cap(roll("npc.archetype", rng, g))} (${roll("npc.rank", rng, g)})`),
        F("motive", cap(roll("npc.motive", rng, g))), F("goal", cap(roll("npc.goal", rng, g))), F("social", cap(roll("npc.class", rng, g)))] };
      break;
    }
    case "settlement": {
      const name = roll("place", rng);
      out = { title: name, fields: [F("size", cap(roll("settlement.size", rng))), F("gov", cap(roll("settlement.gov", rng))), F("feature", cap(roll("settlement.feature", rng))), F("problem", cap(roll("settlement.problem", rng))), F("goods", cap(roll("settlement.goods", rng))), F("inn", roll("inn", rng)), F("notable", notable(rng)), F("industry", cap(roll("settlement.industry", rng))), F("traffic", cap(roll("settlement.traffic", rng))), F("fame", cap(roll("settlement.fame", rng))), F("institution", cap(roll("settlement.institution", rng))), F("center", cap(roll("settlement.center", rng))), F("law", cap(roll("settlement.law", rng))), F("learning", cap(roll("settlement.learning", rng))), F("bases", cap(roll("settlement.base", rng))),
        F("function", cap(roll("settlement.function", rng))), F("layout", cap(roll("settlement.layout", rng))), ...settleSession(rng)] };
      // Población y oficios: del 20 al 90 % vive de oficios y servicios, y uno de cada diez de ellos es maestro de su oficio
      const sizeIdx = Math.max(0, listEntries("settlement.size").findIndex(e => cap(String(e).replace(/^\d+\|/, "")) === out.fields[0].value));
      const [lo, hi] = [[80, 400], [400, 1500], [1500, 5000], [5000, 20000]][Math.min(3, sizeIdx)];
      const pop = Math.round((lo + rng() * (hi - lo)) / 10) * 10, workers = Math.round(pop * (2 + Math.floor(rng() * 8)) / 10 / 10) * 10;
      out.fields.push(F("trades", t("Gen.TradesText", { pop, workers, masters: Math.max(1, Math.round(workers / 10)) })));
      out.fields.push(F("zone", cap(roll("settlement.zone", rng))), F("roof", cap(roll("settlement.roof", rng))));
      // Lugares singulares: más cuanto mayor es el sitio (Engineering Towns, tabla 13.1, extendida hacia abajo)
      const nStruct = [1, 2, 4, 7][Math.min(3, sizeIdx)] + Math.floor(rng() * [2, 3, 5, 8][Math.min(3, sizeIdx)]);
      out.fields.push(F("structures", cap(pickDistinct("settlement.structure", nStruct, rng).join(", "))));
      out.fields.push(F("crafts", tradesFor(pop, rng)));
      break;
    }
    case "hook": {
      const patron = roll("hook.patron", rng), place = roll("hook.place", rng);
      // Encargo completo (verbo y objeto juntos, para que no salga «escoltar un nido de arañas»); si no hay lista, verbo + objeto sueltos
      const job = listEntries("hook.job").length ? roll("hook.job", rng) : `${roll("hook.task", rng)} ${roll("hook.target", rng)}`;
      const target = job.replace(/^\S+\s+/, "").replace(/^((a|al|the|to|un|una|unos|unas|el|la|los|las|qué|what|who|quién)\s+)+/i, "");
      const text = expand(pickEntry("hook", rng)?.text ?? "{hook.patron}: {hook.job}, {hook.place}.", rng, 0, { "hook.patron": patron, "hook.job": job, "hook.task": job, "hook.target": "", "hook.place": place }).replace(/\s{2,}/g, " ");
      out = { title: cap(target), text: cap(text), fields: [F("patron", cap(patron)), F("place", cap(place)), F("twist", cap(roll("hook.twist", rng))), F("reward", cap(roll("hook.reward", rng))),
        // Reparto: quién ayuda, quién compite, quién estorba y quién puede caer de cualquier lado
        ...["ally", "rival", "hinderer", "wild"].map(r => F(r, cap(roll(`hook.role.${r}`, rng))))] };
      break;
    }
    case "site": {
      const text = cap(roll("site", rng));
      out = { title: roll("poi.dungeon", rng), text, fields: [F("danger", cap(roll("poi.danger", rng))), F("loot", cap(roll("poi.loot", rng)))] };
      break;
    }
    case "poi": {
      const p = poiFor(opts.terrain, rng);
      out = { title: p.name, img: imgOf(`pois/${p.kind}`), data: p, fields: [F("kind", t(`Poi.Kind.${p.kind}`)), F("detail", cap(p.detail)), F("danger", cap(p.danger)), F("loot", cap(p.loot))] };
      break;
    }
    case "encounter": {
      // Encuentro de viaje con oficio: seis de cada diez no empiezan con iniciativa
      const e = wildEncounter(opts.terrain, rng);
      out = { title: cap(e.what), fields: [F("category", t(`Gen.EncCat.${e.category}`)), F("terrain", opts.terrain ? t(`Realm.TerrainName.${opts.terrain}`) : t("Gen.AnyTerrain")),
        ...(e.leads ? [F("leads", cap(e.leads))] : []), ...(e.hook ? [F("hook", e.hook)] : []), ...(e.options ? [F("optionA", cap(e.options[0])), F("optionB", cap(e.options[1]))] : []),
        ...(e.reaction ? [F("reaction", e.reaction)] : []), ...(e.exit ? [F("exit", cap(e.exit))] : []), F("distance", t(`Gen.Distance.${rng.pick(["close", "near", "far"])}`))] };
      break;
    }
    case "creep": {
      // Amenaza que crece guardia a guardia: señal, presión, crisis; 2d6 cada guardia decide si avanza
      const [name, a, b, c] = String(roll("wild.creep", rng)).split(" :: ");
      out = { title: cap(name), fields: [F("stage1", cap(a)), F("stage2", cap(b)), F("stage3", cap(c)), F("creepRule", t("Gen.CreepRule"))] };
      break;
    }
    case "commoner": {
      // Gente corriente: oficio según su estrato, aspecto, dos rasgos (que casan o chocan) y familia
      const gender = opts.gender ?? (rng() < 0.5 ? "m" : "f"), g = { g: gender };
      const tier = rng.pick(["farm", "farm", "farm", "labor", "labor", "pauper", "village", "village", "town", "town", "city"]);
      const name = `${personName(rng, gender)} ${roll("name.surname", rng)}`;
      const t1 = roll("commoner.trait", rng, g);
      let t2 = roll("commoner.trait", rng, g);
      for (let i = 0; i < 5 && t2 === t1; i++) t2 = roll("commoner.trait", rng, g);
      out = { title: name, fields: [F("tier", t(`Gen.Tier.${tier}`)), F("trade", cap(`${roll(`commoner.${tier}`, rng, g)}, ${roll("commoner.skill", rng, g)}`)),
        F("look", cap(`${roll("commoner.eyes", rng)}, ${roll("commoner.hair", rng)}, ${roll("commoner.face", rng)} ${t("Gen.And")} ${roll("commoner.build", rng)}`)),
        F("trait", cap(`${t1} ${rng() < 0.5 ? t("Gen.And") : t("Gen.Though")} ${t2}`)), F("family", cap(roll("commoner.family", rng, g)))] };
      break;
    }
    case "hireling": {
      // Contratado: oficio con su sueldo, lealtad (4 + 1d6), una manía y lo que quiere de verdad
      const { HIRELING_ROLES } = await import("./ledger.js");
      const gender = rng() < 0.5 ? "m" : "f";
      const role = rng.pick(HIRELING_ROLES);
      const wage = { porter: 1, torchbearer: 1, cook: 1, guard: 2, guide: 3, scout: 3, healer: 4, sage: 5 }[role];
      out = { title: `${personName(rng, gender)} ${roll("name.surname", rng)}`, role, fields: [F("hRole", t(`Ledger.HRole.${role}`)), F("wage", String(wage)), F("loyalty", String(4 + Math.floor(rng() * 6) + 1)), F("quirk", cap(roll("hireling.quirk", rng))), F("want", cap(roll("hireling.want", rng)))] };
      break;
    }
    case "factionTrace": {
      // Una facción deja huella antes de aparecer: rastro, contacto y reclamación
      out = { title: roll("faction", rng), fields: [F("trace1", cap(roll("faction.trace1", rng))), F("trace2", cap(roll("faction.trace2", rng))), F("trace3", cap(roll("faction.trace3", rng))), F("traceRule", t("Gen.TraceRule"))] };
      break;
    }
    case "regionSeed": {
      // Región en una tarde: tres hechos y un giro, dos barreras y tres edades que dejaron rastro
      const facts = pickDistinct("region.fact", 3, rng);
      const ages = [1, 2, 3].map(n => t("Gen.AgeLine", { n, people: roll("region.age.people", rng), fall: roll("region.age.fall", rng), evidence: roll("region.evidence", rng) }));
      out = { title: cap(roll("place", rng)), fields: [F("facts", facts.map((f, i) => `${i + 1}. ${cap(f)}`).join(" · ")), F("twist", cap(roll("region.twist", rng))),
        F("barriers", pickDistinct("region.barrier", 2, rng).map(cap).join(" · ")), F("ages", ages.map((a, i) => `${i + 1}. ${a}`).join(" · "))] };
      break;
    }
    case "townEncounter": {
      // Dos tiradas: quién (tipo) y qué le pasa (situación de ese tipo)
      const [who, key] = String(roll("townenc.type", rng)).split(" :: ");
      const what = roll(`townenc.${key}`, rng);
      out = { title: cap(`${who} ${what}`), fields: [F("who", cap(who)), F("situation", cap(what)), F("attitude", t(`Gen.Attitude.${rng.pick(["hostile", "wary", "neutral", "friendly"])}`))] };
      break;
    }
    case "peopleNames": {
      const peoples = ["elf", "dwarf", "halfling", "orc", "draconic", "infernal", "celestial"];
      const nm = k => cap(`${roll(`name.${k}.a`, rng)}${roll(`name.${k}.b`, rng)}`);
      out = { title: t("Gen.Kind.peopleNames"), fields: peoples.map(k => F(k, `${nm(k)}, ${nm(k)}, ${nm(k)}`)) };
      break;
    }
    case "unitName": {
      out = { title: `${roll("unit.a", rng)} ${roll("unit.b", rng)}`, fields: [F("captain", `${personName(rng)} ${roll("name.surname", rng)}`), F("colors", cap(roll("unit.colors", rng))), F("fame", cap(roll("unit.fame", rng)))] };
      break;
    }
    case "cant": {
      // Cada palabra es un campo: la palabra como etiqueta y su significado como valor
      const words = pickDistinct("cant.word", 6, rng).map(w => w.split(" :: ")).map(([w, m], i) => ({ key: `w${i}`, label: w, value: cap(m ?? "") }));
      out = { title: t("Gen.Kind.cant"), fields: [...words, F("rank", cap(roll("cant.rank", rng)))] };
      break;
    }
    case "religion": {
      out = { title: t("Gen.FaithTitle", { place: roll("place.one", rng) }), fields: ["form", "org", "temple", "sect", "taboo", "heresy"].map(k => F(k, cap(roll(`faith.${k}`, rng)))) };
      break;
    }
    case "omen": {
      out = { title: cap(roll("omen.sign", rng)), fields: [F("reading", cap(roll("omen.reading", rng))), F("when", t(`Gen.OmenWhen.${rng.pick(["tonight", "week", "season", "year"])}`))] };
      break;
    }
    case "plane": {
      out = { title: roll("place.one", rng), fields: [F("kind", cap(roll("plane.kind", rng))), F("planeTrait", cap(roll("plane.trait", rng))), F("access", cap(roll("plane.access", rng))), F("denizens", cap(roll("plane.denizens", rng)))] };
      break;
    }
    case "sessionPrep": out = { title: t("Gen.PrepTitle"), fields: await sessionPrepFields(rng) }; break;
    case "complication": out = { title: cap(roll("twist.complication", rng)), fields: [F("agenda", cap(roll("twist.agenda", rng))), F("offer", cap(roll("twist.offer", rng)))] }; break;
    case "carousing": out = { title: cap(roll("carouse.result", rng)), fields: [F("place", roll("inn", rng)), F("witness", notable(rng))] }; break;
    case "pcAbsent": out = { title: cap(roll("prep.absent", rng)), fields: [F("returns", t(`Gen.Returns.${rng.pick(["next", "midway", "found"])}`))] }; break;
    case "heist": out = { title: cap(roll("heist.target", rng)), fields: ["prize", "guard", "inside", "snag"].map(k => F(`heist${cap(k)}`, cap(roll(`heist.${k}`, rng)))) }; break;
    case "district": out = { title: cap(roll("district.kind", rng)), fields: [F("streets", cap(roll("district.streets", rng))), F("landmark", cap(roll("district.landmark", rng))), F("danger", cap(roll("district.danger", rng))), F("boss", cap(roll("district.boss", rng))), F("moment", cap(roll("street.moment", rng)))] }; break;
    case "village": out = { title: roll("place.one", rng), fields: [F("problem", cap(roll("village.problem", rng))), F("superstition", cap(roll("village.superstition", rng))), F("legend", cap(roll("village.legend", rng))), F("notableNpc", notable(rng))] }; break;
    case "dungeonMood": out = { title: t("Gen.Kind.dungeonMood"), fields: [F("sound", cap(roll("dress.sound", rng))), F("smell", cap(roll("dress.smell", rng))), F("mural", cap(roll("dress.mural", rng))), F("doing", cap(roll("dress.doing", rng)))] }; break;
    case "haunt": out = { title: roll("place.one", rng), fields: [F("origin", cap(roll("haunt.origin", rng))), F("sign", cap(roll("haunt.sign", rng))), F("hauntWants", cap(roll("haunt.want", rng))), F("rest", cap(roll("haunt.rest", rng)))] }; break;
    case "cult": out = { title: t("Gen.CultTitle", { place: roll("place.one", rng) }), fields: [F("front", cap(roll("cult.front", rng))), F("cultGoal", cap(roll("cult.goal", rng))), F("leader", cap(roll("cult.leader", rng))), F("mark", cap(roll("cult.mark", rng))), F("weakness", cap(roll("cult.weak", rng)))] }; break;
    case "critical": out = { title: t("Gen.Kind.critical"), fields: [F("critHit", cap(roll("crit.hit", rng))), F("critFail", cap(roll("crit.fail", rng)))] }; break;
    case "wildMagic": out = { title: cap(roll("magic.surge", rng)), fields: [F("mishap", cap(roll("magic.mishap", rng)))] }; break;
    case "tome": out = { title: roll("book.title", rng), fields: [F("subject", cap(roll("tome.subject", rng))), F("state", cap(roll("tome.state", rng)))] }; break;
    case "pirateShip": out = { title: roll("pirate.name", rng), fields: [F("captain", `${personName(rng)} ${roll("name.surname", rng)}`), F("flag", cap(roll("pirate.flag", rng))), F("crew", cap(roll("pirate.crew", rng))), F("cargo", cap(roll("pirate.cargo", rng)))] }; break;
    case "martialSchool": out = { title: t("Gen.SchoolTitle", { place: roll("place.one", rng) }), fields: [F("style", cap(roll("school.style", rng))), F("founder", `${personName(rng)} ${roll("name.surname", rng)}`), F("schoolRule", cap(roll("school.rule", rng))), F("schoolRival", cap(roll("school.rival", rng))), F("schoolSecret", cap(roll("school.secret", rng)))] }; break;
    case "rumor": out = { title: t("Gen.Kind.rumor"), text: roll("rumor", rng), fields: [F("truth", t(rng() < 0.6 ? "Gen.True" : "Gen.False"))] }; break;
    case "faction": out = { title: roll("faction", rng), fields: [F("goal", cap(roll("faction.goal", rng))), F("method", cap(roll("faction.method", rng))), F("leader", `${personName(rng)} ${roll("name.surname", rng)}`)] }; break;
    case "inn": out = { title: roll("inn", rng), fields: [F("innKind", cap(roll("inn.vibe", rng))), F("innWhere", cap(roll("inn.where", rng))), F("owner", notable(rng, false)), F("innStaff", cap(roll("inn.staff", rng))), F("innDrink", cap(roll("inn.drink", rng))), F("innCrowd", cap(roll("inn.crowd", rng))), F("innTonight", cap(roll("inn.tonight", rng))), F("innSpark", cap(roll("inn.spark", rng))), F("innGame", cap(roll("inn.game", rng))), F("innRule", cap(roll("inn.rule", rng))), F("innSecret", cap(roll("inn.secret", rng))), F("rumor", roll("rumor", rng))] }; break;
    case "realmName": out = { title: roll("realm", rng), fields: [F("ruler", `${personName(rng)} ${roll("name.surname", rng)}`), F("goods", cap(roll("settlement.goods", rng))), F("regime", cap(roll("realm.gov", rng))), F("strife", cap(roll("realm.strife", rng)))] }; break;
    case "weather": {
      const { rollWeather, WEATHER } = await import("./exploration.js");
      const w = rollWeather(opts.season ?? 0, rng);
      out = { title: t(`Weather.${w}`), img: imgOf(`weather/${w}`), data: { weather: w }, fields: [F("travel", `×${WEATHER[w].speed}`), F("season", t(`Weather.Season.${opts.season ?? 0}`))] };
      break;
    }
    case "realmEvent": {
      const e = pickEntry("event.realm", rng);
      out = { title: expand(e?.text ?? "", rng), data: { effects: e?.effects ?? {} }, fields: [F("effects", effectsLabel(e?.effects ?? {}))] };
      break;
    }
    case "dungeon": {
      if (globalThis.game?.modules) await loadDungeonArt();
      const d = dungeonPlan(rng, { size: opts.size, theme: opts.theme, terrain: opts.terrain, levels: opts.levels, wall: opts.wall });
      out = { title: roll("poi.dungeon", rng), text: t("Dungeon.Story", { builder: d.builder, motive: d.motive, fate: d.fate }), data: d, ...dungeonParts(d) };
      break;
    }
    case "scene": {
      const own = opts.terrain ? listEntries(`scene.${opts.terrain}`) : [];
      out = { title: cap(own.length && rng() < 0.7 ? roll(`scene.${opts.terrain}`, rng) : roll("scene.common", rng)), fields: [F("terrain", opts.terrain ? t(`Realm.TerrainName.${opts.terrain}`) : t("Gen.AnyTerrain"))] };
      // El terreno también pone obstáculos, no sólo encuentros
      if (opts.terrain && listEntries(`scene.hardship.${opts.terrain}`).length) out.fields.push(F("hardship", cap(roll(`scene.hardship.${opts.terrain}`, rng))));
      break;
    }
    case "darkGift": {
      const giver = roll("gift.giver", rng), boon = roll("gift.boon", rng), price = roll("gift.price", rng);
      out = { title: cap(boon), text: cap(expand(pickEntry("gift", rng)?.text ?? "", rng, 0, { "gift.giver": giver, "gift.boon": boon, "gift.price": price })), fields: [F("giver", cap(giver)), F("boon", cap(boon)), F("price", cap(price))] };
      break;
    }
    case "stronghold": out = { title: roll("event.stronghold", rng), fields: [] }; break;
    case "trap": {
      const sev = roll("trap.severity", rng);
      const tier = Math.max(0, listEntries("trap.severity").findIndex(e => e.text === sev));
      const base = [10, 13, 16][Math.min(2, tier)];
      const dc = () => scaleDC(base + Math.floor(rng() * 4));
      const trigger = `${roll("trap.action", rng)} ${roll("trap.object", rng)}`;
      out = {
        title: cap(t("Gen.TrapTitle", { trigger, effect: roll("trap.effect", rng) })),
        fields: [F("severity", cap(sev)), F("detect", `${t("Common.DC")} ${dc()}`), F("disarm", `${t("Common.DC")} ${dc()}`), F("sign", cap(roll("trap.sign", rng))), F("bypass", cap(roll("trap.bypass", rng)))],
        data: { tier }
      };
      break;
    }
    case "itemHistory": {
      const weapon = roll("hist.weapon", rng);
      out = {
        title: cap(t("Gen.HistTitle", { weapon, owner: roll("hist.owner", rng) })),
        text: cap(`${roll("hist.origin", rng)}. ${t("Gen.HistDeed", { deed: roll("hist.deed", rng) })}`),
        fields: [F("mark", cap(roll("hist.mark", rng))), F("now", cap(roll("hist.now", rng)))]
      };
      break;
    }
    case "blackMarket": {
      out = { title: cap(roll("bm.item", rng)), fields: [F("catch", cap(roll("bm.catch", rng))), F("seller", cap(roll("bm.seller", rng))), F("place", cap(roll("bm.place", rng))), F("price", t("Gen.PriceMult", { n: (1.5 + Math.floor(rng() * 6) / 2).toLocaleString(game.i18n?.lang ?? "es") }))] };
      break;
    }
    case "dread": out = { title: roll("scene.dread", rng), fields: [] }; break;
    case "catastrophe": {
      const e = pickEntry("catastrophe", rng);
      out = { title: expand(e?.text ?? "", rng), data: { effects: e?.effects ?? {} }, fields: [F("effects", effectsLabel(e?.effects ?? {}))] };
      break;
    }
    case "injury": {
      const e = pickEntry("injury", rng);
      const [name, effect = ""] = String(e?.text ?? "").split(" :: ");
      const days = Number(e?.effects?.days) || 7;
      out = { title: cap(name), fields: [F("effect", cap(effect)), F("days", t("Gen.Days", { n: days }))], data: { days } };
      break;
    }
    case "curse": {
      out = { title: cap(roll("curse.effect", rng)), fields: [F("trigger", cap(roll("curse.trigger", rng))), F("removal", cap(roll("curse.removal", rng)))] };
      break;
    }
    case "plot": {
      const who = roll("plot.who", rng);
      let who2 = roll("plot.who", rng), guard = 0;
      while (who2 === who && guard++ < 5) who2 = roll("plot.who", rng);
      const text = expand(pickEntry("plot", rng)?.text ?? "", rng, 0, { "plot.who": who, "plot.who2": who2 });
      out = { title: cap(text.split(/[,:.]/)[0]), text: cap(text), fields: [F("situation", roll("plot.situation", rng)), F("place", cap(roll("hook.place", rng))), F("twist", cap(roll("hook.twist", rng))), F("reward", cap(roll("hook.reward", rng)))] };
      break;
    }
    case "merchant": {
      const specialty = roll("merchant.specialty", rng);
      out = { title: `${personName(rng)} ${roll("name.surname", rng)}`, fields: [F("specialty", cap(specialty)), F("quirk", cap(roll("merchant.quirk", rng))), F("special", cap(roll("merchant.special", rng))), F("place", cap(roll("bm.place", rng)))], data: { specialty } };
      break;
    }
    case "hoard": {
      const tier = Math.max(1, Math.min(4, Number(opts.tier) || 1 + Math.floor(rng() * 4)));
      const coins = rollDice(["4d10", "4d10", "6d10", "8d10"][tier - 1], rng) * [1, 10, 25, 100][tier - 1];
      const gems = Array.from({ length: Math.floor(rng() * (tier + 1)) }, () => roll("hoard.gem", rng));
      const art = Array.from({ length: Math.floor(rng() * tier) }, () => roll("hoard.art", rng));
      const items = Array.from({ length: rng() < 0.3 * tier ? 1 + Math.floor(rng() * Math.ceil(tier / 2)) : 0 }, () => roll("hoard.item", rng));
      const gemValue = [10, 25, 50, 100][tier - 1], artValue = [25, 75, 250, 750][tier - 1];
      out = {
        title: t("Gen.HoardTitle", { tier }),
        fields: [F("coins", String(coins)), F("gems", gems.map(cap).join(", ") || "—"), F("art", art.map(cap).join(", ") || "—"), F("items", items.map(cap).join(", ") || "—")],
        data: { tier, coins, gems, art, items, gemValue, artValue }
      };
      break;
    }
    case "bounty": {
      // Tablón de encargos de componentes: un cliente quiere N piezas de una criatura; se completa al recibirlas
      const tier = Math.max(1, Math.min(4, Number(opts.tier) || 1 + Math.floor(rng() * 4)));
      const e = pickEntry(`bounty.t${tier}`, rng) ?? { text: "?", effects: {} };
      const part = String(e.effects.part ?? e.text);
      const qty = 1 + Math.floor(rng() * (tier <= 2 ? 3 : 2));
      const pay = rollDice(["2d6", "3d6", "4d6", "5d6"][tier - 1], rng) * [5, 25, 100, 500][tier - 1] * qty;
      out = {
        title: t("Gen.BountyTitle", { part: cap(part), creature: e.text }),
        text: t("Gen.BountyText", { patron: roll("bounty.patron", rng), qty, part, creature: e.text, why: roll("bounty.why", rng) }),
        fields: [F("creature", cap(e.text)), F("part", `${qty} × ${part}`), F("condition", cap(roll("bounty.condition", rng))), F("reward", String(pay))],
        data: { tier, part, creature: e.text, qty, pay }
      };
      break;
    }
    case "pockets": {
      // Bolsillos según la clase social: objetos de poco valor mezclados con alguno curioso
      const cls = POCKET_CLASSES.includes(opts.wealth) ? opts.wealth : POCKET_CLASSES[Math.min(3, Math.floor(rng() * rng() * 4.5))];
      const n = 1 + Math.floor(rng() * 3);
      const picks = []; for (let i = 0; i < n; i++) { const e = pickEntry(`pockets.${cls}`, rng); if (e && !picks.some(p => p.text === e.text)) picks.push(e); }
      out = { title: t("Gen.PocketsTitle", { cls: t(`Gen.Wealth.${cls}`) }), fields: [F("wealth", t(`Gen.Wealth.${cls}`)), F("items", picks.map(p => cap(p.text)).join(", "))], data: { wealth: cls, items: picks.map(p => ({ name: cap(p.text), value: Number(p.effects.value) || 0 })) } };
      break;
    }
    case "search": {
      const place = SEARCH_PLACES.includes(opts.place) ? opts.place : SEARCH_PLACES[Math.floor(rng() * SEARCH_PLACES.length)];
      const n = 2 + Math.floor(rng() * 3);
      const picks = []; for (let i = 0; i < n * 2 && picks.length < n; i++) { const e = pickEntry(`search.${place}`, rng); if (e && !picks.some(p => p.text === e.text)) picks.push({ ...e, text: expand(e.text, rng) }); }
      out = { title: t("Gen.SearchTitle", { place: t(`Gen.Place.${place}`) }), fields: [F("place", t(`Gen.Place.${place}`)), F("items", picks.map(p => cap(p.text)).join(", "))], data: { place, items: picks.map(p => ({ name: cap(p.text), value: Number(p.effects.value) || 0 })) } };
      break;
    }
    case "overheard": {
      const text = roll("overheard", rng);
      out = { title: t("Gen.Kind.overheard"), text, fields: [F("speaker", cap(roll("npc.role", rng))), F("truth", rng() < 0.5 ? t("Gen.True") : t("Gen.False"))] };
      break;
    }
    case "oddjob": {
      const text = cap(expand(pickEntry("oddjob", rng)?.text ?? "", rng, 0, { name: personName(rng, "f") }));
      out = { title: cap(text.split(/[,.;]/)[0]).slice(0, 70), text, fields: [F("place", cap(roll("hook.place", rng))), F("reward", cap(roll("hook.reward", rng)))] };
      break;
    }
    case "notice": {
      const text = roll("notice", rng);
      out = { title: text.split(":")[0], text, fields: [F("detail", cap(roll("hook.twist", rng)))] };
      break;
    }
    case "chase": {
      const urban = opts.terrain ? ["city", "ruins"].includes(opts.terrain) : rng() < 0.5;
      const list = urban ? "chase.urban" : "chase.wild";
      const picks = []; for (let i = 0; i < 8 && picks.length < 3; i++) { const v = roll(list, rng); if (!picks.includes(v)) picks.push(v); }
      out = { title: t(urban ? "Gen.ChaseUrban" : "Gen.ChaseWild"), fields: picks.map((v, i) => ({ key: `c${i}`, label: t("Gen.Field.complication", { n: i + 1 }), value: cap(v) })) };
      break;
    }
    case "festival": {
      // «Nombre :: motivo»: el nombre de la fiesta sale de lo que celebra
      const [nm, occ] = roll("festival.occasion", rng).split("::").map(x => x.trim());
      const occasion = occ ?? nm, name = occ ? nm : roll("place", rng);
      out = { title: expand(pickEntry("festival", rng)?.text ?? "{festival.name}", rng, 0, { "festival.name": name }), text: cap(t("Gen.FestivalText", { occasion, custom: roll("festival.custom", rng) })), fields: [F("food", cap(roll("festival.food", rng))), F("trouble", cap(roll("festival.trouble", rng))), F("when", cap(roll("festival.season", rng)))] };
      break;
    }
    case "castle": {
      out = { title: `${cap(roll("place", rng))}`, fields: [F("type", cap(roll("castle.type", rng))), F("defense", cap(roll("castle.defense", rng))), F("ruler", cap(roll("castle.ruler", rng))), F("state", cap(roll("castle.state", rng))), F("secret", cap(roll("castle.secret", rng)))] };
      break;
    }
    case "monster": {
      const form = roll("monster.form", rng), trait = roll("monster.trait", rng);
      out = { title: cap(`${form} ${trait}`), fields: [F("ability", cap(roll("monster.ability", rng))), F("attack", cap(roll("monster.attack", rng))), F("weakness", cap(roll("monster.weakness", rng))), F("motive", cap(roll("monster.motive", rng)))] };
      break;
    }
    case "artifact": {
      out = { title: cap(roll("artifact.object", rng)), fields: [F("power", cap(roll("artifact.power", rng))), F("drawback", cap(roll("artifact.drawback", rng))), F("origin", cap(roll("artifact.origin", rng)))] };
      break;
    }
    case "companion": {
      const kinds = ["dog", "wolf", "cat", "bigcat", "bear", "horse", "mule", "hawk", "owl", "raven", "snake", "boar", "ferret", "lizard"];
      const kind = opts.kind && kinds.includes(opts.kind) ? opts.kind : kinds[Math.floor(rng() * kinds.length)];
      out = {
        title: roll("companion.name", rng), img: imgOf(`companions/${kind}`),
        fields: [F("kind", t(`Companion.Kind.${kind}`)), F("quirk", cap(roll("companion.quirk", rng))), F("scar", cap(roll("companion.scar", rng)))],
        data: { kind }
      };
      break;
    }
    default: throw new Error(`Generador desconocido: ${kind}`);
  }
  return { kind, seed, img: out.img ?? imgOf(GENERATORS[kind]?.img ?? "presets/quest"), icon: GENERATORS[kind]?.icon, label: t(`Gen.Kind.${kind}`), text: "", ...out };
}

/** Texto de efectos de un suceso: «+3 estabilidad, +10 % tesoro, amenaza: bandidos». */
export function effectsLabel(fx = {}) {
  const parts = [];
  const sign = v => (v > 0 ? `+${v}` : `${v}`);
  if (fx.stab) parts.push(`${sign(fx.stab)} ${t("Realm.Stability").toLowerCase()}`);
  if (fx.unrest) parts.push(`${sign(fx.unrest)} ${t("Kingdom.Unrest").toLowerCase()}`);
  if (fx.treasury) parts.push(`${sign(fx.treasury)} % ${t("Realm.Treasury").toLowerCase()}`);
  if (fx.pop) parts.push(`${sign(fx.pop)} % ${t("Realm.Population").toLowerCase()}`);
  if (fx.threat) parts.push(`${t("Threat.Threat")}: ${t(`Threat.Kind.${fx.threat}`)}`);
  return parts.join(", ") || "—";
}

/* ---------------- Mazmorras ---------------- */

export { dungeonPlan, dungeonSVG } from "./dungeon.js";

/* ---------------- Exploración: lugares y encuentros ---------------- */

/** Pesos de tipos de lugar por terreno (se multiplican por los de la lista «poi.kind»). */
const POI_TERRAIN = {
  forest: { lair: 2, camp: 2, shrine: 1.5 }, jungle: { ruin: 2, lair: 2 }, hills: { mine: 2, grave: 2, tower: 1.5 },
  mountains: { mine: 3, cave: 3, lair: 2, village: 0.3 }, swamp: { oddity: 3, shrine: 1.5, village: 0.5 },
  desert: { ruin: 3, spring: 2, village: 0.3 }, tundra: { monolith: 3, lair: 2, village: 0.3 }, coast: { village: 2, cave: 1.5 },
  plains: { village: 2, battlefield: 2, camp: 1.5 }, farmland: { village: 3, mill: 1 }, ruins: { ruin: 3, dungeon: 3 },
  volcano: { oddity: 3, lair: 2, village: 0 }, lake: { bridge: 3, spring: 2 }, city: { village: 0, shrine: 2 }
};
export const POI_KINDS = ["ruin", "cave", "tower", "shrine", "camp", "dungeon", "monolith", "grave", "village", "battlefield", "lair", "spring", "bridge", "mine", "oddity"];

export function poiFor(terrainKey, rng = Math.random) {
  const mods = POI_TERRAIN[terrainKey] ?? {};
  const entries = listEntries("poi.kind").map(parseEntry).filter(e => POI_KINDS.includes(e.text)).map(e => ({ ...e, weight: e.weight * (mods[e.text] ?? 1) })).filter(e => e.weight > 0);
  const total = entries.reduce((a, e) => a + e.weight, 0);
  let r = rng() * total, kind = entries.at(-1)?.text ?? "ruin";
  for (const e of entries) { r -= e.weight; if (r <= 0) { kind = e.text; break; } }
  return {
    id: randomId(), kind, name: roll(`poi.${kind}`, rng) || t(`Poi.Kind.${kind}`), detail: roll("poi.detail", rng),
    danger: roll("poi.danger", rng), loot: roll("poi.loot", rng), discovered: false, visited: false, notes: ""
  };
}
/** Plano (un SVG por nivel, con su número de nivel para poder marcar zonas) y campos de una mazmorra. */
export function dungeonParts(d) {
  const F = (key, value) => ({ key, label: t(`Gen.Field.${key}`), value: String(value ?? "") });
  const levels = allLevels(d), many = levels.length > 1;
  const roomField = l => r => ({ key: `room${l.level}-${r.n}`, label: `${many ? `${t("Dungeon.LevelShort", { n: l.level })} · ` : ""}${r.n}. ${cap(r.type)}`, value: roomLines(r, l).filter(([, v]) => v && !/^\d+$/.test(v)).map(([k, v]) => (k === t("Dungeon.Feature") ? v : `${k}: ${v.charAt(0).toLowerCase()}${v.slice(1)}`)).join(" · ") || "—", role: ["entrance", "arrival"].includes(r.role) ? "" : r.role });
  return {
    html: levels.map(l => `<div class="af-dg-level" data-level="${l.level}">${many ? `<h4>${escapeHTML(t("Dungeon.LevelN", { n: l.level }))} · ${escapeHTML(t(`Dungeon.ThemeName.${l.theme}`))}</h4>` : ""}${dungeonSVG(l)}</div>`).join(""),
    fields: [
      F("theme", t(`Dungeon.ThemeName.${d.theme}`) + (d.terrain ? ` · ${t(`Realm.TerrainName.${d.terrain}`)}` : "")), F("atmosphere", [d.light, d.sound, d.smell].map(cap).join(" · ")),
      ...levels.flatMap(l => [...(factionLine(l) ? [{ key: `factions${l.level}`, label: `${many ? `${t("Dungeon.LevelShort", { n: l.level })} · ` : ""}${t("Dungeon.FactionsTitle")}`, value: factionLine(l) }] : []), ...l.rooms.map(roomField(l))])
    ]
  };
}

/** 2d6 de reacción: hostil con 2-3, recelosa hasta 6, neutral hasta 10, amistosa con 11-12. Devuelve "7 (Neutral)". */
export function reactionRoll(rng = Math.random) {
  const n = 2 + Math.floor(rng() * 6) + Math.floor(rng() * 6);
  return `${n} (${t(`Gen.Attitude.${n <= 3 ? "hostile" : n <= 6 ? "wary" : n <= 10 ? "neutral" : "friendly"}`)})`;
}

/**
 * Encuentro de viaje (regla 60/40): criatura (4 de 10), rastro que lleva a algo, gente con un gancho, peligro del
 * entorno con dos salidas de distinto coste o hallazgo. Las criaturas y la gente llevan tirada de reacción; las
 * criaturas, una forma de evitarlas con su precio. De noche, lo que tiene sentido a oscuras. near: lugares cercanos
 * a los que puede llevar un rastro (técnica de capas).
 */
export function wildEncounter(terrainKey, rng = Math.random, { night = false, near = [] } = {}) {
  const pick = a => a[Math.floor(rng() * a.length)];
  const cat = night ? pick(["night", "night", "night", "creature", "creature", "sign"]) : pick(["creature", "creature", "creature", "creature", "sign", "sign", "npc", "npc", "hazard", "discovery"]);
  if (cat === "creature" || cat === "night") {
    const what = cat === "night" ? roll("wild.night", rng) : encounterFor(terrainKey, rng);
    return { category: cat, what, reaction: reactionRoll(rng), exit: roll("wild.exit", rng) };
  }
  if (cat === "sign") {
    const [what, leads] = String(roll("wild.sign", rng)).split(" :: ");
    const place = near.length && rng() < 0.5 ? pick(near) : null;
    return { category: cat, what, leads: place ? t("Gen.LeadsTo", { place }) : leads };
  }
  if (cat === "npc") {
    const kind = pick(["traveler", "traveler", "local", "local", "complication"]), hk = pick(["knows", "wants", "carries"]);
    return { category: cat, what: roll(`wild.npc.${kind}`, rng), hook: `${t(`Gen.Hook.${hk}`)} ${roll(`wild.hook.${hk}`, rng)}`, reaction: reactionRoll(rng) };
  }
  if (cat === "hazard") {
    const [what, a, b] = String(roll("wild.hazard", rng)).split(" :: ");
    return { category: cat, what, options: [a, b] };
  }
  return { category: "discovery", what: roll("wild.discovery", rng) };
}

/** Encuentro de viaje en una frase, para el diario de viaje. */
export function wildEncounterText(terrainKey, rng = Math.random, opts = {}) {
  const e = wildEncounter(terrainKey, rng, opts);
  const extra = e.leads ? ` (${e.leads})` : e.hook ? ` (${e.hook})` : e.options ? ` (${t("Gen.Field.optionA")}: ${e.options[0]}; ${t("Gen.Field.optionB")}: ${e.options[1]})` : e.exit ? ` (${e.exit})` : "";
  return `${t(`Gen.EncCat.${e.category}`)}: ${e.what}${extra}`;
}

/** Papel del asentamiento en esta sesión y primera impresión (imagen, otro sentido, orientación y gancho). */
function settleSession(rng) {
  const F = (key, value) => ({ key, label: t(`Gen.Field.${key}`), value: String(value ?? "") });
  const [role, run, prep, esc, hook] = String(roll("settle.role", rng)).split(" :: ");
  const first = `${cap(roll("settle.sight", rng))}; ${roll("settle.sense", rng)}. ${cap(roll("settle.layout", rng))}. ${cap(roll("settle.hook", rng))}.`;
  return [F("firstImpression", first), F("sessionRole", cap(role)), F("roleRun", cap(run)), F("rolePrep", cap(prep)), F("roleEscalate", cap(esc)), F("roleHook", `«${cap(hook)}»`)];
}

export function encounterFor(terrainKey, rng = Math.random) {
  const own = terrainKey ? listEntries(`enc.${terrainKey}`) : [];
  return own.length && rng() < 0.65 ? roll(`enc.${terrainKey}`, rng) : roll("enc.common", rng);
}

/* ---------------- Mapa procedural ---------------- */

/** Ruido de valor 2D suavizado con varias octavas, con semilla. */
function noise2D(seed) {
  // Mezcla final (la de MurmurHash3): sin ella la fila apenas cambiaba el valor y el relieve salía en franjas verticales
  const h = (x, y) => {
    let n = hashString(`${seed}:${x}:${y}`);
    n ^= n >>> 16; n = Math.imul(n, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  };
  const sm = v => v * v * (3 - 2 * v);
  const val = (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = sm(x - x0), fy = sm(y - y0);
    const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  return (x, y) => (val(x, y) * 0.55 + val(x * 2.1, y * 2.1) * 0.3 + val(x * 4.3, y * 4.3) * 0.15);
}

export const WORLD_DEFAULTS = { cols: 14, rows: 10, seed: 0, shape: "continent", climate: "temperate", water: 25, mountains: 15, forest: 30, rivers: 3, realms: 3, realmShare: 45, towns: 2, roads: true, threats: 4, poiDensity: 18, fog: false, ruins: 4 };
/** Clima: desplaza temperatura y humedad de todo el mapa. */
const CLIMATES = { temperate: [0, 0], cold: [-0.35, 0.05], warm: [0.25, 0.05], arid: [0.2, -0.3], wet: [0.05, 0.3] };
/** Amenazas probables en cada terreno (se repite la clave para darle más peso). */
const THREATS_BY_TERRAIN = {
  swamp: ["undead", "undead", "monsters", "cult"], ruins: ["undead", "cult", "monsters"], forest: ["monsters", "bandits", "monsters"], jungle: ["monsters", "cult"],
  mountains: ["monsters", "monsters", "bandits"], hills: ["bandits", "bandits", "monsters"], plains: ["bandits", "rebels", "monsters"], farmland: ["rebels", "bandits"],
  desert: ["cult", "bandits", "undead"], volcano: ["cult", "monsters"], tundra: ["monsters", "undead"], coast: ["bandits", "monsters"]
};

/**
 * Plan de mundo sin guardar: territorios, reinos, amenazas y lugares de interés.
 * Los terrenos se identifican por clave (plains, forest…) y se enlazan al aplicarlo.
 */
export async function planWorld(opts = {}) {
  await loadDefaults();
  const o = { ...WORLD_DEFAULTS, ...opts };
  const cols = Math.max(4, Math.min(40, Number(o.cols) || 14)), rows = Math.max(4, Math.min(30, Number(o.rows) || 10));
  const seed = Number(o.seed) || randomSeed();
  const rng = makeRng(seed);
  const elev = noise2D(`${seed}e`), moist = noise2D(`${seed}m`), ridgeN = noise2D(`${seed}r`), isles = noise2D(`${seed}i`);
  const [dT, dM] = CLIMATES[o.climate] ?? CLIMATES.temperate;
  const scale = 4.2 / Math.max(cols, rows);
  const cells = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const q = col - (row - (row & 1)) / 2, r = row;
    let e = elev(col * scale * 1.7, row * scale * 1.7);
    if (o.shape === "continent") {
      const dx = (col + 0.5) / cols - 0.5, dy = (row + 0.5) / rows - 0.5;
      e = e * 0.75 + (0.5 - Math.sqrt(dx * dx + dy * dy)) * 0.9;
    } else if (o.shape === "coast") e = e * 0.8 + ((col + 0.5) / cols) * 0.45 - 0.1;
    // Archipiélago: muchas islas pequeñas (ruido fino que corta la tierra en pedazos)
    else if (o.shape === "archipelago") e = e * 0.45 + isles(col * scale * 4.5, row * scale * 4.5) * 0.55;
    // Tierras altas: todo sube y el agua queda en lagos de valle
    else if (o.shape === "highlands") e = e * 0.7 + 0.25;
    // Cordilleras: un ruido «de cresta» alarga las montañas en cadenas en vez de manchas
    // (se aplica después de fijar el nivel del mar, para que las crestas no dejen valles inundados en franjas)
    const rn = ridgeN(col * scale * 1.3 + 11, row * scale * 1.3 + 5), ridge = 1 - Math.abs(2 * rn - 1);
    const m = Math.max(0, Math.min(1, moist(col * scale * 2 + 7, row * scale * 2 + 3) + dM));
    const temp = 1 - row / Math.max(1, rows - 1) * 0.8 - Math.max(0, e - 0.6) * 0.6 + dT;
    cells.push({ q, r, col, row, e, m, temp, ridge });
  }
  // Umbrales por percentil para respetar los porcentajes pedidos
  const sortedE = cells.map(c => c.e).sort((a, b) => a - b);
  const pct = p => sortedE[Math.max(0, Math.min(sortedE.length - 1, Math.floor(sortedE.length * p)))];
  // Un archipiélago necesita mucha agua para que las islas se separen; en las tierras altas sólo quedan lagos de valle
  const waterPct = o.shape === "archipelago" ? Math.max(Number(o.water), 55) : o.shape === "highlands" ? Math.min(Number(o.water), 12) : Number(o.water);
  const sea = pct(Math.max(0, Math.min(0.7, waterPct / 100)));
  const mount = pct(Math.max(0.3, 1 - Math.max(0, Math.min(0.5, Number(o.mountains) / 100))));
  const hill = pct(Math.max(0.3, 1 - Math.max(0, Math.min(0.6, Number(o.mountains) / 100 * 1.8))));
  const land = cells.filter(c => c.e >= sea);
  const sortedM = land.map(c => c.m).sort((a, b) => a - b);
  const forestAt = sortedM[Math.floor(sortedM.length * Math.max(0, 1 - Number(o.forest) / 100))] ?? 1;
  const byKey = new Map(cells.map(c => [hexKey(c.q, c.r), c]));
  const nbs = c => HEX_DIRS.map(([dq, dr]) => byKey.get(hexKey(c.q + dq, c.r + dr))).filter(Boolean);
  for (const c of cells) {
    if (c.e < sea) c.terrain = nbs(c).some(n => n.e >= sea) ? "coast" : "lake";
    else if (c.e >= mount) c.terrain = rng() < 0.06 ? "volcano" : (c.temp < 0.25 ? "tundra" : "mountains");
    else if (c.e >= hill) c.terrain = "hills";
    else if (c.temp < 0.2) c.terrain = "tundra";
    else if (c.m >= forestAt) c.terrain = c.temp > 0.85 && c.m > 0.7 ? "jungle" : (c.e < sea + 0.04 && c.m > 0.65 ? "swamp" : "forest");
    else if (c.m < 0.3 && c.temp > 0.6) c.terrain = "desert";
    else if (c.e < sea + 0.03 && c.m > 0.55) c.terrain = "swamp";
    else c.terrain = "plains";
    // Cordilleras: en tierra ya alta, la cresta del ruido alarga montañas y colinas en cadenas
    if (c.e >= sea + 0.06 && !["mountains", "volcano"].includes(c.terrain) && Number(o.mountains) > 0) {
      if (c.ridge > 0.9) c.terrain = c.temp < 0.25 ? "tundra" : "mountains";
      else if (c.ridge > 0.8 && c.terrain !== "tundra") c.terrain = "hills";
    }
  }
  // La costa sólo junto a tierra; el agua interior que no toca el borde es lago
  const isWater = c => c.terrain === "lake" || c.terrain === "coast";
  // Ruinas sueltas
  const landCells = cells.filter(c => !isWater(c));
  for (const c of landCells) if (c.terrain !== "mountains" && rng() < Number(o.ruins) / 100) c.terrain = "ruins";

  // Ríos: nacen en lo alto (montañas y colinas) y bajan siempre hacia el vecino más bajo hasta el agua;
  // si se atascan en un hoyo, allí queda un lago. Las orillas fértiles se vuelven cultivo (también en el desierto).
  const dirTo = (a, b) => HEX_DIRS.findIndex(([dq, dr]) => a.q + dq === b.q && a.r + dr === b.r);
  const sources = landCells.filter(c => ["mountains", "hills"].includes(c.terrain)).sort((a, b) => b.e - a.e);
  const nRivers = Math.max(0, Math.min(12, Number(o.rivers) || 0));
  const riverCells = new Set();
  let made = 0;
  for (let i = 0; i < sources.length && made < nRivers; i++) {
    const src = sources[i];
    if (riverCells.has(src) || nbs(src).some(n => riverCells.has(n))) continue;
    const path = [src];
    let cur = src;
    for (let steps = 0; steps < cols + rows; steps++) {
      const next = nbs(cur).filter(n => !path.includes(n)).sort((a, b) => a.e - b.e + (rng() - 0.5) * 0.02)[0];
      if (!next) break;
      if (next.e > cur.e + 0.02 && !isWater(next)) { if (path.length > 2 && cur.terrain !== "mountains") cur.terrain = "lake"; break; }
      path.push(next);
      if (isWater(next) || riverCells.has(next)) break;
      cur = next;
    }
    if (path.length < 3) continue;
    made++;
    for (let k = 0; k < path.length - 1; k++) {
      const a = path[k], b = path[k + 1];
      (a.rivers ??= []).push(dirTo(a, b));
      (b.rivers ??= []).push(dirTo(b, a));
      if (!isWater(a)) riverCells.add(a);
    }
  }
  for (const c of riverCells) if (["plains", "desert"].includes(c.terrain) && rng() < 0.55) c.terrain = "farmland";

  // Reinos: capitales lejos entre sí (muestreo del punto más lejano) y crecimiento por coste de marcha
  const moveCost = Object.fromEntries(TERRAIN_PACK.map(x => [x.key, x.moveCost]));
  const nRealms = Math.max(0, Math.min(10, Number(o.realms) || 0));
  const nearWater = c => riverCells.has(c) || nbs(c).some(isWater);
  const okCap = landCells.filter(c => ["plains", "hills", "forest", "farmland"].includes(c.terrain));
  // Las ciudades nacen junto a ríos y costas: si hay sitios así, se prefieren
  const candidates = okCap.filter(nearWater).length >= Math.max(1, nRealms) ? okCap.filter(nearWater) : okCap;
  const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
  const capitals = [];
  if (nRealms && candidates.length) {
    capitals.push(candidates[Math.floor(rng() * candidates.length)]);
    while (capitals.length < Math.min(nRealms, candidates.length)) {
      let best = null, bestD = -1;
      for (const c of candidates) { const d = Math.min(...capitals.map(k => dist(c, k))) + rng() * 0.8; if (d > bestD) { bestD = d; best = c; } }
      capitals.push(best);
    }
  }
  const realms = capitals.map((c, i) => ({ idx: i, name: roll("realm", rng), capital: c, banner: REALM_BANNERS[(i * 7 + seed) % REALM_BANNERS.length] }));
  const target = Math.floor(landCells.length * Math.max(0, Math.min(90, Number(o.realmShare))) / 100 / Math.max(1, realms.length));
  const owner = new Map();
  const cost = new Map();
  const queue = [];
  for (const rl of realms) { owner.set(rl.capital, rl.idx); cost.set(rl.capital, 0); queue.push([0, rl.capital]); rl.size = 1; rl.capital.terrain = "city"; }
  while (queue.length) {
    queue.sort((a, b) => a[0] - b[0]);
    const [d, c] = queue.shift();
    const rl = realms[owner.get(c)];
    for (const n of nbs(c)) {
      if (owner.has(n) || isWater(n) || rl.size >= target) continue;
      owner.set(n, rl.idx); rl.size++;
      const nd = d + (moveCost[n.terrain] ?? 1) + rng() * 0.5;
      cost.set(n, nd); queue.push([nd, n]);
    }
  }
  // Tierras de cultivo alrededor de las capitales
  for (const rl of realms) for (const n of nbs(rl.capital)) if (owner.get(n) === rl.idx && n.terrain === "plains" && rng() < 0.7) n.terrain = "farmland";
  // Nombres de territorio
  const used = new Set();
  const uniqueName = () => { for (let i = 0; i < 20; i++) { const s = roll("place", rng); if (!used.has(s)) { used.add(s); return s; } } return roll("place", rng); };
  // No todos los territorios tienen nombre: sólo capitales, ciudades, lugares señalados y algún paraje
  const capitalsSet = new Set(realms.map(rl => rl.capital));
  for (const c of cells) {
    const notable = capitalsSet.has(c) || ["city", "ruins", "volcano"].includes(c.terrain) || (c.terrain === "lake" && rng() < 0.35) || (!isWater(c) && rng() < 0.12);
    c.name = !notable ? "" : isWater(c) ? t(c.terrain === "lake" ? "Gen.LakeName" : "Gen.CoastName", { name: roll("place.one", rng) }) : uniqueName();
    c.realmIdx = owner.has(c) ? owner.get(c) : -1;
    c.population = isWater(c) ? 0 : Math.round((c.terrain === "city" ? 4000 : c.terrain === "farmland" ? 1800 : 600 + rng() * 1200) / 50) * 50;
    c.stability = c.realmIdx >= 0 ? 50 + Math.floor(rng() * 25) : 40;
    c.development = c.terrain === "city" ? 3 : 1;
  }
  // Pueblos: en cada reino, junto a ríos o costas, lejos de la capital y entre sí
  const nTowns = Math.max(0, Math.min(6, Number(o.towns) || 0));
  for (const rl of realms) {
    const mine = landCells.filter(c => c.realmIdx === rl.idx && c !== rl.capital && !["city", "mountains", "volcano", "ruins"].includes(c.terrain));
    const spots = mine.filter(nearWater).concat(mine.filter(c => !nearWater(c)));
    rl.towns = [];
    for (const c of spots) {
      if (rl.towns.length >= nTowns) break;
      if (dist(c, rl.capital) < 2 || rl.towns.some(tw => dist(tw, c) < 2)) continue;
      c.town = true; c.development = 2; c.population = Math.round((1400 + rng() * 1400) / 50) * 50;
      if (!c.name) c.name = uniqueName();
      rl.towns.push(c);
    }
  }
  // Caminos: de cada capital a sus pueblos y a la capital más cercana, por donde menos cuesta marchar
  const roadPath = (from, to) => {
    const best = new Map([[from, 0]]), prev = new Map(), open = [[0, from]];
    while (open.length) {
      open.sort((a, b) => a[0] - b[0]);
      const [d, c] = open.shift();
      if (c === to) break;
      if (d > (best.get(c) ?? Infinity)) continue;
      for (const n of nbs(c)) {
        if (isWater(n)) continue;
        // Reusar un camino ya hecho sale más barato: la red se junta en vez de duplicarse
        const nd = d + (n.roads?.length ? 0.4 : (moveCost[n.terrain] ?? 1));
        if (nd < (best.get(n) ?? Infinity)) { best.set(n, nd); prev.set(n, c); open.push([nd, n]); }
      }
    }
    if (!prev.has(to)) return;
    for (let c = to; prev.has(c); c = prev.get(c)) {
      const p = prev.get(c);
      const a = dirTo(p, c), b = dirTo(c, p);
      if (!(p.roads ??= []).includes(a)) p.roads.push(a);
      if (!(c.roads ??= []).includes(b)) c.roads.push(b);
    }
  };
  if (o.roads !== false && o.roads !== "false") {
    for (const rl of realms) for (const tw of rl.towns) roadPath(rl.capital, tw);
    for (const rl of realms) {
      const other = realms.filter(x => x !== rl).sort((a, b) => dist(a.capital, rl.capital) - dist(b.capital, rl.capital))[0];
      if (other && rl.idx < other.idx) roadPath(rl.capital, other.capital);
    }
  }
  // Carácter de cada reino según el terreno que más abunda en sus tierras
  for (const rl of realms) {
    const count = {};
    for (const c of landCells) if (c.realmIdx === rl.idx && c.terrain !== "city") count[c.terrain] = (count[c.terrain] ?? 0) + 1;
    const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "plains";
    rl.terrain = top;
    rl.description = cap(roll(`realm.culture.${top}`, rng) || roll("realm.culture.plains", rng));
  }
  // Amenazas en tierra libre, lejos de las capitales; su tipo depende del terreno
  const kinds = ["bandits", "monsters", "undead", "cult", "rebels"];
  const free = landCells.filter(c => c.realmIdx < 0 && c.terrain !== "city");
  const threats = [];
  for (let i = 0; i < Math.min(Number(o.threats) || 0, free.length); i++) {
    const c = free.splice(Math.floor(rng() * free.length), 1)[0];
    const pool = THREATS_BY_TERRAIN[c.terrain] ?? kinds;
    threats.push({ cell: c, kind: pool[Math.floor(rng() * pool.length)], level: 1 + Math.floor(rng() * 2) });
  }
  // Lugares de interés (un paraje con algo dentro merece nombre)
  for (const c of landCells) if (rng() < Number(o.poiDensity) / 100) { c.pois = [poiFor(c.terrain, rng)]; if (!c.name) c.name = uniqueName(); }
  return { seed, cols, rows, cells, realms, threats, riverCount: made, fog: !!o.fog, opts: o };
}

/** SVG pequeño con la vista previa de un plan (para el asistente). */
export function planPreviewSVG(plan, { size = 12 } = {}) {
  const colors = Object.fromEntries(TERRAIN_PACK.map(x => [x.key, x.color]));
  const realmColors = ["#3a7bd5", "#c0392b", "#2e9e5b", "#8e44ad", "#d4a017", "#16a0a0", "#d35400", "#5d6d7e", "#b03a6e", "#6b8e23"];
  const pts = plan.cells.map(c => ({ c, x: size * Math.sqrt(3) * (c.q + c.r / 2), y: size * 1.5 * c.r }));
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs) - size, minY = Math.min(...ys) - size, w = Math.max(...xs) - minX + size, h = Math.max(...ys) - minY + size;
  const hex = (x, y, s) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 180 * (60 * i - 30); return `${(x + s * Math.cos(a)).toFixed(1)},${(y + s * Math.sin(a)).toFixed(1)}`; }).join(" ");
  let body = "";
  for (const { c, x, y } of pts) {
    body += `<polygon points="${hex(x, y, size)}" fill="${colors[c.terrain] ?? "#777"}" stroke="rgba(0,0,0,.25)" stroke-width="0.6"/>`;
    if (c.realmIdx >= 0) body += `<polygon points="${hex(x, y, size - 2.5)}" fill="${realmColors[c.realmIdx % realmColors.length]}" fill-opacity="0.35"/>`;
    if (c.pois?.length) body += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.8" fill="#fff" stroke="#000" stroke-width="0.6"/>`;
  }
  // Ríos y caminos: del centro al borde compartido con el vecino
  const at = new Map(pts.map(p => [`${p.c.q},${p.c.r}`, p]));
  // Curvas que cruzan cada casilla de lado a lado; el punto de control movido en cada una hace los meandros (como en el mapa del reino)
  const lines = (prop, style) => pts.map(({ c, x, y }) => {
    const mids = (c[prop] ?? []).map(d => at.get(`${c.q + HEX_DIRS[d][0]},${c.r + HEX_DIRS[d][1]}`)).filter(Boolean).map(n => `${((x + n.x) / 2).toFixed(1)},${((y + n.y) / 2).toFixed(1)}`);
    if (!mids.length) return "";
    const h = (((c.q * 73856093) ^ (c.r * 19349663)) >>> 0) % 997 / 997, k2 = (h * 7.31) % 1;
    const cx = (x + (h - 0.5) * size * 0.45).toFixed(1), cy = (y + (k2 - 0.5) * size * 0.45).toFixed(1);
    const d = mids.length === 1 ? `M${cx},${cy}Q${x.toFixed(1)},${y.toFixed(1)} ${mids[0]}` : mids.slice(1).map(m => `M${mids[0]}Q${cx},${cy} ${m}`).join("");
    return `<path d="${d}" fill="none" ${style}/>`;
  }).join("");
  body += lines("rivers", `stroke="#2f6fb3" stroke-width="2" stroke-linecap="round"`) + lines("roads", `stroke="#6b4a2a" stroke-width="1.2" stroke-dasharray="2 1.5"`);
  for (const { c, x, y } of pts) if (c.town) body += `<rect x="${(x - 2).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="4" height="4" fill="#f0e2c0" stroke="#000" stroke-width="0.6"/>`;
  for (const th of plan.threats) {
    const p = pts.find(p => p.c === th.cell);
    if (p) body += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="#a02a2a" stroke="#fff" stroke-width="0.8"/>`;
  }
  for (const rl of plan.realms) {
    const p = pts.find(p => p.c === rl.capital);
    if (p) body += `<path d="M${p.x - 4},${p.y + 3} l1.3,-6 l2.7,3 l2.7,-3 l1.3,6 z" fill="#ffd35a" stroke="#000" stroke-width="0.7"/>`;
  }
  return `<svg class="af-world-preview" viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${w.toFixed(0)} ${h.toFixed(0)}" role="img" aria-label="${escapeHTML(t("Wizard.World.Preview"))}">${body}</svg>`;
}

/**
 * Guarda un plan: añade los terrenos que falten, crea facciones, reinos, territorios y amenazas.
 * replace: borra antes los territorios, reinos y amenazas existentes.
 */
export async function applyWorldPlan(plan, { replace = false, offset = { q: 0, r: 0 } } = {}) {
  if (!game.user.isGM) return null;
  await addTerrainPack();
  const terrains = getList("terrains");
  const terrainId = key => terrains.find(x => x.pattern === key)?.id ?? terrains.find(x => x.name === t(`Realm.TerrainName.${key}`))?.id ?? "";
  const factions = getList("factions");
  const realms = replace ? [] : getList("realms");
  const territories = replace ? [] : getList("territories");
  // Si se añade a un mapa existente, se desplaza a la derecha del todo
  if (!replace && territories.length) offset = { q: Math.max(...territories.map(x => x.q + x.r / 2)) + 3, r: 0 };
  const { newFaction } = await import("./social.js");
  const realmIds = [];
  const COLORS = ["#3a7bd5", "#c0392b", "#2e9e5b", "#8e44ad", "#d4a017", "#16a0a0", "#d35400", "#5d6d7e", "#b03a6e", "#6b8e23"];
  for (const rl of plan.realms) {
    const f = { ...newFaction(), name: rl.name };
    factions.push(f);
    const r = { ...newRealm(), name: rl.name, factionId: f.id, color: COLORS[(realms.length) % COLORS.length], img: `modules/adventure-forge/assets/icons/banners/${rl.banner}.svg`, description: rl.description ?? "" };
    realms.push(r); realmIds.push(r);
  }
  const cellIds = new Map();
  for (const c of plan.cells) {
    const realm = c.realmIdx >= 0 ? realmIds[c.realmIdx] : null;
    const ter = newTerritory({
      name: c.name, q: c.q + Math.round(offset.q - offset.r / 2), r: c.r + offset.r, terrainId: terrainId(c.terrain), realmId: realm?.id ?? "",
      population: c.population, stability: c.stability, development: c.development, pois: c.pois ?? [], visible: true,
      ...(c.rivers?.length ? { rivers: [...new Set(c.rivers)] } : {}), ...(c.roads?.length ? { roads: c.roads } : {}), ...(c.town ? { town: true } : {}),
      ...(plan.fog ? { explored: 0 } : {})
    });
    if (realm && c === plan.realms[c.realmIdx].capital) realm.capitalId = ter.id;
    cellIds.set(c, ter.id);
    territories.push(ter);
  }
  // Con niebla, cada reino conoce su territorio y lo que lo rodea
  if (plan.fog) {
    const byKey = new Map(territories.map(x => [hexKey(x.q, x.r), x]));
    for (const ter of territories) if (ter.realmId && ter.explored === 0) {
      ter.explored = 2;
      for (const [dq, dr] of HEX_DIRS) { const n = byKey.get(hexKey(ter.q + dq, ter.r + dr)); if (n && n.explored === 0) n.explored = 1; }
    }
  }
  await saveList("factions", factions);
  await saveList("realms", realms);
  await saveList("territories", territories);
  const { newThreat, defaultThreatUnits } = await import("./threats.js");
  const threats = replace ? [] : getList("threats");
  for (const th of plan.threats) threats.push(newThreat({ kind: th.kind, territoryId: cellIds.get(th.cell), level: th.level, units: defaultThreatUnits(th.kind) }));
  await saveList("threats", threats);
  if (plan.fog) await game.settings.set("adventure-forge", "fogOfWar", true);
  return { territories: plan.cells.length, realms: plan.realms.length, threats: plan.threats.length };
}

/* ---------------- Chat y creación a partir de un resultado ---------------- */

export function resultHTML(res) {
  const rows = res.fields.map(f => `<dt>${escapeHTML(f.label)}</dt><dd>${escapeHTML(f.value)}</dd>`).join("");
  return `<div class="af-gen-card"><header><img src="${res.img}" alt=""><div><small>${escapeHTML(res.label)}</small><h3>${escapeHTML(res.title)}</h3></div></header>${res.text ? `<p>${escapeHTML(res.text)}</p>` : ""}${res.html ?? ""}<dl>${rows}</dl></div>`;
}

export async function postResult(res, { whisper = true } = {}) {
  return ChatMessage.create({
    content: resultHTML(res), speaker: ChatMessage.getSpeaker({ alias: t("Gen.Title") }),
    whisper: whisper ? ChatMessage.getWhisperRecipients("GM").map(u => u.id) : []
  });
}

/** Crea algo útil con un resultado: actor, diario, misión, rumor, facción o lugar en el mapa. */
export async function createFromResult(res, { territoryId = null } = {}) {
  const field = k => res.fields.find(f => f.key === k)?.value ?? "";
  // «1. a · 2. b» (preparación de la sesión) se convierte en una lista numerada dentro del diario
  const val = v => /^1\. /.test(v) ? `<ol>${String(v).split(" · ").map(x => `<li>${escapeHTML(x.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>` : escapeHTML(v);
  const bio = `${res.text ? `<p>${escapeHTML(res.text)}</p>` : ""}<ul>${res.fields.map(f => `<li><strong>${escapeHTML(f.label)}:</strong> ${val(f.value)}</li>`).join("")}</ul>`;
  switch (GENERATORS[res.kind]?.create) {
    case "injury": {
      const actor = canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character;
      if (!actor) { ui.notifications.warn(t("Injury.NoTarget")); return null; }
      const { addInjury, announceInjury } = await import("./injuries.js");
      const inj = await addInjury(actor, { name: res.title, effect: res.fields.find(x => x.key === "effect")?.value ?? "", days: res.data?.days ?? 7, source: "generator" });
      await announceInjury(actor, inj);
      return inj;
    }
    case "bounty": {
      const { newQuest, upsertQuest } = await import("./quests.js");
      const d = res.data ?? {};
      const f = k => res.fields.find(x => x.key === k)?.value ?? "";
      return upsertQuest(newQuest({
        title: res.title, status: "available",
        description: `<p>${escapeHTML(res.text)}</p><p><strong>${escapeHTML(t("Gen.Field.condition"))}:</strong> ${escapeHTML(f("condition"))}</p>`,
        objectives: [{ id: randomId(), text: t("Gen.BountyObjective", { qty: d.qty, part: d.part, creature: d.creature }), done: false, hidden: false, current: 0, target: Number(d.qty) || 1, trigger: { type: "item", value: d.part } }],
        rewards: { items: [], currency: Number(d.pay) || 0, xp: 0, other: "" }
      }));
    }
    case "shop": {
      const { createForgeActor } = await import("./forge.js");
      const f = k => res.fields.find(x => x.key === k)?.value ?? "";
      return createForgeActor("shop", { name: res.title, data: { tags: res.data?.specialty ?? "", description: `<p><strong>${escapeHTML(t("Gen.Field.specialty"))}:</strong> ${escapeHTML(f("specialty"))}</p><p>${escapeHTML(f("quirk"))}.</p><p><strong>${escapeHTML(t("Gen.Field.special"))}:</strong> ${escapeHTML(f("special"))}</p>` } });
    }
    case "container": {
      const { createForgeActor } = await import("./forge.js");
      if (res.kind === "pockets" || res.kind === "search") {
        const { materialItemData } = await import("./professions.js");
        const { makeEntry } = await import("./forge.js");
        const entries = (res.data?.items ?? []).map(i => makeEntry(materialItemData(i.name, { value: i.value }), { qty: 1 }));
        return createForgeActor("container", { name: res.title, data: { entries, currency: 0 } });
      }
      const { materialItemData } = await import("./professions.js");
      const { makeEntry } = await import("./forge.js");
      const d = res.data ?? {};
      const entries = [
        ...(d.gems ?? []).map(n => makeEntry(materialItemData(cap(n), { value: d.gemValue, img: "modules/adventure-forge/assets/icons/crafts/gem.svg" }), { qty: 1 })),
        ...(d.art ?? []).map(n => makeEntry(materialItemData(cap(n), { value: d.artValue }), { qty: 1 })),
        ...(d.items ?? []).map(n => makeEntry(materialItemData(cap(n), { value: 0, description: `<p>${escapeHTML(t("Gen.HoardItemHint"))}</p>` }), { qty: 1 }))
      ];
      const { maybeCurseEntries } = await import("./curses.js");
      if ((d.items ?? []).length) await maybeCurseEntries(entries.slice(-d.items.length), { force: false });
      return createForgeActor("container", { name: res.title, data: { entries, currency: Number(d.coins) || 0 } });
    }
    case "companion": {
      const { addCompanion } = await import("./companions.js");
      const f = k => res.fields.find(x => x.key === k)?.value ?? "";
      return addCompanion({ name: res.title, kind: res.data?.kind, quirk: `${f("quirk")}. ${f("scar")}.` });
    }
    case "actor": {
      const types = game.documents?.Actor?.TYPES ?? Object.keys(CONFIG.Actor?.dataModels ?? {});
      const type = ["npc", "character"].find(x => types.includes(x)) ?? types.find(x => x !== "base") ?? "base";
      const actor = await Actor.create({ name: res.title, type, img: res.img, flags: { "adventure-forge": { generated: true } } });
      // Además del diario, la ficha: el primer campo de texto largo que tenga el sistema (dnd5e, pf2e, Marca del Este…)
      const bioPath = ["details.biography.value", "details.publicNotes", "biography", "description", "notes", "details.notes"].find(p => typeof foundry.utils.getProperty(actor?.system ?? {}, p) === "string");
      if (bioPath) await actor.update({ [`system.${bioPath}`]: bio });
      await JournalEntry.create({ name: res.title, pages: [{ name: res.title, type: "text", text: { content: bio } }], flags: { "adventure-forge": { generated: true, actorId: actor?.id } } });
      return actor;
    }
    case "dungeon": {
      if (res.data?.v !== 2) break;
      const { createDungeon } = await import("./dungeon.js");
      const out = await createDungeon(res.data, res.title, { scene: game.user.isGM });
      return out.scene ?? out.journal;
    }
    case "journal":
      return JournalEntry.create({ name: res.title, pages: [{ name: res.title, type: "text", text: { content: bio } }], flags: { "adventure-forge": { generated: true } } });
    case "quest": {
      const { newQuest, upsertQuest } = await import("./quests.js");
      return upsertQuest(newQuest({
        title: res.title, status: "available", location: field("place"),
        description: `<p>${escapeHTML(res.text)}</p><p><strong>${escapeHTML(t("Gen.Field.reward"))}:</strong> ${escapeHTML(field("reward"))}</p>`,
        gmNotes: `<p><strong>${escapeHTML(t("Gen.Field.twist"))}:</strong> ${escapeHTML(field("twist"))}</p>` + (field("situation") ? `<p><strong>${escapeHTML(t("Gen.Field.situation"))}:</strong> ${escapeHTML(field("situation"))}</p>` : "")
      }));
    }
    case "hireling": {
      const { newHireling } = await import("./ledger.js");
      const list = getList("hirelings");
      const h = { ...newHireling(res.role), name: res.title, wage: Number(field("wage")) || 1, loyalty: Number(field("loyalty")) || 7, notes: `${field("quirk")}. ${field("want")}.` };
      list.push(h); await saveList("hirelings", list); return h;
    }
    case "rumor": {
      const { newRumor } = await import("./rumors.js");
      const list = getList("rumors");
      const r = { ...newRumor(), text: res.text, truth: res.kind === "notice" ? "true" : field("truth") === t("Gen.True") ? "true" : "false", public: res.kind === "notice" };
      list.push(r); await saveList("rumors", list); return r;
    }
    case "faction": {
      const { newFaction } = await import("./social.js");
      const list = getList("factions");
      const f = { ...newFaction(), name: res.title, description: `${field("goal")}. ${field("method")}.` };
      list.push(f); await saveList("factions", list); return f;
    }
    case "poi": {
      if (!territoryId) return null;
      const list = getList("territories");
      const ter = list.find(x => x.id === territoryId);
      if (!ter) return null;
      (ter.pois ??= []).push({ ...res.data, discovered: true });
      await saveList("territories", list); return ter;
    }
  }
  return null;
}
