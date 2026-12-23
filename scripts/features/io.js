/* Importar/exportar, plantillas predefinidas, migraciones y resumen de sesión */
import { MODULE_ID, t, setting, setSetting, saveJSON, pickFile, isForge, confirm, deepClone } from "../core/utils.js";
import { activitySince, recapHTML } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { createForgeActor, forgeActors, forgeData } from "./forge.js";
import { getQuests, upsertQuest, newQuest, questPages } from "./quests.js";

export const SCHEMA_VERSION = "2.4.0";

/** Ajustes del mundo que forman parte de un perfil de configuración. */
const PROFILE_KEYS = [
  "adapter", "currencyMode", "currencyLabel", "currencyDenominations", "pricePath", "quantityPath", "weightPath", "hpPath", "xpPath",
  "levelPath", "unlootableTypes", "actorMode", "actorType", "showDC", "interactionDistance", "searchRadius", "chatLog", "sounds",
  "lootCorpses", "corpseOriginal", "corpseDelete", "budgetPerLevel", "bankInterest", "bankPeriodDays", "craftAdvancesTime",
  "distanceUnit", "templateOverrides", "buildingPeriodDays", "realmPeriodDays", "armyPeriodDays", "influenceAnnex", "meanwhileSummary", "calendarSyncCore", "activeCalendar",
  "check.haggle", "check.lock", "check.detect", "check.disarm", "check.save", "check.search", "check.craft", "check.downtime", "check.rumor"
];
const LIST_KEYS = [
  "factions", "rumors", "recipes", "downtime", "achievements", "terrains", "economyEvents", "customFields",
  "clocks", "networks", "blueprints", "holdings", "calendars", "resourceDefs", "orders",
  "realms", "territories", "territoryTraits", "unitTypes", "armies", "threats"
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
    blacksmith: { name: "Shop.Presets.blacksmith", img: "icons/svg/sword.svg", data: { tags: "armas, metal", priceMultiplier: 1, sellRatio: 0.4, haggle: { dc: 14 } } },
    apothecary: { name: "Shop.Presets.apothecary", img: "icons/svg/heal.svg", data: { tags: "pociones, hierbas", priceMultiplier: 1.1, sellRatio: 0.5 } },
    tavern: {
      name: "Shop.Presets.tavern", img: "icons/svg/house.svg",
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
    blackMarket: { name: "Shop.Presets.blackMarket", img: "icons/svg/mystery-man.svg", data: { tags: "contrabando", priceMultiplier: 1.5, sellRatio: 0.6, haggle: { dc: 17, discount: 20, penalty: 25 } } },
    temple: {
      name: "Shop.Presets.temple", img: "icons/svg/sun.svg",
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
    chest: { name: "Container.Presets.chest", img: "icons/svg/chest.svg", data: {} },
    lockedChest: { name: "Container.Presets.lockedChest", img: "icons/svg/chest.svg", data: { locked: true, lock: { enabled: true, dc: 15 } } },
    trappedChest: {
      name: "Container.Presets.trappedChest", img: "icons/svg/chest.svg",
      data: { locked: true, lock: { enabled: true, dc: 15 }, trap: { enabled: true, name: "Aguja envenenada", damage: "1d6", detectDC: 14, disarmDC: 15, saveDC: 13 } }
    },
    supplies: { name: "Container.Presets.supplies", img: "icons/svg/barrel.svg", data: { hideUntilOpen: false, allowDeposit: true } },
    stash: { name: "Container.Presets.stash", img: "icons/svg/item-bag.svg", data: { stash: true, opened: true, hideUntilOpen: false, allowDeposit: true } },
    hiddenCache: { name: "Container.Presets.hiddenCache", img: "icons/svg/chest.svg", data: { hiddenDC: 15 } },
    mimic: { name: "Container.Presets.mimic", img: "icons/svg/chest.svg", data: { mimic: { enabled: true } } }
  }
};

export async function createFromPreset(kind, presetId) {
  const p = PRESETS[kind]?.[presetId];
  if (!p) return null;
  return createForgeActor(kind, { name: game.i18n.localize(`AF.${p.name}`), img: p.img, data: deepClone(p.data) });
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
  await setSetting("schemaVersion", SCHEMA_VERSION);
  if (work) ui.notifications.info(t("IO.Migrated"));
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

