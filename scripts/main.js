/**
 * Adventure Forge · Forja de Aventuras
 * Módulo agnóstico al sistema para Foundry VTT v13+, con adaptadores para dnd5e, pf2e,
 * La Marca del Este, Vieja Escuela e Hitos.
 */
import { MODULE_ID, t, tpl, isForge, refreshApps, resolveActor, promptQty, formatGameDate } from "./core/utils.js";
import { registerSettings } from "./core/settings.js";
import { initSocket, isResponsibleGM, call } from "./core/socket.js";
import { enabled } from "./core/features.js";
import { collectAdapters, registerAdapter, adapter, GenericAdapter } from "./adapters/index.js";
import { ForgeActorData, QuestData } from "./models/models.js";
import {
  createForgeActor, placeToken, forgeData, convertActor, giveItem, takeItem, priceFor
} from "./features/forge.js";
import { clientCheckout } from "./features/shops.js";
import { clientSearch } from "./features/containers.js";
import { drawLoot, generateLoot, onCombatEnd, convertTokenToLoot, bindNeedGreed, distributeContainer } from "./features/loot.js";
import {
  QUEST_TYPE, getQuests, getQuest, visibleQuests, upsertQuest, newQuest, setStatus, progressObjective, checkTriggers, invalidateMarkers
} from "./features/quests.js";
import { toggleAchievement, changeRep } from "./features/social.js";
import { travel } from "./features/travel.js";
import { startTrade } from "./features/trade.js";
import { onWorldTime } from "./features/time.js";
import { registerRegionBehaviors } from "./features/regions.js";
import { onRenderTokenHUD, drawMarker, refreshMarkers, actorContextOptions } from "./features/token-ui.js";
import { migrate, exportData, importData, createFromPreset } from "./features/io.js";
import { ForgeActorSheet } from "./apps/forge-sheet.js";
import { ForgeHub } from "./apps/hub.js";
import { QuestLog } from "./apps/diary.js";
import { QuestEditor } from "./apps/quest-editor.js";
import { TableBuilder } from "./apps/table-builder.js";
import { QuestTracker } from "./apps/quest-tracker.js";
import { ForgeConfig } from "./apps/config.js";
import { registerQuestPageSheet } from "./apps/quest-page-sheet.js";
import { NetworkEditor } from "./apps/network-editor.js";
import { CalendarView } from "./apps/calendar-view.js";
import { CalendarManager } from "./apps/calendar-manager.js";
import { renderCalendarWidget } from "./apps/calendar-widget.js";
import * as Res from "./features/resources.js";
import { QuickFind } from "./apps/quick-find.js";
import { RealmMap } from "./apps/realm-map.js";
import { BattleSim } from "./apps/battle-sim.js";
import * as Realms from "./features/realms.js";
import * as Armies from "./features/armies.js";
import * as Battles from "./features/battles.js";
import * as Threats from "./features/threats.js";
import * as Cities from "./features/cities.js";
import { Tutorials } from "./apps/tutorials.js";
import { loadExample, removeExamples, EXAMPLES } from "./features/examples.js";
import { registerChatCommands } from "./features/chat-commands.js";
import {
  activeCalendar, applyToCore, reinitCore, decompose, compose, formatDate, getCalendars, presetCalendar, fromCore, toCoreConfig
} from "./features/calendar.js";
import { onCalculatePrice, onTrade, getMarket, economyTick } from "./features/economy-sim.js";
import { advanceClock, setClock, clocksTick } from "./features/clocks.js";
import { getNetworks, layoutFamily, layoutForce, influence } from "./features/networks.js";
import { buildingsTick, clientBuild } from "./features/buildings.js";
import { runSimulation, resolveBetweenSessions, promptResolve } from "./features/time.js";
import { registrarSoporte } from "./soporte.js";
import { bindLifeEvent } from "./features/life-events.js";
import "./features/marches.js";

registrarSoporte({ id: "adventure-forge", tipo: "module", titulo: "Adventure Forge", repo: "https://github.com/elfonochasis/foundryvtt_modulo_adventureforge" });

// El panel es del GM: a un jugador se le abre «Mi aventura».
const openHub = async () => {
  if (!game.user.isGM) return (await import("./apps/player-hub.js")).PlayerHub.open();
  return (foundry.applications.instances.get("af-hub") ?? new ForgeHub()).render({ force: true });
};

/* ================= init ================= */

