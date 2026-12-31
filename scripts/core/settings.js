import { MODULE_ID, refreshApps } from "./utils.js";
import { registerFeatureSettings } from "./features.js";
import { adapterChoices, resetAdapter } from "../adapters/index.js";

export const CHECK_PURPOSES = ["haggle", "lock", "detect", "disarm", "save", "search", "craft", "downtime", "rumor"];

export function registerSettings() {
  const reg = (key, data) => game.settings.register(MODULE_ID, key, {
    name: `AF.Settings.${key}.Name`,
    hint: `AF.Settings.${key}.Hint`,
    scope: "world",
    config: true,
    ...data
  });
  const hidden = { config: false, name: "", hint: "" };
  const refreshAll = () => { resetAdapter(); refreshApps("forge"); refreshApps("quests"); };

  registerFeatureSettings();

  /* ---- Sistema ---- */
  reg("adapter", { type: String, choices: adapterChoices(), default: "auto", onChange: refreshAll, requiresReload: true });
  reg("currencyMode", {
    type: String,
    choices: { system: "AF.Settings.currencyMode.system", flag: "AF.Settings.currencyMode.flag", none: "AF.Settings.currencyMode.none" },
    default: "system",
    onChange: refreshAll
  });
  reg("currencyLabel", { type: String, default: "", onChange: refreshAll });
  reg("currencyDenominations", { type: String, default: "", onChange: refreshAll });
  reg("pricePath", { type: String, default: "" });
  reg("quantityPath", { type: String, default: "system.quantity" });
  reg("weightPath", { type: String, default: "" });
  reg("hpPath", { type: String, default: "" });
  reg("xpPath", { type: String, default: "" });
  reg("levelPath", { type: String, default: "" });
  reg("unlootableTypes", { type: String, default: "" });

  /* ---- Actores ---- */
  reg("actorMode", {
    type: String,
    choices: { system: "AF.Settings.actorMode.system", module: "AF.Settings.actorMode.module" },
    default: "system"
  });
  reg("actorType", { type: String, default: "" });

  /* ---- Interacción ---- */
  reg("showDC", { type: Boolean, default: false });
  reg("interactionDistance", { type: Number, default: 0 });
  reg("searchRadius", { type: Number, default: 10 });
  reg("chatLog", {
    type: String,
    choices: { public: "AF.Settings.chatLog.public", whisperGM: "AF.Settings.chatLog.whisperGM", notify: "AF.Settings.chatLog.notify", off: "AF.Settings.chatLog.off" },
    default: "public"
  });
  reg("sounds", { type: Boolean, default: true });

  /* ---- Botín ---- */
  reg("lootCorpses", {
    type: String,
    choices: { off: "AF.Settings.lootCorpses.off", ask: "AF.Settings.lootCorpses.ask", auto: "AF.Settings.lootCorpses.auto" },
    default: "ask"
  });
  reg("corpseOriginal", {
    type: String,
    choices: { hide: "AF.Settings.corpseOriginal.hide", delete: "AF.Settings.corpseOriginal.delete", keep: "AF.Settings.corpseOriginal.keep" },
    default: "hide"
  });
  reg("corpseDelete", { type: Boolean, default: true });
  reg("budgetPerLevel", { type: Number, default: 50 });

  /* ---- Banco, fabricación, viajes ---- */
  reg("bankInterest", { type: Number, default: 1 });
  reg("bankPeriodDays", { type: Number, default: 30 });
  reg("craftAdvancesTime", { type: Boolean, default: false });
  reg("distanceUnit", { type: String, default: "km" });

  /* ---- Personalización ---- */
  reg("templateOverrides", { type: String, default: "{}" });

  /* ---- Pruebas por defecto (se editan en el menú «Pruebas»; vacío = la del adaptador) ---- */
  for (const p of CHECK_PURPOSES) reg(`check.${p}`, { ...hidden, type: String, default: "" });

  /* ---- Datos internos ---- */
  for (const key of ["factions", "rumors", "recipes", "downtime", "achievements", "hirelings", "grudges", "fallen", "terrains", "economyEvents", "customFields", "orders", "activity", "quests"]) {
    reg(key, { ...hidden, type: Array, default: [], onChange: () => { refreshApps(key); refreshApps("collections"); } });
  }
  for (const key of ["clocks", "networks", "blueprints", "holdings", "realms", "territories", "territoryTraits", "unitTypes", "armies", "threats", "professions", "gatherNodes", "harvestTables", "materials", "craftProjects", "guilds", "sieges", "companions", "upgrades", "rooms", "ships", "families", "mail", "essenceSources", "lifeEvents"]) {
    reg(key, { ...hidden, type: Array, default: [], onChange: () => { refreshApps(key); refreshApps("collections"); refreshApps("simulation"); } });
  }
  const calChanged = () => { refreshApps("calendar"); refreshApps("time"); Hooks.callAll(`${MODULE_ID}.calendarChanged`); };
  reg("calendars", { ...hidden, type: Array, default: [], onChange: calChanged });
  reg("activeCalendar", { ...hidden, type: String, default: "", onChange: calChanged });
  reg("calendarSyncCore", { type: Boolean, default: false, requiresReload: true });
  reg("calendarWidget", { scope: "client", type: Boolean, default: true, onChange: calChanged });
  reg("hubCompact", { ...hidden, scope: "client", type: Boolean, default: false });
  reg("calendarWidgetPos", { ...hidden, scope: "client", type: Object, default: {} });
  reg("market", { ...hidden, type: Object, default: {}, onChange: () => { refreshApps("market"); refreshApps("forge"); } });
  reg("simState", { ...hidden, type: Object, default: {} });
  reg("buildingPeriodDays", { type: Number, default: 7 });
  reg("realmPeriodDays", { type: Number, default: 7 });
  reg("armyPeriodDays", { type: Number, default: 7 });
  reg("influenceAnnex", { type: Number, default: 50 });
  reg("tutorialsSeen", { ...hidden, type: Object, default: {}, scope: "client" });
  // Exploración, generadores y gestión de reinos (v2.10)
  const exploreChanged = () => { refreshApps("territories"); refreshApps("exploration"); };
  reg("fogOfWar", { type: Boolean, default: false, onChange: exploreChanged });
  reg("partyHexesPerDay", { type: Number, default: 2 });
  reg("hexKm", { type: Number, default: 0 });
  // v2.18: mapas, ciudades, previsión, avisos y ritmo de la simulación
  const mapChanged = () => refreshApps("territories");
  reg("mapDetail", { type: String, default: "auto", choices: { auto: "AF.Settings.mapDetail.auto", high: "AF.Settings.mapDetail.high", low: "AF.Settings.mapDetail.low" }, onChange: mapChanged });
  reg("mapStyle", { type: String, default: "painted", choices: { painted: "AF.Settings.mapStyle.painted", pixel: "AF.Settings.mapStyle.pixel", vector: "AF.Settings.mapStyle.vector" }, onChange: mapChanged });
  reg("mapRegionLabels", { type: Boolean, default: true, onChange: mapChanged });
  reg("mapSeaRing", { type: Boolean, default: true });
  reg("cityStyle", { type: String, default: "grid", choices: { grid: "AF.Settings.cityStyle.grid", civ: "AF.Settings.cityStyle.civ", totalwar: "AF.Settings.cityStyle.totalwar", heroes: "AF.Settings.cityStyle.heroes" }, onChange: mapChanged });
  reg("forecastDays", { type: Number, default: 7 });
  // Mundo vivo (v2.20)
  const livingChanged = () => refreshApps("living");
  reg("livingPreset", { type: String, default: "normal", choices: { calm: "AF.Living.Preset.calm", normal: "AF.Living.Preset.normal", lively: "AF.Living.Preset.lively", chaotic: "AF.Living.Preset.chaotic" }, onChange: livingChanged });
  reg("livingIntensity", { type: Number, default: 1, range: { min: 0, max: 3, step: 0.1 }, onChange: livingChanged });
  reg("livingDefaultControl", { type: String, default: "ai", choices: { ai: "AF.Living.Control.ai", gm: "AF.Living.Control.gm" }, onChange: livingChanged });
  reg("livingAttackPlayers", { type: Boolean, default: false, onChange: livingChanged });
  reg("livingBattleScope", { type: String, default: "ai", choices: { ai: "AF.Settings.livingBattleScope.ai", all: "AF.Settings.livingBattleScope.all" }, onChange: livingChanged });
  reg("livingBattleChat", { type: Boolean, default: true, onChange: livingChanged });
  reg("livingMaxThreats", { type: Number, default: 12, onChange: livingChanged });
  reg("livingBountyLevel", { type: Number, default: 2, onChange: livingChanged });
  reg("livingBountyGold", { type: Number, default: 50, onChange: livingChanged });
  reg("livingRumorsPerTurn", { type: Number, default: 3, onChange: livingChanged });
  reg("livingChroniclePublic", { type: Boolean, default: false, onChange: livingChanged });
  reg("eventsWorldPerPeriod", { type: Number, default: 1, onChange: livingChanged });
  reg("eventsPartyChance", { type: Number, default: 40, onChange: livingChanged });
  reg("eventsCharacterChance", { type: Number, default: 15, onChange: livingChanged });
  game.settings.register(MODULE_ID, "lifeEventState", { ...hidden, scope: "world", type: Object, default: {} });
  game.settings.register(MODULE_ID, "setupDone", { ...hidden, scope: "world", type: Boolean, default: false });
  game.settings.register(MODULE_ID, "lifeEventsKnown", { ...hidden, scope: "world", type: Array, default: [] });
  game.settings.register(MODULE_ID, "lifeEventsSeeded", { ...hidden, scope: "world", type: Boolean, default: false });
  game.settings.register(MODULE_ID, "livingState", { ...hidden, scope: "world", type: Object, default: {} });
  game.settings.register(MODULE_ID, "livingLog", { ...hidden, scope: "world", type: Array, default: [], onChange: livingChanged });
  // West Marches (v2.30): estado compartido entre mundos, expediciones y peligro por distancia
  const marchesChanged = () => { refreshApps("marches"); refreshApps("playerHub"); };
  game.settings.register(MODULE_ID, "marchesSync", { ...hidden, scope: "world", type: Object, default: {}, onChange: marchesChanged });
  game.settings.register(MODULE_ID, "marchesLog", { ...hidden, scope: "world", type: Array, default: [], onChange: marchesChanged });
  game.settings.register(MODULE_ID, "marchesPlans", { ...hidden, scope: "world", type: Array, default: [], onChange: marchesChanged });
  game.settings.register(MODULE_ID, "marchesRoster", { ...hidden, scope: "world", type: Object, default: {}, onChange: marchesChanged });
  reg("marchesBase", { ...hidden, type: String, default: "", onChange: marchesChanged });
  reg("marchesRingSize", { type: Number, default: 3, onChange: marchesChanged });
  reg("marchesRingStep", { type: Number, default: 10, onChange: marchesChanged });
  reg("simSeedLock", { type: Boolean, default: true });
  reg("simSeed", { ...hidden, type: Number, default: 0 });
  reg("banners", { type: String, default: "all", choices: { all: "AF.Settings.banners.all", gm: "AF.Settings.banners.gm", off: "AF.Settings.banners.off" } });
  reg("bannerDuration", { type: Number, default: 7, scope: "client" });
  reg("bannerMax", { type: Number, default: 4, scope: "client" });
  reg("bannerSound", { type: Boolean, default: false, scope: "client" });
  reg("bannerSoundFile", { type: String, default: "sounds/notify.wav", scope: "client", filePicker: "audio" });
  reg("bannerKinds", { type: String, default: "", scope: "client" });
  for (const k of ["buildCostMult", "buildTimeMult", "buildIncomeMult", "realmYieldMult", "popGrowthMult", "threatGrowthMult", "lostChanceMult"]) reg(k, { type: Number, default: 1 });
  reg("worldMapId", { ...hidden, type: String, default: "" });
  reg("worldMapLabels", { ...hidden, type: Array, default: [], onChange: () => refreshApps("territories") });
  reg("encounterChance", { type: Number, default: 25 });
  reg("travelAdvancesTime", { type: Boolean, default: true });
  reg("travelFoodResource", { ...hidden, type: String, default: "" });
  reg("party", { ...hidden, type: Object, default: {}, onChange: exploreChanged });
  reg("weather", { ...hidden, type: Object, default: {}, onChange: exploreChanged });
  reg("generatorLists", { ...hidden, type: Object, default: {}, onChange: () => refreshApps("generators") });
  reg("realmEventChance", { type: Number, default: 25 });
  // Oficios, despiece, desgaste (v2.11)
  reg("dcScale", { type: Number, default: 1 });
  reg("dcOffset", { type: Number, default: 0 });
  reg("creatureTypePath", { type: String, default: "" });
  reg("durabilityTypes", { type: String, default: "weapon,armor,equipment,shield" });
  reg("durabilityBase", { type: Number, default: 3 });
  reg("repairPct", { type: Number, default: 10 });
  // Compañeros y mejoras (v2.12)
  reg("companionCheck", { type: String, default: "" });
  reg("companionTrainDays", { type: Number, default: 7 });
  reg("companionTrainCost", { type: Number, default: 0 });
  reg("upgradeBaseCost", { type: Number, default: 500 });
  reg("upgradeWeaponTypes", { type: String, default: "weapon" });
  reg("upgradeArmorTypes", { type: String, default: "armor,equipment,shield" });
  reg("upgradesPlayers", { type: Boolean, default: true });
  // Guerra, reinos, fiestas, exploración, taberna y maldiciones (v2.13)
  reg("heroInjuryChance", { type: Number, default: 25 });
  reg("titleThresholds", { type: String, default: "1,3,6,12,25,50" });
  reg("defaultTribute", { type: Number, default: 10 });
  reg("catastropheChance", { type: Number, default: 3 });
  reg("exploreTurnMinutes", { type: Number, default: 10 });
  reg("exploreCheckEvery", { type: Number, default: 3 });
  reg("exploreCheckChance", { type: Number, default: 17 });
  reg("exploreClock", { ...hidden, type: Object, default: {}, onChange: () => refreshApps("exploration") });
  reg("tavernMaxBet", { type: Number, default: 50 });
  reg("tavernContestCheck", { type: String, default: "" });
  reg("tavernEnduranceCheck", { type: String, default: "" });
  reg("tavernBluffCheck", { type: String, default: "" });
  reg("tavernPerformCheck", { type: String, default: "" });
  reg("curseChance", { type: Number, default: 10 });
  reg("kingdomState", { ...hidden, type: Object, default: {} });
  // Oficios, esquemas, estancias y barcos (v2.14)
  reg("gatherLoad", { ...hidden, type: Object, default: {} });
  reg("workplace", { ...hidden, scope: "client", type: String, default: "workshop", onChange: () => refreshApps("workshop") });
  reg("schematicConsumed", { type: Boolean, default: true });
  reg("climateWearChance", { type: Number, default: 25 });
  // Familia, correo, tiempo, semillas y fases (v2.15)
  reg("pcBirth", { ...hidden, type: Object, default: {} });
  reg("familyEventChance", { type: Number, default: 15 });
  reg("mailBaseCost", { type: Number, default: 1 });
  reg("mailDefaultHexes", { type: Number, default: 5 });
  reg("spoilDays", { type: Number, default: 1 });
  reg("rumorLifetime", { type: Number, default: 60 });
  reg("worldSeed", { ...hidden, type: Object, default: {} });
  reg("phase", { ...hidden, type: String, default: "free", onChange: () => { refreshApps("phase"); refreshApps("playerHub"); } });
  reg("phaseRules", { ...hidden, type: Object, default: {}, onChange: () => { refreshApps("phase"); refreshApps("playerHub"); } });
  // Alquimia, señoríos e influencia (v2.16)
  reg("influence", { ...hidden, type: Object, default: {}, onChange: () => refreshApps("playerHub") });
  reg("estateTax", { type: Number, default: 20 });
  reg("estateYieldMult", { type: Number, default: 1 });
  reg("mineYieldMult", { type: Number, default: 1 });
  reg("landPriceMult", { type: Number, default: 1 });
  reg("influenceDayCost", { type: Number, default: 10 });
  reg("influenceBuyCost", { type: Number, default: 50 });
  reg("repairWearChance", { type: Number, default: 25 });
  reg("turnReports", { ...hidden, type: Array, default: [], onChange: () => refreshApps("simulation") });
  reg("turnReportAuto", { type: Boolean, default: true });
  reg("playerHubButton", { scope: "client", type: Boolean, default: true, requiresReload: true });
  reg("activeShip", { ...hidden, type: String, default: "", onChange: () => { refreshApps("ships"); refreshApps("exploration"); } });
  reg("meanwhileSummary", { type: Boolean, default: true });
  // Recursos personalizados: definiciones (colección), valores compartidos e historial
  const resChanged = () => { refreshApps("resources"); refreshApps("collections"); Hooks.callAll(`${MODULE_ID}.resourcesChanged`); };
  reg("resourceDefs", { ...hidden, type: Array, default: [], onChange: resChanged });
  reg("resourcePools", { ...hidden, type: Object, default: {}, onChange: resChanged });
  reg("resourceLog", { ...hidden, type: Array, default: [], onChange: () => refreshApps("resources") });
  for (const key of ["relations", "bank"]) {
    reg(key, { ...hidden, type: Object, default: {}, onChange: () => { refreshApps(key); refreshApps("collections"); } });
  }
  reg("sessionStart", { ...hidden, type: Number, default: 0 });
  reg("schemaVersion", { ...hidden, type: String, default: "" });

  /* ---- Cliente ---- */
  reg("theme", {
    scope: "client",
    type: String,
    choices: {
      heroes: "AF.Settings.theme.heroes", auto: "AF.Settings.theme.auto", parchment: "AF.Settings.theme.parchment", scifi: "AF.Settings.theme.scifi",
      minimal: "AF.Settings.theme.minimal", dark: "AF.Settings.theme.dark"
    },
    default: "heroes",
    requiresReload: true
  });
  reg("showTracker", { scope: "client", type: Boolean, default: true, onChange: () => Hooks.callAll(`${MODULE_ID}.questsChanged`) });
  reg("trackedQuests", { ...hidden, scope: "client", type: Array, default: [] });
  reg("seenActive", { ...hidden, scope: "client", type: Array, default: [] });
  reg("trackerPos", { ...hidden, scope: "client", type: Object, default: { top: 90, left: 110 } });
  reg("trackerCollapsed", { ...hidden, scope: "client", type: Boolean, default: false });
}
