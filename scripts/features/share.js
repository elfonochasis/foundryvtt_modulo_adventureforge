/**
 * Compartir la configuración con otros grupos: un paquete JSON con lo que elijas.
 *  - Categorías: ajustes y funciones, mundo (reinos y mapa), economía, tiendas y cofres (con sus objetos),
 *    oficios y fabricación, historia (facciones, rumores, misiones, relojes, redes, familias), edificios,
 *    guerra, calendario, generadores y el resto de listas del módulo.
 *  - Se recogen solas todas las listas y objetos del módulo que existan, también los de versiones futuras.
 *  - Al importar se ve qué trae, se eligen las categorías y si se fusiona (por id) o se reemplaza.
 */
import { MODULE_ID, t, setting, setSetting, saveJSON, pickFile, deepClone } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { forgeActors } from "./forge.js";

export const PACKAGE_VERSION = 1;

/** A qué categoría pertenece cada ajuste; lo que no aparece va a «other». */
export const CATEGORY_KEYS = {
  world: ["realms", "territories", "territoryTraits", "terrains", "threats", "kingdomState", "fogOfWar", "worldSeed", "party", "marchesBase"],
  economy: ["market", "economyEvents", "resourceDefs", "resourcePools", "bank", "orders", "wallets"],
  crafts: ["professions", "gatherNodes", "harvestTables", "materials", "recipes", "craftProjects", "upgrades", "rooms", "guilds", "downtime", "companions"],
  story: ["factions", "rumors", "relations", "achievements", "hirelings", "grudges", "fallen", "clocks", "networks", "families", "customFields", "mail", "lifeEvents", "marchesLog", "marchesRoster", "marchesPlans"],
  buildings: ["blueprints", "holdings"],
  war: ["unitTypes", "armies", "sieges", "ships"],
  calendar: ["calendars", "activeCalendar"],
  generators: ["generatorLists"]
};
export const CATEGORIES = ["settings", "world", "economy", "actors", "crafts", "story", "quests", "buildings", "war", "calendar", "generators", "other"];
/** Ajustes que no se comparten (estado de la sesión o del usuario). */
const SKIP = new Set(["lifeEventsKnown", "lifeEventsSeeded", "livingState", "livingLog", "lifeEventState", "simState", "activity", "tutorialsSeen", "calendarWidgetPos", "hubCompact", "weather", "exploreClock", "gatherLoad", "migrationVersion", "schemaVersion", "marchesSync"]);

function moduleSettings() {
  return [...(game.settings.settings?.values?.() ?? [])].filter(s => s.namespace === MODULE_ID && s.scope === "world" && !SKIP.has(s.key));
}

function categoryOf(key, s) {
  for (const [cat, keys] of Object.entries(CATEGORY_KEYS)) if (keys.includes(key)) return cat;
  // Ajustes simples (texto, número, sí/no) y funciones activables son «configuración»
  if (key.startsWith("feature.") || key === "featureOptions" || key === "phaseRules" || key.startsWith("check.")) return "settings";
  if (s && ![Array, Object].includes(s.type)) return "settings";
  return "other";
}

/** Resumen de lo que hay para compartir: categoría → { keys, count }. */
export async function shareSummary() {
  const out = Object.fromEntries(CATEGORIES.map(c => [c, { keys: [], count: 0 }]));
  for (const s of moduleSettings()) {
    const cat = categoryOf(s.key, s);
    const v = setting(s.key);
    out[cat].keys.push(s.key);
    out[cat].count += Array.isArray(v) ? v.length : (v && typeof v === "object" ? Object.keys(v).length && 1 : 1);
  }
  out.actors.count = ["shop", "container", "board"].reduce((a, k) => a + forgeActors(k).length, 0);
  try { const { getQuests } = await import("./quests.js"); out.quests.count = getQuests().length; } catch { out.quests.count = 0; }
  return out;
}

/** Construye el paquete con las categorías elegidas. */
export async function buildPackage(categories = CATEGORIES, meta = {}) {
  const pkg = { module: MODULE_ID, kind: "share", packageVersion: PACKAGE_VERSION, moduleVersion: game.modules.get(MODULE_ID)?.version ?? "", system: game.system.id, created: new Date().toISOString(), meta: { name: meta.name ?? game.world?.title ?? "", author: meta.author ?? game.user.name, description: meta.description ?? "" }, categories: {}, data: {} };
  const want = new Set(categories);
  for (const s of moduleSettings()) {
    const cat = categoryOf(s.key, s);
    if (!want.has(cat)) continue;
    (pkg.categories[cat] ??= []).push(s.key);
    pkg.data[s.key] = deepClone(setting(s.key));
  }
  if (want.has("actors")) {
    pkg.actors = ["shop", "container", "board"].flatMap(k => forgeActors(k)).map(a => { const d = a.toObject(); delete d._id; delete d.folder; delete d._stats; delete d.ownership; return d; });
    pkg.categories.actors = ["actors"];
  }
  if (want.has("quests")) {
    try {
      const { getQuests } = await import("./quests.js");
      pkg.quests = getQuests().map(q => { const c = deepClone(q); delete c.page; return c; });
      pkg.categories.quests = ["quests"];
    } catch { /* sin misiones */ }
  }
  return pkg;
}

