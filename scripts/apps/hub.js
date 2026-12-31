/* Panel central del GM: todas las herramientas del módulo en un solo sitio */
import { terName } from "../features/realms.js";
import {
  MODULE_ID, t, tpl, partyActors, round2, confirm, escapeHTML, editImage, getDragData, parseValue, setting, formatGameDate, worldTime, secondsPerDay, formatDuration, randomId, promptForm, dialogClasses } from "../core/utils.js";
import { enabled, opt } from "../core/features.js";
import { getList, saveList, patchList, saveObject } from "../core/store.js";
import { activitySince } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import {
  forgeActors, forgeData, createForgeActor, placeToken, showToPlayers, deleteForgeTokens, cleanItemData
} from "../features/forge.js";
import { getQuests, upsertQuest, newQuest, setStatus, STATUSES, STATUS_ICONS } from "../features/quests.js";
import { generateLoot, suggestedBudget } from "../features/loot.js";
import { newFaction, standing, getRelations, toggleAchievement } from "../features/social.js";
import { getBank, grantLoan, account } from "../features/bank.js";
import { travel, PACES } from "../features/travel.js";
import { exportData, importData, startSession, createRecap, migrate, PRESETS, createFromPreset } from "../features/io.js";
import { QuestLog } from "./diary.js";
import { QuestEditor } from "./quest-editor.js";
import { TableBuilder } from "./table-builder.js";
import { AFMixin, withBusy } from "./base.js";
import { COLLECTIONS } from "./collections.js";
import { NetworkEditor } from "./network-editor.js";
import { CalendarView } from "./calendar-view.js";
import { CalendarManager } from "./calendar-manager.js";
import { activeCalendar, getCalendars } from "../features/calendar.js";
import {
  entriesContext, getDefs, newEntry, resourcesGMView, changeResource, defById, addResourcePack, revertLogEntry, RESOURCE_PACKS,
  ownersOf as resOwnersOf, getValue as resValue, ownerName as resOwnerName, formatValue as resFormat
} from "../features/resources.js";
import { getMarket, saveMarket, marketView, newRegion, newCategory, newRoute } from "../features/economy-sim.js";
import { clocksView, newClock, newLink, advanceClock, setClock } from "../features/clocks.js";
import { newNetwork } from "../features/networks.js";
import { holdingsView, blueprintsView, clientBuild, clientUpgrade } from "../features/buildings.js";
import { promptResolve } from "../features/time.js";
import { RealmMap } from "./realm-map.js";
import { threatsView } from "../features/threats.js";
import { BattleSim } from "./battle-sim.js";
import { realmsView, getTerritories, territoryView, addTerrainPack } from "../features/realms.js";
import { armiesView, getUnitTypes, contested, newArmy, recruit, orderMarch, haltArmy, addUnitPack } from "../features/armies.js";
import { checkPicker, bindCheckPickers } from "./check-picker.js";
import { DUNGEON_SIZES, DUNGEON_THEMES, WALL_STYLES, allLevels as allLevelsOf, rerollArea } from "../features/dungeon.js";
import { GENERATORS, GEN_GROUPS, generate, postResult, createFromResult, listKeys, listEntries, saveListOverride, loadDefaults, POI_KINDS, dungeonParts } from "../features/generators.js";
import { explorationView, setRole, saveParty, placeParty, setWeather, rollWeather, currentSeason, fogAll, TRAVEL_ROLES, clockView, spendTime, addTimer, removeTimer } from "../features/exploration.js";
import { WIZARDS, Wizard } from "./wizard.js";
import { getProfessions, profView, addCraftsPack, setProfXP } from "../features/professions.js";
import { addHarvestPack, harvested, tableFor } from "../features/harvest.js";
import { getProjects, projectView, addMaterialsPack } from "../features/projects.js";
import { getGuilds, guildView, newGuild, addMember, removeMember, rollMissions, assign, dispatch, resolveMission } from "../features/guilds.js";
import { durabilityView, wearParty, repairItem } from "../features/durability.js";
import { getCompanions, companionView, companionKinds, addCompanion, deleteCompanion, updateCompanion, companionAction } from "../features/companions.js";
import { addUpgradesPack } from "../features/upgrades.js";
import { getSieges, siegeView, addSiege, deleteSiege, updateSiege, setEngines, advanceSiege, effectiveFort, WALL_MATERIALS } from "../features/sieges.js";
import { addAlchemyPack, addSmithingCookingPack } from "../features/professions.js";
import { shipsView, shipTypeOptions, newShip, setActiveShip, addUpgrade, removeUpgrade, repairShip, damageShip } from "../features/ships.js";
import { addRoom, removeRoom, addRoomsPack } from "../features/buildings.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/** Resumen de la partida para la pestaña Inicio: lo urgente primero, con enlaces a su pestaña. */
function overviewContext() {
  const now = worldTime();
  const spd = secondsPerDay();
  const out = { date: formatGameDate(now), cards: [] };
  if (enabled("quests")) {
    const qs = getQuests();
    const active = qs.filter(q => q.status === "active");
    const soon = qs.filter(q => q.deadline && ["active", "available"].includes(q.status)).sort((a, b) => a.deadline - b.deadline).slice(0, 5)
      .map(q => ({ id: q.id, title: q.title, text: formatDuration(q.deadline - now), late: q.deadline < now, urgent: q.deadline - now < spd }));
    out.quests = { active: active.length, available: qs.filter(q => q.status === "available").length, soon };
  }
  if (enabled("clocks")) {
    out.clocks = getList("clocks").filter(c => !c.completed && c.segments > 0)
      .map(c => ({ name: c.name, filled: c.filled, segments: c.segments, pct: Math.round(100 * c.filled / c.segments), color: c.color }))
      .sort((a, b) => b.pct - a.pct).slice(0, 5);
  }
  if (enabled("buildings")) {
    out.works = holdingsView().filter(h => h.status === "building").map(h => ({ name: h.name, days: h.remaining, progress: h.progress })).slice(0, 5);
    out.inactive = holdingsView().filter(h => h.status === "inactive").length;
  }
  if (enabled("shops")) {
    out.orders = getList("orders").sort((a, b) => a.due - b.due).slice(0, 5)
      .map(o => ({ text: `${o.qty}× ${o.name}`, who: o.actorName, when: formatDuration(o.due - now) }));
  }
  if (enabled("resources")) {
    // Recursos en su mínimo o por debajo del 20 % de su máximo
    out.lowRes = [];
    for (const d of getDefs()) {
      const min = d.min === "" || d.min === null ? null : Number(d.min);
      const max = d.max === "" || d.max === null ? null : Number(d.max);
      // Los que empiezan en su mínimo (disturbios, malestar) están bien ahí: no se avisa
      if (min !== null && Number(d.initial) <= min) continue;
      for (const owner of resOwnersOf(d)) {
        const v = resValue(d, owner);
        const low = (min !== null && v <= min) || (max && v <= max * 0.2) || (min === null && v < 0);
        if (low) out.lowRes.push({ name: d.name, color: d.color, owner: resOwnerName(owner), text: resFormat(d, v) });
      }
    }
    out.lowRes = out.lowRes.slice(0, 8);
  }
  if (enabled("armies")) {
    const ters = getTerritories();
    out.battles = contested().map(c => ({ territoryId: c.territoryId, place: ters.find(x => x.id === c.territoryId)?.name ?? "?", armies: [...c.armies, ...(c.threats ?? [])].map(a => a.name).join(" · ") }));
    out.marching = armiesView().filter(a => a.marching).slice(0, 5).map(a => ({ id: a.id, name: a.name, dest: a.destName, color: a.realmColor }));
  }
  if (enabled("realms")) {
    out.unrest = getTerritories().filter(x => Number(x.stability) <= 25).sort((a, b) => a.stability - b.stability).slice(0, 5)
      .map(x => ({ id: x.id, name: x.name, stability: x.stability }));
  }
  const seen = setting("tutorialsSeen") ?? {};
  // Mundo recién estrenado: ofrece el configurador (y el tutorial si no se ha visto ninguno)
  out.firstTutorial = !Object.keys(seen).length;
  out.firstRun = game.user.isGM && !setting("setupDone") && out.firstTutorial;
  if (enabled("realms")) out.threats = threatsView().filter(x => Number(x.level) >= 3).slice(0, 5);
  out.empty = !(out.threats?.length || out.battles?.length || out.marching?.length || out.unrest?.length || out.quests?.active || out.quests?.soon?.length || out.clocks?.length || out.works?.length || out.orders?.length || out.lowRes?.length);
  return out;
}

/* Pestañas agrupadas por tema; el orden de esta lista es el del menú */
const TABS = [
  { id: "overview", group: "home", icon: "fa-house", feature: null },
  { id: "create", group: "home", icon: "fa-wand-magic-sparkles", feature: null },
  { id: "shops", group: "scene", icon: "fa-store", feature: "shops" },
  { id: "containers", group: "scene", icon: "fa-box-open", feature: "containers" },
  { id: "boards", group: "scene", icon: "fa-thumbtack", feature: "board" },
  { id: "tables", group: "scene", icon: "fa-table-list", feature: "tables" },
  { id: "travel", group: "scene", icon: "fa-route", feature: "travel" },
  { id: "quests", group: "story", icon: "fa-scroll", feature: "quests" },
  { id: "factions", group: "story", icon: "fa-flag", feature: "factions" },
  { id: "relations", group: "story", icon: "fa-people-arrows", feature: "relations" },
  { id: "companions", group: "story", icon: "fa-paw", feature: "companions" },
  { id: "networks", group: "story", icon: "fa-diagram-project", feature: "networks" },
  { id: "clocks", group: "story", icon: "fa-hourglass-half", feature: "clocks" },
  { id: "calendar", group: "story", icon: "fa-calendar-days", feature: "calendar" },
  { id: "rumors", group: "story", icon: "fa-ear-listen", feature: "rumors" },
  { id: "achievements", group: "story", icon: "fa-trophy", feature: "achievements" },
  { id: "hirelings", group: "story", icon: "fa-person-walking-luggage", feature: "ledger" },
  { id: "grudges", group: "story", icon: "fa-hand-fist", feature: "ledger" },
  { id: "fallen", group: "story", icon: "fa-skull", feature: "ledger" },
  { id: "marches", group: "story", icon: "fa-compass", feature: "marches" },
  { id: "resources", group: "economy", icon: "fa-cubes", feature: "resources" },
  { id: "market", group: "economy", icon: "fa-scale-unbalanced-flip", feature: "market" },
  { id: "economyEvents", group: "economy", icon: "fa-chart-line", feature: "economy" },
  { id: "buildings", group: "economy", icon: "fa-building", feature: "buildings" },

  { id: "bank", group: "economy", icon: "fa-building-columns", feature: "bank" },
  { id: "wallets", group: "economy", icon: "fa-coins", feature: "wallets" },
  { id: "professions", group: "crafts", icon: "fa-screwdriver-wrench", feature: "professions" },
  { id: "recipes", group: "crafts", icon: "fa-hammer", feature: "crafting" },
  { id: "projects", group: "crafts", icon: "fa-toolbox", feature: "crafting" },
  { id: "materials", group: "crafts", icon: "fa-gem", feature: "crafting" },
  { id: "harvest", group: "crafts", icon: "fa-drumstick-bite", feature: "harvest" },
  { id: "durability", group: "crafts", icon: "fa-shield-halved", feature: "durability" },
  { id: "upgrades", group: "crafts", icon: "fa-arrow-up-right-dots", feature: "upgrades" },
  { id: "guilds", group: "crafts", icon: "fa-people-roof", feature: "guilds" },
  { id: "downtime", group: "crafts", icon: "fa-mug-hot", feature: "downtime" },
  { id: "realms", group: "domain", icon: "fa-chess-rook", feature: "realms" },
  { id: "armies", group: "domain", icon: "fa-chess-knight", feature: "armies" },
  { id: "sieges", group: "domain", icon: "fa-tower-observation", feature: "sieges" },
  { id: "ships", group: "domain", icon: "fa-sailboat", feature: "ships" },
  { id: "exploration", group: "domain", icon: "fa-person-hiking", feature: "realms" },
  { id: "living", group: "domain", icon: "fa-seedling", feature: "living" },
  { id: "customFields", group: "system", icon: "fa-sliders", feature: null },
  { id: "data", group: "system", icon: "fa-database", feature: null }
];

