/* Importar/exportar, plantillas predefinidas, migraciones y resumen de sesión */
import { SHOPS as EXTRA_SHOPS, L as LANG } from "../data/catalog.js";
import { MODULE_ID, t, setting, setSetting, saveJSON, pickFile, isForge, confirm, deepClone } from "../core/utils.js";
import { activitySince, recapHTML } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { createForgeActor, forgeActors, forgeData } from "./forge.js";
import { getQuests, upsertQuest, newQuest, questPages } from "./quests.js";

export const SCHEMA_VERSION = "2.8.0";

/** Ajustes del mundo que forman parte de un perfil de configuración. */
const PROFILE_KEYS = [
  "adapter", "currencyMode", "currencyLabel", "currencyDenominations", "pricePath", "quantityPath", "weightPath", "hpPath", "xpPath",
  "levelPath", "unlootableTypes", "actorMode", "actorType", "showDC", "interactionDistance", "searchRadius", "chatLog", "sounds",
  "lootCorpses", "corpseOriginal", "corpseDelete", "budgetPerLevel", "bankInterest", "bankPeriodDays", "craftAdvancesTime",
  "distanceUnit", "templateOverrides", "buildingPeriodDays", "realmPeriodDays", "armyPeriodDays", "influenceAnnex", "meanwhileSummary", "calendarSyncCore", "activeCalendar",
  "check.haggle", "check.lock", "check.detect", "check.disarm", "check.save", "check.search", "check.craft", "check.downtime", "check.rumor"
];
const LIST_KEYS = [
  "factions", "rumors", "recipes", "downtime", "achievements", "hirelings", "grudges", "fallen", "terrains", "economyEvents", "customFields",
  "clocks", "networks", "blueprints", "holdings", "calendars", "resourceDefs", "orders",
  "realms", "territories", "territoryTraits", "unitTypes", "armies", "threats", "lifeEvents"
];
const OBJECT_KEYS = ["relations", "bank", "market", "resourcePools"];

function featureKeys() {
  return [...game.settings.settings.keys()].filter(k => k.startsWith(`${MODULE_ID}.feature.`)).map(k => k.slice(MODULE_ID.length + 1));
}

export function buildExport({ profileOnly = false } = {}) {
  const out = { module: MODULE_ID, version: SCHEMA_VERSION, system: game.system.id, settings: {} };
  for (const k of [...PROFILE_KEYS, ...featureKeys()]) out.settings[k] = setting(k);
  if (profileOnly) return out;
  for (const k of [...LIST_KEYS, ...OBJECT_KEYS]) out[k] = setting(k);
  out.quests = getQuests().map(q => { const c = deepClone(q); delete c.page; return c; });
  out.actors = [...forgeActors("shop"), ...forgeActors("container"), ...forgeActors("board")].map(a => {
    const d = a.toObject();
    delete d._id; delete d.folder; delete d._stats;
    return d;
  });
  return out;
}

export async function exportData(profileOnly = false) {
  const stamp = new Date().toISOString().slice(0, 10);
  saveJSON(buildExport({ profileOnly }), `adventure-forge-${profileOnly ? "perfil" : "datos"}-${stamp}.json`);
}

export async function importData() {
  const text = await pickFile(".json");
  if (!text) return;
  let data;
  try { data = JSON.parse(text); } catch { return ui.notifications.error(t("IO.BadFile")); }
  if (data.module !== MODULE_ID) return ui.notifications.error(t("IO.BadFile"));
  if (!(await confirm(t("IO.Import"), t("IO.ConfirmImport")))) return;
  for (const [k, v] of Object.entries(data.settings ?? {})) {
    if (v === undefined || !game.settings.settings.has(`${MODULE_ID}.${k}`)) continue;
    try { await setSetting(k, v); } catch (err) { console.warn(err); }
  }
  for (const k of LIST_KEYS) if (Array.isArray(data[k])) {
    const current = getList(k);
    const ids = new Set(current.map(x => x.id));
    await saveList(k, [...current, ...data[k].filter(x => !ids.has(x.id))]);
  }
  for (const k of OBJECT_KEYS) if (data[k] && typeof data[k] === "object") await setSetting(k, foundry.utils.mergeObject(setting(k) ?? {}, data[k], { inplace: false }));
  for (const q of data.quests ?? []) await upsertQuest({ ...q, id: null });
  if (data.actors?.length) {
    const folder = game.folders.find(f => f.type === "Actor" && f.getFlag(MODULE_ID, "root"));
    await Actor.implementation.createDocuments(data.actors.map(a => ({ ...a, folder: folder?.id ?? null })));
  }
  ui.notifications.info(t("IO.Imported"));
}

/* ================= Plantillas predefinidas ================= */

