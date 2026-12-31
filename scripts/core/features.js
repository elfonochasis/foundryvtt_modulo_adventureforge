/* Funciones activables: cada parte del módulo puede desactivarse por separado */
import { MODULE_ID } from "./utils.js";

/** id → dependencias */
export const FEATURES = {
  quests: [],
  tracker: ["quests"],
  markers: ["quests"],
  board: ["quests"],
  shops: [],
  economy: ["shops"],
  containers: [],
  loot: ["containers"],
  regions: [],
  tables: [],
  factions: [],
  relations: [],
  wallets: [],
  bank: [],
  trade: [],
  crafting: [],
  rumors: [],
  travel: [],
  downtime: [],
  achievements: [],
  tokenUI: [],
  market: [],
  clocks: [],
  networks: [],
  buildings: [],
  calendar: [],
  resources: [],
  realms: [],
  armies: [],
  professions: [],
  harvest: [],
  guilds: [],
  durability: [],
  companions: [],
  upgrades: [],
  sieges: ["armies"],
  tavern: [],
  curses: [],
  ships: ["travel"],
  families: [],
  mail: [],
  phases: [],
  living: [],
  marches: [],
  ledger: []
};

/**
 * Características: partes de cada función que se pueden apagar por separado sin recargar.
 * Clave «función.característica»; todas empiezan activas.
 */
export const FEATURE_OPTIONS = {
  professions: ["usesPerDay", "tools", "rareFinds", "weatherMods", "depletion", "meals", "spoilage"],
  harvest: ["appraise", "decay", "venom", "scaleByLevel"],
  crafting: ["quality", "materials", "setbacks", "categories", "schematics", "workplace", "essences"],
  durability: ["renameItems", "climateWear", "repairWear"],
  armies: ["stratagems", "battleEvents", "veterancy", "heroes", "injuries"],
  sieges: ["starvation", "subterfuge", "undermining"],
  realms: ["court", "unrest", "edicts", "realmEvents", "catastrophes", "vassals", "exploreClock", "travelScenes", "influence", "getLost", "transports", "seasonTerrain"],
  calendar: ["festivals"],
  buildings: ["staff", "rooms", "estates", "mines", "landPrice"],
  companions: ["sacrifice", "trainCost"],
  tavern: ["gambling", "contests", "performance", "drinking"],
  curses: ["lootCurses"],
  ships: ["crewWages", "upgrades", "wind"],
  families: ["aging", "events", "letters"],
  mail: ["postage", "loss", "attachments"],
  rumors: ["expire"],
  living: ["realmAI", "battles", "worldEvents", "market", "bounties", "rumors", "chronicle", "weather", "globalEvents", "partyEvents", "characterEvents"]
};

export function registerFeatureSettings() {
  game.settings.register(MODULE_ID, "featureOptions", { scope: "world", config: false, type: Object, default: {} });
  for (const id of Object.keys(FEATURES)) {
    game.settings.register(MODULE_ID, `feature.${id}`, {
      name: `AF.Features.${id}.Name`,
      hint: `AF.Features.${id}.Hint`,
      scope: "world",
      config: false,
      type: Boolean,
      default: true,
      requiresReload: true
    });
  }
}

const cache = new Map();

/** ¿Está activa la función (y todas sus dependencias)? */
export function enabled(id) {
  if (cache.has(id)) return cache.get(id);
  let on = false;
  try {
    on = game.settings.get(MODULE_ID, `feature.${id}`) !== false && (FEATURES[id] ?? []).every(dep => enabled(dep));
  } catch { on = true; }
  cache.set(id, on);
  return on;
}

export function clearFeatureCache() { cache.clear(); }

/** ¿Está activa la característica? opt("harvest.decay") → función activa y característica sin apagar. */
export function opt(path) {
  const [feature] = String(path).split(".");
  if (!enabled(feature)) return false;
  try { return (game.settings.get(MODULE_ID, "featureOptions") ?? {})[path] !== false; } catch { return true; }
}