Hooks.once("init", () => {
  collectAdapters();
  registerSettings();
  // Tarjetas de chat y rastreador siguen el tema del navegador (el HTML del chat es común a todos)
  document.body.classList.toggle("af-ui-heroes", game.settings.get(MODULE_ID, "theme") === "heroes");
  registerChatCommands();
  applyToCore(); // el calendario propio puede sustituir al del núcleo antes de que se inicialice game.time

  game.settings.registerMenu(MODULE_ID, "config", {
    name: "AF.Config.Title",
    label: "AF.Config.Open",
    hint: "AF.Config.Hint",
    icon: "fa-solid fa-sliders",
    type: ForgeConfig,
    restricted: true
  });

  // Subtipos propios del módulo (declarados en module.json)
  CONFIG.Actor.dataModels[`${MODULE_ID}.forge`] = ForgeActorData;
  CONFIG.JournalEntryPage.dataModels[QUEST_TYPE] = QuestData;
  if (enabled("regions")) registerRegionBehaviors();

  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, MODULE_ID, ForgeActorSheet, { label: "AF.SheetLabel", makeDefault: false });
  registerQuestPageSheet();

  foundry.applications.handlebars.loadTemplates({
    "af-check": tpl("partials/check"),
    "af-custom-edit": tpl("partials/custom-edit"),
    "af-collection": tpl("partials/collection"),
    "af-res-cell": tpl("partials/res-cell"),
    "af-project": tpl("partials/project"),
    "af-event-effects": tpl("partials/event-effects")
  });

  game.keybindings.register(MODULE_ID, "openLog", {
    name: "AF.Keys.OpenLog",
    editable: [{ key: "KeyJ", modifiers: ["Shift"] }],
    onDown: () => { QuestLog.open(); return true; }
  });
  game.keybindings.register(MODULE_ID, "openHub", {
    name: "AF.Keys.OpenHub",
    editable: [{ key: "KeyH", modifiers: ["Shift"] }],
    restricted: true,
    onDown: () => { openHub(); return true; }
  });
  game.keybindings.register(MODULE_ID, "quickFind", {
    name: "AF.Keys.QuickFind",
    hint: "AF.Keys.QuickFindHint",
    editable: [{ key: "KeyK", modifiers: ["Shift"] }],
    onDown: () => { QuickFind.open(); return true; }
  });
  game.keybindings.register(MODULE_ID, "realmMap", {
    name: "AF.Keys.RealmMap",
    editable: [{ key: "KeyM", modifiers: ["Shift"] }],
    onDown: () => { if (enabled("realms")) RealmMap.open(); return true; }
  });
  game.keybindings.register(MODULE_ID, "openCalendar", {
    name: "AF.Keys.OpenCalendar",
    editable: [{ key: "KeyC", modifiers: ["Shift"] }],
    onDown: () => { if (enabled("calendar")) CalendarView.open(); return true; }
  });
  game.keybindings.register(MODULE_ID, "search", {
    name: "AF.Keys.Search",
    editable: [{ key: "KeyB", modifiers: ["Shift"] }],
    onDown: () => { if (enabled("containers")) clientSearch(); return true; }
  });

  // API pública para macros y otros módulos
  game.modules.get(MODULE_ID).api = {
    adapter: () => adapter(),
    registerAdapter,
    GenericAdapter,
    openHub,
    openQuestLog: id => QuestLog.open(id),
    openQuestEditor: questId => new QuestEditor({ questId }).render({ force: true }),
    openTableBuilder: tableUuid => new TableBuilder({ tableUuid }).render({ force: true }),
    createShop: opts => createForgeActor("shop", opts),
    createContainer: opts => createForgeActor("container", opts),
    createBoard: opts => createForgeActor("board", opts),
    createFromPreset,
    convertActor,
    placeToken,
    forgeData,
    priceFor,
    giveItem,
    takeItem,
    drawLoot,
    generateLoot,
    convertTokenToLoot,
    distributeContainer,
    quests: { getAll: getQuests, get: getQuest, visible: visibleQuests, create: async (data = {}) => upsertQuest({ ...newQuest(data), ...data, id: null }), setStatus, progressObjective, checkTriggers },
    awardAchievement: toggleAchievement,
    changeReputation: changeRep,
    travel,
    startTrade,
    search: clientSearch,
    quickFind: () => QuickFind.open(),
    exportData,
    importData,
    simulation: { run: runSimulation, resolve: resolveBetweenSessions, prompt: promptResolve, economyTick, clocksTick, buildingsTick },
    market: { get: getMarket },
    clocks: { advance: advanceClock, set: setClock },
    networks: { getAll: getNetworks, open: id => new NetworkEditor({ networkId: id }).render({ force: true }), openFor: actor => NetworkEditor.openFor(actor), layoutFamily, layoutForce, influence },
    buildings: { build: clientBuild },
    realms: {
      openMap: (opts = {}) => RealmMap.open(opts),
      getAll: () => Realms.getRealms(),
      territories: () => Realms.getTerritories(),
      stats: territoryId => { const ter = Realms.getTerritories().find(x => x.id === territoryId); return ter ? Realms.territoryStats(ter) : null; },
      path: (fromId, toId) => Realms.findPath(fromId, toId),
      tick: days => Realms.realmsTick(days),
      influence: () => Object.fromEntries(Realms.influenceMap()),
      addTerrainPack: () => Realms.addTerrainPack()
    },
    threats: {
      getAll: () => Threats.getThreats(),
      spawn: (territoryId, kind = "bandits", extra = {}) => Threats.spawnThreat(territoryId, kind, extra),
      defeat: (threatId, opts) => Threats.defeatThreat(threatId, opts),
      tick: days => Threats.threatsTick(days),
      kinds: Object.keys(Threats.THREAT_KINDS)
    },
    cities: {
      grid: territoryId => { const ter = Realms.getTerritories().find(x => x.id === territoryId); return ter ? Cities.cityGrid(ter) : null; },
      build: (territoryId, blueprintId, cell, opts = {}) => clientBuild({ territoryId, blueprintId, cell, realmPays: true, ...opts }),
      move: (holdingId, cell) => Cities.moveHolding(holdingId, cell),
      paint: (territoryId, cell, type) => Cities.paintCell(territoryId, cell, type),
      open: territoryId => RealmMap.open({ cityId: territoryId })
    },
    tutorials: { open: topic => Tutorials.open(topic) },
    generators: {
      generate: async (kind, opts) => (await import("./features/generators.js")).generate(kind, opts),
      post: async res => (await import("./features/generators.js")).postResult(res),
      create: async (res, opts) => (await import("./features/generators.js")).createFromResult(res, opts),
      roll: async key => { const g = await import("./features/generators.js"); await g.loadDefaults(); return g.roll(key); },
      planWorld: async opts => (await import("./features/generators.js")).planWorld(opts),
      applyWorld: async (plan, opts) => (await import("./features/generators.js")).applyWorldPlan(plan, opts)
    },
    wizards: { open: async (kind, data) => (await import("./apps/wizard.js")).Wizard.open(kind, data) },
    workshop: { open: async opts => (await import("./apps/workshop.js")).Workshop.open(opts) },
    professions: {
      view: async (actor, profId) => { const m = await import("./features/professions.js"); return m.profView(m.professionById(profId), actor); },
      addXP: async (actor, profId, xp) => (await import("./features/professions.js")).addProfXP(actor, profId, xp),
      nodesAt: async (territoryId, opts) => (await import("./features/professions.js")).nodesAt(territoryId, opts),
      gather: async (nodeId, actor) => { const m = await import("./features/professions.js"); const node = (await import("./core/store.js")).getList("gatherNodes").find(n => n.id === nodeId); return node ? m.clientGather(node, actor) : null; },
      loadPack: async () => (await import("./features/professions.js")).addCraftsPack(),
      loadAlchemy: async () => (await import("./features/professions.js")).addAlchemyPack()
    },
    harvest: {
      plan: async (actor, opts) => (await import("./features/harvest.js")).harvestPlan(actor, opts),
      harvest: async (corpse, actor, opts) => (await import("./features/harvest.js")).clientHarvest(corpse, actor, opts),
      creatureType: async actor => (await import("./features/harvest.js")).creatureTypeKey(actor),
      loadPack: async () => (await import("./features/harvest.js")).addHarvestPack()
    },
    projects: {
      start: async (recipeId, actor, materialId) => { const m = await import("./features/projects.js"); const r = (await import("./core/store.js")).getList("recipes").find(x => x.id === recipeId); return m.clientStartProject(r, actor, materialId); },
      work: async (projectId, actor) => { const m = await import("./features/projects.js"); return m.clientWork(m.getProjects().find(p => p.id === projectId), actor); },
      salvage: async (item, actor) => (await import("./features/projects.js")).clientSalvage(item, actor),
      loadMaterials: async () => (await import("./features/projects.js")).addMaterialsPack()
    },
    guilds: {
      missions: async (guildId, n) => (await import("./features/guilds.js")).rollMissions(guildId, n),
      resolve: async (guildId, missionId) => (await import("./features/guilds.js")).resolveMission(guildId, missionId)
    },
    durability: {
      wear: async (amount, actors) => (await import("./features/durability.js")).wearParty(amount, actors),
      repair: async (item, opts) => (await import("./features/durability.js")).repairItem(item, opts),
      of: async item => (await import("./features/durability.js")).durabilityOf(item)
    },
    companions: {
      list: async () => (await import("./features/companions.js")).getCompanions(),
      add: async data => (await import("./features/companions.js")).addCompanion(data),
      command: async (id, order) => { const m = await import("./features/companions.js"); return m.companionAction(m.getCompanions().find(c => c.id === id), "command", { value: order }); },
      train: async (id, order = "") => { const m = await import("./features/companions.js"); return m.clientTrain(m.getCompanions().find(c => c.id === id), order); },
      view: async id => { const m = await import("./features/companions.js"); return m.companionView(m.getCompanions().find(c => c.id === id)); }
    },
    tavern: {
      open: async () => (await import("./apps/tavern.js")).Tavern.open(),
      bones: async (actor, bet) => (await import("./features/tavern.js")).playBones(actor, bet),
      contest: async (actor, game, bet, rival) => (await import("./features/tavern.js")).playContest(actor, game, bet, rival),
      perform: async (actor, venue) => (await import("./features/tavern.js")).perform(actor, venue)
    },
    curses: {
      apply: async (item, curse) => (await import("./features/curses.js")).curseItem(item, curse),
      reveal: async item => (await import("./features/curses.js")).revealCurse(item),
      lift: async item => (await import("./features/curses.js")).liftCurse(item),
      of: async item => (await import("./features/curses.js")).curseOf(item)
    },
    injuries: {
      add: async (actor, data) => (await import("./features/injuries.js")).addInjury(actor, data),
      heal: async (actor, id) => (await import("./features/injuries.js")).healInjury(actor, id),
      of: async actor => (await import("./features/injuries.js")).injuriesOf(actor)
    },
    ships: {
      list: async () => (await import("./features/ships.js")).shipsView(),
      active: async () => (await import("./features/ships.js")).activeShip(),
      board: async id => (await import("./features/ships.js")).setActiveShip(id),
      damage: async (id, amount) => (await import("./features/ships.js")).damageShip(id, amount),
      repair: async id => (await import("./features/ships.js")).repairShip(id),
      upgrade: async (id, key, opts) => (await import("./features/ships.js")).addUpgrade(id, key, opts)
    },
    rooms: {
      loadPack: async () => (await import("./features/buildings.js")).addRoomsPack(),
      add: async (holdingId, roomId, opts) => (await import("./features/buildings.js")).addRoom(holdingId, roomId, opts),
      remove: async (holdingId, entryId) => (await import("./features/buildings.js")).removeRoom(holdingId, entryId),
      perks: async (opts) => [...(await import("./features/workplace.js")).roomPerks(opts)]
    },
    meals: {
      eat: async (actor, item) => (await import("./features/professions.js")).eatMeal(actor, item),
      wellFed: async actor => (await import("./features/professions.js")).wellFedOf(actor),
      loadPack: async () => (await import("./features/professions.js")).addSmithingCookingPack()
    },
    schematics: {
      item: async recipe => (await import("./features/crafting.js")).schematicItemData(recipe),
      learn: async (actor, item) => (await import("./features/crafting.js")).clientLearnSchematic(actor, item)
    },
    workplace: {
      options: async (actor, profKey) => (await import("./features/workplace.js")).workplaceOptions(actor, profKey),
      set: async key => game.settings.set(MODULE_ID, "workplace", key)
    },
    depletion: async terId => (await import("./features/professions.js")).depletionView(terId),
    library: {
      open: async () => (await import("./apps/library.js")).LibraryWindow.open(),
      import: async (parts, opts) => (await import("./features/library.js")).importLibrary(parts, opts),
      items: async system => (await import("./features/library.js")).libraryItems(system)
    },
    turnReport: { open: async () => (await import("./apps/turn-report.js")).TurnReport.open() },
    worldMaps: {
      list: async () => (await import("./features/worldmaps.js")).worldMapList(),
      load: async (id, opts) => (await import("./features/worldmaps.js")).loadWorldMap(id, opts),
      remove: async () => (await import("./features/worldmaps.js")).removeWorldMap()
    },
    packs: {
      blueprints: async () => (await import("./features/buildings.js")).addBlueprintPack(),
      settlements: async () => (await import("./features/realms.js")).addSettlementTraits()
    },
    transports: async () => (await import("./features/exploration.js")).transportOptions(),
    forecast: {
      run: async days => (await import("./features/forecast.js")).forecast(days),
      agenda: async days => (await import("./features/forecast.js")).agenda(days),
      reroll: async () => (await import("./features/forecast.js")).rerollSeed(),
      open: async () => { const { TurnReport } = await import("./apps/turn-report.js"); const app = await TurnReport.open(); if (app) { app._mode = "forecast"; app.render(); } return app; }
    },
    events: {
      list: () => game.settings.get("adventure-forge", "lifeEvents"),
      fire: async defId => (await import("./features/life-events.js")).testEvent(defId),
      loadPack: async (opts) => (await import("./features/life-events.js")).loadEventPack(opts),
      apply: async (effects, ctx = {}) => (await import("./features/life-events.js")).applyEffects(effects, ctx),
      open: async () => (await import("./apps/event-editor.js")).EventEditor.open()
    },
    living: {
      tick: async days => (await import("./features/living.js")).livingTick(days),
      pulse: async () => (await import("./features/living.js")).livingPulse(),
      view: async () => (await import("./features/living.js")).livingView(),
      setRealm: async (realmId, patch) => (await import("./features/living.js")).setRealmLiving(realmId, patch),
      chronicle: async () => (await import("./features/living.js")).openChronicle()
    },
    chase: {
      chance: async opts => (await import("./features/realms.js")).chaseChance(opts),
      roll: async (opts, o) => (await import("./features/realms.js")).rollChase(opts, o)
    },
    wind: async (shipId, roll) => { const m = await import("./features/ships.js"); const s = shipId ? (await import("./core/store.js")).getList("ships").find(x => x.id === shipId) : null; return m.windFor(s ?? m.activeShip(), roll ?? (2 + Math.floor(Math.random() * 6) + Math.floor(Math.random() * 6))); },
    mapImport: {
      open: async opts => (await import("./apps/map-import.js")).MapImport.open(opts),
      analyze: async (imageData, k = 8, opts = {}) => { const m = await import("./features/map-import.js"); const clusters = m.clusterColors(imageData, k); return { clusters, grid: m.readGrid(imageData, clusters, opts) }; }
    },
    banner: async (data, audience = "gm") => (await import("./core/banner.js")).banner(data, audience),
    advisors: async () => (await import("./features/advisors.js")).advisorNotes(),
    families: {
      generate: async (actor, opts) => (await import("./features/families.js")).generateFamily(actor, opts),
      of: async actorId => (await import("./features/families.js")).familyView(actorId),
      toNetwork: async actor => (await import("./features/families.js")).familyToNetwork(actor),
      tick: async days => (await import("./features/families.js")).familiesTick(days)
    },
    mail: {
      open: async opts => (await import("./apps/mailbox.js")).Mailbox.open(opts),
      send: async payload => (await import("./features/mail.js")).clientSendMail(payload),
      letter: async opts => (await import("./features/mail.js")).sendSystemLetter(opts),
      quote: async (from, to, courier) => (await import("./features/mail.js")).quote(from, to, courier),
      deliver: async () => (await import("./features/mail.js")).mailTick()
    },
    seeds: {
      encode: async opts => (await import("./features/seeds.js")).encodeSeed(opts),
      decode: async code => (await import("./features/seeds.js")).decodeSeed(code),
      generate: async (code, opts) => (await import("./features/seeds.js")).generateFromSeed(code, opts),
      current: async () => (await import("./features/seeds.js")).currentSeed(),
      open: async () => (await import("./apps/share.js")).ShareWindow.open("seed")
    },
    share: {
      build: async (categories, meta) => (await import("./features/share.js")).buildPackage(categories, meta),
      export: async (categories, meta) => (await import("./features/share.js")).exportPackage(categories, meta),
      apply: async (pkg, opts) => (await import("./features/share.js")).applyPackage(pkg, opts),
      read: async text => (await import("./features/share.js")).readPackage(text),
      open: async tab => (await import("./apps/share.js")).ShareWindow.open(tab)
    },
    phases: {
      current: async () => (await import("./features/phases.js")).currentPhase(),
      set: async (phase, opts) => (await import("./features/phases.js")).setPhase(phase, opts),
      allowed: async panel => (await import("./features/phases.js")).panelAllowed(panel),
      openPlayerHub: async () => (await import("./apps/player-hub.js")).PlayerHub.open()
    },
    time: {
      drink: async (actor, opts) => (await import("./features/timeflow.js")).drink(actor, opts),
      drunk: async actor => (await import("./features/timeflow.js")).drunkOf(actor),
      preserve: async item => (await import("./features/timeflow.js")).clientPreserve(item),
      spoilage: async () => (await import("./features/timeflow.js")).spoilageTick()
    },
    herbs: { loadPack: async () => (await import("./features/professions.js")).addHerbsPack() },
    festivals: {
      loadPack: async () => (await import("./features/festivals.js")).addFestivalsPack(),
      start: async ev => (await import("./features/festivals.js")).startFestival(ev)
    },
    clock: {
      spend: async (segments, label) => (await import("./features/exploration.js")).spendTime(segments, label),
      timer: async (label, segments) => (await import("./features/exploration.js")).addTimer(label, segments),
      view: async () => (await import("./features/exploration.js")).clockView()
    },
    upgrades: {
      loadPack: async () => (await import("./features/upgrades.js")).addUpgradesPack(),
      apply: async (item, actor, upgradeId, opts) => (await import("./features/upgrades.js")).clientUpgrade(item, actor, upgradeId, opts),
      cost: async item => (await import("./features/upgrades.js")).nextUpgradeCost(item),
      options: async item => (await import("./features/upgrades.js")).upgradeOptions(item)
    },
    sieges: {
      list: async () => (await import("./features/sieges.js")).getSieges(),
      start: async (territoryId, opts) => (await import("./features/sieges.js")).addSiege(territoryId, opts),
      engines: async (id, key, count) => (await import("./features/sieges.js")).setEngines(id, key, count),
      advance: async (id, days = 1) => (await import("./features/sieges.js")).advanceSiege(id, days),
      fort: async id => { const m = await import("./features/sieges.js"); return m.effectiveFort(m.getSieges().find(s => s.id === id)); }
    },
    exploration: {
      travel: async (territoryId, opts) => (await import("./features/exploration.js")).travelParty(territoryId, opts),
      place: async territoryId => (await import("./features/exploration.js")).placeParty(territoryId),
      setWeather: async kind => (await import("./features/exploration.js")).setWeather(kind),
      setExplored: async (ids, state) => (await import("./features/exploration.js")).setExplored(ids, state),
      party: async () => (await import("./features/exploration.js")).getParty()
    },
    kingdom: {
      setRole: async (realmId, role, actorId) => (await import("./features/kingdom.js")).setCourtRole(realmId, role, actorId),
      setUnrest: async (realmId, v) => (await import("./features/kingdom.js")).setUnrest(realmId, v),
      event: async (realmId, effects, text) => (await import("./features/kingdom.js")).applyRealmEvent(realmId, effects, text),
      setEdict: async (realmId, key, level) => (await import("./features/kingdom.js")).setEdict(realmId, key, level),
      setLiege: async (realmId, liegeId, tribute) => (await import("./features/kingdom.js")).setLiege(realmId, liegeId, tribute),
      title: async realmId => { const m = await import("./features/kingdom.js"); return m.titleOf((await import("./core/store.js")).getList("realms").find(r => r.id === realmId)); }
    },
    examples: { load: id => loadExample(id), remove: () => removeExamples(), list: Object.keys(EXAMPLES) },
    armies: {
      getAll: () => Armies.getArmies(),
      recruit: (armyId, unitTypeId, count, opts) => Armies.recruit(armyId, unitTypeId, count, opts),
      march: (armyId, territoryId, opts) => Armies.orderMarch(armyId, territoryId, opts),
      halt: armyId => Armies.haltArmy(armyId),
      contested: () => Armies.contested(),
      reachable: (armyId, days = 7) => Object.fromEntries(Armies.reachable(armyId, days)),
      addUnitPack: () => Armies.addUnitPack()
    },
    battles: {
      open: opts => BattleSim.open(opts),
      /** Motor puro: simulate(bandos, opciones) y odds(bandos, opciones, tiradas) */
      simulate: (sides, opts) => Battles.simulateBattle(sides, opts),
      odds: (sides, opts, runs) => Battles.battleOdds(sides, opts, runs),
      fromArmies: (a, b, opts) => Armies.sidesFromArmies(a, b, opts),
      apply: (result, opts) => Armies.applyBattle(result, opts)
    },
    resources: {
      /** Definiciones de recursos */
      defs: () => Res.getDefs(),
      /** Dueño: un actor, "party", "world" o { faction: id } → clave interna */
      owner: target => resOwner(target),
      /** Valor actual: af.resources.get("Madera", actor) · af.resources.get("Moral", "party") */
      get: (ref, target) => { const d = Res.findDef(ref); return d ? Res.getValue(d, resOwner(target, d)) : null; },
      /** Suma (o resta) desde cualquier cliente; el GM lo valida */
      add: (ref, target, delta, reason = "") => { const d = Res.findDef(ref); return d ? Res.changeResource(d.id, resOwner(target, d), { delta, reason }) : null; },
      set: (ref, target, value, reason = "") => { const d = Res.findDef(ref); return d ? Res.changeResource(d.id, resOwner(target, d), { set: value, reason }) : null; },
      /** Costes y ganancias con entradas { resourceId, amount, factionId } (pay y grant: sólo el GM) */
      check: (entries, ctx = {}, mult = 1) => Res.checkCosts(entries, ctx, mult),
      pay: (entries, ctx = {}, mult = 1, reason = "") => Res.payCosts(entries, ctx, mult, reason),
      grant: (entries, ctx = {}, mult = 1, reason = "") => Res.grantGains(entries, ctx, mult, reason),
      describe: entries => Res.describeEntries(entries)
    },
    calendar: {
      open: () => CalendarView.open(),
      manage: () => CalendarManager.open(),
      active: () => activeCalendar(),
      getAll: () => getCalendars(),
      /** Fecha actual (o de unos segundos de mundo) descompuesta: { year, month, day, weekday, hour, minute… } */
      now: (seconds = game.time.worldTime) => { const c = activeCalendar(); return c ? decompose(c, seconds) : game.time.components ?? null; },
      format: (seconds = game.time.worldTime, fmt = null) => { const c = activeCalendar(); return c ? formatDate(c, seconds, fmt) : formatGameDate(seconds); },
      toSeconds: date => { const c = activeCalendar(); return c ? compose(c, date) : null; },
      preset: presetCalendar, fromCore, toCoreConfig
    }
  };
});