export async function exportPackage(categories, meta) {
  const pkg = await buildPackage(categories, meta);
  const stamp = new Date().toISOString().slice(0, 10);
  const name = String(meta?.name || "adventure-forge").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "adventure-forge";
  saveJSON(pkg, `${name}-${stamp}.json`);
  return pkg;
}

/** Lee y valida un paquete (texto JSON). Devuelve { pkg, summary } o lanza error. */
export function readPackage(text) {
  let pkg;
  try { pkg = JSON.parse(text); } catch { throw new Error(t("IO.BadFile")); }
  if (pkg?.module !== MODULE_ID) throw new Error(t("IO.BadFile"));
  // Exportaciones antiguas (sin categorías): se adaptan
  if (pkg.kind !== "share") {
    const data = { ...(pkg.settings ?? {}) };
    for (const [k, v] of Object.entries(pkg)) if (!["module", "version", "system", "settings", "quests", "actors"].includes(k)) data[k] = v;
    pkg = { module: MODULE_ID, kind: "share", packageVersion: 0, system: pkg.system, meta: { name: "", author: "", description: "" }, data, actors: pkg.actors, quests: pkg.quests, categories: {} };
    for (const k of Object.keys(data)) (pkg.categories[categoryOf(k, game.settings.settings.get(`${MODULE_ID}.${k}`))] ??= []).push(k);
    if (pkg.actors?.length) pkg.categories.actors = ["actors"];
    if (pkg.quests?.length) pkg.categories.quests = ["quests"];
  }
  const summary = Object.entries(pkg.categories ?? {}).map(([cat, keys]) => ({
    cat, keys, count: cat === "actors" ? (pkg.actors?.length ?? 0) : cat === "quests" ? (pkg.quests?.length ?? 0) : keys.reduce((a, k) => a + (Array.isArray(pkg.data?.[k]) ? pkg.data[k].length : 1), 0)
  }));
  return { pkg, summary, sameSystem: !pkg.system || pkg.system === game.system.id };
}

/**
 * Aplica un paquete. mode: "merge" (añade y sustituye por id) o "replace" (cambia las listas enteras).
 * Devuelve cuántas claves, actores y misiones se han importado.
 */
export async function applyPackage(pkg, { categories = null, mode = "merge" } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const want = categories ? new Set(categories) : new Set(Object.keys(pkg.categories ?? {}));
  let keys = 0, actors = 0, quests = 0;
  for (const [cat, list] of Object.entries(pkg.categories ?? {})) {
    if (!want.has(cat) || cat === "actors" || cat === "quests") continue;
    for (const k of list) {
      if (!game.settings.settings.has(`${MODULE_ID}.${k}`) || SKIP.has(k)) continue;
      const v = pkg.data?.[k];
      if (v === undefined) continue;
      try {
        if (mode === "merge" && Array.isArray(v)) {
          const cur = getList(k);
          const byId = new Map(cur.map(x => [x?.id, x]));
          for (const e of v) { if (e?.id && byId.has(e.id)) Object.assign(byId.get(e.id), e); else cur.push(e); }
          await saveList(k, cur);
        } else if (mode === "merge" && v && typeof v === "object" && !Array.isArray(v)) {
          await setSetting(k, { ...(setting(k) ?? {}), ...v });
        } else await setSetting(k, v);
        keys++;
      } catch (err) { console.warn("Adventure Forge | importar", k, err); }
    }
  }
  if (want.has("actors") && pkg.actors?.length) {
    const folder = game.folders?.find(f => f.type === "Actor" && f.name === t("Share.Folder")) ?? await Folder.create({ name: t("Share.Folder"), type: "Actor" });
    const docs = pkg.actors.map(d => ({ ...d, folder: folder?.id }));
    const made = await Actor.createDocuments(docs);
    actors = made.length;
  }
  if (want.has("quests") && pkg.quests?.length) {
    const { upsertQuest, newQuest } = await import("./quests.js");
    for (const q of pkg.quests) { try { await upsertQuest({ ...newQuest(q), id: null }); quests++; } catch (err) { console.warn(err); } }
  }
  return { keys, actors, quests };
}

export async function importPackageFromFile() {
  const text = await pickFile(".json");
  if (!text) return null;
  return readPackage(text);
}
