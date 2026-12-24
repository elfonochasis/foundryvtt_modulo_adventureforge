/**
 * Editor de acontecimientos (v2.21): lista por ámbito y ficha con condiciones, texto, efectos y opciones.
 */
import { t, tpl, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { AFMixin } from "./base.js";
import { adapter } from "../adapters/index.js";
import { newEventDef, newEffect, newChoice, loadEventPack, testEvent, editorOptions, EFFECT_TARGETS } from "../features/life-events.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const NEEDS_VALUE = new Set(["money", "xp", "damage", "injury", "item", "reputation", "resource", "letter", "rumor", "quest", "stability", "unrest", "population", "clock", "market", "message"]);
const NEEDS_AMOUNT = { injury: "Events.Days", item: "Events.Qty", letter: "Events.Days", threat: "Events.Level" };
const TEXT_REF = new Set(["letter"]);

export class EventEditor extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-event-editor",
    classes: ["adventure-forge", "af-event-editor"],
    position: { width: 1060, height: 760 },
    window: { title: "AF.Events.Editor", icon: "fa-solid fa-bolt", resizable: true },
    actions: {
      select: function (event, target) { this._sel = target.dataset.id; this.render(); },
      scope: function (event, target) { this._scope = target.dataset.scope; this.render(); },
      add: EventEditor.#add,
      duplicate: EventEditor.#duplicate,
      remove: EventEditor.#remove,
      test: async function () { if (this._sel) { const r = await testEvent(this._sel); ui.notifications.info(r ? t("Events.Tested") : t("Events.TestFailed")); } },
      addEffect: function (event, target) { this.#edit(d => { const l = foundry.utils.getProperty(d, target.dataset.list) ?? []; l.push(newEffect("message")); foundry.utils.setProperty(d, target.dataset.list, l); }); },
      removeEffect: function (event, target) { this.#edit(d => { foundry.utils.getProperty(d, target.dataset.list).splice(Number(target.dataset.index), 1); }); },
      addChoice: function () { this.#edit(d => { (d.choices ??= []).push(newChoice()); }); },
      removeChoice: function (event, target) { this.#edit(d => { d.choices.splice(Number(target.dataset.index), 1); }); },
      loadPack: async function () { const n = await loadEventPack(); ui.notifications.info(t("Events.PackLoaded", { n })); },
      resetPack: async function () {
        const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: t("Events.ResetPack") }, content: `<p>${t("Events.ResetPackHint")}</p>` });
        if (ok) { await loadEventPack({ replace: true }); ui.notifications.info(t("Events.PackReset")); }
      },
      exportJson: function () { foundry.utils.saveDataToFile(JSON.stringify(getList("lifeEvents"), null, 2), "text/json", "adventure-forge-events.json"); },
      importJson: EventEditor.#import
    }
  };
  static PARTS = { main: { template: tpl("event-editor"), scrollable: [".af-ev-list ul", ".af-ev-form"] } };
  static refreshOn = ["lifeEvents", "living"];

  _sel = null;
  _scope = "all";
  _query = "";

  static open() {
    if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("AF.Errors.GMOnly"));
    import("../features/life-events.js").then(m => m.syncEventPack()).catch(() => null);
    return (foundry.applications.instances.get("af-event-editor") ?? new EventEditor()).render({ force: true });
  }

  async _prepareContext() {
    const O = editorOptions();
    const list = getList("lifeEvents");
    if (!this._sel || !list.some(d => d.id === this._sel)) this._sel = list[0]?.id ?? null;
    const q = this._query.toLowerCase();
    const shown = list.filter(d => this._scope === "all" || d.scope === this._scope);
    const def = list.find(d => d.id === this._sel) ?? null;
    let resDefs = [], factions = [], clocks = [];
    try { resDefs = getList("resourceDefs"); factions = getList("factions"); clocks = getList("clocks"); } catch { /* sin colecciones */ }
    const refOptions = (type, ref) => {
      const mk = (arr, blank = null) => [...(blank ? [{ value: "", label: blank }] : []), ...arr].map(o => ({ ...o, selected: o.value === ref }));
      switch (type) {
        case "resource": return mk(resDefs.map(r => ({ value: r.id, label: r.name })), "—");
        case "reputation": return mk(factions.map(f => ({ value: f.id, label: f.name })), t("Events.RealmOrRandom"));
        case "clock": return mk(clocks.map(c => ({ value: c.id, label: c.name })), "—");
        case "threat": return mk(O.threatKinds.map(k => ({ value: k, label: t(`Threat.Kind.${k}`) })));
        case "market": return mk(O.marketKinds.map(k => ({ value: k, label: t(`Events.Market.${k}`) })));
        case "weather": return mk(O.weathers.map(k => ({ value: k, label: t(`Weather.${k}`) })));
        default: return null;
      }
    };
    const fx = (arr, path) => (arr ?? []).map((e, index) => ({
      ...e, index, path: `${path}.${index}`, list: path,
      types: O.types.map(k => ({ value: k, label: t(`Events.Type.${k}`), selected: k === e.type })),
      targets: (EFFECT_TARGETS[e.type] ?? []).map(k => ({ value: k, label: t(`Events.Target.${k}`), selected: k === e.target })),
      refs: refOptions(e.type, e.ref), textRef: TEXT_REF.has(e.type), needsValue: NEEDS_VALUE.has(e.type),
      amountLabel: NEEDS_AMOUNT[e.type] ? t(NEEDS_AMOUNT[e.type]) : "", valueHint: t(`Events.ValueHint.${e.type}`)
    }));
    const counts = Object.fromEntries(["all", ...O.scopes].map(s => [s, s === "all" ? list.length : list.filter(d => d.scope === s).length]));
    return {
      scopes: ["all", ...O.scopes].map(s => ({ key: s, label: t(s === "all" ? "Events.All" : `Events.Scope.${s}`), count: counts[s], active: s === this._scope })),
      list: shown.map(d => ({ id: d.id, name: d.name, search: `${d.name} ${d.text}`.toLowerCase(), hidden: !!q && !`${d.name} ${d.text}`.toLowerCase().includes(q), icon: d.icon || "fa-star", scope: t(`Events.Scope.${d.scope}`), off: d.enabled === false, active: d.id === this._sel, choices: d.choices?.length ?? 0 })),
      query: this._query,
      def: def ? {
        ...def,
        scopeOptions: O.scopes.map(s => ({ value: s, label: t(`Events.Scope.${s}`), selected: s === def.scope })),
        visOptions: ["gm", "owner", "all"].map(v => ({ value: v, label: t(`Events.Vis.${v}`), selected: v === (def.visibility ?? "owner") })),
        locOptions: O.locations.map(v => ({ value: v, label: t(`Events.Loc.${v}`), selected: v === (def.cond?.location ?? "any") })),
        seasons: [0, 1, 2, 3].map(i => ({ i, label: t(`Weather.Season.${i}`), on: (def.cond?.seasons ?? []).map(Number).includes(i) })),
        personal: def.scope === "character",
        effectsView: fx(def.effects, "effects"),
        choicesView: (def.choices ?? []).map((c, index) => ({ ...c, index, number: index + 1, effectsView: fx(c.effects, `choices.${index}.effects`), failView: fx(c.fail, `choices.${index}.fail`) })),
        checkOptions: [{ value: "", label: t("Events.NoCheck") }, { value: "1d20", label: "1d20" }, ...adapter().checkOptions()]
      } : null,
      settings: { perPeriod: setting("eventsWorldPerPeriod") ?? 1, party: setting("eventsPartyChance") ?? 40, character: setting("eventsCharacterChance") ?? 15 }
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    // Búsqueda sin redibujar, para no perder el foco mientras se escribe
    el.querySelector("[data-ev-search]")?.addEventListener("input", ev => {
      this._query = ev.currentTarget.value;
      const q = this._query.toLowerCase();
      for (const li of el.querySelectorAll(".af-ev-list li[data-search]")) li.hidden = !!q && !li.dataset.search.includes(q);
    });
    for (const inp of el.querySelectorAll("[data-f]")) inp.addEventListener("change", ev => this.#field(ev.currentTarget));
    for (const inp of el.querySelectorAll("[data-season]")) inp.addEventListener("change", ev => {
      const i = Number(ev.currentTarget.dataset.season), on = ev.currentTarget.checked;
      this.#edit(d => { const s = new Set((d.cond?.seasons ?? []).map(Number)); if (on) s.add(i); else s.delete(i); d.cond = { ...(d.cond ?? {}), seasons: [...s].sort() }; });
    });
    for (const inp of el.querySelectorAll("[data-ev-setting]")) inp.addEventListener("change", ev => game.settings.set(MODULE_ID, ev.currentTarget.dataset.evSetting, Number(ev.currentTarget.value) || 0));
    for (const sel of el.querySelectorAll("[data-check-select]")) sel.addEventListener("change", ev => {
      const box = ev.currentTarget.closest(".af-ev-choice")?.querySelector("[data-check-free]");
      if (box) { box.value = ev.currentTarget.value; box.dispatchEvent(new Event("change")); }
    });
  }

  async #edit(fn) {
    const list = getList("lifeEvents");
    const d = list.find(x => x.id === this._sel);
    if (!d) return;
    fn(d);
    await saveList("lifeEvents", list);
  }

  #field(input) {
    const path = input.dataset.f;
    let v = input.type === "checkbox" ? input.checked : input.value;
    if (input.type === "number") v = input.value === "" ? "" : Number(input.value);
    this.#edit(d => {
      foundry.utils.setProperty(d, path, v);
      // Al cambiar el tipo de un efecto, su destino y su referencia vuelven a los de ese tipo
      if (path.endsWith(".type")) {
        const e = foundry.utils.getProperty(d, path.slice(0, -5));
        e.target = EFFECT_TARGETS[v]?.[0] ?? ""; e.ref = "";
      }
    });
  }

  static async #add() {
    const def = newEventDef({ scope: ["world", "realm", "party", "character"].includes(this._scope) ? this._scope : "party" });
    await saveList("lifeEvents", [...getList("lifeEvents"), def]);
    this._sel = def.id;
  }
  static async #duplicate() {
    const list = getList("lifeEvents");
    const d = list.find(x => x.id === this._sel);
    if (!d) return;
    const copy = { ...foundry.utils.deepClone(d), id: foundry.utils.randomID(), key: "", name: `${d.name} (${t("Events.Copy")})` };
    list.splice(list.indexOf(d) + 1, 0, copy);
    await saveList("lifeEvents", list);
    this._sel = copy.id;
  }
  static async #remove() {
    const d = getList("lifeEvents").find(x => x.id === this._sel);
    if (!d) return;
    const ok = await foundry.applications.api.DialogV2.confirm({ window: { title: t("Events.Delete") }, content: `<p>${t("Events.DeleteConfirm", { name: foundry.utils.escapeHTML(d.name) })}</p>` });
    if (!ok) return;
    await saveList("lifeEvents", getList("lifeEvents").filter(x => x.id !== d.id));
    this._sel = null;
  }
  static async #import() {
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json,application/json";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        const arr = (Array.isArray(data) ? data : data.lifeEvents ?? []).filter(x => x && typeof x === "object" && x.scope);
        const list = getList("lifeEvents");
        for (const d of arr) { const i = list.findIndex(x => x.id === d.id); const def = newEventDef(d); if (i >= 0) list[i] = def; else list.push(def); }
        await saveList("lifeEvents", list);
        ui.notifications.info(t("Events.Imported", { n: arr.length }));
      } catch (err) { ui.notifications.error(err.message); }
    };
    input.click();
  }
}
