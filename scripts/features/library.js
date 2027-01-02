/**
 * Importar la biblioteca en el mundo: objetos del sistema activo (o genéricos), tiendas, cofres, misiones,
 * tablas aleatorias, macros y los paquetes de datos de cada función del módulo.
 * Opcionalmente copia los objetos a un compendio del mundo.
 */
import { MODULE_ID, t, setting } from "../core/utils.js";
import { LIBRARY_SYSTEMS, systemId, itemDefs, buildItem, SHOPS, CONTAINERS, QUESTS, TABLES, MACROS, pickLang as L } from "../data/library.js";

export const LIBRARY_PARTS = ["items", "shops", "containers", "quests", "tables", "macros", "crafts", "realms", "war", "calendar"];
const lang = () => ((game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en");

export const librarySystem = () => LIBRARY_SYSTEMS.find(k => systemId(k) === game.system.id) ?? "generic";

/** Datos de objeto de la biblioteca para el sistema del mundo. */
export function libraryItems(system = librarySystem()) {
  const types = game.documents?.Item?.TYPES ?? Object.keys(CONFIG.Item?.dataModels ?? {});
  const paths = { price: setting("pricePath") || "system.price.value", quantity: setting("quantityPath") || "system.quantity", description: "system.description.value" };
  return itemDefs(system === "generic" ? "" : system).map(d => ({ key: d.key, data: buildItem(d, system, lang(), { types, paths, moduleId: MODULE_ID }) }));
}

async function folder(type, name) {
  return game.folders.find(f => f.type === type && f.name === name) ?? Folder.create({ name, type, color: "#5a4a2a" });
}

/** Lo que se va a importar (para la vista previa). */
export function libraryPreview() {
  const items = libraryItems();
  return {
    system: librarySystem(), systemTitle: game.system.title ?? game.system.id,
    counts: { items: items.length, shops: SHOPS.length, containers: CONTAINERS.length, quests: QUESTS.length, tables: TABLES.length, macros: MACROS.length, crafts: 9, realms: 5, war: 1, calendar: 1 }
  };
}

/**
 * Importa las partes elegidas. Devuelve un recuento por parte.
 * compendium: además copia los objetos a un compendio del mundo «Forja · Biblioteca».
 */
export async function importLibrary(parts = LIBRARY_PARTS, { compendium = false } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const want = new Set(parts);
  const out = {};
  const lg = lang();
  const root = t("Library.Folder");
  const items = libraryItems();
  const byKey = new Map(items.map(i => [i.key, i.data]));
  let created = new Map();

  if (want.has("items")) {
    const f = await folder("Item", root);
    const docs = await Item.createDocuments(items.map(i => ({ ...i.data, folder: f.id })));
    created = new Map(docs.map(d => [d.getFlag(MODULE_ID, "library"), d]));
    out.items = docs.length;
    if (compendium) {
      try {
        const name = "forge-library";
        let pack = game.packs.get(`world.${name}`);
        if (!pack) pack = await foundry.documents.collections.CompendiumCollection.createCompendium({ type: "Item", label: t("Library.PackLabel"), name, package: "world" });
        await Item.createDocuments(items.map(i => i.data), { pack: pack.collection });
        out.compendium = pack.metadata.label;
      } catch (err) { console.warn("Adventure Forge | compendio", err); }
    }
  }
  if (want.has("shops") || want.has("containers")) {
    const { createForgeActor, makeEntry } = await import("./forge.js");
    if (want.has("shops")) {
      for (const [, name, icon, stock, keeper, mult, funds] of SHOPS) {
        const entries = stock.filter(([k]) => byKey.has(k)).map(([k, qty]) => makeEntry(created.get(k) ?? byKey.get(k), { qty }));
        await createForgeActor("shop", { name: L(lg, name), img: `modules/${MODULE_ID}/assets/icons/${icon}`, data: { keeper: L(lg, keeper), priceMultiplier: mult, funds, entries } });
      }
      out.shops = SHOPS.length;
    }
    if (want.has("containers")) {
      for (const [, name, content, coins] of CONTAINERS) {
        const entries = content.filter(([k]) => byKey.has(k)).map(([k, qty]) => makeEntry(created.get(k) ?? byKey.get(k), { qty }));
        await createForgeActor("container", { name: L(lg, name), data: { entries, currency: coins } });
      }
      out.containers = CONTAINERS.length;
    }
  }
  if (want.has("quests")) {
    const { newQuest, upsertQuest } = await import("./quests.js");
    for (const q of QUESTS) {
      await upsertQuest(newQuest({
        title: L(lg, q.title), type: q.type, status: "available", description: `<p>${L(lg, q.desc)}</p>`,
        objectives: q.objectives.map(([text, type, value, target]) => ({ id: foundry.utils.randomID(), text: L(lg, text), done: false, hidden: false, current: 0, target, trigger: { type, value: L(lg, value) } })),
        rewards: { items: [], currency: q.currency, xp: q.xp, other: "" }
      }));
    }
    out.quests = QUESTS.length;
  }
  if (want.has("tables")) {
    const f = await folder("RollTable", root);
    for (const [, name, formula, rows] of TABLES) {
      let lo = 1;
      const results = rows.map(([w, txt]) => { const r = { type: "text", text: L(lg, txt), name: L(lg, txt), description: L(lg, txt), weight: w, range: [lo, lo + w - 1] }; lo += w; return r; });
      await RollTable.create({ name: L(lg, name), formula, results, folder: f.id });
    }
    out.tables = TABLES.length;
  }
  if (want.has("macros")) {
    const f = await folder("Macro", root);
    await Macro.createDocuments(MACROS.map(([, name, img, command]) => ({ name: L(lg, name), type: "script", img, command, folder: f.id })));
    out.macros = MACROS.length;
  }
  // Paquetes de datos de cada función (todos se pueden cargar también desde su pestaña)
  const run = async (key, fns) => { let n = 0; for (const fn of fns) { try { await fn(); n++; } catch (err) { console.warn("Adventure Forge | biblioteca", err); } } out[key] = n; };
  if (want.has("crafts")) await run("crafts", [
    async () => (await import("./professions.js")).addCraftsPack(), async () => (await import("./professions.js")).addAlchemyPack(), async () => (await import("./professions.js")).addSmithingCookingPack(),
    async () => (await import("./professions.js")).addHerbsPack(), async () => (await import("./harvest.js")).addHarvestPack(), async () => (await import("./projects.js")).addMaterialsPack(),
    async () => (await import("./upgrades.js")).addUpgradesPack(), async () => (await import("./essences.js")).addEssenceSourcesPack(), async () => (await import("./buildings.js")).addRoomsPack()
  ]);
  if (want.has("realms")) await run("realms", [async () => (await import("./realms.js")).addTerrainPack(), async () => { const r = await import("./resources.js"); for (const id of ["survival", "kingdom", "trade", "strategic"]) await r.addResourcePack(id); }, async () => (await import("./festivals.js")).addFestivalsPack(),
    async () => (await import("./realms.js")).addSettlementTraits(), async () => (await import("./buildings.js")).addBlueprintPack()]);
  if (want.has("war")) await run("war", [async () => (await import("./armies.js")).addUnitPack()]);
  if (want.has("calendar")) await run("calendar", [async () => {
    const { presetCalendar, getCalendars, saveCalendars } = await import("./calendar.js");
    const cals = getCalendars();
    if (!cals.some(c => c.preset === "gregorian")) { cals.push({ ...presetCalendar("gregorian"), preset: "gregorian" }); await saveCalendars(cals); }
  }]);
  return out;
}