/** Convierte un actor, "party", "world", { faction: id } o una clave ya hecha en la clave de dueño de un recurso. */
function resOwner(target, def = null) {
  if (!target) return def && def.scope !== "actor" && def.scope !== "faction" ? def.scope : null;
  if (typeof target === "string") return target.includes(":") || ["party", "world"].includes(target) ? target : (game.actors.get(target) ? Res.ownerKey("actor", target) : target);
  if (target.faction) return Res.ownerKey("faction", target.faction);
  if (target.documentName === "Actor") return Res.ownerKey("actor", target.id);
  return null;
}

/* ================= ready ================= */

Hooks.once("ready", async () => {
  initSocket();
  // Piezas a tinta de las mazmorras: se cargan en segundo plano para los planos
  import("./features/dungeon.js").then(m => m.loadDungeonArt()).catch(() => {});
  // Proveedores sin dependencias circulares: estancias y barco activo influyen en viaje y curación
  try {
    const [{ setTravelProviders }, { setHealingProvider }, wp, sh] = await Promise.all([import("./features/exploration.js"), import("./features/injuries.js"), import("./features/workplace.js"), import("./features/ships.js")]);
    setTravelProviders({ perks: wp.partyPerks, ship: sh.activeShip });
    setHealingProvider(() => wp.partyPerks().has("healing"));
    const [{ setYearProvider }, cal] = await Promise.all([import("./features/families.js"), import("./features/calendar.js")]);
    setYearProvider(() => { try { const c = cal.activeCalendar(); return c ? cal.daysInYear(c, cal.decompose(c).year) : 365; } catch { return 365; } });
  } catch (err) { console.warn("Adventure Forge | proveedores", err); }
  if (game.user.isGM) {
    try { await migrate(); } catch (err) { console.error("Adventure Forge | migración", err); }
  }
  if (enabled("tracker")) {
    await QuestTracker.autoTrack();
    QuestTracker.render();
  }
  if (enabled("markers")) refreshMarkers();
  if (game.time?.calendar?.name !== activeCalendar()?.name) reinitCore();
  renderCalendarWidget();
  if (enabled("marches") && isResponsibleGM()) import("./features/marches.js").then(m => m.checkOnReady()).catch(err => console.warn("Adventure Forge | West Marches", err));
  Hooks.callAll(`${MODULE_ID}.ready`, game.modules.get(MODULE_ID).api);
  console.log(`${MODULE_ID} | ${t("Ready")} (${adapter().constructor.id})`);
});

