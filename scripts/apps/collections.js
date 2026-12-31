/**
 * Definiciones de colecciones editables desde el panel del GM.
 * Cada campo indica su tipo; el editor genérico (hub) las pinta y guarda sin código adicional.
 * Tipos: text, textarea, number, checkbox, select, image, check, item, pairs, actors,
 *        rescosts (lista de recursos personalizados con cantidad; «formula: true» admite tiradas)
 */
import { terName } from "../features/realms.js";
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
import { newTrait, newRealm, TERRAIN_PATTERNS } from "../features/realms.js";
import { newThreat, THREAT_KINDS } from "../features/threats.js";
import { BUILDING_CATEGORIES } from "../features/cities.js";
import { newUnitType, UNIT_CATEGORIES } from "../features/armies.js";
import { newProfession, newNode } from "../features/professions.js";
import { newHarvestTable } from "../features/harvest.js";
import { newMaterial, MATERIAL_CATEGORIES } from "../features/projects.js";
import { newUpgrade } from "../features/upgrades.js";
import { UPGRADE_CATEGORIES, MATERIAL_TAGS } from "../data/crafts.js";
import { newRoom } from "../features/buildings.js";
import { newEssenceSource, ESSENCES } from "../features/essences.js";
import { newHireling, newGrudge, newFallen, HIRELING_ROLES, HIRELING_STATUS, GRUDGE_STATUS } from "../features/ledger.js";
const keyed = (keys, prefix) => () => Object.fromEntries(keys.map(k => [k, t(`${prefix}.${k}`)]));
const essenceOptions = () => Object.fromEntries(ESSENCES.map(k => [k, t(`Essence.Name.${k}`)]));

