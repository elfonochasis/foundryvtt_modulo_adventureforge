/* Gestor de calendarios (GM): crear desde plantilla o desde Foundry, editar meses, semana, estaciones, lunas y fecha actual */
import { t, tpl, escapeHTML, confirm, setting, setSetting, setProp, randomId, deepClone, worldTime, saveJSON, pickFile } from "../core/utils.js";
import {
  getCalendars, saveCalendars, newCalendar, presetCalendar, CALENDAR_PRESETS, fromCore, newMonth, newWeekday, newSeason, newMoon,
  formatDate, decompose, compose, valid, daysInYear, spd, moonSVG, reinitCore
} from "../features/calendar.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const ROWS = { months: newMonth, weekdays: newWeekday, seasons: newSeason, moons: newMoon };
const TOKENS = ["{D}", "{DD}", "{Do}", "{W}", "{w}", "{M}", "{m}", "{MM}", "{Y}", "{E}", "{S}", "{HH}", "{mm}"];

export class CalendarManager extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["calendar"];

  static DEFAULT_OPTIONS = {
    id: "af-calendar-manager",
    classes: ["adventure-forge", "af-calendar-manager"],
    position: { width: 940, height: 720 },
    window: { title: "AF.Calendar.Manage", icon: "fa-solid fa-calendar-days", resizable: true },
    actions: {
      calSelect: CalendarManager.#select,
      calNew: CalendarManager.#new,
      calFromCore: CalendarManager.#fromCore,
      calImport: CalendarManager.#import,
      calExport: CalendarManager.#export,
      calDuplicate: CalendarManager.#duplicate,
      calDelete: CalendarManager.#delete,
      calActivate: CalendarManager.#activate,
      calUseCore: CalendarManager.#useCore,
      rowAdd: CalendarManager.#rowAdd,
      rowRemove: CalendarManager.#rowRemove,
      rowMove: CalendarManager.#rowMove,
      setDate: CalendarManager.#setDate,
      openView: async () => (await import("./calendar-view.js")).CalendarView.open()
    }
  };

  static PARTS = { main: { template: tpl("calendar-manager"), scrollable: [".af-calm-editor"] } };

  static open() {
    const app = foundry.applications.instances.get("af-calendar-manager") ?? new CalendarManager();
    return app.render({ force: true });
  }

  _id = null;

  async _prepareContext() {
    const list = getCalendars();
    const active = setting("activeCalendar") || "";
    if (!list.some(c => c.id === this._id)) this._id = active && list.some(c => c.id === active) ? active : list[0]?.id ?? null;
    const cal = list.find(c => c.id === this._id) ?? null;
    const ctx = {
      calendars: list.map(c => ({ id: c.id, name: c.name, active: c.id === active, selected: c.id === this._id, invalid: !valid(c) })),
      usingCore: !active, syncCore: !!setting("calendarSyncCore"),
      presets: Object.keys(CALENDAR_PRESETS).map(id => ({ id, label: t(`Calendar.Preset.${id}`) })),
      cal, tokens: TOKENS.join(" ")
    };
    if (!cal) return ctx;
    const monthOptions = sel => cal.months.map((m, i) => ({ value: i, label: m.name || `#${i + 1}`, selected: i === Number(sel) }));
    ctx.months = cal.months.map((m, i) => ({ ...m, index: i, leapDays: m.leapDays ?? "" }));
    ctx.weekdays = cal.weekdays.map((w, i) => ({ ...w, index: i }));
    ctx.seasons = (cal.seasons ?? []).map((s, i) => ({ ...s, index: i, startOptions: monthOptions(s.monthStart), endOptions: monthOptions(s.monthEnd) }));
    ctx.moons = (cal.moons ?? []).map((m, i) => ({ ...m, index: i, preview: [0, 0.25, 0.5, 0.75].map(p => moonSVG(m, p, 16)).join("") }));
    ctx.firstWeekdayOptions = cal.weekdays.map((w, i) => ({ value: i, label: w.name || `#${i + 1}`, selected: i === Number(cal.firstWeekday) }));
    ctx.isActive = cal.id === active;
    ctx.valid = valid(cal);
    if (ctx.valid) {
      const now = decompose(cal, worldTime());
      ctx.preview = formatDate(cal, worldTime());
      ctx.yearLength = daysInYear(cal, now.year);
      ctx.dayLength = spd(cal);
      ctx.now = { ...now, monthOptions: monthOptions(now.month) };
    }
    return ctx;
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("change", ev => {
      const el = ev.target.closest("[data-path]");
      if (el) this.#patch(el);
    });
  }

  get #cal() { return getCalendars().find(c => c.id === this._id); }

  async #mutate(fn) {
    const list = getCalendars();
    const cal = list.find(c => c.id === this._id);
    if (!cal) return;
    fn(cal);
    await saveCalendars(list);
    if (cal.id === setting("activeCalendar")) reinitCore();
  }

  async #patch(el) {
    let value = el.type === "checkbox" ? el.checked : el.value;
    if (el.dataset.type === "number") value = value === "" ? 0 : Number(value);
    if (el.dataset.type === "nullable") value = value === "" ? null : Number(value);
    await this.#mutate(cal => setProp(cal, el.dataset.path, value));
  }

  static #select(ev, el) { this._id = el.closest("[data-cal-id]").dataset.calId; this.render(); }

  static async #store(cal, { activate = false } = {}) {
    const list = getCalendars();
    list.push(cal);
    await saveCalendars(list);
    if (activate || !setting("activeCalendar")) await setSetting("activeCalendar", cal.id);
    return cal;
  }

  static async #new(ev, el) {
    const preset = this.element.querySelector("[name=preset]")?.value || "";
    const cal = preset ? presetCalendar(preset) : newCalendar({ months: [newMonth({ name: "1" })], weekdays: [newWeekday({ name: "1" })] });
    this._id = (await CalendarManager.#store(cal)).id;
  }

  static async #fromCore() {
    const cal = fromCore();
    if (!cal || !valid(cal)) return ui.notifications.warn(t("Calendar.NoCore"));
    this._id = (await CalendarManager.#store(cal)).id;
  }

  static async #import() {
    const text = await pickFile(".json");
    if (!text) return;
    try {
      const data = JSON.parse(text);
      if (!Array.isArray(data.months)) throw new Error("months");
      const cal = newCalendar({ ...data, id: randomId() });
      for (const k of Object.keys(ROWS)) cal[k] = (cal[k] ?? []).map(r => ({ ...r, id: r.id ?? randomId() }));
      cal.events = (cal.events ?? []).map(e => ({ ...e, id: e.id ?? randomId() }));
      this._id = (await CalendarManager.#store(cal)).id;
    } catch (err) {
      ui.notifications.error(t("Calendar.BadFile"));
      console.warn(err);
    }
  }

  static #export() {
    const cal = this.#cal;
    if (cal) saveJSON(cal, `calendar-${cal.name.slugify?.() ?? "export"}.json`);
  }

  static async #duplicate() {
    const cal = this.#cal;
    if (!cal) return;
    const copy = deepClone(cal);
    copy.id = randomId();
    copy.name = `${cal.name} (2)`;
    this._id = (await CalendarManager.#store(copy)).id;
  }

  static async #delete() {
    const cal = this.#cal;
    if (!cal || !(await confirm(t("Calendar.Delete"), t("Calendar.ConfirmDelete", { name: escapeHTML(cal.name) })))) return;
    await saveCalendars(getCalendars().filter(c => c.id !== cal.id));
    if (setting("activeCalendar") === cal.id) await setSetting("activeCalendar", "");
    this._id = null;
  }

  static async #activate() {
    const cal = this.#cal;
    if (!cal) return;
    if (!valid(cal)) return ui.notifications.warn(t("Calendar.Invalid"));
    await setSetting("activeCalendar", cal.id);
    reinitCore();
  }

  static async #useCore() { await setSetting("activeCalendar", ""); }

  static async #rowAdd(ev, el) {
    const kind = el.dataset.kind;
    await this.#mutate(cal => {
      const n = (cal[kind] ??= []).length + 1;
      cal[kind].push(ROWS[kind]({ name: kind === "months" || kind === "weekdays" ? String(n) : t(`Calendar.New.${kind}`) }));
    });
  }

  static async #rowRemove(ev, el) {
    const { kind, index } = el.dataset;
    await this.#mutate(cal => {
      cal[kind].splice(Number(index), 1);
      if (kind === "months") {
        const n = cal.months.length;
        for (const s of cal.seasons ?? []) { s.monthStart = Math.min(s.monthStart, n - 1); s.monthEnd = Math.min(s.monthEnd, n - 1); }
        for (const e of cal.events ?? []) e.month = Math.min(e.month, Math.max(0, n - 1));
      }
      if (kind === "weekdays") cal.firstWeekday = Math.min(Number(cal.firstWeekday) || 0, Math.max(0, cal.weekdays.length - 1));
    });
  }

  static async #rowMove(ev, el) {
    const { kind, index, dir } = el.dataset;
    const i = Number(index), j = i + Number(dir);
    await this.#mutate(cal => {
      const arr = cal[kind];
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    });
  }

  /** Mueve el reloj del mundo a la fecha indicada (sin tocar el calendario). */
  static async #setDate() {
    const cal = this.#cal;
    if (!cal || !valid(cal)) return;
    const f = this.element.querySelector("[data-set-date]");
    const num = n => Number(f.querySelector(`[name=${n}]`)?.value) || 0;
    const target = compose(cal, { year: num("year"), month: num("month"), day: Math.max(1, num("day")), hour: num("hour"), minute: num("minute") });
    const diff = target - worldTime();
    if (!diff) return;
    if (!(await confirm(t("Calendar.SetDate"), t("Calendar.ConfirmSetDate", { date: escapeHTML(formatDate(cal, target)) })))) return;
    await game.time.advance(diff);
  }
}