/* ================= Calendario ================= */

Hooks.on("updateWorldTime", () => { renderCalendarWidget(); refreshApps("calendarTime"); });
Hooks.on(`${MODULE_ID}.calendarChanged`, () => renderCalendarWidget());
Hooks.on(`${MODULE_ID}.resourcesChanged`, () => renderCalendarWidget());

/* ================= Misiones: cambios en las páginas ================= */

function onQuestPage(page) {
  if (page.type !== QUEST_TYPE) return;
  refreshApps("quests");
  Hooks.callAll(`${MODULE_ID}.questsChanged`);
}
for (const h of ["createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage"]) Hooks.on(h, onQuestPage);

Hooks.on(`${MODULE_ID}.questsChanged`, async () => {
  invalidateMarkers();
  if (enabled("tracker")) {
    await QuestTracker.autoTrack();
    QuestTracker.render();
  }
  if (enabled("markers")) refreshMarkers();
});

/* ================= Controles de escena ================= */

Hooks.on("getSceneControlButtons", controls => {
  const group = controls.tokens ?? controls.token;
  if (!group?.tools) return;
  let order = Object.keys(group.tools).length;
  const add = (name, title, icon, visible, onChange) => {
    group.tools[name] = { name, order: ++order, title, icon, button: true, visible, onChange };
  };
  if (enabled("quests")) add("afQuestLog", "AF.Log.Title", "fa-solid fa-book-open", true, () => QuestLog.open());
  add("afHub", "AF.Hub.Title", "fa-solid fa-hammer", game.user.isGM, () => openHub());
  add("afQuickFind", "AF.QuickFind.Title", "fa-solid fa-magnifying-glass-arrow-right", true, () => QuickFind.open());
  if (enabled("realms")) add("afRealmMap", "AF.Realm.MapTitle", "fa-solid fa-map", true, () => RealmMap.open());
  add("afTutorials", "AF.Tutorial.Title", "fa-solid fa-graduation-cap", true, () => Tutorials.open());
  if (game.user.isGM) add("afTurn", "AF.Turn.Title", "fa-solid fa-flag-checkered", true, async () => (await import("./apps/turn-report.js")).TurnReport.open());
  if (game.settings.get(MODULE_ID, "playerHubButton") !== false) add("afPlayerHub", "AF.PlayerHub.Title", "fa-solid fa-compass", true, async () => (await import("./apps/player-hub.js")).PlayerHub.open());
  if (enabled("mail") || enabled("families")) add("afMail", "AF.Mail.Title", "fa-solid fa-envelope", true, async () => (await import("./apps/mailbox.js")).Mailbox.open());
  if (enabled("tavern")) add("afTavern", "AF.Tavern.Title", "fa-solid fa-beer-mug-empty", true, async () => (await import("./apps/tavern.js")).Tavern.open());
  if (enabled("professions") || enabled("harvest") || enabled("crafting") || enabled("companions") || enabled("upgrades")) add("afWorkshop", "AF.Workshop.Title", "fa-solid fa-screwdriver-wrench", true, async () => (await import("./apps/workshop.js")).Workshop.open());
  if (enabled("calendar")) add("afCalendar", "AF.Calendar.Title", "fa-solid fa-calendar-days", true, () => CalendarView.open());
  if (enabled("containers")) add("afSearch", "AF.Search.Title", "fa-solid fa-magnifying-glass", true, () => clientSearch());
  if (enabled("trade")) add("afTrade", "AF.Trade.Title", "fa-solid fa-handshake", !game.user.isGM, () => startTrade());
});

