/**
 * Definiciones de colecciones editables desde el panel del GM.
 * Cada campo indica su tipo; el editor genérico (hub) las pinta y guarda sin código adicional.
 * Tipos: text, textarea, number, checkbox, select, image, check, item, pairs, actors,
 *        rescosts (lista de recursos personalizados con cantidad; «formula: true» admite tiradas)
 */
import { t } from "../core/utils.js";
import { newAchievement } from "../features/social.js";
import { newRumor } from "../features/rumors.js";
import { newRecipe, newActivity } from "../features/crafting.js";
import { newTerrain } from "../features/travel.js";
import { forgeActors } from "../features/forge.js";
import { randomId } from "../core/utils.js";
import { getList } from "../core/store.js";
import { newBlueprint } from "../features/buildings.js";
import { getMarket } from "../features/economy-sim.js";
import { newResource, SCOPES } from "../features/resources.js";
import { newTrait, newRealm } from "../features/realms.js";
import { newUnitType, UNIT_CATEGORIES } from "../features/armies.js";

export const COLLECTIONS = {
  resourceDefs: {
    feature: "resources",
    icon: "fa-cubes",
    create: newResource,
    title: r => `${r.name} · ${t(`Resource.Scope.${r.scope}`)}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "scope", type: "select", label: "Resource.ScopeLabel", hint: "Resource.ScopeHint", options: () => Object.fromEntries(SCOPES.map(s => [s, t(`Resource.Scope.${s}`)])) },
      { name: "unit", type: "text", label: "Resource.Unit" },
      { name: "color", type: "text", label: "Common.Color", hint: "Resource.ColorHint" },
      { name: "initial", type: "number", label: "Resource.Initial", step: 0.01 },
      { name: "min", type: "text", label: "Resource.Min", hint: "Resource.LimitHint" },
      { name: "max", type: "text", label: "Resource.Max", hint: "Resource.LimitHint" },
      { name: "decimals", type: "number", label: "Resource.Decimals" },
      { name: "regenAmount", type: "text", label: "Resource.RegenAmount", hint: "Resource.RegenHint" },
      { name: "regenEvery", type: "number", label: "Resource.RegenEvery" },
      { name: "visible", type: "checkbox", label: "Resource.Visible" },
      { name: "playerEditable", type: "checkbox", label: "Resource.PlayerEditable", hint: "Resource.PlayerEditableHint" },
      { name: "pinned", type: "checkbox", label: "Resource.Pinned", hint: "Resource.PinnedHint" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  rumors: {
    feature: "rumors",
    icon: "fa-ear-listen",
    create: newRumor,
    title: r => r.text?.slice(0, 60) || t("Rumor.New"),
    fields: [
      { name: "text", type: "textarea", label: "Rumor.Text", wide: true },
      { name: "truth", type: "select", label: "Rumor.Truth", options: () => ({ true: t("Rumor.TruthTrue"), partial: t("Rumor.TruthPartial"), false: t("Rumor.TruthFalse") }) },
      { name: "source", type: "select", label: "Rumor.Source", options: () => ({ "": "—", ...Object.fromEntries(forgeActors("shop").map(a => [a.id, a.name])) }) },
      { name: "price", type: "number", label: "Common.Price" },
      { name: "check", type: "check", label: "Checks.Check", purpose: "rumor" },
      { name: "dc", type: "number", label: "Common.DC" },
      { name: "location", type: "text", label: "Quest.Location" },
      { name: "public", type: "checkbox", label: "Rumor.Public" },
      { name: "revealedTo", type: "actors", label: "Rumor.RevealedTo", wide: true }
    ]
  },
  recipes: {
    feature: "crafting",
    icon: "fa-hammer",
    create: newRecipe,
    title: r => r.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "result", type: "item", label: "Craft.Result" },
      { name: "resultQty", type: "number", label: "Common.Quantity" },
      { name: "ingredients", type: "pairs", label: "Craft.Ingredients", wide: true },
      { name: "resourceCosts", type: "rescosts", label: "Craft.ResourceCosts", hint: "Resource.CostHint", wide: true, feature: "resources" },
      { name: "resourceGains", type: "rescosts", label: "Craft.ResourceGains", hint: "Resource.GainHint", wide: true, formula: true, feature: "resources" },
      { name: "tools", type: "text", label: "Craft.Tools", hint: "Craft.ToolsHint" },
      { name: "check", type: "check", label: "Checks.Check", purpose: "craft" },
      { name: "dc", type: "number", label: "Common.DC" },
      { name: "hours", type: "number", label: "Craft.Hours" },
      { name: "consumeOnFail", type: "checkbox", label: "Craft.ConsumeOnFail" },
      { name: "hidden", type: "checkbox", label: "Common.HiddenFromPlayers" },
      { name: "known", type: "actors", label: "Craft.Known", hint: "Craft.KnownHint", wide: true },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  downtime: {
    feature: "downtime",
    icon: "fa-mug-hot",
    create: newActivity,
    title: a => a.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "enabled", type: "checkbox", label: "Common.Enabled" },
      { name: "days", type: "number", label: "Downtime.Days" },
      { name: "check", type: "check", label: "Checks.Check", purpose: "downtime" },
      { name: "dc", type: "number", label: "Common.DC" },
      { name: "successMoney", type: "text", label: "Downtime.SuccessMoney", hint: "Downtime.MoneyHint" },
      { name: "failureMoney", type: "text", label: "Downtime.FailureMoney" },
      { name: "resourceCosts", type: "rescosts", label: "Downtime.ResourceCosts", hint: "Resource.CostHint", wide: true, feature: "resources" },
      { name: "resourceGains", type: "rescosts", label: "Downtime.ResourceGains", hint: "Resource.GainHint", wide: true, formula: true, feature: "resources" },
      { name: "successText", type: "text", label: "Downtime.SuccessText", wide: true },
      { name: "failureText", type: "text", label: "Downtime.FailureText", wide: true },
      { name: "table", type: "select", label: "Common.Table", options: tableOptions },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  achievements: {
    feature: "achievements",
    icon: "fa-trophy",
    create: newAchievement,
    title: a => a.name,
    award: true,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "hidden", type: "checkbox", label: "Achievement.Secret" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  terrains: {
    feature: "travel",
    icon: "fa-mountain-sun",
    create: newTerrain,
    title: x => x.name,
    fields: [
      { name: "name", type: "text", label: "Common.Name" },
      { name: "speed", type: "number", label: "Travel.Speed", step: 0.05 },
      { name: "chance", type: "number", label: "Travel.Chance" },
      { name: "table", type: "select", label: "Travel.EncounterTable", options: tableOptions },
      { name: "color", type: "text", label: "Common.Color", hint: "Resource.ColorHint", feature: "realms" },
      { name: "icon", type: "text", label: "Realm.Icon", hint: "Realm.IconHint", feature: "realms" },
      { name: "moveCost", type: "number", label: "Realm.MoveCost", hint: "Realm.MoveCostHint", step: 0.25, feature: "realms" },
      { name: "defense", type: "number", label: "Realm.Defense", hint: "Realm.DefenseHint", feature: "realms" },
      { name: "slots", type: "number", label: "Realm.Slots", hint: "Realm.SlotsHint", feature: "realms" },
      { name: "battleMods", type: "text", label: "Realm.BattleMods", hint: "Realm.BattleModsHint", wide: true, feature: "realms" },
      { name: "yields", type: "rescosts", label: "Realm.Yields", hint: "Realm.YieldsHint", wide: true, formula: true, feature: "resources" }
    ]
  },
  territoryTraits: {
    feature: "realms",
    icon: "fa-star",
    create: newTrait,
    title: x => x.name,
    fields: [
      { name: "name", type: "text", label: "Common.Name" },
      { name: "icon", type: "text", label: "Realm.Icon", hint: "Realm.IconHint" },
      { name: "color", type: "text", label: "Common.Color" },
      { name: "defense", type: "number", label: "Realm.Defense" },
      { name: "slots", type: "number", label: "Realm.Slots" },
      { name: "stability", type: "number", label: "Realm.StabilityDrift", hint: "Realm.StabilityDriftHint" },
      { name: "growth", type: "number", label: "Realm.Growth", hint: "Realm.GrowthHint", step: 0.1 },
      { name: "battleMods", type: "text", label: "Realm.BattleMods", hint: "Realm.BattleModsHint", wide: true },
      { name: "yields", type: "rescosts", label: "Realm.Yields", hint: "Realm.YieldsHint", wide: true, formula: true, feature: "resources" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  realms: {
    feature: "realms",
    icon: "fa-chess-rook",
    create: newRealm,
    title: x => x.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "color", type: "text", label: "Common.Color" },
      { name: "factionId", type: "select", label: "Realm.Faction", hint: "Realm.FactionHint", options: () => ({ "": "—", ...Object.fromEntries(getList("factions").map(f => [f.id, f.name])) }) },
      { name: "rulerId", type: "select", label: "Realm.Ruler", options: () => ({ "": "—", ...Object.fromEntries(game.actors.filter(a => !a.getFlag("adventure-forge", "kind")).map(a => [a.id, a.name])) }) },
      { name: "capitalId", type: "select", label: "Realm.Capital", options: () => ({ "": "—", ...Object.fromEntries(getList("territories").map(x => [x.id, x.name])) }) },
      { name: "visible", type: "checkbox", label: "Realm.Visible" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  unitTypes: {
    feature: "armies",
    icon: "fa-person-military-rifle",
    create: newUnitType,
    title: x => `${x.name} · ${t(`Army.Cat.${x.category}`)}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "category", type: "select", label: "Army.Category", options: () => Object.fromEntries(UNIT_CATEGORIES.map(c => [c, t(`Army.Cat.${c}`)])) },
      { name: "attack", type: "number", label: "Army.Attack", step: 0.5 },
      { name: "defense", type: "number", label: "Army.Defense", step: 0.5 },
      { name: "health", type: "number", label: "Army.Health", hint: "Army.HealthHint", step: 0.5 },
      { name: "speed", type: "number", label: "Army.Speed", hint: "Army.SpeedHint", step: 0.25 },
      { name: "bonusVs", type: "text", label: "Army.BonusVs", hint: "Army.BonusVsHint", wide: true },
      { name: "cost", type: "rescosts", label: "Army.Cost", hint: "Army.CostHint", wide: true, feature: "resources" },
      { name: "upkeep", type: "rescosts", label: "Army.Upkeep", hint: "Army.UpkeepHint", wide: true, feature: "resources" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  blueprints: {
    feature: "buildings",
    icon: "fa-building",
    create: newBlueprint,
    title: b => b.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "cost", type: "number", label: "Building.Cost", step: 0.01 },
      { name: "days", type: "number", label: "Building.Days" },
      { name: "resources", type: "pairs", label: "Building.Resources", hint: "Building.ResourcesHint", wide: true },
      { name: "resourceCosts", type: "rescosts", label: "Building.ResourceCosts", hint: "Building.ResourceCostsHint", wide: true, feature: "resources" },
      { name: "resourceUpkeep", type: "rescosts", label: "Building.ResourceUpkeep", hint: "Building.ResourceUpkeepHint", wide: true, feature: "resources" },
      { name: "resourceProduce", type: "rescosts", label: "Building.ResourceProduce", hint: "Building.ResourceProduceHint", wide: true, formula: true, feature: "resources" },
      { name: "upkeep", type: "number", label: "Building.Upkeep", step: 0.01 },
      { name: "income", type: "number", label: "Building.IncomeField", step: 0.01 },
      { name: "maxLevel", type: "number", label: "Building.MaxLevelField" },
      { name: "produceItem", type: "item", label: "Building.Produce" },
      { name: "produceQty", type: "text", label: "Building.ProduceQty", hint: "Building.PerPeriod" },
      { name: "reputationFaction", type: "select", label: "Building.RepFaction", options: () => ({ "": "—", ...Object.fromEntries(getList("factions").map(f => [f.id, f.name])) }) },
      { name: "reputationAmount", type: "number", label: "Building.RepAmount" },
      { name: "clockId", type: "select", label: "Building.Clock", options: () => ({ "": "—", ...Object.fromEntries(getList("clocks").map(c => [c.id, c.name])) }) },
      { name: "clockAmount", type: "number", label: "Building.ClockAmount" },
      { name: "marketCategory", type: "select", label: "Building.MarketCategory", options: () => ({ "": "—", ...Object.fromEntries(getMarket().categories.map(c => [c.id, c.name])) }) },
      { name: "marketSupply", type: "number", label: "Building.MarketSupply" },
      { name: "playerBuildable", type: "checkbox", label: "Building.PlayerBuildable" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  economyEvents: {
    feature: "economy",
    icon: "fa-chart-line",
    create: () => ({ id: randomId(), name: t("Economy.NewName"), active: false, multiplier: 1.25, itemTypes: "", nameContains: "", shopTags: "", description: "" }),
    title: e => e.name,
    fields: [
      { name: "name", type: "text", label: "Common.Name" },
      { name: "active", type: "checkbox", label: "Economy.Active" },
      { name: "multiplier", type: "number", label: "Economy.Multiplier", step: 0.05 },
      { name: "itemTypes", type: "text", label: "Economy.ItemTypes", hint: "Economy.ListHint" },
      { name: "nameContains", type: "text", label: "Economy.NameContains" },
      { name: "shopTags", type: "text", label: "Economy.ShopTags", hint: "Economy.ListHint" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  customFields: {
    feature: null,
    icon: "fa-sliders",
    create: () => ({ id: randomId(), key: `campo${Math.floor(Math.random() * 1000)}`, label: t("Custom.NewName"), type: "text", target: "quest", options: "", playerVisible: true }),
    title: c => `${c.label} (${c.target})`,
    fields: [
      { name: "label", type: "text", label: "Common.Name" },
      { name: "key", type: "text", label: "Custom.Key", hint: "Custom.KeyHint" },
      { name: "type", type: "select", label: "Common.Type", options: () => ({ text: t("Custom.Types.text"), number: t("Custom.Types.number"), checkbox: t("Custom.Types.checkbox"), select: t("Custom.Types.select") }) },
      { name: "target", type: "select", label: "Custom.Target", options: () => ({ quest: t("Log.Quests"), shop: t("Hub.Tab.shops"), container: t("Hub.Tab.containers") }) },
      { name: "options", type: "text", label: "Custom.Options", hint: "Economy.ListHint" },
      { name: "playerVisible", type: "checkbox", label: "Custom.PlayerVisible" }
    ]
  }
};

function tableOptions() {
  return { "": "—", ...Object.fromEntries(game.tables.map(tb => [tb.uuid, tb.name])) };
}

/** Campos personalizados para un destino (quest | shop | container). */
export function customFieldsFor(target) {
  const list = game.settings.get("adventure-forge", "customFields") ?? [];
  return list.filter(c => c.target === target && c.key).map(c => ({
    ...c,
    choices: String(c.options ?? "").split(",").map(s => s.trim()).filter(Boolean)
  }));
}

/** Prepara los campos personalizados con sus valores para una plantilla. */
export function customContext(target, values = {}, { forPlayer = false } = {}) {
  return customFieldsFor(target).filter(c => !forPlayer || c.playerVisible).map(c => ({
    ...c,
    value: values?.[c.key] ?? (c.type === "checkbox" ? false : ""),
    isText: c.type === "text", isNumber: c.type === "number", isCheckbox: c.type === "checkbox", isSelect: c.type === "select"
  }));
}
