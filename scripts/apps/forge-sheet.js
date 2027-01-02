/* Hoja para Tiendas, Contenedores y Tablones (sustituye a la del sistema sólo en estos actores) */
import {
  t, borrar, tpl, round2, enrich, getDragData, isForge, candidateActors, defaultActor, parseValue, confirm,
  editImage, escapeHTML, itemTypeLabel, randomId, hourOfDay, formatDuration, secondsPerDay, worldTime
} from "../core/utils.js";
import { call } from "../core/socket.js";
import { enabled } from "../core/features.js";
import { getList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import {
  forgeData, flagPath, makeEntry, mergeEntry, placeToken, showToPlayers, setContainerImage, inRange, priceFor, priceBadges,
  isShopOpen, refusesService
} from "../features/forge.js";
import { clientCheckout, clientHaggle, clientSell, restockShop, shopWallet } from "../features/shops.js";
import { getDefs } from "../features/resources.js";
import {
  clientUnlock, clientDetect, clientDisarm, clientOpen, clientTake, clientDeposit, clientTestTrap
} from "../features/containers.js";
import { distributeContainer, resultUuid } from "../features/loot.js";
import { shopRumors, clientBuyRumor, clientInvestigate } from "../features/rumors.js";
import { getQuests, patchQuest, boardQuests, clientAccept, STATUS_ICONS } from "../features/quests.js";
import { AFMixin } from "./base.js";
import { getMarket } from "../features/economy-sim.js";
import { QuestLog } from "./diary.js";
import { checkPicker, bindCheckPickers } from "./check-picker.js";
import { customContext } from "./collections.js";

const { HandlebarsApplicationMixin, DocumentSheetV2 } = foundry.applications.api;
const RARITIES = ["", "common", "uncommon", "rare", "veryRare", "legendary"];

export class ForgeActorSheet extends AFMixin(HandlebarsApplicationMixin(DocumentSheetV2)) {
  static DEFAULT_OPTIONS = {
    classes: ["adventure-forge", "af-sheet"],
    position: { width: 800, height: 760 },
    window: { resizable: true },
    viewPermission: CONST.DOCUMENT_OWNERSHIP_LEVELS.LIMITED,
    form: { handler: async () => {}, submitOnChange: false, closeOnSubmit: false },
    actions: {
      openTavern: async () => (await import("./tavern.js")).Tavern.open(),
      gmTab: ForgeActorSheet.#gmTab,
      togglePreview: ForgeActorSheet.#togglePreview,
      editImage: ForgeActorSheet.#editImage,
      viewEntry: ForgeActorSheet.#viewEntry,
      removeEntry: ForgeActorSheet.#removeEntry,
      toggleHidden: ForgeActorSheet.#toggleHidden,
      moveEntry: ForgeActorSheet.#moveEntry,
      sortEntries: ForgeActorSheet.#sortEntries,
      bulk: ForgeActorSheet.#bulk,
      selectAll: ForgeActorSheet.#selectAll,
      placeToken: ForgeActorSheet.#placeToken,
      showPlayers: ForgeActorSheet.#showPlayers,
      // Tienda
      addToCart: ForgeActorSheet.#addToCart,
      buyNow: ForgeActorSheet.#buyNow,
      cartRemove: ForgeActorSheet.#cartRemove,
      barterRemove: ForgeActorSheet.#barterRemove,
      checkout: ForgeActorSheet.#checkout,
      haggle: ForgeActorSheet.#haggle,
      resetHaggle: ForgeActorSheet.#resetHaggle,
      restock: ForgeActorSheet.#restock,
      addService: ForgeActorSheet.#addService,
      clearEntries: ForgeActorSheet.#clearEntries,
      undo: ForgeActorSheet.#undo,
      clearLog: ForgeActorSheet.#clearLog,
      buyRumor: ForgeActorSheet.#buyRumor,
      investigate: ForgeActorSheet.#investigate,
      // Contenedor
      unlock: ForgeActorSheet.#unlock,
      detectTrap: ForgeActorSheet.#detectTrap,
      disarmTrap: ForgeActorSheet.#disarmTrap,
      open: ForgeActorSheet.#open,
      closeContainer: ForgeActorSheet.#close,
      take: ForgeActorSheet.#take,
      takeAll: ForgeActorSheet.#takeAll,
      takeCurrency: ForgeActorSheet.#takeCurrency,
      testTrap: ForgeActorSheet.#testTrap,
      distribute: ForgeActorSheet.#distribute,
      clearMimic: ForgeActorSheet.#clearMimic,
      // Tablón
      acceptQuest: ForgeActorSheet.#acceptQuest,
      unpinQuest: ForgeActorSheet.#unpinQuest,
      openQuest: ForgeActorSheet.#openQuest
    }
  };

  static PARTS = {
    shop: { template: tpl("shop-sheet"), scrollable: [".af-scroll"] },
    container: { template: tpl("container-sheet"), scrollable: [".af-scroll"] },
    board: { template: tpl("board-sheet"), scrollable: [".af-scroll"] }
  };

  _gmTab = "inventory";
  _preview = false;
  _actorId = null;
  _search = "";
  _typeFilter = "";
  _cart = new Map();
  _barter = [];

  get kind() { return isForge(this.document) ?? "container"; }
  get data() { return forgeData(this.document); }
  get title() { return this.document.name; }
  get asGM() { return game.user.isGM && !this._preview; }

  get buyer() {
    const list = candidateActors();
    return list.find(a => a.id === this._actorId) ?? defaultActor();
  }

  /** Los jugadores no editan el actor pero sí usan los botones: no desactivar el formulario. */
  _toggleDisabled() {}

  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    return { [this.kind]: parts[this.kind] };
  }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const data = this.data;
    const A = adapter();
    const actor = this.buyer;
    const isGM = this.asGM;
    Object.assign(ctx, {
      kind: this.kind,
      forge: this.document,
      d: data,
      isGM,
      realGM: game.user.isGM,
      preview: this._preview,
      gmTab: this._gmTab,
      actor,
      actors: candidateActors().map(a => ({ id: a.id, name: a.name, selected: a.id === actor?.id })),
      funds: null,
      descriptionHTML: await enrich(data.description),
      search: this._search,
      custom: customContext(this.kind, data.custom, { forPlayer: !isGM }),
      features: { factions: enabled("factions"), economy: enabled("economy"), rumors: enabled("rumors"), loot: enabled("loot"), tables: enabled("tables") }
    });
    if (this.kind === "shop") await this.#prepareShop(ctx, data, actor);
    else if (this.kind === "board") this.#prepareBoard(ctx);
    else this.#prepareContainer(ctx, data);
    return ctx;
  }

  #entryView(e, extra = {}) {
    return {
      ...e,
      typeLabel: e.kind === "service" ? t("Shop.Service") : itemTypeLabel(e.type),
      rarityLabel: e.rarity ? t(`Rarity.${e.rarity}`) : "",
      tooltip: e.description ? escapeHTML(e.description) : "",
      ...extra
    };
  }

  async #prepareShop(ctx, shop, actor) {
    const A = adapter();
    const W = shopWallet(shop);
    const money = v => W.format(v);
    ctx.funds = W.none || !actor ? null : money(W.get(actor));
    ctx.walletIcon = W.def ? null : "fa-coins";
    ctx.walletImg = W.def?.img ?? null;
    ctx.currencyName = W.def?.name ?? null;
    ctx.resourceCurrencies = enabled("resources") ? getDefs().map(d => ({ id: d.id, name: `${d.name} (${t(`Resource.Scope.${d.scope}`)})`, selected: d.id === shop.currency })) : [];
    const types = new Set();
    ctx.entries = shop.entries.filter(e => ctx.isGM || !e.hidden).map(e => {
      types.add(e.type || "service");
      const final = W.price(priceFor(this.document, shop, e, actor));
      return this.#entryView(e, {
        finalPrice: money(final),
        stock: e.qty < 0 ? "∞" : e.qty,
        soldOut: e.qty === 0,
        maxQty: e.qty < 0 ? 99 : e.qty,
        inCart: this._cart.get(e.id) ?? 0,
        isService: e.kind === "service",
        rarities: RARITIES.map(r => ({ value: r, label: r ? t(`Rarity.${r}`) : "—", selected: r === e.rarity }))
      });
    });
    ctx.types = [...types].map(ty => ({ value: ty, label: ty === "service" ? t("Shop.Service") : itemTypeLabel(ty), selected: ty === this._typeFilter }));
    ctx.isOpen = isShopOpen(shop);
    ctx.hoursText = shop.hours.enabled ? t("Shop.Hours", { open: shop.hours.open, close: shop.hours.close }) : null;
    ctx.refused = actor && refusesService(shop, actor);
    ctx.badges = priceBadges(shop, actor);
    ctx.isTavern = enabled("tavern") && /taberna|tavern|posada|inn|mes[oó]n|cantina/i.test(`${shop.tags ?? ""} ${this.document?.name ?? ""}`);
    ctx.haggleResult = actor ? shop.haggle.results?.[actor.id] : null;
    ctx.canHaggle = shop.haggle.enabled && actor && !(shop.haggle.once && ctx.haggleResult);
    ctx.shopFunds = shop.funds === null || shop.funds === undefined ? null : money(shop.funds);
    ctx.sellPct = Math.round(shop.sellRatio * 100);

    // Carrito y trueque: se descartan artículos que ya no existen y se ajusta a las existencias actuales
    for (const [id, qty] of this._cart) {
      const e = shop.entries.find(x => x.id === id);
      if (!e || e.qty === 0 || (e.hidden && !ctx.isGM)) this._cart.delete(id);
      else if (e.qty > 0 && qty > e.qty) this._cart.set(id, e.qty);
    }
    let gross = 0;
    ctx.cart = [...this._cart.entries()].map(([id, qty]) => {
      const e = shop.entries.find(x => x.id === id);
      if (!e) return null;
      const total = round2(W.price(priceFor(this.document, shop, e, actor)) * qty);
      gross += total;
      return { id, name: e.name, img: e.img, qty, total: money(total) };
    }).filter(Boolean);
    let credit = 0;
    ctx.barter = this._barter.map(b => {
      const value = round2(W.price(priceFor(this.document, shop, { name: b.name, type: b.type, price: b.price }, actor, { selling: true })) * b.qty);
      credit += value;
      return { ...b, value: money(value) };
    });
    ctx.cartGross = money(gross);
    ctx.cartCredit = credit ? money(credit) : null;
    ctx.cartTotal = money(Math.max(0, gross - credit));
    ctx.cartAffordable = !actor || W.get(actor) + 0.001 >= Math.max(0, gross - credit);

    // Rumores
    ctx.rumors = ctx.features.rumors && shop.rumors ? shopRumors(this.document, actor).map(r => ({ ...r, priceText: r.price ? A.formatMoney(r.price) : null })) : [];

    if (ctx.realGM) {
      ctx.tables = game.tables.map(tb => ({ value: tb.uuid, label: tb.name, selected: tb.uuid === shop.restock.table }));
      ctx.factions = getList("factions").map(f => ({ value: f.id, label: f.name, selected: f.id === shop.faction }));
      ctx.regions = enabled("market") ? getMarket().regions.map(r => ({ id: r.id, name: r.name })) : [];
      ctx.hagglePicker = checkPicker(shop.haggle.check, 'data-field="haggle.check"', { purpose: "haggle" });
      ctx.log = (shop.log ?? []).map(l => ({
        ...l,
        when: new Date(l.t).toLocaleString(game.i18n.lang),
        itemsText: l.items.map(i => `${i.qty}× ${i.name}`).join(", "),
        totalText: shopWallet(shop, l.currency ?? "").format(l.total),
        isBuy: l.type === "buy"
      }));
      ctx.restockText = shop.restock.everyDays > 0 && shop.restock.last
        ? formatDuration(shop.restock.last + shop.restock.everyDays * secondsPerDay() - worldTime()) : null;
      ctx.hourNow = hourOfDay();
    }
  }

  #prepareContainer(ctx, c) {
    const A = adapter();
    ctx.showContents = ctx.isGM || c.opened || !c.hideUntilOpen;
    ctx.canTake = c.opened || ctx.isGM;
    ctx.entries = c.entries.map(e => this.#entryView(e));
    ctx.currencyText = c.currency > 0 ? A.formatMoney(c.currency) : null;
    ctx.trapVisible = c.trap.enabled && (ctx.isGM || (c.trap.detected && c.trap.armed));
    ctx.statusIcon = c.opened ? "fa-box-open" : c.locked ? "fa-lock" : "fa-box";
    ctx.statusText = t(c.opened ? "Container.StateOpen" : c.locked ? "Container.StateLocked" : "Container.StateClosed");
    ctx.lockProgress = c.locked && c.lock.count > 1 ? `${c.lock.progress}/${c.lock.count}` : null;
    if (c.capacity.items || c.capacity.weight) {
      const w = round2(c.entries.reduce((s, e) => s + A.weight(e.data ?? {}) * e.qty, 0));
      ctx.capacityText = [c.capacity.items ? `${c.entries.length}/${c.capacity.items}` : null, c.capacity.weight ? `${w}/${c.capacity.weight}` : null].filter(Boolean).join(" · ");
    }
    if (ctx.realGM) {
      ctx.pickers = {
        lock: checkPicker(c.lock.check, 'data-field="lock.check"', { purpose: "lock", allowNone: true }),
        detect: checkPicker(c.trap.detectCheck, 'data-field="trap.detectCheck"', { purpose: "detect" }),
        disarm: checkPicker(c.trap.disarmCheck, 'data-field="trap.disarmCheck"', { purpose: "disarm" }),
        save: checkPicker(c.trap.saveCheck, 'data-field="trap.saveCheck"', { purpose: "save", allowNone: true })
      };
      ctx.mimicName = c.mimic.actorUuid ? (fromUuidSync(c.mimic.actorUuid)?.name ?? c.mimic.actorUuid) : null;
    }
  }

  #prepareBoard(ctx) {
    const quests = ctx.isGM ? getQuests().filter(q => q.board === this.document.id) : boardQuests(this.document);
    ctx.quests = quests.map(q => ({ ...q, icon: STATUS_ICONS[q.status], statusLabel: t(`Quest.Status.${q.status}`), canAccept: q.status === "available" && ctx.d.allowAccept }));
    if (ctx.realGM) {
      ctx.unpinned = getQuests().filter(q => q.board !== this.document.id && ["available", "hidden"].includes(q.status)).map(q => ({ id: q.id, title: q.title }));
    }
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
    this.element.addEventListener("dragstart", ev => this.#onDragStart(ev));
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const el = this.element;
    el.querySelector("[data-select-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this.render(); });

    // Filtros sin re-render (conserva el foco)
    const applyFilter = () => {
      const q = this._search.toLowerCase();
      for (const row of el.querySelectorAll("[data-entry-row]")) {
        const okName = !q || row.dataset.name.toLowerCase().includes(q);
        const okType = !this._typeFilter || row.dataset.type === this._typeFilter;
        row.hidden = !(okName && okType);
      }
    };
    el.querySelector("[data-search]")?.addEventListener("input", ev => { this._search = ev.currentTarget.value; applyFilter(); });
    el.querySelector("[data-type-filter]")?.addEventListener("change", ev => { this._typeFilter = ev.currentTarget.value; applyFilter(); });
    applyFilter();

    if (!game.user.isGM) return;
    bindCheckPickers(el);
    for (const input of el.querySelectorAll("[data-field]")) input.addEventListener("change", ev => this.#onFieldChange(ev));
    for (const input of el.querySelectorAll("[data-entry-field]")) input.addEventListener("change", ev => this.#onEntryFieldChange(ev));
    for (const input of el.querySelectorAll("[data-custom]")) input.addEventListener("change", ev => {
      const i = ev.currentTarget;
      this.document.update({ [flagPath(this.kind, `custom.${i.dataset.custom}`)]: parseValue(i) });
    });
    el.querySelector("[data-name-field]")?.addEventListener("change", ev => {
      const name = ev.currentTarget.value.trim();
      if (name) this.document.update({ name, "prototypeToken.name": name });
    });
    el.querySelector("[data-pin-quest]")?.addEventListener("change", async ev => {
      const id = ev.currentTarget.value;
      if (id) await patchQuest(id, q => { q.board = this.document.id; if (q.status === "hidden") q.status = "available"; });
      this.render();
    });
  }

  /* ---------------- Edición del GM ---------------- */

  async #onFieldChange(ev) {
    const input = ev.currentTarget;
    const field = input.dataset.field;
    const value = parseValue(input);
    const update = { [flagPath(this.kind, field)]: value };
    if (field === "lock.enabled") update[flagPath("container", "locked")] = value;
    await this.document.update(update);
    if (field === "imgOpen" || field === "imgClosed") await setContainerImage(this.document, this.data.opened);
  }

  async #onEntryFieldChange(ev) {
    const input = ev.currentTarget;
    const id = input.closest("[data-entry-id]")?.dataset.entryId;
    const entries = this.data.entries;
    const entry = entries.find(e => e.id === id);
    if (!entry) return;
    entry[input.dataset.entryField] = parseValue(input);
    await this.#saveEntries(entries);
  }

  #saveEntries(entries) {
    return this.document.update({ [flagPath(this.kind, "entries")]: entries });
  }

  /* ---------------- Arrastrar ---------------- */

  #onDragStart(ev) {
    const row = ev.target.closest?.("[data-entry-row]");
    if (!row || !ev.dataTransfer) return;
    ev.dataTransfer.setData("text/plain", JSON.stringify({ type: "AdventureForgeEntry", forgeUuid: this.document.uuid, entryId: row.dataset.entryId }));
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = getDragData(event);
    if (!data?.type) return;
    // Reordenar dentro de la propia hoja (GM)
    if (data.type === "AdventureForgeEntry" && data.forgeUuid === this.document.uuid) {
      if (!this.asGM) return;
      const targetRow = event.target.closest?.("[data-entry-row]");
      if (!targetRow) return;
      const entries = this.data.entries;
      const from = entries.findIndex(e => e.id === data.entryId);
      const to = entries.findIndex(e => e.id === targetRow.dataset.entryId);
      if (from < 0 || to < 0 || from === to) return;
      const [moved] = entries.splice(from, 1);
      entries.splice(to, 0, moved);
      return this.#saveEntries(entries);
    }
    if (this.kind === "container" && data.type === "Actor" && this.asGM && event.target.closest?.("[data-mimic-drop]")) {
      return this.document.update({ [flagPath("container", "mimic.actorUuid")]: data.uuid, [flagPath("container", "mimic.enabled")]: true });
    }
    if (this.asGM && !event.altKey) return this.#gmDrop(data);
    if (data.type !== "Item") return;
    const item = await fromUuid(data.uuid);
    if (!item?.parent?.isOwner || isForge(item.parent)) return ui.notifications.warn(t("Errors.DropOwnItem"));
    if (!inRange(item.parent, this.document)) return ui.notifications.warn(t("Errors.TooFar"));
    if (this.kind === "shop") {
      if (event.target.closest?.("[data-barter-drop]")) return this.#addBarter(item);
      return clientSell(this.document, item);
    }
    if (this.kind === "container") return clientDeposit(this.document, item);
  }

  async #gmDrop(data) {
    if (this.kind === "board") return;
    const doc = data.uuid ? await fromUuid(data.uuid) : null;
    if (!doc) return;
    const items = [];
    if (doc.documentName === "Item") items.push(doc);
    else if (doc.documentName === "Folder" && doc.type === "Item") items.push(...(doc.contents ?? []).filter(d => d.documentName === "Item"));
    else if (doc.documentName === "RollTable") {
      for (const r of doc.results) {
        const u = resultUuid(r);
        const d = u ? await fromUuid(u) : null;
        if (d?.documentName === "Item") items.push(d);
      }
    }
    if (!items.length) return;
    const entries = this.data.entries;
    const A = adapter();
    for (const item of items) mergeEntry(entries, makeEntry(item, { qty: this.kind === "shop" ? 1 : A.getQuantity(item) }));
    await this.#saveEntries(entries);
    ui.notifications.info(t("Notify.ItemsAdded", { n: items.length }));
  }

  #addBarter(item) {
    if (!this.data.barter) return ui.notifications.warn(t("Errors.NoBarter"));
    const A = adapter();
    if (!this._barter.some(b => b.uuid === item.uuid)) {
      this._barter.push({ uuid: item.uuid, name: item.name, img: item.img, type: item.type, price: A.getPrice(item), qty: 1, max: A.getQuantity(item) });
    }
    this.render();
  }

  /* ---------------- Utilidades ---------------- */

  #requireActor() {
    const actor = this.buyer;
    if (!actor) { ui.notifications.warn(t("Errors.NoActor")); return null; }
    if (!inRange(actor, this.document)) { ui.notifications.warn(t("Errors.TooFar")); return null; }
    return actor;
  }

  #entryId(target) { return target.closest("[data-entry-id]")?.dataset.entryId; }
  #entry(target) { return this.data.entries.find(e => e.id === this.#entryId(target)); }

  /* ---------------- Acciones comunes ---------------- */

  static #gmTab(event, target) { this._gmTab = target.dataset.tab; this.render(); }
  static #togglePreview() { this._preview = !this._preview; this.render(); }

  static #editImage(event, target) {
    const field = target.dataset.target ?? "img";
    const current = field === "img" ? this.document.img : this.data[field];
    editImage(current, async path => {
      if (field === "img") await this.document.update({ img: path, "prototypeToken.texture.src": path });
      else {
        await this.document.update({ [flagPath(this.kind, field)]: path });
        if (this.kind === "container") await setContainerImage(this.document, this.data.opened);
      }
    });
  }

  static async #viewEntry(event, target) {
    const entry = this.#entry(target);
    if (!entry || entry.kind === "service") return;
    let doc = entry.uuid ? await fromUuid(entry.uuid).catch(() => null) : null;
    if (!doc && entry.data) doc = new CONFIG.Item.documentClass(entry.data);
    doc?.sheet.render({ force: true });
  }

  static async #removeEntry(event, target) {
    const id = this.#entryId(target);
    await this.#saveEntries(this.data.entries.filter(e => e.id !== id));
  }

  static async #toggleHidden(event, target) {
    const entries = this.data.entries;
    const e = entries.find(x => x.id === this.#entryId(target));
    if (!e) return;
    e.hidden = !e.hidden;
    await this.#saveEntries(entries);
  }

  static async #moveEntry(event, target) {
    const entries = this.data.entries;
    const i = entries.findIndex(e => e.id === this.#entryId(target));
    const j = i + (target.dataset.dir === "up" ? -1 : 1);
    if (i < 0 || j < 0 || j >= entries.length) return;
    [entries[i], entries[j]] = [entries[j], entries[i]];
    await this.#saveEntries(entries);
  }

  static async #sortEntries() {
    const entries = this.data.entries.sort((a, b) => (a.kind.localeCompare(b.kind)) || itemTypeLabel(a.type).localeCompare(itemTypeLabel(b.type)) || a.name.localeCompare(b.name));
    await this.#saveEntries(entries);
  }

  static #selectAll() {
    const boxes = [...this.element.querySelectorAll("[data-bulk-select]")];
    const all = boxes.every(b => b.checked);
    boxes.forEach(b => { b.checked = !all; });
  }

  /** Edición en lote: precio %, ocultar, mostrar, borrar. */
  static async #bulk(event, target) {
    const ids = [...this.element.querySelectorAll("[data-bulk-select]:checked")].map(b => b.closest("[data-entry-id]").dataset.entryId);
    if (!ids.length) return ui.notifications.warn(t("Shop.BulkNone"));
    const op = target.dataset.op;
    let entries = this.data.entries;
    if (op === "price") {
      const pct = Number(this.element.querySelector("[data-bulk-pct]")?.value) || 0;
      for (const e of entries) if (ids.includes(e.id)) e.price = round2(e.price * (1 + pct / 100));
    } else if (op === "hide" || op === "show") {
      for (const e of entries) if (ids.includes(e.id)) e.hidden = op === "hide";
    } else if (op === "delete") {
      if (!(await confirm(t("Common.Delete"), t("Common.ConfirmDelete")))) return;
      entries = entries.filter(e => !ids.includes(e.id));
    }
    await this.#saveEntries(entries);
  }

  static async #placeToken() { await placeToken(this.document, { hidden: this.kind === "container" && this.data.hiddenDC !== null }); }
  static #showPlayers() { showToPlayers(this.document); }

  /* ---------------- Tienda ---------------- */

  static #addToCart(event, target) {
    const e = this.#entry(target);
    if (!e) return;
    const qty = Number(target.closest("[data-entry-row]")?.querySelector(".af-qty")?.value) || 1;
    const now = (this._cart.get(e.id) ?? 0) + qty;
    this._cart.set(e.id, e.qty >= 0 ? Math.min(now, e.qty) : now);
    this.render();
  }

  static async #buyNow(event, target) {
    const actor = this.#requireActor();
    const e = this.#entry(target);
    if (!actor || !e) return;
    const qty = Number(target.closest("[data-entry-row]")?.querySelector(".af-qty")?.value) || 1;
    await clientCheckout(this.document, actor, new Map([[e.id, qty]]));
  }

  static #cartRemove(event, target) { this._cart.delete(target.closest("[data-cart-id]").dataset.cartId); this.render(); }
  static #barterRemove(event, target) {
    const uuid = target.closest("[data-barter-uuid]").dataset.barterUuid;
    this._barter = this._barter.filter(b => b.uuid !== uuid);
    this.render();
  }

  static async #checkout() {
    const actor = this.#requireActor();
    if (!actor || !this._cart.size) return;
    for (const input of this.element.querySelectorAll("[data-barter-qty]")) {
      const b = this._barter.find(x => x.uuid === input.dataset.barterQty);
      if (b) b.qty = Math.min(b.max, Math.max(1, Number(input.value) || 1));
    }
    const res = await clientCheckout(this.document, actor, this._cart, this._barter.map(b => ({ itemUuid: b.uuid, qty: b.qty })));
    if (res) {
      this._cart.clear();
      this._barter = [];
      if (res.orders) ui.notifications.info(t("Notify.Ordered", { n: res.orders }));
      this.render();
    }
  }

  static async #haggle() {
    const actor = this.#requireActor();
    if (actor) await clientHaggle(this.document, actor);
  }

  static async #resetHaggle() {
    await this.document.update(borrar(flagPath("shop", "haggle"), "results"));
  }

  static async #restock() {
    try { await restockShop(this.document); } catch (err) { ui.notifications.warn(err.message); }
  }

  static async #addService() {
    const entries = this.data.entries;
    entries.push({ ...makeEntry({ name: t("Shop.NewService"), img: "icons/svg/sun.svg", type: "" }, { kind: "service", price: 1, qty: -1 }), id: randomId() });
    await this.#saveEntries(entries);
  }

  static async #clearEntries() {
    if (!(await confirm(t("Common.ClearAll"), t("Common.ConfirmClear")))) return;
    await this.#saveEntries([]);
  }

  static async #undo(event, target) {
    if (!(await confirm(t("Shop.Undo"), t("Shop.UndoConfirm")))) return;
    await call("undoShop", { shopUuid: this.document.uuid, logId: target.closest("[data-log-id]").dataset.logId });
  }

  static async #clearLog() {
    await this.document.update({ [flagPath("shop", "log")]: [] });
  }

  static async #buyRumor(event, target) {
    const actor = this.#requireActor();
    const r = getList("rumors").find(x => x.id === target.closest("[data-rumor-id]").dataset.rumorId);
    if (actor && r) await clientBuyRumor(r, actor);
    this.render();
  }

  static async #investigate(event, target) {
    const actor = this.#requireActor();
    const r = getList("rumors").find(x => x.id === target.closest("[data-rumor-id]").dataset.rumorId);
    if (actor && r) await clientInvestigate(r, actor);
    this.render();
  }

  /* ---------------- Contenedor ---------------- */

  static async #unlock() { const a = this.#requireActor(); if (a) await clientUnlock(this.document, a); }
  static async #detectTrap() { const a = this.#requireActor(); if (a) await clientDetect(this.document, a); }
  static async #disarmTrap() { const a = this.#requireActor(); if (a) await clientDisarm(this.document, a); }

  static async #open() {
    const actor = game.user.isGM ? this.buyer : this.#requireActor();
    if (!actor && !game.user.isGM) return;
    await clientOpen(this.document, actor);
  }

  static async #close() { await call("closeContainer", { containerUuid: this.document.uuid }); }

  static async #take(event, target) {
    const actor = this.#requireActor();
    const entry = this.#entry(target);
    if (actor && entry) await clientTake(this.document, actor, entry);
  }

  static async #takeAll() {
    const a = this.#requireActor();
    if (a) await call("take", { containerUuid: this.document.uuid, all: true, actorUuid: a.uuid });
  }

  static async #takeCurrency() {
    const a = this.#requireActor();
    if (a) await call("takeCurrency", { containerUuid: this.document.uuid, actorUuid: a.uuid });
  }

  static async #testTrap() {
    if (!this.data.trap.enabled) return;
    if (await confirm(t("Container.TestTrap"), t("Container.TestTrapHint", { name: escapeHTML(this.document.name) }))) {
      await clientTestTrap(this.document, this.buyer);
    }
  }

  static async #distribute() { await distributeContainer(this.document); }

  static async #clearMimic() {
    await this.document.update({ [flagPath("container", "mimic.actorUuid")]: "", [flagPath("container", "mimic.enabled")]: false });
  }

  /* ---------------- Tablón ---------------- */

  static async #acceptQuest(event, target) {
    const actor = this.#requireActor();
    if (actor) await clientAccept(this.document, actor, target.closest("[data-quest-id]").dataset.questId);
  }

  static async #unpinQuest(event, target) {
    await patchQuest(target.closest("[data-quest-id]").dataset.questId, q => { q.board = ""; });
    this.render();
  }

  static async #openQuest(event, target) {
    QuestLog.open(target.closest("[data-quest-id]").dataset.questId);
  }
}