/* ================= Directorio de diarios ================= */

Hooks.on("renderJournalDirectory", (app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  const actions = root?.querySelector(".header-actions");
  if (!actions || actions.querySelector(".af-open-log")) return;
  const mk = (cls, icon, label, fn) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = cls;
    btn.innerHTML = `<i class="${icon}"></i> ${label}`;
    btn.addEventListener("click", fn);
    actions.append(btn);
  };
  mk("af-open-log", "fa-solid fa-book-open", t("Log.Title"), () => QuestLog.open());
  if (game.user.isGM) mk("af-open-hub", "fa-solid fa-hammer", t("Hub.Title"), () => openHub());
});

/* ================= Chat ================= */

Hooks.on("renderChatMessageHTML", (message, html) => {
  html.querySelectorAll?.("[data-af-open-quest]").forEach(b => b.addEventListener("click", () => QuestLog.open(b.dataset.afOpenQuest)));
  bindNeedGreed(message, html);
  bindLifeEvent(message, html);
});

/* ================= Actores, tablas y tiempo ================= */

Hooks.on("updateActor", (actor, changes) => {
  if (foundry.utils.hasProperty(changes, `flags.${MODULE_ID}.resources`)) {
    refreshApps("resources");
    if (actor.id === game.user.character?.id) renderCalendarWidget();
  }
});
for (const hook of ["createActor", "updateActor", "deleteActor"]) {
  Hooks.on(hook, actor => { if (isForge(actor) || actor.hasPlayerOwner) refreshApps("forge"); });
}
Hooks.on("createRollTable", () => refreshApps("forge"));
Hooks.on("deleteRollTable", () => refreshApps("forge"));
Hooks.on("updateWorldTime", () => onWorldTime());
// West Marches: cualquier cambio del mundo se guarda solo en el mundo compartido
const marchesChange = key => enabled("marches") && import("./features/marches.js").then(m => m.onLocalChange(key));
for (const h of ["createSetting", "updateSetting"]) Hooks.on(h, s => { if (s.key?.startsWith(`${MODULE_ID}.`)) marchesChange(s.key.slice(MODULE_ID.length + 1)); });
for (const h of ["createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage"]) Hooks.on(h, page => { if (page.type === `${MODULE_ID}.quest`) marchesChange("quests"); });
// Personajes y actores del módulo: la ficha, sus objetos y sus efectos
const marchesActor = actor => actor?.documentName === "Actor" && (actor.hasPlayerOwner || isForge(actor)) && marchesChange("actors");
for (const h of ["createActor", "updateActor"]) Hooks.on(h, marchesActor);
for (const h of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) Hooks.on(h, doc => marchesActor(doc.parent));