export const PRESETS = {
  shop: {
    blacksmith: { name: "Shop.Presets.blacksmith", img: "modules/adventure-forge/assets/icons/presets/blacksmith.svg", data: { tags: "armas, metal", priceMultiplier: 1, sellRatio: 0.4, haggle: { dc: 14 } } },
    apothecary: { name: "Shop.Presets.apothecary", img: "modules/adventure-forge/assets/icons/presets/apothecary.svg", data: { tags: "pociones, hierbas", priceMultiplier: 1.1, sellRatio: 0.5 } },
    tavern: {
      name: "Shop.Presets.tavern", img: "modules/adventure-forge/assets/icons/presets/tavern.svg",
      data: {
        tags: "taberna", acceptsSales: false, hours: { enabled: true, open: 10, close: 2 },
        entries: [
          { id: "svcroom", kind: "service", name: "Habitación (una noche)", price: 0.5, qty: -1, description: "Cama, mantas y un baúl con cerradura." },
          { id: "svcmeal", kind: "service", name: "Comida caliente", price: 0.3, qty: -1, description: "Guiso, pan y cerveza." },
          { id: "svcbath", kind: "service", name: "Baño caliente", price: 0.1, qty: -1, description: "" },
          { id: "svcstable", kind: "service", name: "Establo (por noche)", price: 0.2, qty: -1, description: "" }
        ]
      }
    },
    blackMarket: { name: "Shop.Presets.blackMarket", img: "modules/adventure-forge/assets/icons/presets/blackMarket.svg", data: { tags: "contrabando", priceMultiplier: 1.5, sellRatio: 0.6, haggle: { dc: 17, discount: 20, penalty: 25 } } },
    temple: {
      name: "Shop.Presets.temple", img: "modules/adventure-forge/assets/icons/presets/temple.svg",
      data: {
        tags: "templo", acceptsSales: false,
        entries: [
          { id: "svcheal", kind: "service", name: "Curación", price: 10, qty: -1, description: "" },
          { id: "svccure", kind: "service", name: "Curar enfermedad o veneno", price: 25, qty: -1, description: "" },
          { id: "svcblessing", kind: "service", name: "Bendición", price: 5, qty: -1, description: "" }
        ]
      }
    }
  },
  container: {
    chest: { name: "Container.Presets.chest", img: "modules/adventure-forge/assets/icons/presets/chest.svg", data: {} },
    lockedChest: { name: "Container.Presets.lockedChest", img: "modules/adventure-forge/assets/icons/presets/lockedChest.svg", data: { locked: true, lock: { enabled: true, dc: 15 } } },
    trappedChest: {
      name: "Container.Presets.trappedChest", img: "modules/adventure-forge/assets/icons/presets/trappedChest.svg",
      data: { locked: true, lock: { enabled: true, dc: 15 }, trap: { enabled: true, name: "Aguja envenenada", damage: "1d6", detectDC: 14, disarmDC: 15, saveDC: 13 } }
    },
    supplies: { name: "Container.Presets.supplies", img: "modules/adventure-forge/assets/icons/presets/supplies.svg", data: { hideUntilOpen: false, allowDeposit: true } },
    stash: { name: "Container.Presets.stash", img: "modules/adventure-forge/assets/icons/presets/stash.svg", data: { stash: true, opened: true, hideUntilOpen: false, allowDeposit: true } },
    hiddenCache: { name: "Container.Presets.hiddenCache", img: "modules/adventure-forge/assets/icons/presets/hiddenCache.svg", data: { hiddenDC: 15 } },
    mimic: { name: "Container.Presets.mimic", img: "modules/adventure-forge/assets/icons/presets/mimic.svg", data: { mimic: { enabled: true } } }
  }
};

// v2.17: más tiendas (nombres de servicio en los dos idiomas; se eligen al crear)
for (const [key, icon, tags, priceMultiplier, sellRatio, services] of EXTRA_SHOPS) {
  if (PRESETS.shop[key]) continue;
  PRESETS.shop[key] = {
    name: `Shop.Presets.${key}`, img: `modules/adventure-forge/assets/icons/presets/${icon}.svg`,
    data: { tags, priceMultiplier, sellRatio, ...(services.length ? { entries: services.map(([names, price], i) => ({ id: `svc${key}${i}`, kind: "service", name: names, price, qty: -1, description: "" })) } : {}) }
  };
}

export async function createFromPreset(kind, presetId) {
  const p = PRESETS[kind]?.[presetId];
  if (!p) return null;
  const data = deepClone(p.data);
  for (const e of data.entries ?? []) if (Array.isArray(e.name)) e.name = LANG(game.i18n?.lang, e.name);
  return createForgeActor(kind, { name: game.i18n.localize(`AF.${p.name}`), img: p.img, data });
}

/* ================= Migraciones ================= */