export class ForgeHub extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["marches", "living", "lifeEvents", "realms", "territories", "territoryTraits", "terrains", "armies", "unitTypes", "resources", "calendar", "time", "market", "clocks", "networks", "blueprints", "holdings", "simulation", "forge", "quests", "factions", "relations", "rumors", "recipes", "downtime", "achievements", "hirelings", "grudges", "fallen", "terrains", "economyEvents", "bank", "collections", "activity", "professions", "gatherNodes", "harvestTables", "materials", "craftProjects", "guilds", "threats", "exploration", "generators", "sieges", "companions", "upgrades", "rooms", "ships", "essenceSources"];

  static DEFAULT_OPTIONS = {
    id: "af-hub",
    classes: ["adventure-forge", "af-hub"],
    position: { width: 980, height: 740 },
    window: { title: "AF.Hub.Title", icon: "fa-solid fa-hammer", resizable: true },
    actions: {
      afTab: ForgeHub.#tab,
      newForge: ForgeHub.#newForge,
      fromPreset: ForgeHub.#fromPreset,
      openActor: ForgeHub.#openActor,
      placeActor: ForgeHub.#placeActor,
      showActor: ForgeHub.#showActor,
      duplicateActor: ForgeHub.#duplicateActor,
      deleteActor: ForgeHub.#deleteActor,
      openLog: () => QuestLog.open(),
      newQuest: ForgeHub.#newQuest,
      editQuest: ForgeHub.#editQuest,
      openBuilder: ForgeHub.#openBuilder,
      generateLoot: ForgeHub.#generateLoot,
      addFaction: ForgeHub.#addFaction,
      deleteFaction: ForgeHub.#deleteFaction,
      factionImage: ForgeHub.#factionImage,
      removeRelation: ForgeHub.#removeRelation,
      collAdd: ForgeHub.#collAdd,
      collRemove: ForgeHub.#collRemove,
      collImage: ForgeHub.#collImage,
      collClearItem: ForgeHub.#collClearItem,
      pairAdd: ForgeHub.#pairAdd,
      pairRemove: ForgeHub.#pairRemove,
      award: ForgeHub.#award,
      travel: ForgeHub.#travel,
      grantLoan: ForgeHub.#grantLoan,
      forgiveLoan: ForgeHub.#forgiveLoan,
      exportData: () => exportData(false),
      exportProfile: () => exportData(true),
      importData: () => importData(),
      startSession: () => startSession(),
      recap: () => createRecap(),
      migrate: ForgeHub.#migrate,
      openSettings: ForgeHub.#openSettings,
      openConfig: ForgeHub.#openConfig,
      resolveTime: ForgeHub.#resolveTime,
      mktAdd: ForgeHub.#mktAdd,
      mktRemove: ForgeHub.#mktRemove,
      clockAdd: ForgeHub.#clockAdd,
      clockRemove: ForgeHub.#clockRemove,
      clockStep: ForgeHub.#clockStep,
      linkAdd: ForgeHub.#linkAdd,
      linkRemove: ForgeHub.#linkRemove,
      netNew: ForgeHub.#netNew,
      netOpen: ForgeHub.#netOpen,
      netRemove: ForgeHub.#netRemove,
      build: ForgeHub.#build,
      finishNow: ForgeHub.#finishNow,
      upgradeHolding: ForgeHub.#upgradeHolding,
      toggleHolding: ForgeHub.#toggleHolding,
      demolish: ForgeHub.#demolish,
      openCalendar: () => CalendarView.open(),
      toggleNav: ForgeHub.#toggleNav,
      openRealmMap: (event, target) => RealmMap.open({ territoryId: target.dataset.terId, armyId: target.dataset.armyId, threatId: target.dataset.threatId }),
      openBattleSim: (event, target) => ForgeHub.#battleFor(target.dataset.terId),
      terrainPack: async () => { const n = await addTerrainPack(); ui.notifications.info(n ? t("Realm.PackAdded", { n }) : t("Resource.PackNothing")); },
      unitPack: async () => { const n = await addUnitPack(); ui.notifications.info(n ? t("Army.PackAdded", { n }) : t("Resource.PackNothing")); },
      armyNew: ForgeHub.#armyNew,
      armyDelete: ForgeHub.#armyDelete,
      armyRecruit: ForgeHub.#armyRecruit,
      armyMarch: ForgeHub.#armyMarch,
      armyHalt: async (event, target) => haltArmy(target.closest("[data-army-id]").dataset.armyId),
      armyUnitRemove: ForgeHub.#armyUnitRemove,
      goTab: ForgeHub.#goTab,
      openQuest: (event, target) => QuestLog.open(target.dataset.questId),
      resAdd: ForgeHub.#resAdd,
      unitRowAdd: ForgeHub.#unitRowAdd,
      modernizeIcons: async () => { const { modernizeIcons } = await import("../features/io.js"); const n = await modernizeIcons(); ui.notifications.info(t("IO.IconsModernized", { n })); },
      openTutorial: async (event, target) => { const { Tutorials } = await import("./tutorials.js"); Tutorials.open(target.dataset.topic ?? null); },
      loadWorldMap: async (event, target) => {
        const { loadWorldMap, worldMapList } = await import("../features/worldmaps.js");
        const m = worldMapList().find(x => x.id === target.dataset.map);
        const ok = await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: m?.label ?? "" }, content: `<p>${t("WorldMap.Confirm", { name: m?.label ?? "" })}</p>` });
        if (!ok) return;
        ui.notifications.info(t("WorldMap.Loading"));
        try { const r = await loadWorldMap(target.dataset.map); ui.notifications.info(t("WorldMap.Loaded", r)); if (r.credit) ChatMessage.create({ content: `<p><strong>${r.name}</strong></p><p>${r.credit}</p>`, whisper: [game.user.id] }); }
        catch (err) { ui.notifications.error(err.message); }
      },
      removeWorldMap: async () => {
        const ok = await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("WorldMap.Remove") }, content: `<p>${t("WorldMap.RemoveConfirm")}</p>` });
        if (!ok) return;
        const { removeWorldMap } = await import("../features/worldmaps.js");
        const n = await removeWorldMap(); ui.notifications.info(t("WorldMap.Removed", { n }));
      },
      blueprintPack: async () => { const { addBlueprintPack } = await import("../features/buildings.js"); const n = await addBlueprintPack(); ui.notifications.info(n ? t("Building.PackAdded", { n }) : t("Resource.PackNothing")); },
      loadExample: async (event, target) => { const { loadExample } = await import("../features/examples.js"); await loadExample(target.dataset.example).catch(err => ui.notifications.error(err.message)); },
      unitRowRemove: ForgeHub.#unitRowRemove,
      collDuplicate: ForgeHub.#collDuplicate,
      resStep: ForgeHub.#resStep,
      resPack: ForgeHub.#resPack,
      resRevert: ForgeHub.#resRevert,
      resRemove: ForgeHub.#resRemove,
      manageCalendars: () => CalendarManager.open(),
      openWizard: (event, target) => Wizard.open(target.dataset.wizard),
      loadCraftsPack: async () => { const r = await addCraftsPack(); ui.notifications.info(t("Prof.PackLoaded", r)); },
      loadHarvestPack: async () => { const n = await addHarvestPack(); ui.notifications.info(t("Harvest.PackLoaded", { n })); },
      loadMaterialsPack: async () => { const n = await addMaterialsPack(); ui.notifications.info(t("Material.PackLoaded", { n })); },
      loadUpgradesPack: async () => { const n = await addUpgradesPack(); ui.notifications.info(t("Upgrade.PackLoaded", { n })); },
      loadAlchemyPack: async () => { const n = await addAlchemyPack(); ui.notifications.info(t("Alchemy.PackLoaded", { n })); },
      loadEssencePack: async () => { const { addEssenceSourcesPack } = await import("../features/essences.js"); const n = await addEssenceSourcesPack(); ui.notifications.info(t("Essence.PackLoaded", { n })); },
      estateEdit: async (event, target) => {
        const id = target.closest("[data-holding-id]").dataset.holdingId;
        const h = getList("holdings").find(x => x.id === id); if (!h) return;
        const { newEstate, CROPS, LIVESTOCK } = await import("../features/estates.js");
        const e = h.estate ?? newEstate();
        const crops = Object.keys(CROPS).map(k => `<option value="${k}" ${k === e.crop ? "selected" : ""}>${t(`Estate.CropName.${k}`)}</option>`).join("");
        const herd = Object.keys(LIVESTOCK).map(k => `<div class="form-group"><label>${t(`Estate.Animal.${k}`)}</label><input type="number" min="0" name="lv.${k}" value="${Number(e.livestock?.[k]) || 0}"></div>`).join("");
        const res = await promptForm(t("Estate.Edit"), `<div class="form-group"><label>${t("Estate.Acres")}</label><input type="number" min="0" name="acres" value="${e.acres}"></div><div class="form-group"><label>${t("Estate.Crop")}</label><select name="crop">${crops}</select></div>${herd}<div class="form-group"><label class="af-check"><input type="checkbox" name="remove"> ${t("Estate.Remove")}</label></div>`);
        if (!res) return;
        await patchList("holdings", id, x => {
          if (res.remove) { delete x.estate; return; }
          x.estate = { ...e, acres: Number(res.acres) || 0, crop: res.crop, livestock: Object.fromEntries(Object.keys(LIVESTOCK).map(k => [k, Number(res[`lv.${k}`] ?? res.lv?.[k]) || 0])) };
        });
      },
      prospect: async (event, target) => {
        const id = target.closest("[data-holding-id]").dataset.holdingId;
        const h = getList("holdings").find(x => x.id === id); if (!h) return;
        if (!h.territoryId) return ui.notifications.warn(t("Estate.NeedTerritory"));
        const { prospect } = await import("../features/estates.js");
        const vein = await prospect(h.territoryId);
        if (!vein) return ui.notifications.info(t("Estate.NoVein"));
        await patchList("holdings", id, x => { x.mine = vein; });
        ui.notifications.info(t("Estate.VeinFound", { material: t(`Estate.Material.${vein.material}`), deposit: t(`Estate.Deposit.${vein.deposit}`) }));
      },
      mineOutput: async (event, target) => patchList("holdings", target.closest("[data-holding-id]").dataset.holdingId, x => { if (x.mine) x.mine.output = x.mine.output === "items" ? "coin" : "items"; }),
      openLibrary: async () => (await import("./library.js")).LibraryWindow.open(),
      openTurn: async () => (await import("./turn-report.js")).TurnReport.open(),
      openMapImport: async () => (await import("./map-import.js")).MapImport.open(),
      openForecast: async () => { const { TurnReport } = await import("./turn-report.js"); const app = await TurnReport.open(); if (app) { app._mode = "forecast"; app.render(); } },
      openShare: async (event, target) => { const { ShareWindow } = await import("./share.js"); ShareWindow.open(target.dataset.tab); },
      loadHerbsPack: async () => { const { addHerbsPack } = await import("../features/professions.js"); const n = await addHerbsPack(); ui.notifications.info(t("Herbs.Loaded", { n })); },
      loadSmithCookPack: async () => { const n = await addSmithingCookingPack(); ui.notifications.info(t("Alchemy.PackLoaded", { n })); },
      makeSchematics: async () => {
        const { schematicItemData } = await import("../features/crafting.js");
        const list = getList("recipes").filter(r => r.needsSchematic);
        if (!list.length) return ui.notifications.warn(t("Schematic.NoneMarked"));
        const folder = game.folders.find(f => f.type === "Item" && f.name === t("Schematic.Folder")) ?? await Folder.create({ name: t("Schematic.Folder"), type: "Item" });
        const have = new Set(game.items.filter(i => i.getFlag(MODULE_ID, "schematic")).map(i => i.getFlag(MODULE_ID, "schematic")));
        const docs = list.filter(r => !have.has(r.id)).map(r => ({ ...schematicItemData(r), folder: folder?.id }));
        if (docs.length) await Item.createDocuments(docs);
        ui.notifications.info(t("Schematic.Made", { n: docs.length }));
      },
      loadRoomsPack: async () => { const n = await addRoomsPack(); ui.notifications.info(t("Room.PackLoaded", { n })); },
      roomAdd: async (event, target) => {
        const li = target.closest("[data-holding-id]");
        const roomId = li.querySelector("[name=roomPick]")?.value;
        if (!roomId) return;
        try { await addRoom(li.dataset.holdingId, roomId); } catch (err) { ui.notifications.warn(err.message); }
      },
      roomRemove: async (event, target) => removeRoom(target.closest("[data-holding-id]").dataset.holdingId, target.closest("[data-room-entry]").dataset.roomEntry),
      shipAdd: async (event, target) => {
        const type = target.dataset.type ?? target.parentElement.querySelector("[name=shipType]")?.value ?? "sloop";
        await saveList("ships", [...getList("ships"), newShip(type)]);
      },
      shipOp: async (event, target) => {
        const id = target.closest("[data-ship]").dataset.ship;
        const op = target.dataset.op;
        try {
          if (op === "active") await setActiveShip(setting("activeShip") === id ? "" : id);
          else if (op === "repair") { const c = await repairShip(id); ui.notifications.info(t("Ship.Repaired", { cost: c ? adapter().formatMoney(c) : t("Ship.Free") })); }
          else if (op === "upgrade") { const k = target.closest("[data-ship]").querySelector("[name=shipUp]")?.value; if (k) await addUpgrade(id, k); }
          else if (op === "removeUp") await removeUpgrade(id, Number(target.dataset.index));
          else if (op === "damage") { const v = Number(target.closest("[data-ship]").querySelector("[name=shipDmg]")?.value) || 0; const r = await damageShip(id, v); if (r && !r.dmg) ui.notifications.info(t("Ship.BelowThreshold")); }
          else if (op === "delete") { if (await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Ship.Title") }, content: `<p>${t("Common.ConfirmDelete")}</p>` })) await saveList("ships", getList("ships").filter(s => s.id !== id)); }
        } catch (err) { ui.notifications.warn(err.message); }
      },
      companionAdd: async (event, target) => addCompanion({ kind: target.dataset.kind || "dog" }),
      companionGen: async () => { const r = await generate("companion"); await createFromResult(r); },
      companionDelete: async (event, target) => { const id = target.closest("[data-companion]").dataset.companion; if (await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Companion.Title") }, content: `<p>${t("Common.ConfirmDelete")}</p>` })) await deleteCompanion(id); },
      companionOp: async (event, target) => { const c = getCompanions().find(x => x.id === target.closest("[data-companion]").dataset.companion); if (c) await companionAction(c, target.dataset.op, { value: target.dataset.value ?? target.closest("[data-companion]").querySelector(`[name=${target.dataset.from}]`)?.value ?? "" }); },
      siegeAdd: async function () { const id = this.element.querySelector("[name=siegeTerritory]")?.value; const mat = this.element.querySelector("[name=siegeMaterial]")?.value; if (id) await addSiege(id, { material: mat }); },
      siegeDelete: async (event, target) => { const id = target.closest("[data-siege]").dataset.siege; if (await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Siege.Title") }, content: `<p>${t("Common.ConfirmDelete")}</p>` })) await deleteSiege(id); },
      siegeAdvance: async (event, target) => advanceSiege(target.closest("[data-siege]").dataset.siege, Number(target.dataset.days) || 1),
      siegeEngine: async (event, target) => { const id = target.closest("[data-siege]").dataset.siege; const s = getSieges().find(x => x.id === id); const cur = s?.engines.find(e => e.key === target.dataset.key)?.count ?? 0; await setEngines(id, target.dataset.key, cur + Number(target.dataset.delta)); },
      siegeTactic: async (event, target) => updateSiege(target.closest("[data-siege]").dataset.siege, { tactic: target.dataset.tactic }),
      siegeLift: async (event, target) => updateSiege(target.closest("[data-siege]").dataset.siege, { status: "lifted" }),
      siegeAssault: async (event, target) => {
        const s = getSieges().find(x => x.id === target.closest("[data-siege]").dataset.siege);
        if (!s) return;
        const garrison = getList("armies").filter(a => a.territoryId === s.territoryId && !s.attackerIds.includes(a.id)).map(a => a.id);
        BattleSim.open({ armiesA: s.attackerIds, armiesB: garrison, territoryId: s.territoryId, defender: 1, fort: effectiveFort(s), siegeId: s.id });
      },
      openWorkshop: async (event, target) => { const { Workshop } = await import("./workshop.js"); Workshop.open({ tab: target.dataset.tab, corpse: target.dataset.corpse }); },
      projectDelete: async (event, target) => { await saveList("craftProjects", getProjects().filter(p => p.id !== target.closest("[data-project]").dataset.project)); },
      guildAdd: async () => saveList("guilds", [...getGuilds(), newGuild()]),
      guildDelete: async (event, target) => { const id = target.closest("[data-guild]").dataset.guild; if (await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Guild.Title") }, content: `<p>${t("Common.ConfirmDelete")}</p>` })) await saveList("guilds", getGuilds().filter(g => g.id !== id)); },
      guildMember: ForgeHub.#guildMember,
      guildRemoveMember: (event, target) => removeMember(target.closest("[data-guild]").dataset.guild, target.closest("[data-member]").dataset.member),
      guildMissions: (event, target) => rollMissions(target.closest("[data-guild]").dataset.guild, 5),
      guildAssign: (event, target) => assign(target.closest("[data-guild]").dataset.guild, target.closest("[data-mission]").dataset.mission, target.dataset.member).catch(e => ui.notifications.warn(e.message)),
      guildDispatch: (event, target) => dispatch(target.closest("[data-guild]").dataset.guild, target.closest("[data-mission]").dataset.mission).catch(e => ui.notifications.warn(e.message)),
      guildResolve: (event, target) => resolveMission(target.closest("[data-guild]").dataset.guild, target.closest("[data-mission]").dataset.mission),
      wear: async function (event, target) { await wearParty(Number(target.dataset.amount) || 1); this.render(); },
      repair: async function (event, target) { const item = await fromUuid(target.closest("[data-item-uuid]").dataset.itemUuid); if (item) { await repairItem(item); this.render(); } },
      genRoll: ForgeHub.#genRoll,
      genPost: async function () { if (this._gen?.result) await postResult(this._gen.result); },
      genCreate: ForgeHub.#genCreate,
      dgMark: ForgeHub.#dgMark,
      dgReroll: ForgeHub.#dgReroll,
      genHistory: function (event, target) { this._gen.result = this._gen.history[Number(target.dataset.index)]; this.render(); },
      genListSave: ForgeHub.#genListSave,
      genListReset: async function () { await saveListOverride(this._gen.listKey, null); this.render(); },
      fogCover: async () => { await fogAll(0); ui.notifications.info(t("Explore.FogCovered")); },
      fogReveal: async () => { await fogAll(2); ui.notifications.info(t("Explore.FogRevealed")); },
      livingPreset: async (event, target) => { await game.settings.set(MODULE_ID, "livingPreset", target.dataset.preset); },
      livingPart: async function (event, target) {
        const key = `living.${target.dataset.part}`;
        const o = { ...(game.settings.get(MODULE_ID, "featureOptions") ?? {}) };
        o[key] = o[key] === false;
        await game.settings.set(MODULE_ID, "featureOptions", o);
        this.render();
      },
      livingPulse: async function (event, target) {
        const { livingPulse } = await import("../features/living.js");
        const lines = await withBusy(target, livingPulse) ?? [];
        ui.notifications.info(lines.length ? t("Living.PulseDone", { n: lines.length }) : t("Living.PulseQuiet"));
        this.render();
      },
      openEventEditor: async () => (await import("./event-editor.js")).EventEditor.open(),
      marchesPull: async function (event, target) {
        const { pullShared, hasUnsaved } = await import("../features/marches.js");
        if (hasUnsaved() && !(await confirm(t("Marches.Title"), t("Marches.PullLoses")))) return;
        try {
          const res = await withBusy(target, pullShared);
          ui.notifications.info(res ? t("Marches.Pulled", { rev: res.rev }) : t("Marches.NoFile"));
        } catch (err) { ui.notifications.warn(err.message); }
      },
      marchesPush: async function (event, target) {
        const { pushShared } = await import("../features/marches.js");
        try { const res = await withBusy(target, pushShared); ui.notifications.info(t("Marches.Pushed", { rev: res.rev })); }
        catch (err) { ui.notifications.warn(err.message); }
      },
      marchesCheck: async function (event, target) {
        const { remoteStatus } = await import("../features/marches.js");
        await withBusy(target, () => remoteStatus({ fresh: true }));
        this.render();
      },
      marchesStart: async function (event, target) {
        const { startExpedition } = await import("../features/marches.js");
        const goal = this.element.querySelector("[name=marchesGoal]")?.value ?? "";
        const actorIds = [...this.element.querySelectorAll("[name=marchesChar]:checked")].map(i => i.value);
        try { await withBusy(target, () => startExpedition({ goal, actorIds })); } catch (err) { ui.notifications.warn(err.message); }
      },
      marchesStartPlan: async function (event, target) {
        const { startExpedition } = await import("../features/marches.js");
        const d = target.dataset;
        try { await withBusy(target, () => startExpedition({ goal: d.goal, actorIds: d.ids.split(",").filter(Boolean), planId: d.plan })); } catch (err) { ui.notifications.warn(err.message); }
      },
      marchesEnd: async function (event, target) {
        const { endExpedition } = await import("../features/marches.js");
        const report = this.element.querySelector("[name=marchesReport]")?.value ?? "";
        const fates = Object.fromEntries([...this.element.querySelectorAll("[data-marches-fate]")].map(s => [s.dataset.marchesFate, s.value]));
        try { await withBusy(target, () => endExpedition({ report, fates })); } catch (err) { ui.notifications.warn(err.message); }
      },
      livingChronicle: async () => (await import("../features/living.js")).openChronicle(),
      livingClearLog: async () => { await game.settings.set(MODULE_ID, "livingLog", []); },
      rollChase: async function () {
        const { rollChase } = await import("../features/realms.js");
        const { getParty } = await import("../features/exploration.js");
        const { terrainOf } = await import("../features/realms.js");
        const ter = getList("territories").find(x => x.id === getParty().territoryId);
        const v = n => Number(this.element.querySelector(`[name='${n}']`)?.value) || 0;
        await rollChase({ fleeing: v("chaseFleeing") || 1, pursuers: v("chasePursuers") || 1, extra: v("chaseExtra"), terrain: ter ? terrainOf(ter) : null });
      },
      weatherRoll: async () => { await setWeather(rollWeather(await currentSeason())); },
      partyPace: async (event, target) => saveParty({ pace: target.dataset.pace }),
      openMapParty: () => RealmMap.open({ party: true }),
      clockSpend: async function (event, target) { await spendTime(Number(target.dataset.n) || 1, target.dataset.label ?? ""); this.render(); },
      clockTimerAdd: async function () { const l = this.element.querySelector("[name=timerLabel]")?.value; const n = this.element.querySelector("[name=timerSegs]")?.value; await addTimer(l, n); this.render(); },
      clockTimerRemove: async function (event, target) { await removeTimer(target.dataset.timer); this.render(); }
    }
  };

  static PARTS = { main: { template: tpl("hub"), scrollable: [".af-hub-content", ".af-tabs-vertical"] } };

  _tab = game.user?.getFlag?.("adventure-forge", "hubTab") ?? "overview";
  _search = "";

  async _prepareContext() {
    const tabs = TABS.filter(x => !x.feature || enabled(x.feature)).map(x => ({ ...x, label: t(`Hub.Tab.${x.id}`), active: x.id === this._tab }));
    if (!tabs.some(x => x.active)) { this._tab = tabs[0].id; tabs[0].active = true; }
    // Encabezado de grupo en la primera pestaña de cada grupo
    tabs.forEach((x, i) => { if (x.group !== tabs[i - 1]?.group) x.groupLabel = t(`Hub.Group.${x.group}`); });
    const A = adapter();
    const ctx = { tab: this._tab, tabs, search: this._search, currencyMode: A.moneyMode, currency: A.currencyLabel(), compact: !!setting("hubCompact") };
    const party = partyActors();
    switch (this._tab) {
      case "shops":
      case "containers":
      case "boards": {
        const kind = { shops: "shop", containers: "container", boards: "board" }[this._tab];
        ctx.kind = kind;
        ctx.presets = Object.entries(PRESETS[kind] ?? {}).map(([id, p]) => ({ id, label: game.i18n.localize(`AF.${p.name}`) }));
        ctx.forges = forgeActors(kind).map(a => {
          const d = forgeData(a);
          const info = [];
          if (kind === "shop") info.push(`${d.entries.length} ${t("Hub.Items")}`, d.open ? t("Shop.Open") : t("Shop.Closed"), d.keeper);
          if (kind === "container") info.push(`${d.entries.length} ${t("Hub.Items")}`);
          return {
            id: a.id, uuid: a.uuid, name: a.name, img: a.img, info: info.filter(Boolean).join(" · "),
            opened: d.opened, locked: d.locked, trap: d.trap?.enabled && d.trap?.armed, corpse: d.corpse, stash: d.stash, hidden: d.hiddenDC !== null && d.hiddenDC !== undefined
          };
        });
        break;
      }
      case "quests":
        ctx.quests = getQuests().map(q => ({
          id: q.id, title: q.title, img: q.img, category: q.category, status: q.status, icon: STATUS_ICONS[q.status],
          statusOptions: STATUSES.map(s => ({ value: s, label: t(`Quest.Status.${s}`), selected: s === q.status }))
        })).sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || a.title.localeCompare(b.title));
        break;
      case "tables":
        ctx.tables = game.tables.map(tb => ({ uuid: tb.uuid, name: tb.name, img: tb.img, count: tb.results.size, formula: tb.formula }));
        ctx.budget = suggestedBudget();
        ctx.destinations = [
          { value: "new", label: t("Loot.NewContainer") },
          ...forgeActors("container").map(a => ({ value: `actor:${a.id}`, label: `${t("Hub.Tab.containers")}: ${a.name}` })),
          ...forgeActors("shop").map(a => ({ value: `actor:${a.id}`, label: `${t("Hub.Tab.shops")}: ${a.name}` })),
          ...party.map(a => ({ value: `actor:${a.id}`, label: `${t("Loot.Character")}: ${a.name}` }))
        ];
        break;
      case "factions":
        ctx.factions = getList("factions").map(f => ({
          ...f,
          reps: party.map(a => ({ actorId: a.id, name: a.name, ...standing(f.rep?.[a.id]) }))
        }));
        break;
      case "relations": {
        const rel = getRelations();
        ctx.relations = Object.entries(rel).map(([npcId, r]) => {
          const npc = game.actors.get(npcId);
          return npc ? { id: npcId, name: npc.name, img: npc.img, hidden: r.hidden, notes: r.notes, values: party.map(a => ({ actorId: a.id, name: a.name, ...standing(r.values?.[a.id]) })) } : null;
        }).filter(Boolean);
        break;
      }
      case "travel":
        ctx.collection = this.#collectionContext("terrains");
        ctx.terrains = getList("terrains");
        ctx.paces = Object.keys(PACES).map(p => ({ value: p, label: t(`Travel.Pace.${p}`), selected: p === "normal" }));
        ctx.party = party.map(a => ({ id: a.id, name: a.name, img: a.img }));
        ctx.unit = setting("distanceUnit") || "km";
        break;
      case "bank": {
        const bank = getBank();
        ctx.accounts = party.map(a => {
          const acc = bank.accounts[a.id] ?? { balance: 0, loans: [] };
          return { id: a.id, name: a.name, img: a.img, balance: acc.balance, balanceText: A.formatMoney(acc.balance), loans: (acc.loans ?? []).map(l => ({ ...l, text: A.formatMoney(l.principal) })) };
        });
        ctx.party = party.map(a => ({ id: a.id, name: a.name }));
        ctx.interest = setting("bankInterest");
        ctx.period = setting("bankPeriodDays");
        break;
      }
      case "wallets":
        ctx.wallets = party.map(a => ({ id: a.id, name: a.name, img: a.img, funds: A.getFunds(a), text: A.formatMoney(A.getFunds(a)), native: A.nativeMoney(a) }));
        ctx.editableWallets = A.moneyMode === "flag";
        break;
      case "market":
        ctx.market = marketView();
        break;
      case "clocks": {
        const clocks = getList("clocks");
        const quests = getQuests();
        const factions = getList("factions");
        ctx.clocks = clocksView().map(c => ({
          ...c,
          factions: factions.map(f => ({ value: f.id, label: f.name, selected: f.id === c.factionId })),
          repFactions: factions.map(f => ({ value: f.id, label: f.name, selected: f.id === c.onComplete?.factionId })),
          questOptions: quests.map(q => ({ value: q.id, label: q.title, selected: q.id === c.onComplete?.questId })),
          questStatuses: STATUSES.map(st => ({ value: st, label: t(`Quest.Status.${st}`), selected: st === (c.onComplete?.questStatus || "available") })),
          linksView: (c.links ?? []).map(l => ({
            ...l,
            clockOptions: clocks.filter(x => x.id !== c.id).map(x => ({ value: x.id, label: x.name, selected: x.id === l.clockId })),
            whenOptions: ["advance", "complete"].map(w => ({ value: w, label: t(`Clock.When.${w}`), selected: w === l.when })),
            effectOptions: ["advance", "reduce", "reset"].map(w => ({ value: w, label: t(`Clock.Effect.${w}`), selected: w === l.effect }))
          }))
        }));
        break;
      }
      case "networks":
        ctx.networks = getList("networks").map(n => ({ ...n, nodeCount: n.nodes.length, edgeCount: n.edges.length, typeLabel: t(`Network.Type.${n.type}`) }));
        break;
      case "buildings":
        ctx.collection = this.#collectionContext("blueprints");
        ctx.holdings = holdingsView().map(h => ({
          ...h,
          ownerOptions: [{ value: "", label: t("Building.Party") }, ...party.map(a => ({ value: a.id, label: a.name, selected: a.id === h.ownerId }))],
          regionOptions: [{ value: "", label: "—" }, ...getMarket().regions.map(r => ({ value: r.id, label: r.name, selected: r.id === h.regionId }))],
          stockOptions: [{ value: "", label: "—" }, ...forgeActors("container").map(a => ({ value: a.id, label: a.name, selected: a.id === h.stockpile }))]
        }));
        ctx.blueprintOptions = blueprintsView().map(b => ({ value: b.id, label: `${b.name} · ${b.costText} · ${b.days} ${t("Time.Days")}` }));
        ctx.party = party.map(a => ({ id: a.id, name: a.name }));
        ctx.regions = getMarket().regions.map(r => ({ id: r.id, name: r.name }));
        ctx.stockpiles = forgeActors("container").map(a => ({ id: a.id, name: a.name }));
        ctx.roomsOn = opt("buildings.rooms");
        if (ctx.roomsOn) ctx.collRooms = this.#collectionContext("rooms");
        break;
      case "professions": {
        const profs = getProfessions();
        ctx.profParty = partyActors().map(a => ({ id: a.id, name: a.name, img: a.img, profs: profs.map(p => { const v = profView(p, a); return { id: p.id, img: p.img, name: p.name, level: v.level, title: v.title, xp: v.xp, pct: v.pct, trained: v.trained }; }) }));
        ctx.profHeads = profs.map(p => ({ id: p.id, name: p.name, img: p.img, kind: p.kind }));
        ctx.collection = this.#collectionContext("professions");
        ctx.collNodes = this.#collectionContext("gatherNodes");
        break;
      }
      case "harvest": {
        ctx.collection = this.#collectionContext("harvestTables");
        ctx.corpses = (canvas?.tokens?.placeables ?? []).filter(tk => tk.actor && adapter().isDefeated(tk.actor, tk.combatant)).map(tk => {
          const table = tableFor(tk.actor);
          return { uuid: tk.actor.uuid, name: tk.name, img: tk.document.texture?.src ?? tk.actor.img, table: table?.name ?? "", done: harvested(tk.actor) };
        });
        break;
      }
      case "materials": ctx.collection = this.#collectionContext("materials"); if (opt("crafting.essences")) ctx.collEssences = this.#collectionContext("essenceSources"); break;
      case "upgrades": ctx.collection = this.#collectionContext("upgrades"); break;
      case "ships": {
        ctx.ships = shipsView().map(s => ({ ...s, ownerOptions: [{ value: "", label: t("Building.Party") }, ...game.actors.filter(a => a.hasPlayerOwner).map(a => ({ value: a.id, label: a.name, selected: a.id === s.ownerId }))],
          typeOptions: shipTypeOptions().map(o => ({ ...o, selected: o.value === s.type })) }));
        ctx.shipTypes = shipTypeOptions();
        ctx.shipUpgradesOn = opt("ships.upgrades");
        ctx.shipWagesOn = opt("ships.crewWages");
        break;
      }
      case "companions": {
        ctx.companions = getCompanions().map(c => {
          const v = companionView(c, { isGM: true });
          return { ...v, kindOptions: companionKinds().map(k => ({ ...k, selected: k.value === c.kind })),
            ownerOptions: [{ value: "", label: "—" }, ...game.actors.filter(a => a.hasPlayerOwner).map(a => ({ value: a.id, label: a.name, selected: a.id === c.ownerId }))],
            actorOptions: [{ value: "", label: "—" }, ...game.actors.filter(a => !a.hasPlayerOwner || a.id === c.actorId).slice(0, 300).map(a => ({ value: a.id, label: a.name, selected: a.id === c.actorId }))] };
        });
        ctx.companionKinds = companionKinds();
        break;
      }
      case "sieges": {
        const busy = new Set(getSieges().filter(x => x.status === "active").map(x => x.territoryId));
        ctx.sieges = getSieges().map(siegeView).reverse();
        ctx.siegeTerritories = getList("territories").filter(x => !busy.has(x.id)).sort((a, b) => (Number(b.fort) || 0) - (Number(a.fort) || 0)).map(x => ({ value: x.id, label: `${terName(x)}${Number(x.fort) ? ` · ${t("Realm.Fort")} ${x.fort}` : ""}` }));
        ctx.siegeMaterials = Object.keys(WALL_MATERIALS).map(k => ({ value: k, label: t(`Siege.Material.${k}`), selected: k === "stone" }));
        break;
      }
      case "projects": {
        const all = getProjects().map(projectView);
        ctx.projectsActive = all.filter(p => p.status === "active");
        ctx.projectsDone = all.filter(p => p.status !== "active").slice(-10).reverse();
        break;
      }
      case "guilds": ctx.guilds = getGuilds().map(g => guildView(g)); ctx.guildActors = game.actors.filter(a => !a.getFlag(MODULE_ID, "kind")).map(a => ({ id: a.id, name: a.name })); break;
      case "durability": ctx.durability = durabilityView(); break;
      case "create": {
        await loadDefaults();
        this._gen ??= { kind: "npc", result: null, history: [], terrain: "", season: 0, listKey: "npc.role" };
        const g = this._gen;
        ctx.wizards = Object.entries(WIZARDS).map(([k, w]) => ({ key: k, icon: w.icon, img: `modules/adventure-forge/assets/icons/${w.img}.svg`, label: t(`Wizard.${k.charAt(0).toUpperCase() + k.slice(1)}.Title`), hint: t(`Wizard.${k.charAt(0).toUpperCase() + k.slice(1)}.Short`) }));
        ctx.genGroups = GEN_GROUPS.map(gr => ({
          label: t(`Gen.Group.${gr}`),
          items: Object.entries(GENERATORS).filter(([, x]) => x.group === gr).map(([k, x]) => ({ key: k, img: `modules/adventure-forge/assets/icons/${x.img}.svg`, label: t(`Gen.Kind.${k}`), active: k === g.kind }))
        }));
        ctx.gen = {
          ...g, result: g.result, canCreate: !!(g.result && GENERATORS[g.result.kind]?.create && GENERATORS[g.result.kind].create !== "poi"),
          createLabel: g.result ? t(`Gen.Create.${GENERATORS[g.result.kind]?.create ?? "none"}`) : "",
          history: g.history.map((h, index) => ({ index, title: h.title, label: h.label, img: h.img })),
          needsTerrain: ["encounter", "poi", "scene", "chase", "dungeon"].includes(g.kind), needsSeason: g.kind === "weather", needsDungeon: g.kind === "dungeon", roleLabels: Object.fromEntries(["entrance", "guard", "puzzle", "secret", "treasure", "boss"].map(k => [k, t(`Dungeon.Role.${k}`)])),
          dsizes: [{ value: "", label: t("Dungeon.AnySize") }, ...Object.keys(DUNGEON_SIZES).map(k => ({ value: k, label: t(`Dungeon.Size.${k}`), selected: k === g.dsize }))],
          // Rehacer una parte: salas que se pueden rehacer (no la entrada, la llegada, la bajada, el jefe ni las de escalera)
          dgRooms: g.result?.kind === "dungeon" && g.result.data ? allLevelsOf(g.result.data).flatMap(l => l.rooms.filter(r => !["entrance", "arrival", "descent", "boss"].includes(r.role) && !r.stair).map(r => ({ value: `${l.level}:${r.n}`, label: `${allLevelsOf(g.result.data).length > 1 ? `${t("Dungeon.LevelShort", { n: l.level })} · ` : ""}${r.n}. ${r.type}` }))) : [],
          dgMarked: !!this._dgRect, dgMarking: !!this._dgMarking,
          dwalls: [{ value: "", label: t("Dungeon.AnyWall") }, ...WALL_STYLES.map(k => ({ value: k, label: t(`Dungeon.Wall.${k}`), selected: k === g.dwall }))],
          dlevels: [1, 2, 3].map(n => ({ value: n, label: n === 1 ? t("Dungeon.AnyLevels") : t("Dungeon.LevelsOpt", { n }), selected: n === Number(g.dlevels || 1) })),
          dthemes: [{ value: "", label: t("Dungeon.AnyTheme") }, ...DUNGEON_THEMES.map(k => ({ value: k, label: t(`Dungeon.ThemeName.${k}`), selected: k === g.dtheme }))], needsWealth: g.kind === "pockets", needsPlace: g.kind === "search",
          wealths: [{ value: "", label: t("Gen.AnyWealth") }, ...["poor", "modest", "rich", "noble"].map(k => ({ value: k, label: t(`Gen.Wealth.${k}`), selected: k === g.wealth }))],
          places: [{ value: "", label: t("Gen.AnyPlace") }, ...["wizard", "alchemist", "cottage", "hideout", "office", "warehouse", "tomb", "bedchamber", "captain", "kitchen", "camp", "corpse"].map(k => ({ value: k, label: t(`Gen.Place.${k}`), selected: k === g.place }))],
          terrains: [{ value: "", label: t("Gen.AnyTerrain") }, ...["plains", "farmland", "forest", "jungle", "hills", "mountains", "tundra", "swamp", "desert", "volcano", "coast", "lake", "city", "ruins"].map(k => ({ value: k, label: t(`Realm.TerrainName.${k}`), selected: k === g.terrain }))],
          seasons: [0, 1, 2, 3].map(i => ({ value: i, label: t(`Weather.Season.${i}`), selected: i === Number(g.season) })),
          lists: listKeys().map(k => ({ value: k, label: k, selected: k === g.listKey })),
          listText: listEntries(g.listKey).join("\n"), listCustom: !!(setting("generatorLists") ?? {})[g.listKey]
        };
        break;
      }
      case "exploration": {
        ctx.explore = explorationView();
        ctx.clock = await clockView();
        ctx.explore.territories = [{ value: "", label: "—" }, ...getTerritories().map(x => ({ value: x.id, label: terName(x), selected: x.id === ctx.explore.territoryId }))];
        ctx.explore.actors = game.actors.filter(a => !a.getFlag(MODULE_ID, "kind"));
        ctx.explore.roles = ctx.explore.roles.map(r => ({ ...r, options: [{ value: "", label: "—" }, ...ctx.explore.actors.map(a => ({ value: a.id, label: a.name, selected: a.id === r.actorId }))] }));
        ctx.explore.foodOptions = [{ value: "", label: t("Explore.NoFood") }, ...(enabled("resources") ? getDefs().filter(d => d.scope === "party" || d.scope === "world").map(d => ({ value: d.id, label: d.name, selected: d.id === setting("travelFoodResource") })) : [])];
        ctx.explore.perDay = setting("partyHexesPerDay");
        ctx.explore.encounter = setting("encounterChance");
        ctx.explore.advance = setting("travelAdvancesTime");
        ctx.explore.counts = (() => { const ts = getTerritories(); const c = [0, 0, 0]; for (const x of ts) c[x.explored === undefined ? 2 : Number(x.explored) || 0]++; return { unknown: c[0], seen: c[1], explored: c[2] }; })();
        break;
      }
      case "marches": {
        const { marchesView } = await import("../features/marches.js");
        ctx.marches = await marchesView();
        break;
      }
      case "living": {
        const { livingView } = await import("../features/living.js");
        ctx.living = livingView();
        break;
      }
      case "overview":
        ctx.overview = overviewContext();
        try { const { advisorNotes } = await import("../features/advisors.js"); ctx.advisors = await advisorNotes(); } catch { ctx.advisors = []; }
        break;
      case "realms": {
        const resDefs = enabled("resources") ? getDefs().filter(d => d.scope === "faction") : [];
        ctx.realmsList = realmsView().map(r => ({
          ...r,
          treasury: r.factionId ? resDefs.map(d => ({ name: d.name, img: d.img, color: d.color, text: resFormat(d, resValue(d, `faction:${r.factionId}`)) })) : []
        }));
        // Con un mapa del mundo grande, la tabla muestra sólo los lugares con nombre
        const allTers = getTerritories();
        const shown = allTers.length > 200 ? allTers.filter(x => !x.hideLabel) : allTers;
        ctx.territoryHiddenCount = allTers.length - shown.length;
        const { worldMapList } = await import("../features/worldmaps.js");
        const loadedMap = setting("worldMapId");
        ctx.worldMaps = worldMapList().map(m => ({ ...m, loaded: m.id === loadedMap }));
        ctx.worldMapLoaded = !!loadedMap;
        ctx.territoryRows = shown.map(ter => territoryView(ter)).sort((a, b) => (a.realmName || "~").localeCompare(b.realmName || "~") || a.name.localeCompare(b.name));
        ctx.collRealms = this.#collectionContext("realms");
        ctx.collTraits = this.#collectionContext("territoryTraits");
        ctx.collTerrains = this.#collectionContext("terrains");
        ctx.collThreats = this.#collectionContext("threats");
        ctx.threatsList = threatsView();
        ctx.realmPeriod = setting("realmPeriodDays");
        break;
      }
      case "armies": {
        const types = getUnitTypes();
        const ters = getTerritories();
        ctx.armiesList = armiesView().map(a => ({
          ...a,
          realmOptions: [{ value: "", label: "—" }, ...getList("realms").map(r => ({ value: r.id, label: r.name, selected: r.id === a.realmId }))],
          territoryOptions: [{ value: "", label: "—" }, ...ters.map(x => ({ value: x.id, label: terName(x), selected: x.id === a.territoryId }))],
          commanderOptions: [{ value: "", label: "—" }, ...game.actors.filter(x => !x.getFlag(MODULE_ID, "kind")).map(x => ({ value: x.id, label: x.name, selected: x.id === a.commanderId }))],
          unitRows: (a.units ?? []).map((u, index) => ({ index, count: u.count, name: types.find(x => x.id === u.unitTypeId)?.name ?? "?", img: types.find(x => x.id === u.unitTypeId)?.img })),
          unitOptions: types.map(x => ({ value: x.id, label: x.name }))
        }));
        ctx.hasTerritories = ters.length > 0;
        ctx.marchOptions = ters.map(x => ({ value: x.id, label: terName(x) }));
        ctx.pending = contested().map(c => ({ territoryId: c.territoryId, place: ters.find(x => x.id === c.territoryId)?.name ?? "?", armies: [...c.armies, ...(c.threats ?? [])].map(a => a.name).join(" · ") }));
        ctx.collection = this.#collectionContext("unitTypes");
        break;
      }
      case "resources":
        ctx.collection = this.#collectionContext("resourceDefs");
        ctx.res = resourcesGMView();
        ctx.resPacks = Object.keys(RESOURCE_PACKS).map(id => ({ id, label: t(`Resource.Pack.${id}`) }));
        break;
      case "calendar": {
        const cal = activeCalendar();
        ctx.calendarInfo = {
          name: cal?.name ?? t("Calendar.Core"), date: formatGameDate(), count: getCalendars().length,
          events: (cal?.events ?? []).length, moons: (cal?.moons ?? []).map(m => m.name).join(", "), sync: !!setting("calendarSyncCore")
        };
        break;
      }
      case "data":
        ctx.activity = activitySince(setting("sessionStart") || 0).slice(-40).reverse().map(e => ({ ...e, when: new Date(e.t).toLocaleTimeString(game.i18n.lang), gameDate: e.wt !== undefined ? formatGameDate(e.wt) : "" }));
        ctx.sessionStart = setting("sessionStart") ? new Date(setting("sessionStart")).toLocaleString(game.i18n.lang) : null;
        ctx.adapterLabel = game.i18n.localize(adapter().constructor.label);
        {
          // Comprueba la integración con un personaje real: el del token elegido o el primero del grupo
          const who = canvas?.tokens?.controlled?.[0]?.actor ?? partyActors()[0] ?? game.actors?.find?.(a => a.hasPlayerOwner) ?? null;
          ctx.integration = { system: game.system.title ?? game.system.id, actor: who?.name ?? "", rows: adapter().diagnose(who).map(r => ({ ...r, label: t(`Integration.Row.${r.key}`) })) };
        }
        ctx.version = game.modules.get(MODULE_ID)?.version;
        break;
      default:
        if (COLLECTIONS[this._tab]) ctx.collection = this.#collectionContext(this._tab);
    }
    return ctx;
  }

  /* ---------------- Editor genérico de colecciones ---------------- */

  #collectionContext(key) {
    const def = COLLECTIONS[key];
    const party = partyActors();
    const L = k => (k ? game.i18n.localize(`AF.${k}`) : "");
    return {
      key, icon: def.icon, award: !!def.award,
      items: getList(key).map(item => ({
        id: item.id,
        title: def.title(item),
        img: item.img,
        awards: def.award ? party.map(a => ({ id: a.id, name: a.name, img: a.img, checked: !!item.awarded?.[a.id] })) : null,
        fields: def.fields.filter(f => f.type !== "image" && (!f.feature || enabled(f.feature))).map(f => {
          const value = item[f.name];
          const v = { ...f, label: L(f.label), hint: L(f.hint), value, [`is_${f.type}`]: true };
          if (f.type === "select") v.options = Object.entries(f.options()).map(([val, label]) => ({ value: val, label, selected: String(val) === String(value ?? "") }));
          if (f.type === "check") v.picker = checkPicker(value, `data-coll-field="${f.name}"`, { purpose: f.purpose });
          if (f.type === "pairs") v.rows = (value ?? []).map((p, i) => ({ ...p, index: i }));
          if (f.type === "lines") { v.text = (value ?? []).map(r => f.columns.map(c => r[c] ?? "").join(" | ")).join("\n"); v.columnsText = f.columns.map(c => L(`Lines.${c}`)).join(" | "); }
          if (f.type === "rescosts") { v.rows = entriesContext(value); v.noDefs = !getDefs().length; }
          if (f.type === "actors") v.actors = party.map(a => ({ id: a.id, name: a.name, checked: (value ?? []).includes(a.id) }));
          if (f.type === "multi") v.multi = Object.entries(f.options()).map(([val, label]) => ({ value: val, label, checked: (value ?? []).includes(val) }));
          if (f.type === "units") {
            const types = getList("unitTypes");
            v.rows = (value ?? []).map((u, i) => ({ ...u, index: i, options: types.map(ty => ({ value: ty.id, label: ty.name, selected: ty.id === u.unitTypeId })) }));
            v.noTypes = !types.length;
          }
          return v;
        })
      }))
    };
  }

  async #collPatch(target, fn) {
    const key = target.closest("[data-coll-key]").dataset.collKey;
    const id = target.closest("[data-coll-id]").dataset.collId;
    await patchList(key, id, fn);
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    // Flechas arriba/abajo para moverse por el menú lateral
    this.element.addEventListener("keydown", ev => {
      if (!["ArrowDown", "ArrowUp"].includes(ev.key)) return;
      const nav = ev.target.closest?.(".af-tabs-vertical");
      if (!nav) return;
      const items = [...nav.querySelectorAll("a[data-action]")];
      const i = items.indexOf(ev.target);
      if (i < 0) return;
      ev.preventDefault();
      items[(i + (ev.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    });
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    // Marcar una zona del plano de la mazmorra arrastrando (casillas de 20 unidades del SVG)
    for (const box of this.element.querySelectorAll(".af-gen-visual .af-dg-level")) {
      const svg = box.querySelector("svg");
      if (!svg) continue;
      if (this._dgMarking) box.closest(".af-gen-visual")?.classList.add("af-dg-marking");
      const cellAt = ev => { const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [Math.floor(p.x / 20), Math.floor(p.y / 20)]; };
      let start = null, mark = null;
      const draw = (a, b) => {
        const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]), w = Math.abs(a[0] - b[0]) + 1, h = Math.abs(a[1] - b[1]) + 1;
        mark ??= svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "rect"));
        Object.entries({ x: x * 20, y: y * 20, width: w * 20, height: h * 20, class: "af-dg-mark" }).forEach(([k, v]) => mark.setAttribute(k, v));
        return { x, y, w, h };
      };
      if (this._dgRect?.level === Number(box.dataset.level)) draw([this._dgRect.x, this._dgRect.y], [this._dgRect.x + this._dgRect.w - 1, this._dgRect.y + this._dgRect.h - 1]);
      svg.addEventListener("pointerdown", ev => { if (!this._dgMarking) return; start = cellAt(ev); svg.setPointerCapture(ev.pointerId); draw(start, start); });
      svg.addEventListener("pointermove", ev => { if (start) draw(start, cellAt(ev)); });
      svg.addEventListener("pointerup", ev => {
        if (!start) return;
        const r = draw(start, cellAt(ev)); start = null;
        this._dgRect = { level: Number(box.dataset.level), ...r };
        this.element.querySelector("[data-action=dgReroll][data-mode=area]")?.removeAttribute("disabled");
      });
    }
    // El menú lateral conserva su posición y deja visible la opción activa; el contenido empieza arriba al cambiar de pestaña
    if (this._resetContent) { const c = this.element.querySelector(".af-hub-content"); if (c) c.scrollTop = 0; this._resetContent = false; }
    this.element.querySelector(".af-tabs-vertical a.active")?.scrollIntoView?.({ block: "nearest" });
    for (const el of this.element.querySelectorAll("[data-prof-xp]")) el.addEventListener("change", ev => { const i = ev.currentTarget; const a = game.actors.get(i.dataset.actor); if (a) setProfXP(a, i.dataset.profXp, Number(i.value)).then(() => this.render()); });
    for (const el of this.element.querySelectorAll("[data-guild-field]")) el.addEventListener("change", ev => { const i = ev.currentTarget; const id = i.closest("[data-guild]").dataset.guild; const list = getGuilds(); const g = list.find(x => x.id === id); if (!g) return; g[i.dataset.guildField] = i.type === "number" ? Number(i.value) || 0 : i.value; saveList("guilds", list); });
    for (const el of this.element.querySelectorAll("[data-ship-field]")) el.addEventListener("change", async ev => {
      const i = ev.currentTarget; const id = i.closest("[data-ship]").dataset.ship; const f = i.dataset.shipField;
      await patchList("ships", id, s => { s[f] = i.type === "number" ? Number(i.value) || 0 : i.value; });
    });
    for (const el of this.element.querySelectorAll("[data-companion-field]")) el.addEventListener("change", ev => {
      const i = ev.currentTarget; const id = i.closest("[data-companion]").dataset.companion; const f = i.dataset.companionField;
      const v = i.type === "number" ? Number(i.value) || 0 : i.value;
      const data = { [f]: v };
      if (f === "kind") { const k = companionKinds().find(x => x.value === v); const c = getCompanions().find(x => x.id === id); if (k && (!c?.img || c.img.includes("/companions/"))) data.img = k.img; }
      updateCompanion(id, data);
    });
    for (const el of this.element.querySelectorAll("[data-siege-field]")) el.addEventListener("change", ev => {
      const i = ev.currentTarget; const id = i.closest("[data-siege]").dataset.siege; const f = i.dataset.siegeField;
      if (f === "attacker") { const s = getSieges().find(x => x.id === id); const set = new Set(s?.attackerIds ?? []); i.checked ? set.add(i.value) : set.delete(i.value); updateSiege(id, { attackerIds: [...set] }); }
      else updateSiege(id, { [f]: i.type === "number" ? Number(i.value) || 0 : i.value });
    });
    for (const el of this.element.querySelectorAll("[data-gen-opt]")) el.addEventListener("change", ev => { this._gen[ev.currentTarget.dataset.genOpt] = ev.currentTarget.value; if (ev.currentTarget.dataset.genOpt === "listKey") this.render(); });
    for (const el of this.element.querySelectorAll("[data-travel-role]")) el.addEventListener("change", ev => setRole(ev.currentTarget.dataset.travelRole, ev.currentTarget.value));
    this.element.querySelector("[data-party-at]")?.addEventListener("change", ev => ev.currentTarget.value && placeParty(ev.currentTarget.value));
    this.element.querySelector("[data-weather]")?.addEventListener("change", ev => setWeather(ev.currentTarget.value));
    for (const el of this.element.querySelectorAll("[data-marches-opt], [data-marches-cat]")) el.addEventListener("change", async ev => {
      const { setSyncOption } = await import("../features/marches.js");
      const i = ev.currentTarget;
      if (i.dataset.marchesCat) await setSyncOption("category", { key: i.dataset.marchesCat, on: i.checked });
      else await setSyncOption(i.dataset.marchesOpt, i.type === "checkbox" ? i.checked : i.value);
    });
    for (const sel of this.element.querySelectorAll("[data-living-realm]")) sel.addEventListener("change", async ev => {
      const { setRealmLiving } = await import("../features/living.js");
      const i = ev.currentTarget;
      await setRealmLiving(i.dataset.livingRealm, { [i.dataset.field]: i.value });
    });
    // Filtro de generadores sin redibujar
    this.element.querySelector("[data-gen-filter]")?.addEventListener("input", ev => {
      const q = ev.currentTarget.value.trim().toLowerCase();
      for (const b of this.element.querySelectorAll(".af-gen-kinds [data-kind]")) b.hidden = !!q && !b.textContent.toLowerCase().includes(q);
      for (const grp of this.element.querySelectorAll(".af-gen-group")) grp.hidden = ![...grp.querySelectorAll("[data-kind]")].some(b => !b.hidden);
    });
    const chaseCard = this.element.querySelector(".af-chase-card");
    if (chaseCard) {
      const upd = async () => {
        const { chaseChance, terrainOf } = await import("../features/realms.js");
        const { getParty } = await import("../features/exploration.js");
        const ter = getList("territories").find(x => x.id === getParty().territoryId);
        const v = n => Number(chaseCard.querySelector(`[name='${n}']`)?.value) || 0;
        const out = chaseCard.querySelector("[data-chase-out]");
        if (out) out.textContent = `${chaseChance({ fleeing: v("chaseFleeing") || 1, pursuers: v("chasePursuers") || 1, extra: v("chaseExtra"), terrain: ter ? terrainOf(ter) : null }).chance} %`;
      };
      for (const i of chaseCard.querySelectorAll("input")) i.addEventListener("input", upd);
    }
    this.element.querySelector("[data-party-transport]")?.addEventListener("change", ev => saveParty({ transport: ev.currentTarget.value }));
    for (const el of this.element.querySelectorAll("[data-af-setting]")) el.addEventListener("change", ev => { const i = ev.currentTarget; game.settings.set(MODULE_ID, i.dataset.afSetting, i.type === "checkbox" ? i.checked : (i.type === "number" || i.type === "range") ? Number(i.value) : i.value).then(() => this.render()); });
    const el = this.element;
    bindCheckPickers(el);

    // Buscar en el panel
    const applySearch = () => {
      const q = this._search.toLowerCase();
      for (const row of el.querySelectorAll("[data-search-row]")) row.hidden = !!q && !row.textContent.toLowerCase().includes(q);
    };
    el.querySelector("[data-hub-search]")?.addEventListener("input", ev => { this._search = ev.currentTarget.value; applySearch(); });
    applySearch();

    // Arrastrar tarjetas al lienzo
    for (const row of el.querySelectorAll("[data-drag-actor]")) {
      row.addEventListener("dragstart", ev => ev.dataTransfer.setData("text/plain", JSON.stringify({ type: "Actor", uuid: row.dataset.uuid })));
    }

    for (const sel of el.querySelectorAll("[data-quest-status]")) {
      sel.addEventListener("change", ev => setStatus(ev.currentTarget.dataset.questStatus, ev.currentTarget.value));
    }

    // Facciones
    for (const input of el.querySelectorAll("[data-faction-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const list = getList("factions");
        const f = list.find(x => x.id === i.closest("[data-faction-id]").dataset.factionId);
        if (!f) return;
        if (i.dataset.factionField === "rep") {
          f.rep ??= {};
          f.rep[i.dataset.actorId] = Math.max(-100, Math.min(100, Number(i.value) || 0));
        } else f[i.dataset.factionField] = i.type === "checkbox" ? i.checked : i.value;
        await saveList("factions", list);
      });
    }

    // Relaciones
    for (const input of el.querySelectorAll("[data-rel-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const rel = getRelations();
        const r = rel[i.closest("[data-rel-id]").dataset.relId];
        if (!r) return;
        if (i.dataset.relField === "value") { r.values ??= {}; r.values[i.dataset.actorId] = Math.max(-100, Math.min(100, Number(i.value) || 0)); }
        else r[i.dataset.relField] = i.type === "checkbox" ? i.checked : i.value;
        await saveObject("relations", rel);
      });
    }

    // Colecciones genéricas
    for (const input of el.querySelectorAll("[data-coll-field]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const value = i.type === "number" ? Number(i.value) || 0 : parseValue(i);
        this.#collPatch(i, item => { item[i.dataset.collField] = value; });
      });
    }
    for (const input of el.querySelectorAll("[data-coll-lines]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const def = COLLECTIONS[i.closest("[data-coll-key]")?.dataset.collKey]?.fields.find(f => f.name === i.dataset.collLines);
        if (!def) return;
        const rows = i.value.split("\n").map(l => l.trim()).filter(Boolean).map(l => {
          const parts = l.split("|").map(x => x.trim());
          const row = { id: foundry.utils.randomID() };
          def.columns.forEach((c, k) => { const raw = parts[k] ?? ""; row[c] = (def.numeric ?? []).includes(c) ? Number(raw) || 0 : raw; });
          return row;
        });
        this.#collPatch(i, item => { item[i.dataset.collLines] = rows; });
      });
    }
    for (const input of el.querySelectorAll("[data-pair-field]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const field = i.closest("[data-pairs]").dataset.pairs;
        const idx = Number(i.dataset.index);
        const value = i.dataset.pairField === "qty" ? Math.max(1, Number(i.value) || 1) : i.value;
        this.#collPatch(i, item => { if (item[field]?.[idx]) item[field][idx][i.dataset.pairField] = value; });
      });
    }
    for (const input of el.querySelectorAll("[data-army-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const id = i.closest("[data-army-id]").dataset.armyId;
        const list = getList("armies");
        const a = list.find(x => x.id === id);
        if (!a) return;
        const f = i.dataset.armyField;
        if (f === "unitCount") { const u = a.units[Number(i.dataset.index)]; if (u) u.count = Math.max(0, Number(i.value) || 0); }
        else if (i.type === "checkbox") a[f] = i.checked;
        else if (i.type === "number" || i.type === "range") a[f] = Number(i.value) || 0;
        else a[f] = i.value;
        await saveList("armies", list);
      });
    }
    for (const input of el.querySelectorAll("[data-res-value]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const c = i.closest("[data-res-cell]");
        changeResource(c.dataset.defId, c.dataset.owner, { set: Number(i.value) || 0 }).catch(err => ui.notifications.error(err.message));
      });
    }
    for (const input of el.querySelectorAll("[data-res-field]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const field = i.closest("[data-rescosts]").dataset.rescosts;
        const idx = Number(i.dataset.index);
        let value = i.value;
        if (i.dataset.resField === "amount") value = value.trim() !== "" && Number.isFinite(Number(value)) ? Number(value) : value.trim();
        this.#collPatch(i, item => { if (item[field]?.[idx]) item[field][idx][i.dataset.resField] = value; });
      });
    }
    for (const input of el.querySelectorAll("[data-unit-row]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const field = i.closest("[data-unitrows]").dataset.unitrows;
        const idx = Number(i.dataset.index);
        const value = i.dataset.unitRow === "count" ? Math.max(0, Number(i.value) || 0) : i.value;
        this.#collPatch(i, item => { if (item[field]?.[idx]) item[field][idx][i.dataset.unitRow] = value; });
      });
    }
    for (const input of el.querySelectorAll("[data-coll-actor]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const field = i.dataset.collActor;
        this.#collPatch(i, item => {
          const set = new Set(item[field] ?? []);
          if (i.checked) set.add(i.value); else set.delete(i.value);
          item[field] = [...set];
        });
      });
    }

    // Monederos
    for (const input of el.querySelectorAll("[data-wallet]")) {
      input.addEventListener("change", async ev => {
        const actor = game.actors.get(ev.currentTarget.dataset.wallet);
        await actor.setFlag(MODULE_ID, "wallet", Math.max(0, round2(Number(ev.currentTarget.value) || 0)));
        this.render();
      });
    }
    for (const btn of el.querySelectorAll("[data-wallet-delta]")) {
      btn.addEventListener("click", async ev => {
        const box = ev.currentTarget.closest("[data-actor-id]");
        const actor = game.actors.get(box.dataset.actorId);
        const amount = Number(box.querySelector("[data-wallet-amount]").value) || 0;
        try { await adapter().adjustFunds(actor, amount * Number(ev.currentTarget.dataset.walletDelta)); }
        catch (err) { ui.notifications.warn(err.message); }
        this.render();
      });
    }

    // Mercado
    for (const input of el.querySelectorAll("[data-mkt]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const v = i.type === "checkbox" ? i.checked : i.type === "number" ? Number(i.value) || 0 : i.value;
        const m = getMarket();
        const kind = i.dataset.mkt;
        if (kind === "root") foundry.utils.setProperty(m, i.dataset.field, v);
        else if (kind === "good") {
          const r = m.regions.find(x => x.id === i.dataset.region);
          if (r?.goods?.[i.dataset.cat]) r.goods[i.dataset.cat][i.dataset.field] = Math.max(1, Number(v) || 1);
        } else {
          const item = m[kind]?.find(x => x.id === i.dataset.id);
          if (item) item[i.dataset.field] = v;
        }
        await saveMarket(m);
      });
    }

    // Relojes
    for (const input of el.querySelectorAll("[data-clock-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const v = i.type === "checkbox" ? i.checked : i.type === "number" ? Number(i.value) || 0 : i.value;
        await patchList("clocks", i.closest("[data-clock-id]").dataset.clockId, c => {
          foundry.utils.setProperty(c, i.dataset.clockField, v);
          if (i.dataset.clockField === "segments") c.filled = Math.min(c.filled, Math.max(1, v));
        });
      });
    }
    for (const input of el.querySelectorAll("[data-link-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        const v = i.type === "number" ? Number(i.value) || 1 : i.value;
        await patchList("clocks", i.closest("[data-clock-id]").dataset.clockId, c => {
          const l = c.links.find(x => x.id === i.closest("[data-link-id]").dataset.linkId);
          if (l) l[i.dataset.linkField] = v;
        });
      });
    }
    for (const svgEl of el.querySelectorAll(".af-clock-card .af-clock-svg")) {
      svgEl.addEventListener("click", ev => {
        const seg = Number(ev.target.closest("[data-segment]")?.dataset.segment);
        if (!seg) return;
        const card = ev.currentTarget.closest("[data-clock-id]");
        const filled = Number(card.dataset.filled);
        setClock(card.dataset.clockId, seg === filled ? seg - 1 : seg);
      });
    }

    // Redes
    for (const input of el.querySelectorAll("[data-net-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        await patchList("networks", i.closest("[data-net-id]").dataset.netId, n => { n[i.dataset.netField] = i.type === "checkbox" ? i.checked : i.value; });
      });
    }

    // Edificios
    for (const input of el.querySelectorAll("[data-holding-field]")) {
      input.addEventListener("change", async ev => {
        const i = ev.currentTarget;
        await patchList("holdings", i.closest("[data-holding-id]").dataset.holdingId, h => { h[i.dataset.holdingField] = i.value; });
      });
    }

    // Banco: saldo editable por el GM
    for (const input of el.querySelectorAll("[data-bank-balance]")) {
      input.addEventListener("change", async ev => {
        const bank = getBank();
        account(bank, ev.currentTarget.dataset.bankBalance).balance = Math.max(0, round2(Number(ev.currentTarget.value) || 0));
        await saveObject("bank", bank);
      });
    }
  }

  async #onDrop(event) {
    const data = getDragData(event);
    if (!data?.uuid) return;
    // Relaciones: soltar un PNJ
    if (this._tab === "relations" && data.type === "Actor") {
      const actor = await fromUuid(data.uuid);
      if (!actor) return;
      const rel = getRelations();
      rel[actor.id] ??= { hidden: false, notes: "", values: {} };
      await saveObject("relations", rel);
      return;
    }
    // Colecciones: soltar un objeto en un campo «item»
    const zone = event.target.closest?.("[data-coll-drop]");
    if (zone && data.type === "Item") {
      const item = await fromUuid(data.uuid);
      if (!item) return;
      const field = zone.dataset.collDrop;
      const isPairs = zone.dataset.pairsDrop !== undefined;
      await this.#collPatch(zone, entry => {
        if (isPairs) (entry[field] ??= []).push({ name: item.name, qty: 1 });
        else entry[field] = { uuid: item.uuid, name: item.name, img: item.img, data: cleanItemData(item) };
        if (!isPairs && field === "result" && (!entry.img || entry.img.startsWith("icons/svg/"))) entry.img = item.img;
      });
      return;
    }
    // Soltar un objeto del sistema en el fondo de una pestaña crea una entrada nueva con él
    if (data.type === "Item" && ["recipes", "professions", "materials"].includes(this._tab)) {
      const item = await fromUuid(data.uuid);
      if (!item) return;
      const ref = { uuid: item.uuid, name: item.name, img: item.img, data: cleanItemData(item) };
      if (this._tab === "recipes") { const { newRecipe } = await import("../features/crafting.js"); await saveList("recipes", [...getList("recipes"), { ...newRecipe(), name: item.name, img: item.img, result: ref }]); }
      else if (this._tab === "professions") { const { newNode } = await import("../features/professions.js"); await saveList("gatherNodes", [...getList("gatherNodes"), { ...newNode(), name: item.name, img: item.img, item: ref }]); }
      else { const { newMaterial } = await import("../features/projects.js"); await saveList("materials", [...getList("materials"), { ...newMaterial(), name: item.name, img: item.img }]); }
      ui.notifications.info(t("Hub.DropCreated", { name: item.name }));
    }
  }

  /* ---------------- Acciones ---------------- */

  static #tab(event, target) {
    if (this._tab !== target.dataset.tab) this._resetContent = true;
    this._tab = target.dataset.tab;
    this._search = "";
    game.user.setFlag("adventure-forge", "hubTab", this._tab).catch(() => {});
    this.render();
  }

  /* ---------------- Ejércitos ---------------- */

  static async #battleFor(territoryId) {
    const c = territoryId ? contested().find(x => x.territoryId === territoryId) : null;
    if (!c) return BattleSim.open({ territoryId: territoryId ?? "" });
    const ter = getTerritories().find(x => x.id === territoryId);
    const realms = [...new Set(c.armies.map(a => a.realmId || a.id))];
    if (c.threats?.length && realms.length <= 1) return BattleSim.open({ armiesA: c.armies.map(a => a.id), armiesB: c.threats.map(x => `threat:${x.id}`), territoryId, defender: 1 });
    const defRealm = realms.includes(ter?.realmId) ? ter.realmId : realms[1];
    BattleSim.open({
      armiesA: c.armies.filter(a => (a.realmId || a.id) !== defRealm).map(a => a.id),
      armiesB: c.armies.filter(a => (a.realmId || a.id) === defRealm).map(a => a.id),
      territoryId, defender: 1
    });
  }

  static async #armyNew() {
    await saveList("armies", [...getList("armies"), newArmy()]);
  }

  static async #armyDelete(event, target) {
    const id = target.closest("[data-army-id]").dataset.armyId;
    const a = getList("armies").find(x => x.id === id);
    if (!a || !(await confirm(t("Army.Delete"), t("Army.ConfirmDelete", { name: escapeHTML(a.name) })))) return;
    await saveList("armies", getList("armies").filter(x => x.id !== id));
  }

  static async #armyRecruit(event, target) {
    const box = target.closest("[data-army-id]");
    const unit = box.querySelector("[name=recruitUnit]")?.value;
    const count = Number(box.querySelector("[name=recruitCount]")?.value) || 0;
    if (!unit || count <= 0) return;
    await recruit(box.dataset.armyId, unit, count, { free: target.dataset.free === "1" }).catch(err => ui.notifications.error(err.message));
  }

  static async #armyMarch(event, target) {
    const box = target.closest("[data-army-id]");
    const dest = box.querySelector("[name=marchTo]")?.value;
    if (!dest) return;
    await orderMarch(box.dataset.armyId, dest, { instant: event.shiftKey }).catch(err => ui.notifications.error(err.message));
  }

  static async #armyUnitRemove(event, target) {
    const id = target.closest("[data-army-id]").dataset.armyId;
    const list = getList("armies");
    const a = list.find(x => x.id === id);
    a?.units.splice(Number(target.dataset.index), 1);
    await saveList("armies", list);
  }

  static #goTab(event, target) {
    this._tab = target.dataset.tab;
    this.render();
  }

  static async #toggleNav() {
    await game.settings.set("adventure-forge", "hubCompact", !game.settings.get("adventure-forge", "hubCompact"));
    this.render();
  }
  static #actor(target) { return game.actors.get(target.closest("[data-actor-id]").dataset.actorId); }

  static async #newForge(event, target) {
    const a = await createForgeActor(target.dataset.kind);
    a.sheet.render({ force: true });
  }

  static async #fromPreset(event, target) {
    const kind = target.dataset.kind;
    const id = this.element.querySelector(`[data-preset="${kind}"]`)?.value;
    if (!id) return;
    const a = await createFromPreset(kind, id);
    a?.sheet.render({ force: true });
  }

  static #openActor(event, target) { ForgeHub.#actor(target)?.sheet.render({ force: true }); }
  static async #placeActor(event, target) { const a = ForgeHub.#actor(target); if (a) await placeToken(a); }
  static #showActor(event, target) { const a = ForgeHub.#actor(target); if (a) showToPlayers(a); }

  static async #duplicateActor(event, target) {
    const a = ForgeHub.#actor(target);
    if (a) await a.clone({ name: `${a.name} (${t("Common.Copy")})` }, { save: true });
  }

  static async #deleteActor(event, target) {
    const a = ForgeHub.#actor(target);
    if (!a || !(await confirm(t("Common.Delete"), t("Hub.ConfirmDelete", { name: escapeHTML(a.name) })))) return;
    await deleteForgeTokens(a);
    await a.delete();
  }

  static async #newQuest() {
    const q = await upsertQuest(newQuest());
    new QuestEditor({ questId: q.id }).render({ force: true });
  }

  static #editQuest(event, target) {
    new QuestEditor({ questId: target.closest("[data-quest-id]").dataset.questId }).render({ force: true });
  }

  static #openBuilder(event, target) { new TableBuilder({ tableUuid: target.dataset.uuid || null }).render({ force: true }); }

  static async #generateLoot() {
    const el = this.element;
    const tableUuid = el.querySelector("[data-loot-table]")?.value;
    if (!tableUuid) return ui.notifications.warn(t("Errors.NoTable"));
    try {
      await generateLoot({
        tableUuid,
        count: Number(el.querySelector("[data-loot-count]")?.value) || 1,
        budget: Number(el.querySelector("[data-loot-budget]")?.value) || 0,
        destination: el.querySelector("[data-loot-dest]")?.value || "new"
      });
    } catch (err) { ui.notifications.error(err.message); }
  }

  static async #addFaction() { await saveList("factions", [...getList("factions"), newFaction()]); }

  static async #deleteFaction(event, target) {
    const id = target.closest("[data-faction-id]").dataset.factionId;
    if (await confirm(t("Common.Delete"), t("Common.ConfirmDelete"))) await saveList("factions", getList("factions").filter(f => f.id !== id));
  }

  static #factionImage(event, target) {
    const id = target.closest("[data-faction-id]").dataset.factionId;
    const list = getList("factions");
    const f = list.find(x => x.id === id);
    editImage(f.img, async path => { f.img = path; await saveList("factions", list); });
  }

  static async #removeRelation(event, target) {
    const rel = getRelations();
    delete rel[target.closest("[data-rel-id]").dataset.relId];
    await game.settings.set(MODULE_ID, "relations", rel);
  }

  static async #collAdd(event, target) {
    const key = target.closest("[data-coll-key]").dataset.collKey;
    await saveList(key, [...getList(key), COLLECTIONS[key].create()]);
  }

  static async #collRemove(event, target) {
    const key = target.closest("[data-coll-key]").dataset.collKey;
    const id = target.closest("[data-coll-id]").dataset.collId;
    if (await confirm(t("Common.Delete"), t("Common.ConfirmDelete"))) await saveList(key, getList(key).filter(x => x.id !== id));
  }

  static async #collDuplicate(event, target) {
    const key = target.closest("[data-coll-key]").dataset.collKey;
    const id = target.closest("[data-coll-id]").dataset.collId;
    const list = getList(key);
    const i = list.findIndex(x => x.id === id);
    if (i < 0) return;
    const copy = foundry.utils.deepClone(list[i]);
    copy.id = foundry.utils.randomID();
    for (const f of ["name", "title", "text"]) if (typeof copy[f] === "string" && copy[f]) { copy[f] = `${copy[f]} (${t("Common.Copy")})`; break; }
    list.splice(i + 1, 0, copy);
    await saveList(key, list);
  }

  static #collImage(event, target) {
    const key = target.closest("[data-coll-key]").dataset.collKey;
    const id = target.closest("[data-coll-id]").dataset.collId;
    const item = getList(key).find(x => x.id === id);
    editImage(item?.img, path => patchList(key, id, x => { x.img = path; }));
  }

  static async #collClearItem(event, target) {
    const field = target.dataset.field;
    await this.#collPatch(target, x => { x[field] = null; });
  }

  static async #pairAdd(event, target) {
    const field = target.dataset.field;
    await this.#collPatch(target, x => { (x[field] ??= []).push({ name: "", qty: 1 }); });
  }

  static async #resPack() {
    const id = this.element.querySelector("[data-res-pack]")?.value;
    const n = await addResourcePack(id);
    ui.notifications.info(n ? t("Resource.PackAdded", { n }) : t("Resource.PackNothing"));
  }

  static async #resRevert(event, target) {
    await revertLogEntry(Number(target.dataset.index)).catch(err => ui.notifications.error(err.message));
  }

  /** Botones −/+ de un valor (con Mayús: ×10). */
  static async #resStep(event, target) {
    const c = target.closest("[data-res-cell]");
    const def = defById(c.dataset.defId);
    const step = (10 ** -(Math.max(0, Number(def?.decimals) || 0))) * (event.shiftKey ? 10 : 1);
    await changeResource(c.dataset.defId, c.dataset.owner, { delta: Number(target.dataset.dir) * step }).catch(err => ui.notifications.error(err.message));
  }

  static async #resAdd(event, target) {
    const field = target.dataset.field;
    await this.#collPatch(target, x => { (x[field] ??= []).push(newEntry()); });
  }

  static async #unitRowAdd(event, target) {
    const field = target.dataset.field;
    const first = getList("unitTypes")[0];
    if (!first) return ui.notifications.warn(t("Battle.NoTypes"));
    await this.#collPatch(target, x => { (x[field] ??= []).push({ id: randomId(), unitTypeId: first.id, count: 10 }); });
  }

  static async #unitRowRemove(event, target) {
    const field = target.closest("[data-unitrows]").dataset.unitrows;
    const idx = Number(target.dataset.index);
    await this.#collPatch(target, x => { x[field]?.splice(idx, 1); });
  }

  static async #resRemove(event, target) {
    const field = target.closest("[data-rescosts]").dataset.rescosts;
    const idx = Number(target.dataset.index);
    await this.#collPatch(target, x => { x[field]?.splice(idx, 1); });
  }

  static async #pairRemove(event, target) {
    const field = target.closest("[data-pairs]").dataset.pairs;
    const idx = Number(target.dataset.index);
    await this.#collPatch(target, x => { x[field]?.splice(idx, 1); });
  }

  static async #award(event, target) {
    const id = target.closest("[data-coll-id]").dataset.collId;
    await toggleAchievement(id, target.dataset.actorId);
  }

  static async #travel() {
    const el = this.element.querySelector("[data-travel-form]");
    const v = sel => el.querySelector(sel);
    await travel({
      distance: Number(v("[name=distance]").value) || 0,
      perDay: Number(v("[name=perDay]").value) || 30,
      pace: v("[name=pace]").value,
      terrainId: v("[name=terrain]").value,
      actorIds: [...el.querySelectorAll("[name=actor]:checked")].map(i => i.value),
      ration: v("[name=ration]").value.trim(),
      rationsPerDay: Number(v("[name=rationsPerDay]").value) || 1,
      advanceTime: v("[name=advanceTime]").checked
    });
  }

  static async #grantLoan() {
    const el = this.element.querySelector("[data-loan-form]");
    const actor = game.actors.get(el.querySelector("[name=actor]").value);
    if (!actor) return;
    await grantLoan(actor, Number(el.querySelector("[name=amount]").value) || 0, Number(el.querySelector("[name=rate]").value) || 0, Number(el.querySelector("[name=days]").value) || 0);
  }

  static async #forgiveLoan(event, target) {
    const bank = getBank();
    const acc = account(bank, target.closest("[data-actor-id]").dataset.actorId);
    acc.loans = acc.loans.filter(l => l.id !== target.dataset.loanId);
    await saveObject("bank", bank);
  }

  static async #migrate() {
    await game.settings.set(MODULE_ID, "schemaVersion", "1.0.0");
    await migrate();
  }

  /* ---------------- Simulación ---------------- */

  static async #resolveTime() { await promptResolve(); }

  static async #guildMember(event, target) {
    const id = target.closest("[data-guild]").dataset.guild;
    const sel = target.closest("[data-guild]").querySelector("[data-guild-actor]");
    const name = target.closest("[data-guild]").querySelector("[data-guild-name]")?.value?.trim();
    try {
      if (sel?.value) await addMember(id, { actorId: sel.value });
      else { const { generate } = await import("../features/generators.js"); await addMember(id, { name: name || (await generate("npc")).title }); }
    } catch (err) { ui.notifications.warn(err.message); }
  }

  static async #genRoll(event, target) {
    const g = this._gen;
    if (target.dataset.kind) g.kind = target.dataset.kind;
    const res = await generate(g.kind, { terrain: g.terrain || undefined, season: Number(g.season) || 0, wealth: g.wealth || undefined, place: g.place || undefined, size: g.dsize || undefined, theme: g.dtheme || undefined, levels: Number(g.dlevels) || 1, wall: g.dwall || undefined });
    g.result = res;
    g.history = [res, ...g.history].slice(0, 8);
    this.render();
  }
  /** Activa el modo de marcar zona: se arrastra sobre el plano. */
  static #dgMark() {
    this._dgMarking = !this._dgMarking;
    this.element.querySelector(".af-gen-visual")?.classList.toggle("af-dg-marking", this._dgMarking);
    if (this._dgMarking) ui.notifications.info(t("Dungeon.Reroll.MarkHint"));
  }
  /** Rehace la sala elegida o la zona marcada de la mazmorra del generador. */
  static async #dgReroll(event, target) {
    const res = this._gen?.result, d = res?.data;
    if (!d || res.kind !== "dungeon") return;
    const levels = allLevelsOf(d);
    let level, rect;
    if (target.dataset.mode === "room") {
      const [lv, n] = String(this.element.querySelector("[name=dgRoom]")?.value ?? "").split(":").map(Number);
      const r = levels.find(l => l.level === lv)?.rooms.find(x => x.n === n);
      if (!r) return;
      level = lv; rect = { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 };
    } else {
      if (!this._dgRect) return ui.notifications.warn(t("Dungeon.Reroll.MarkFirst"));
      ({ level, ...rect } = this._dgRect);
    }
    const i = levels.findIndex(l => l.level === level);
    if (i < 0) return;
    const nl = rerollArea(levels[i], rect);
    if (i === 0) { nl.levels = d.levels; nl.levelCount = d.levelCount; res.data = nl; } else d.levels[i - 1] = nl;
    Object.assign(res, dungeonParts(res.data));
    const last = nl.rerolled.at(-1);
    ui.notifications.info(t("Dungeon.Reroll.Done", { removed: last.removed.join(", ") || "—", added: last.added.join(", ") || "—" }));
    this._dgRect = null; this._dgMarking = false;
    this.render();
  }
  static async #genCreate() {
    const r = this._gen?.result;
    if (!r) return;
    const doc = await createFromResult(r);
    if (doc) ui.notifications.info(t("Wizard.Created", { name: r.title }));
    doc?.sheet?.render?.(true);
  }
  static async #genListSave() {
    const ta = this.element.querySelector("[data-gen-list]");
    await saveListOverride(this._gen.listKey, ta?.value ?? "");
    ui.notifications.info(t("Gen.ListSaved"));
    this.render();
  }

  static async #mktAdd(event, target) {
    const kind = target.dataset.kind;
    const m = getMarket();
    m[kind].push(kind === "regions" ? newRegion() : kind === "categories" ? newCategory() : newRoute());
    await saveMarket(m);
  }

  static async #mktRemove(event, target) {
    const kind = target.dataset.kind;
    const id = target.closest("[data-id]").dataset.id;
    if (!(await confirm(t("Common.Delete"), t("Common.ConfirmDelete")))) return;
    const m = getMarket();
    m[kind] = m[kind].filter(x => x.id !== id);
    if (kind === "categories") for (const r of m.regions) { delete r.goods?.[id]; delete r.history?.[id]; }
    await saveMarket(m);
  }

  static async #clockAdd() { await saveList("clocks", [...getList("clocks"), newClock()]); }

  static async #clockRemove(event, target) {
    const id = target.closest("[data-clock-id]").dataset.clockId;
    if (await confirm(t("Common.Delete"), t("Common.ConfirmDelete"))) await saveList("clocks", getList("clocks").filter(c => c.id !== id));
  }

  static async #clockStep(event, target) {
    await advanceClock(target.closest("[data-clock-id]").dataset.clockId, Number(target.dataset.delta) || 1);
  }

  static async #linkAdd(event, target) {
    await patchList("clocks", target.closest("[data-clock-id]").dataset.clockId, c => { (c.links ??= []).push(newLink()); });
  }

  static async #linkRemove(event, target) {
    const lid = target.closest("[data-link-id]").dataset.linkId;
    await patchList("clocks", target.closest("[data-clock-id]").dataset.clockId, c => { c.links = c.links.filter(l => l.id !== lid); });
  }

  static async #netNew(event, target) {
    const net = newNetwork(target.dataset.type);
    await saveList("networks", [...getList("networks"), net]);
    new NetworkEditor({ networkId: net.id }).render({ force: true });
  }

  static #netOpen(event, target) {
    new NetworkEditor({ networkId: target.closest("[data-net-id]").dataset.netId }).render({ force: true });
  }

  static async #netRemove(event, target) {
    const id = target.closest("[data-net-id]").dataset.netId;
    if (await confirm(t("Common.Delete"), t("Common.ConfirmDelete"))) await saveList("networks", getList("networks").filter(n => n.id !== id));
  }

  static async #build() {
    const f = this.element.querySelector("[data-build-form]");
    const v = n => f.querySelector(`[name=${n}]`)?.value ?? "";
    if (!v("blueprint")) return;
    const payer = v("payer") ? game.actors.get(v("payer")) : null;
    await clientBuild({ blueprintId: v("blueprint"), payerUuid: payer?.uuid ?? null, ownerId: v("owner"), name: v("name"), regionId: v("region"), stockpile: v("stockpile") });
  }

  static async #finishNow(event, target) {
    await patchList("holdings", target.closest("[data-holding-id]").dataset.holdingId, h => { h.remaining = 0; });
    const { buildingsTick } = await import("../features/buildings.js");
    await buildingsTick(0.0001);
  }

  static async #upgradeHolding(event, target) {
    await clientUpgrade(target.closest("[data-holding-id]").dataset.holdingId, null);
  }

  static async #toggleHolding(event, target) {
    await patchList("holdings", target.closest("[data-holding-id]").dataset.holdingId, h => { h.status = h.status === "active" ? "inactive" : "active"; });
  }

  static async #demolish(event, target) {
    const id = target.closest("[data-holding-id]").dataset.holdingId;
    if (await confirm(t("Common.Delete"), t("Building.ConfirmDemolish"))) await saveList("holdings", getList("holdings").filter(h => h.id !== id));
  }

  static #openSettings() {
    const SC = foundry.applications.settings?.SettingsConfig;
    if (SC) new SC().render({ force: true });
  }

  static async #openConfig() {
    const { ForgeConfig } = await import("./config.js");
    new ForgeConfig().render({ force: true });
  }
}