Hooks.on("deleteCombat", combat => {
  if (enabled("loot") && isResponsibleGM()) onCombatEnd(combat);
});

/* Disparadores automáticos de objetivos */
Hooks.on("updateCombatant", (combatant, change) => {
  if (!enabled("quests") || !isResponsibleGM() || change.defeated !== true) return;
  checkTriggers("kill", combatant.actor?.name ?? combatant.name);
});
Hooks.on("createItem", item => {
  if (!enabled("quests") || !isResponsibleGM() || !item.parent?.hasPlayerOwner || isForge(item.parent)) return;
  checkTriggers("item", item.name, adapter().getQuantity(item));
});

/* ================= Economía simulada ================= */

Hooks.on(`${MODULE_ID}.calculatePrice`, onCalculatePrice);
Hooks.on(`${MODULE_ID}.buy`, ctx => onTrade("buy", ctx));
Hooks.on(`${MODULE_ID}.sell`, ctx => onTrade("sell", ctx));

/* ================= Botón «Redes» en la cabecera de las fichas de actor ================= */

function networkButtonVisible(actor) {
  if (!enabled("networks") || !actor) return false;
  return getNetworks({ forPlayers: !game.user.isGM }).some(n => n.nodes.some(x => x.actorUuid === actor.uuid && (game.user.isGM || !x.hidden)));
}
Hooks.on("getHeaderControlsActorSheetV2", (app, controls) => {
  const actor = app.document;
  if (!networkButtonVisible(actor)) return;
  const open = () => NetworkEditor.openFor(actor);
  // Registrar la acción en la propia hoja por si la versión de Foundry no usa onClick
  if (app.options?.actions && !app.options.actions.afNetworks) app.options.actions.afNetworks = open;
  controls.push({ icon: "fa-solid fa-diagram-project", label: "AF.Network.Title", action: "afNetworks", onClick: open });
});
// api: ok. Solo para sistemas de otros autores que sigan con fichas de la primera generación.
Hooks.on("getActorSheetHeaderButtons", (sheet, buttons) => { // api: ok
  const actor = sheet.actor ?? sheet.document;
  if (!networkButtonVisible(actor)) return;
  buttons.unshift({ label: t("Network.Title"), class: "af-networks", icon: "fa-solid fa-diagram-project", onclick: () => NetworkEditor.openFor(actor) });
});

