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
  upgrades: []
};

export function registerFeatureSettings() {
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
