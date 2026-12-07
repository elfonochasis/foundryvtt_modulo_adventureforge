/* Panel central del GM: todas las herramientas del módulo en un solo sitio */
import {
  MODULE_ID, t, tpl, partyActors, round2, confirm, escapeHTML, editImage, getDragData, parseValue, setting
} from "../core/utils.js";
import { enabled } from "../core/features.js";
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
import { AFMixin } from "./base.js";
import { COLLECTIONS } from "./collections.js";
import { checkPicker, bindCheckPickers } from "./check-picker.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const TABS = [
  { id: "shops", icon: "fa-store", feature: "shops" },
  { id: "containers", icon: "fa-box-open", feature: "containers" },
  { id: "boards", icon: "fa-thumbtack", feature: "board" },
  { id: "quests", icon: "fa-scroll", feature: "quests" },
  { id: "tables", icon: "fa-table-list", feature: "tables" },
  { id: "economyEvents", icon: "fa-chart-line", feature: "economy" },
  { id: "factions", icon: "fa-flag", feature: "factions" },
  { id: "relations", icon: "fa-people-arrows", feature: "relations" },
  { id: "rumors", icon: "fa-ear-listen", feature: "rumors" },
  { id: "recipes", icon: "fa-hammer", feature: "crafting" },
  { id: "downtime", icon: "fa-mug-hot", feature: "downtime" },
  { id: "achievements", icon: "fa-trophy", feature: "achievements" },
  { id: "travel", icon: "fa-route", feature: "travel" },
  { id: "bank", icon: "fa-building-columns", feature: "bank" },
  { id: "wallets", icon: "fa-coins", feature: "wallets" },
  { id: "customFields", icon: "fa-sliders", feature: null },
  { id: "data", icon: "fa-database", feature: null }
];

export class ForgeHub extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["forge", "quests", "factions", "relations", "rumors", "recipes", "downtime", "achievements", "terrains", "economyEvents", "bank", "collections", "activity"];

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
      openConfig: ForgeHub.#openConfig
    }
  };

  static PARTS = { main: { template: tpl("hub"), scrollable: [".af-hub-content"] } };

  _tab = "shops";
  _search = "";

  async _prepareContext() {
    const tabs = TABS.filter(x => !x.feature || enabled(x.feature)).map(x => ({ ...x, label: t(`Hub.Tab.${x.id}`), active: x.id === this._tab }));
    if (!tabs.some(x => x.active)) { this._tab = tabs[0].id; tabs[0].active = true; }
    const A = adapter();
    const ctx = { tab: this._tab, tabs, search: this._search, currencyMode: A.moneyMode, currency: A.currencyLabel() };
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
      case "data":
        ctx.activity = activitySince(setting("sessionStart") || 0).slice(-40).reverse().map(e => ({ ...e, when: new Date(e.t).toLocaleTimeString(game.i18n.lang) }));
        ctx.sessionStart = setting("sessionStart") ? new Date(setting("sessionStart")).toLocaleString(game.i18n.lang) : null;
        ctx.adapterLabel = game.i18n.localize(adapter().constructor.label);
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
        fields: def.fields.filter(f => f.type !== "image").map(f => {
          const value = item[f.name];
          const v = { ...f, label: L(f.label), hint: L(f.hint), value, [`is_${f.type}`]: true };
          if (f.type === "select") v.options = Object.entries(f.options()).map(([val, label]) => ({ value: val, label, selected: String(val) === String(value ?? "") }));
          if (f.type === "check") v.picker = checkPicker(value, `data-coll-field="${f.name}"`, { purpose: f.purpose });
          if (f.type === "pairs") v.rows = (value ?? []).map((p, i) => ({ ...p, index: i }));
          if (f.type === "actors") v.actors = party.map(a => ({ id: a.id, name: a.name, checked: (value ?? []).includes(a.id) }));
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
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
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
    for (const input of el.querySelectorAll("[data-pair-field]")) {
      input.addEventListener("change", ev => {
        const i = ev.currentTarget;
        const field = i.closest("[data-pairs]").dataset.pairs;
        const idx = Number(i.dataset.index);
        const value = i.dataset.pairField === "qty" ? Math.max(1, Number(i.value) || 1) : i.value;
        this.#collPatch(i, item => { if (item[field]?.[idx]) item[field][idx][i.dataset.pairField] = value; });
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
    }
  }

  /* ---------------- Acciones ---------------- */

  static #tab(event, target) { this._tab = target.dataset.tab; this.render(); }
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

  static #openSettings() {
    const SC = foundry.applications.settings?.SettingsConfig;
    if (SC) new SC().render({ force: true });
  }

  static async #openConfig() {
    const { ForgeConfig } = await import("./config.js");
    new ForgeConfig().render({ force: true });
  }
}