/* ================= Lienzo ================= */

Hooks.on("renderTokenHUD", onRenderTokenHUD);
Hooks.on("drawToken", token => { if (enabled("markers")) drawMarker(token); });
Hooks.on("canvasReady", () => { if (enabled("markers")) refreshMarkers(); });

Hooks.on("getActorContextOptions", actorContextOptions);

/* ================= Arrastrar de una tienda/contenedor a la ficha ================= */

Hooks.on("dropActorSheetData", (actor, sheet, data) => {
  if (data?.type !== "AdventureForgeEntry" || isForge(actor)) return;
  (async () => {
    const source = await resolveActor(data.forgeUuid);
    const kind = isForge(source);
    const entry = source ? forgeData(source)?.entries.find(e => e.id === data.entryId) : null;
    if (!entry) return;
    if (kind === "shop") {
      const qty = entry.qty === 1 ? 1 : await promptQty({ title: t("Shop.BuyTitle", { item: entry.name }), max: entry.qty > 0 ? entry.qty : null });
      if (qty) await clientCheckout(source, actor, new Map([[entry.id, qty]]));
    } else if (kind === "container") {
      const qty = entry.qty > 1 ? await promptQty({ title: t("Container.TakeTitle", { item: entry.name }), max: entry.qty }) : 1;
      if (qty) await call("take", { containerUuid: source.uuid, entryId: entry.id, qty, actorUuid: actor.uuid });
    }
  })();
  return false;
});


