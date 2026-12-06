/* Constructor visual de tablas: arrastrar, filtros de compendio, rareza, condiciones, simulador y presupuesto */
import { MODULE_ID, t, tpl, getDragData, randomId, itemTypeLabel, setting, editImage, confirm, round2, escapeHTML } from "../core/utils.js";
import { chat } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { resultUuid, resultName, simulate, drawLoot, suggestedBudget, partyLevel } from "../features/loot.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const DOC_TYPES = ["Item", "Actor", "JournalEntry", "RollTable", "Scene", "Macro"];
const RARITIES = ["", "common", "uncommon", "rare", "veryRare", "legendary"];
const RARITY_WEIGHT = { common: 40, uncommon: 20, rare: 8, veryRare: 3, legendary: 1 };

export class TableBuilder extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    classes: ["adventure-forge", "af-table-builder"],
    position: { width: 1000, height: 780 },
    window: { title: "AF.Tables.Builder", icon: "fa-solid fa-table-list", resizable: true },
    actions: {
      addText: TableBuilder.#addText,
      addCurrency: TableBuilder.#addCurrency,
      removeEntry: TableBuilder.#removeEntry,
      clearEntries: TableBuilder.#clearEntries,
      equalWeights: TableBuilder.#equalWeights,
      weightByPrice: TableBuilder.#weightByPrice,
      weightByRarity: TableBuilder.#weightByRarity,
      sortEntries: TableBuilder.#sortEntries,
      search: TableBuilder.#search,
      addSelected: TableBuilder.#addSelected,
      toggleAllResults: TableBuilder.#toggleAllResults,
      newTable: TableBuilder.#newTable,
      save: TableBuilder.#save,
      testRoll: TableBuilder.#testRoll,
      simulate: TableBuilder.#simulate,
      previewBudget: TableBuilder.#previewBudget,
      editImage: TableBuilder.#editImage
    }
  };

  static PARTS = { main: { template: tpl("table-builder"), scrollable: [".af-tb-entries", ".af-tb-results"] } };

  #loadPending = null;

  constructor(options = {}) {
    super(options);
    this.state = this.#blank();
    this.query = { pack: "world", type: "", name: "", min: "", max: "", limit: 50 };
    this.results = [];
    this.sim = null;
    this.budget = suggestedBudget();
    if (options.tableUuid) this.#loadPending = this.load(options.tableUuid);
  }

  #blank() {
    return { uuid: null, name: t("Tables.NewName"), img: "icons/svg/d20-black.svg", description: "", formula: "", replacement: true, displayRoll: true, entries: [] };
  }

  #entry(over = {}) {
    return { id: randomId(), uuid: null, docType: null, subtype: "", name: "", img: "icons/svg/d20-black.svg", weight: 1, qty: "", currency: "", rarity: "", condition: "", price: null, ...over };
  }

  async load(uuid) {
    const table = await fromUuid(uuid);
    if (!table) return;
    const A = adapter();
    const entries = [];
    for (const r of table.results) {
      const docUuid = resultUuid(r);
      const doc = docUuid ? await fromUuid(docUuid).catch(() => null) : null;
      entries.push(this.#entry({
        uuid: docUuid, docType: doc?.documentName ?? null, subtype: doc?.type ?? "",
        name: resultName(r) || doc?.name || "", img: r.img || doc?.img || "icons/svg/d20-black.svg",
        weight: r.weight ?? 1,
        qty: r.getFlag(MODULE_ID, "qty") ?? "", currency: r.getFlag(MODULE_ID, "currency") ?? "",
        rarity: r.getFlag(MODULE_ID, "rarity") ?? "", condition: r.getFlag(MODULE_ID, "condition") ?? "",
        price: doc?.documentName === "Item" ? A.getPrice(doc) : null
      }));
    }
    this.state = {
      uuid: table.uuid, name: table.name, img: table.img, description: table.description ?? "",
      formula: table.formula, replacement: table.replacement, displayRoll: table.displayRoll, entries
    };
    this.sim = null;
    if (this.rendered) this.render();
  }

  async _prepareContext() {
    if (this.#loadPending) { await this.#loadPending; this.#loadPending = null; }
    const A = adapter();
    const s = this.state;
    const total = s.entries.reduce((n, e) => n + Math.max(0, Number(e.weight) || 0), 0);
    const simTotal = this.sim ? Object.values(this.sim).reduce((a, b) => a + b, 0) : 0;
    let low = 1;
    const entries = s.entries.map(e => {
      const w = Math.max(0, Math.floor(Number(e.weight) || 0));
      const range = w ? (w === 1 ? `${low}` : `${low}–${low + w - 1}`) : "—";
      low += w;
      const simPct = this.sim && simTotal ? round2((100 * (this.sim[e.id] ?? 0)) / simTotal) : null;
      return {
        ...e,
        range,
        pct: total ? round2((100 * w) / total) : 0,
        simPct,
        typeLabel: e.currency ? t("Tables.Currency") : e.docType ? `${game.i18n.localize(`DOCUMENT.${e.docType}`)}${e.subtype ? ` · ${itemTypeLabel(e.subtype)}` : ""}` : t("Tables.Text"),
        priceText: e.price !== null && e.price !== undefined ? A.formatMoney(e.price) : "",
        rarities: RARITIES.map(r => ({ value: r, label: r ? t(`Rarity.${r}`) : "—", selected: r === e.rarity }))
      };
    });
    const packs = game.packs.filter(p => ["Item", "Actor", "JournalEntry", "RollTable"].includes(p.documentName))
      .map(p => ({ value: p.collection, label: `${p.title} (${game.i18n.localize(`DOCUMENT.${p.documentName}`)})`, selected: p.collection === this.query.pack }));
    const worldSources = ["Item", "Actor", "JournalEntry", "RollTable"].map(d => {
      const value = d === "Item" ? "world" : `world:${d}`;
      return { value, label: `${t("Tables.World")} · ${game.i18n.localize(`DOCUMENT.${d}`)}`, selected: value === this.query.pack };
    });
    const expected = s.entries.reduce((sum, e) => sum + (total ? (Math.max(0, Number(e.weight) || 0) / total) * (e.price || 0) : 0), 0);
    return {
      s, entries, total,
      autoFormula: total ? `1d${total}` : "",
      expected: A.formatMoney(expected),
      sources: [...worldSources, ...packs],
      query: this.query,
      types: await this.#typesFor(this.query.pack),
      results: this.results,
      budget: this.budget,
      partyLevel: partyLevel(),
      hasSim: !!this.sim,
      tables: game.tables.map(tb => ({ value: tb.uuid, label: tb.name, selected: tb.uuid === s.uuid }))
    };
  }

  async #typesFor(source) {
    let types = [];
    if (source === "world") types = [...new Set(game.items.map(i => i.type))];
    else if (source.startsWith("world:")) types = [...new Set((game.collections.get(source.split(":")[1])?.contents ?? []).map(d => d.type).filter(Boolean))];
    else {
      const pack = game.packs.get(source);
      if (pack) types = [...new Set((await pack.getIndex({ fields: ["type"] })).map(i => i.type).filter(Boolean))];
    }
    return types.sort().map(ty => ({ value: ty, label: itemTypeLabel(ty) || ty, selected: ty === this.query.type }));
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const el = this.element;
    for (const input of el.querySelectorAll("[data-state]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        this.state[i.dataset.state] = i.type === "checkbox" ? i.checked : i.value;
      });
    }
    for (const input of el.querySelectorAll("[data-entry-field]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const e = this.state.entries.find(x => x.id === i.closest("[data-entry-id]").dataset.entryId);
        if (!e) return;
        const f = i.dataset.entryField;
        e[f] = f === "weight" ? Math.max(0, Math.floor(Number(i.value) || 0)) : i.value;
        if (f === "weight") { this.sim = null; this.render(); }
      });
    }
    for (const input of el.querySelectorAll("[data-query]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        this.query[i.dataset.query] = i.value;
        if (i.dataset.query === "pack") { this.query.type = ""; this.render(); }
      });
    }
    el.querySelector("[data-budget]")?.addEventListener("change", ev => { this.budget = Number(ev.currentTarget.value) || 0; });
    el.querySelector("[data-load-table]")?.addEventListener("change", async ev => {
      if (ev.currentTarget.value) await this.load(ev.currentTarget.value);
    });
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = getDragData(event);
    if (!data?.uuid) return;
    const doc = await fromUuid(data.uuid);
    if (!doc) return;
    if (doc.documentName === "Folder") {
      for (const d of doc.contents ?? []) if (DOC_TYPES.includes(d.documentName)) this.#addDoc(d);
    } else if (DOC_TYPES.includes(doc.documentName)) this.#addDoc(doc);
    this.sim = null;
    this.render();
  }

  #addDoc(doc) {
    this.state.entries.push(this.#entry({
      uuid: doc.uuid, docType: doc.documentName, subtype: doc.type ?? "", name: doc.name,
      img: doc.img ?? doc.thumb ?? "icons/svg/d20-black.svg",
      price: doc.documentName === "Item" ? adapter().getPrice(doc) : null
    }));
  }

  /* ---------------- Acciones ---------------- */

  static #addText() { this.state.entries.push(this.#entry({ name: t("Tables.TextResult") })); this.render(); }

  static #addCurrency() {
    this.state.entries.push(this.#entry({ name: t("Tables.CurrencyResult"), img: "icons/svg/coins.svg", currency: "2d6*10" }));
    this.render();
  }

  static #removeEntry(event, target) {
    const id = target.closest("[data-entry-id]").dataset.entryId;
    this.state.entries = this.state.entries.filter(e => e.id !== id);
    this.sim = null;
    this.render();
  }

  static async #clearEntries() {
    if (!(await confirm(t("Common.ClearAll"), t("Common.ConfirmClear")))) return;
    this.state.entries = [];
    this.sim = null;
    this.render();
  }

  static #equalWeights() { for (const e of this.state.entries) e.weight = 1; this.sim = null; this.render(); }

  static #weightByPrice() {
    const priced = this.state.entries.filter(e => e.price > 0);
    if (!priced.length) return ui.notifications.warn(t("Tables.NoPrices"));
    const max = Math.max(...priced.map(e => e.price));
    for (const e of priced) e.weight = Math.max(1, Math.round(Math.sqrt(max / e.price) * 2));
    this.sim = null;
    this.render();
  }

  static #weightByRarity() {
    const rated = this.state.entries.filter(e => e.rarity);
    if (!rated.length) return ui.notifications.warn(t("Tables.NoRarity"));
    for (const e of rated) e.weight = RARITY_WEIGHT[e.rarity] ?? 1;
    this.sim = null;
    this.render();
  }

  static #sortEntries() {
    this.state.entries.sort((a, b) => (b.weight - a.weight) || a.name.localeCompare(b.name));
    this.render();
  }

  static async #search() {
    const A = adapter();
    for (const i of this.element.querySelectorAll("[data-query]")) this.query[i.dataset.query] = i.value;
    const { pack: src, type, name, min, max } = this.query;
    const limit = Math.max(1, Number(this.query.limit) || 50);
    const pricePath = setting("pricePath");
    let rows = [];
    if (src === "world" || src.startsWith("world:")) {
      const docName = src === "world" ? "Item" : src.split(":")[1];
      rows = (game.collections.get(docName)?.contents ?? []).map(d => ({
        uuid: d.uuid, name: d.name, img: d.img ?? d.thumb, type: d.type ?? "", docType: docName, price: docName === "Item" ? A.getPrice(d) : null
      }));
    } else {
      const pack = game.packs.get(src);
      if (!pack) return;
      const fields = ["type", "img"];
      if (pack.documentName === "Item") fields.push(...new Set([pricePath || "system.price", "system.price", "system.cost", "system.precio", "system.precioNum", "system.price.denomination"]));
      const index = await pack.getIndex({ fields });
      rows = index.map(i => ({
        uuid: i.uuid ?? `Compendium.${pack.collection}.${pack.documentName}.${i._id}`,
        name: i.name, img: i.img, type: i.type ?? "", docType: pack.documentName,
        price: pack.documentName === "Item" ? A.getPrice(i) : null
      }));
    }
    const q = (name ?? "").toLowerCase();
    rows = rows.filter(r => (!type || r.type === type) && (!q || r.name.toLowerCase().includes(q))
      && (min === "" || min === null || (r.price ?? 0) >= Number(min))
      && (max === "" || max === null || (r.price ?? 0) <= Number(max)))
      .sort((a, b) => a.name.localeCompare(b.name)).slice(0, limit);
    this.results = rows.map(r => ({ ...r, typeLabel: itemTypeLabel(r.type), priceText: r.price !== null ? A.formatMoney(r.price) : "" }));
    this.render();
  }

  static #toggleAllResults() {
    const boxes = [...this.element.querySelectorAll("[data-result-check]")];
    const all = boxes.every(b => b.checked);
    boxes.forEach(b => { b.checked = !all; });
  }

  static #addSelected() {
    const uuids = [...this.element.querySelectorAll("[data-result-check]:checked")].map(b => b.value);
    for (const r of this.results.filter(x => uuids.includes(x.uuid))) {
      this.state.entries.push(this.#entry({ uuid: r.uuid, docType: r.docType, subtype: r.type, name: r.name, img: r.img, price: r.price }));
    }
    this.sim = null;
    this.render();
  }

  static #newTable() { this.state = this.#blank(); this.sim = null; this.render(); }

  static #editImage() { editImage(this.state.img, path => { this.state.img = path; this.render(); }); }

  static #simulate() {
    this.sim = simulate(this.state.entries, 1000);
    this.render();
  }

  /** Resultado compatible con el esquema de TableResult de v13+ (documentUuid) o anterior. */
  #resultData(e, range) {
    const fields = CONFIG.TableResult.documentClass.schema.fields;
    const modern = "documentUuid" in fields;
    const T = CONST.TABLE_RESULT_TYPES;
    const flags = { [MODULE_ID]: { qty: e.qty || null, currency: e.currency || null, rarity: e.rarity || null, condition: e.condition || null } };
    const base = { img: e.img, weight: Math.max(0, Math.floor(e.weight) || 0), range, drawn: false, flags };
    if (modern) {
      return e.uuid
        ? { ...base, type: T.DOCUMENT ?? "document", name: e.name, documentUuid: e.uuid }
        : { ...base, type: T.TEXT ?? "text", name: e.name, description: e.name };
    }
    if (!e.uuid) return { ...base, type: T.TEXT ?? "text", text: e.name };
    const parsed = foundry.utils.parseUuid(e.uuid);
    if (parsed.collection?.metadata) return { ...base, type: T.COMPENDIUM ?? "pack", text: e.name, documentCollection: parsed.collection.collection, documentId: parsed.id };
    return { ...base, type: T.DOCUMENT ?? "document", text: e.name, documentCollection: parsed.type ?? parsed.documentType, documentId: parsed.id };
  }

  static async #save() {
    for (const i of this.element.querySelectorAll("[data-state]")) this.state[i.dataset.state] = i.type === "checkbox" ? i.checked : i.value;
    const s = this.state;
    const valid = s.entries.filter(e => (Number(e.weight) || 0) > 0);
    if (!valid.length) return ui.notifications.warn(t("Tables.NoEntries"));
    let low = 1;
    const results = valid.map(e => {
      const w = Math.floor(Number(e.weight));
      const r = this.#resultData(e, [low, low + w - 1]);
      low += w;
      return r;
    });
    const tableData = {
      name: s.name || t("Tables.NewName"), img: s.img, description: s.description,
      formula: s.formula?.trim() || `1d${low - 1}`, replacement: s.replacement, displayRoll: s.displayRoll
    };
    let table = s.uuid ? await fromUuid(s.uuid) : null;
    if (table && !table.pack) {
      await table.update(tableData);
      await table.deleteEmbeddedDocuments("TableResult", table.results.map(r => r.id));
      await table.createEmbeddedDocuments("TableResult", results);
    } else {
      table = await RollTable.implementation.create({ ...tableData, results });
    }
    this.state.uuid = table.uuid;
    ui.notifications.info(t("Tables.Saved", { name: table.name }));
    this.render();
  }

  static async #testRoll() {
    if (!this.state.uuid) return ui.notifications.warn(t("Tables.SaveFirst"));
    const table = await fromUuid(this.state.uuid);
    await table?.draw();
  }

  static async #previewBudget() {
    if (!this.state.uuid) return ui.notifications.warn(t("Tables.SaveFirst"));
    const A = adapter();
    const { items, currency, value } = await drawLoot(this.state.uuid, 1, { budget: this.budget });
    const list = items.map(i => `<li>${i.qty}× ${escapeHTML(i.item.name)}</li>`).join("") + (currency ? `<li>${A.formatMoney(currency)}</li>` : "");
    await chat(`<h3>${t("Tables.BudgetPreview", { budget: A.formatMoney(this.budget), value: A.formatMoney(value) })}</h3><ul>${list}</ul>`, { whisperGM: true });
  }
}