export async function migrate() {
  if (!game.user.isGM) return;
  const from = setting("schemaVersion") || "1.0.0";
  if (!foundry.utils.isNewerVersion(SCHEMA_VERSION, from)) return;
  const legacyQuests = Array.isArray(setting("quests")) && !questPages().length ? setting("quests") : [];
  const forges = game.actors.filter(x => ["shop", "container"].includes(isForge(x)));
  const work = legacyQuests.length + forges.length;
  if (work) ui.notifications.info(t("IO.Migrating", { version: SCHEMA_VERSION }));
  // 1.x → 2.0: misiones guardadas en ajustes → páginas de diario (conservan su id antiguo)
  for (const q of legacyQuests) {
    const base = newQuest({ legacyId: q.id });
    await upsertQuest({ ...base, ...q, rewards: { ...base.rewards, ...(q.rewards ?? {}) }, id: null, title: q.title, legacyId: q.id });
  }
  // Tiendas y contenedores: el modelo convierte fórmula → prueba y añade los campos nuevos
  for (const a of forges) {
    const kind = isForge(a);
    await a.update({ [`flags.${MODULE_ID}.${kind}`]: forgeData(a) });
  }
  // 2.8: los iconos genéricos de Foundry que el módulo ponía por defecto pasan a la biblioteca propia
  if (foundry.utils.isNewerVersion("2.8.0", from)) {
    const n = await modernizeIcons();
    if (n) ui.notifications.info(t("IO.IconsModernized", { n }));
  }
  await setSetting("schemaVersion", SCHEMA_VERSION);
  if (work) ui.notifications.info(t("IO.Migrated"));
}

/**
 * Sustituye los iconos genéricos que el módulo ponía por defecto (icons/svg/…) por los de assets/icons.
 * Sólo toca valores que coinciden exactamente con un antiguo valor por defecto.
 */
export async function modernizeIcons() {
  const { LEGACY_UNIT_IMG } = await import("./armies.js");
  const I = (f, k) => `modules/${MODULE_ID}/assets/icons/${f}/${k}.svg`;
  const old = x => typeof x === "string" && x.startsWith("icons/svg/");
  const CAT = { infantry: "swordsmen", ranged: "archers", cavalry: "lightCavalry", siege: "catapult", naval: "warship", monster: "ogre" };
  const THREAT = { bandits: "hanging-sign", monsters: "terror", rebels: "fire", plague: "biohazard", undead: "skull", invasion: "sword", cult: "eye", custom: "hazard" };
  const RES = { tankard: "supplies", waterfall: "water", fire: "torches", heal: "morale", coins: "gold", barrel: "timber", mountain: "stone", village: "grain", castle: "influence", terror: "unrest", aura: "mana", eye: "sanity", sun: "inspiration", statue: "renown", "item-bag": "supplies" };
  const BP = { farm: "farm", farm2: "largeFarm", mill: "mill", market: "market", bigmarket: "bazaar", port: "harbour", mine: "mine", barracks: "barracks", keep: "keep", tower: "watchtower", temple: "temple", library: "library", theater: "theatre", workshop: "workshop" };
  const base = x => String(x).replace(/^icons\/svg\//, "").replace(/\.svg$/, "");
  const rules = {
    unitTypes: u => (Object.values(LEGACY_UNIT_IMG).includes(u.img) ? (u.key ? I("units", u.key) : I("units", CAT[u.category] ?? "swordsmen")) : null),
    threats: x => (x.img === `icons/svg/${THREAT[x.kind]}.svg` ? I("threats", x.kind) : null),
    realms: r => (r.img === "icons/svg/castle.svg" ? I("banners", "castle") : null),
    factions: f => (f.img === "icons/svg/mystery-man.svg" ? I("presets", "faction") : null),
    achievements: a => (a.img === "icons/svg/upgrade.svg" ? I("presets", "achievement") : null),
    armies: a => (a.img === "icons/svg/combat.svg" ? I("presets", "army") : null),
    resourceDefs: d => (old(d.img) && RES[base(d.img)] ? I("resources", RES[base(d.img)]) : null),
    blueprints: b => (old(b.img) && BP[String(b.id).replace(/^ex-/, "")] ? I("buildings", BP[String(b.id).replace(/^ex-/, "")]) : b.img === "icons/svg/house.svg" ? I("buildings", "house") : null)
  };
  let n = 0;
  for (const [key, fn] of Object.entries(rules)) {
    const list = getList(key);
    let changed = false;
    for (const x of list) { const img = fn(x); if (img) { x.img = img; changed = true; n++; } }
    if (changed) await saveList(key, list);
  }
  return n;
}

/* ================= Resumen de sesión ================= */

export async function startSession() {
  await setSetting("sessionStart", Date.now());
  ui.notifications.info(t("Recap.Started"));
}

export async function createRecap() {
  const since = setting("sessionStart") || 0;
  const entries = activitySince(since);
  if (!entries.length) return ui.notifications.info(t("Recap.Empty"));
  const date = new Date().toLocaleDateString(game.i18n.lang);
  const html = `<p><em>${t("Recap.Since", { date: new Date(since || entries[0].t).toLocaleString(game.i18n.lang) })}</em></p>${recapHTML(entries)}`;
  const j = await JournalEntry.implementation.create({
    name: t("Recap.Title", { date }),
    pages: [{ name: t("Recap.Title", { date }), type: "text", text: { content: html } }]
  });
  j.sheet.render({ force: true });
  return j;
}