const tagOptions = () => ({ "": "—", ...Object.fromEntries(MATERIAL_TAGS.map(k => [k, t(`Tag.${k}`)])) });
const PERKS = ["", "workshop:smithing", "workshop:alchemy", "workshop:cooking", "workshop:leatherworking", "workshop:carpentry", "workshop:jewelcrafting", "workshop:tailoring", "venue:fine", "travel:speed", "library", "healing", "training", "storage", "market", "docks", "chapel"];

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
      { name: "mode", type: "select", label: "Project.Mode", hint: "Project.ModeHint", options: () => ({ simple: t("Project.ModeSimple"), project: t("Project.ModeProject") }) },
      { name: "professionId", type: "select", label: "Prof.Profession", feature: "professions", options: () => ({ "": "—", ...Object.fromEntries(getList("professions").map(x => [x.id, x.name])) }) },
      { name: "minLevel", type: "number", label: "Prof.MinLevel", feature: "professions" },
      { name: "progressTarget", type: "number", label: "Project.Target", hint: "Project.TargetHint" },
      { name: "maxSetbacks", type: "number", label: "Project.MaxSetbacks" },
      { name: "materialUnits", type: "number", label: "Project.MaterialUnits", hint: "Project.MaterialUnitsHint" },
      { name: "needsSchematic", type: "checkbox", label: "Schematic.Needs", hint: "Schematic.NeedsHint" },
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
  hirelings: {
    feature: "ledger",
    icon: "fa-person-walking-luggage",
    create: () => newHireling(),
    title: h => h.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "role", type: "select", label: "Ledger.Role", options: keyed(HIRELING_ROLES, "Ledger.HRole") },
      { name: "wage", type: "number", label: "Ledger.Wage", hint: "Ledger.WageHint", step: 0.1 },
      { name: "loyalty", type: "number", label: "Ledger.Loyalty", hint: "Ledger.LoyaltyHint" },
      { name: "status", type: "select", label: "Ledger.Status", options: keyed(HIRELING_STATUS, "Ledger.HStatus") },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
    ]
  },
  grudges: {
    feature: "ledger",
    icon: "fa-hand-fist",
    create: () => newGrudge(),
    title: g => g.name,
    fields: [
      { name: "name", type: "text", label: "Ledger.Who" },
      { name: "holder", type: "text", label: "Ledger.Holder", hint: "Ledger.HolderHint" },
      { name: "offense", type: "text", label: "Ledger.Offense", wide: true },
      { name: "status", type: "select", label: "Ledger.Status", options: keyed(GRUDGE_STATUS, "Ledger.GStatus") },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
    ]
  },
  fallen: {
    feature: "ledger",
    icon: "fa-skull",
    create: () => newFallen(),
    title: f => f.name,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "player", type: "text", label: "Ledger.Player" },
      { name: "death", type: "text", label: "Ledger.Death", wide: true },
      { name: "place", type: "text", label: "Ledger.Place" },
      { name: "date", type: "text", label: "Ledger.Date" },
      { name: "epitaph", type: "textarea", label: "Ledger.Epitaph", wide: true }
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
      { name: "pattern", type: "select", label: "Realm.Pattern", hint: "Realm.PatternHint", feature: "realms", options: () => ({ "": t("Realm.PatternAuto"), ...Object.fromEntries(TERRAIN_PATTERNS.map(k => [k, t(`Realm.PatternName.${k}`)])) }) },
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
      { name: "capitalId", type: "select", label: "Realm.Capital", options: () => ({ "": "—", ...Object.fromEntries(getList("territories").map(x => [x.id, terName(x)])) }) },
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
      { name: "category", type: "select", label: "City.Category", feature: "realms", options: () => Object.fromEntries(Object.keys(BUILDING_CATEGORIES).map(k => [k, t(`City.Cat.${k}`)])) },
      { name: "effDefense", type: "number", label: "City.EffDefense", hint: "City.EffHint", feature: "realms" },
      { name: "effStability", type: "number", label: "City.EffStability", hint: "City.EffHint", feature: "realms" },
      { name: "effGrowth", type: "number", label: "City.EffGrowth", hint: "City.EffHint", step: 0.1, feature: "realms" },
      { name: "effInfluence", type: "number", label: "City.EffInfluence", hint: "City.EffHint", feature: "realms" },
      { name: "effSlots", type: "number", label: "City.EffSlots", hint: "City.EffSlotsHint", feature: "realms" },
      { name: "minDevelopment", type: "number", label: "City.MinDevelopment", feature: "realms" },
      { name: "requires", type: "select", label: "City.Requires", hint: "City.RequiresHint", feature: "realms", options: () => ({ "": "—", ...Object.fromEntries(getList("blueprints").map(b => [b.id, b.name])) }) },
      { name: "upgradeTo", type: "select", label: "City.UpgradeTo", hint: "City.UpgradeToHint", feature: "realms", options: () => ({ "": "—", ...Object.fromEntries(getList("blueprints").map(b => [b.id, b.name])) }) },
      { name: "adjacency", type: "text", label: "City.Adjacency", hint: "City.AdjacencyHint", wide: true, feature: "realms" },
      { name: "terrainIds", type: "multi", label: "City.Terrains", hint: "City.TerrainsHint", wide: true, feature: "realms", options: () => Object.fromEntries(getList("terrains").map(x => [x.id, x.name])) },
      { name: "unlockUnits", type: "multi", label: "City.UnlockUnits", hint: "City.UnlockUnitsHint", wide: true, feature: "armies", options: () => Object.fromEntries(getList("unitTypes").map(x => [x.id, x.name])) },
      { name: "staff", type: "number", label: "Building.StaffNeed", hint: "Building.StaffNeedHint" },
      { name: "wage", type: "number", step: "0.1", label: "Building.Wage", hint: "Building.WageHint" },
      { name: "roomPoints", type: "number", label: "Room.PointsField", hint: "Room.PointsHint" },
      { name: "plotAcres", type: "number", label: "Estate.PlotAcres", hint: "Estate.PlotAcresHint" },
      { name: "district", type: "select", label: "Estate.District", options: () => ({ "": "—", ...Object.fromEntries(["slum", "labour", "middle", "merchant", "noble"].map(k => [k, t(`Estate.DistrictName.${k}`)])) }) },
      { name: "estateAcres", type: "number", label: "Estate.Acres", hint: "Estate.AcresHint" },
      { name: "estateCrop", type: "select", label: "Estate.Crop", options: () => Object.fromEntries(["grain", "legume", "root", "vine", "orchard", "pasture"].map(k => [k, t(`Estate.CropName.${k}`)])) },
      { name: "partyBenefit", type: "textarea", label: "City.PartyBenefit", hint: "City.PartyBenefitHint", wide: true, feature: "realms" },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  threats: {
    feature: "realms",
    icon: "fa-skull",
    create: newThreat,
    title: x => `${x.name} · ${t(`Threat.Kind.${x.kind}`)} · ${t("Threat.Level")} ${x.level}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "kind", type: "select", label: "Threat.KindLabel", options: () => Object.fromEntries(Object.keys(THREAT_KINDS).map(k => [k, t(`Threat.Kind.${k}`)])) },
      { name: "territoryId", type: "select", label: "Realm.Territory", options: () => ({ "": "—", ...Object.fromEntries(getList("territories").map(x => [x.id, terName(x)])) }) },
      { name: "color", type: "text", label: "Common.Color" },
      { name: "level", type: "number", label: "Threat.Level" },
      { name: "maxLevel", type: "number", label: "Threat.MaxLevel" },
      { name: "progress", type: "number", label: "Threat.Progress", hint: "Threat.ProgressHint" },
      { name: "growth", type: "number", label: "Threat.Growth", hint: "Threat.GrowthHint" },
      { name: "stability", type: "number", label: "Threat.Stability", hint: "Threat.PerLevelHint" },
      { name: "yieldPct", type: "number", label: "Threat.YieldPct", hint: "Threat.PerLevelHint" },
      { name: "spread", type: "checkbox", label: "Threat.SpreadLabel", hint: "Threat.SpreadHint" },
      { name: "visible", type: "checkbox", label: "Realm.Visible" },
      { name: "units", type: "units", label: "Threat.Units", hint: "Threat.UnitsHint", wide: true, feature: "armies" },
      { name: "reward", type: "rescosts", label: "Threat.Reward", hint: "Threat.RewardHint", wide: true, feature: "resources" },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
    ]
  },
  professions: {
    feature: "professions",
    icon: "fa-screwdriver-wrench",
    create: newProfession,
    title: p => `${p.name} · ${t(`Prof.Kind.${p.kind}`)}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "kind", type: "select", label: "Prof.KindLabel", options: () => ({ gathering: t("Prof.Kind.gathering"), production: t("Prof.Kind.production") }) },
      { name: "check", type: "check", label: "Checks.Check", purpose: "craft" },
      { name: "usesPerDay", type: "number", label: "Prof.UsesPerDay", hint: "Prof.UsesPerDayHint" },
      { name: "tools", type: "text", label: "Craft.Tools", hint: "Prof.ToolsHint" },
      { name: "toolBonus", type: "number", label: "Prof.ToolBonus" },
      { name: "tiers", type: "lines", label: "Prof.Tiers", hint: "Prof.TiersHint", wide: true, columns: ["level", "xp", "title"], numeric: ["level", "xp"] },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  gatherNodes: {
    feature: "professions",
    icon: "fa-leaf",
    create: newNode,
    title: n => `${n.name} · ${t("Common.DC")} ${n.dc}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "professionId", type: "select", label: "Prof.Profession", options: () => ({ "": "—", ...Object.fromEntries(getList("professions").map(x => [x.id, x.name])) }) },
      { name: "dc", type: "number", label: "Common.DC" },
      { name: "qty", type: "text", label: "Gather.Qty", hint: "Gather.QtyHint" },
      { name: "level", type: "number", label: "Prof.MinLevel" },
      { name: "value", type: "number", label: "Gather.Value" },
      { name: "hours", type: "number", label: "Craft.Hours" },
      { name: "rare", type: "text", label: "Gather.RareName" },
      { name: "rareChance", type: "number", label: "Gather.RareChance" },
      { name: "item", type: "item", label: "Gather.Item", hint: "Gather.ItemHint" },
      { name: "tag", type: "select", label: "Tag.Label", hint: "Tag.Hint", options: tagOptions },
      { name: "essences", type: "multi", label: "Essence.Label", hint: "Essence.NodeHint", options: essenceOptions },
      { name: "terrains", type: "multi", label: "City.Terrains", hint: "Gather.TerrainsHint", wide: true, options: () => Object.fromEntries(TERRAIN_PATTERNS.filter(k => k !== "none").map(k => [k, t(`Realm.TerrainName.${k}`)])) },
      { name: "resourceGains", type: "rescosts", label: "Craft.ResourceGains", hint: "Resource.GainHint", wide: true, formula: true, feature: "resources" },
      { name: "hidden", type: "checkbox", label: "Common.HiddenFromPlayers" }
    ]
  },
  harvestTables: {
    feature: "harvest",
    icon: "fa-drumstick-bite",
    create: newHarvestTable,
    title: h => `${h.name}${h.creatureType ? ` · ${t(`Harvest.Type.${h.creatureType}`)}` : ""} · ${(h.entries ?? []).length}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "creatureType", type: "select", label: "Harvest.CreatureType", options: () => ({ "": "—", ...Object.fromEntries(["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"].map(k => [k, t(`Harvest.Type.${k}`)])) }) },
      { name: "names", type: "text", label: "Harvest.Names", hint: "Harvest.NamesHint" },
      { name: "check", type: "check", label: "Checks.Check", purpose: "craft" },
      { name: "scaleByLevel", type: "checkbox", label: "Harvest.ScaleByLevel" },
      { name: "entries", type: "lines", label: "Harvest.Entries", hint: "Harvest.EntriesHint", wide: true, columns: ["dc", "name", "value", "keep", "qty", "use"], numeric: ["dc", "value"] },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
    ]
  },
  upgrades: {
    feature: "upgrades",
    icon: "fa-arrow-up-right-dots",
    create: newUpgrade,
    title: u => `${u.name} · ${t(`Upgrade.Cat.${u.category}`)} · ${t(`Upgrade.Kind.${u.appliesTo}`)} · ${u.maxRank}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "category", type: "select", label: "Upgrade.Category", options: () => Object.fromEntries(UPGRADE_CATEGORIES.map(k => [k, t(`Upgrade.Cat.${k}`)])) },
      { name: "appliesTo", type: "select", label: "Upgrade.AppliesTo", options: () => Object.fromEntries(["weapon", "armor", "shield", "any"].map(k => [k, t(`Upgrade.Kind.${k}`)])) },
      { name: "maxRank", type: "number", label: "Upgrade.MaxRank" },
      { name: "effect", type: "textarea", label: "Upgrade.Effect", hint: "Upgrade.EffectHint", wide: true }
    ]
  },
  materials: {
    feature: "crafting",
    icon: "fa-gem",
    create: newMaterial,
    title: m => `${m.name} · ${t(`Material.Cat.${m.category}`)} · ×${m.priceMult}`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "category", type: "select", label: "Material.Category", options: () => Object.fromEntries(MATERIAL_CATEGORIES.map(k => [k, t(`Material.Cat.${k}`)])) },
      { name: "rarity", type: "number", label: "Material.Rarity", hint: "Material.RarityHint" },
      { name: "priceMult", type: "number", step: "0.05", label: "Material.PriceMult" },
      { name: "weightMult", type: "number", step: "0.05", label: "Material.WeightMult" },
      { name: "dcMod", type: "number", label: "Material.DcMod" },
      { name: "tag", type: "select", label: "Tag.Label", hint: "Tag.Hint", options: tagOptions },
      { name: "terrains", type: "multi", label: "City.Terrains", hint: "Material.TerrainsHint", wide: true, options: () => Object.fromEntries(TERRAIN_PATTERNS.filter(k => k !== "none").map(k => [k, t(`Realm.TerrainName.${k}`)])) },
      { name: "weaponEffect", type: "textarea", label: "Material.Weapon", wide: true },
      { name: "armorEffect", type: "textarea", label: "Material.Armor", wide: true },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
    ]
  },
  rooms: {
    feature: "buildings",
    icon: "fa-door-open",
    create: newRoom,
    title: r => `${r.name} · ${r.points} · ${r.days} d`,
    fields: [
      { name: "img", type: "image" },
      { name: "name", type: "text", label: "Common.Name" },
      { name: "points", type: "number", label: "Room.Size", hint: "Room.SizeHint" },
      { name: "cost", type: "number", label: "Building.Cost", step: 0.01 },
      { name: "days", type: "number", label: "Building.Days" },
      { name: "income", type: "number", label: "Building.IncomeField", step: 0.01 },
      { name: "staff", type: "number", label: "Building.StaffNeed" },
      { name: "perk", type: "select", label: "Room.PerkLabel", hint: "Room.PerkHint", options: () => Object.fromEntries(PERKS.map(k => [k, k ? t(`Room.Perk.${k.split(":")[0]}`, { what: k.split(":")[1] ? t(`Room.Prof.${k.split(":")[1]}`) : "" }) : "—"])) },
      { name: "description", type: "textarea", label: "Common.Description", wide: true }
    ]
  },
  essenceSources: {
    feature: "crafting",
    icon: "fa-flask-vial",
    create: newEssenceSource,
    title: e => `${e.match || "—"} · ${(e.essences ?? []).map(k => t(`Essence.Name.${k}`)).join(" + ")}`,
    fields: [
      { name: "match", type: "text", label: "Essence.Match", hint: "Essence.MatchHint" },
      { name: "essences", type: "multi", label: "Essence.Label", options: essenceOptions },
      { name: "notes", type: "textarea", label: "Common.Notes", wide: true }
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
