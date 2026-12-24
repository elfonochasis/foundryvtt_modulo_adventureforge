/* Vista mensual del calendario: fecha actual, eventos, lunas, estaciones y plazos del módulo */
import { t, tpl, escapeHTML, promptForm, confirm, worldTime, secondsPerDay, formatDuration } from "../core/utils.js";
import { enabled, opt } from "../core/features.js";
import {
  activeCalendar, fromCore, decompose, compose, monthLength, firstWeekdayOf, seasonOf, moonPhase, phaseIndex, moonSVG,
  eventsInMonth, formatDate, formatTime, getCalendars, saveCalendars, newEvent, valid
} from "../features/calendar.js";
import { visibleQuests } from "../features/quests.js";
import { holdingsView } from "../features/buildings.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

/** Calendario mostrado: el propio activo o una copia de solo lectura del núcleo. */
function shownCalendar() {
  const own = activeCalendar();
  if (own) return { cal: own, own: true };
  const core = fromCore();
  return core && valid(core) ? { cal: core, own: false } : { cal: null, own: false };
}

/** Eventos automáticos del módulo (plazos de misiones y obras) en segundos de mundo. */
function autoEvents() {
  const out = [];
  if (enabled("quests")) {
    for (const q of visibleQuests()) {
      if (!q.deadline || !["active", "available"].includes(q.status)) continue;
      out.push({ id: `q-${q.id}`, kind: "quest", name: q.title, time: q.deadline, color: "#b23a32", icon: "fa-scroll", questId: q.id });
    }
  }
  if (enabled("buildings")) {
    const spd = secondsPerDay(), now = worldTime();
    for (const h of holdingsView()) {
      if (h.status !== "building") continue;
      out.push({ id: `b-${h.id}`, kind: "building", name: h.name, time: now + (Number(h.remaining) || 0) * spd, color: "#3f8f4f", icon: "fa-trowel-bricks" });
    }
  }
  return out;
}

export class CalendarView extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["calendar", "calendarTime", "time", "quests", "holdings"];

  static DEFAULT_OPTIONS = {
    id: "af-calendar",
    classes: ["adventure-forge", "af-calendar"],
    position: { width: 820, height: 640 },
    window: { title: "AF.Calendar.Title", icon: "fa-solid fa-calendar-days", resizable: true },
    actions: {
      prevMonth: CalendarView.#nav(0, -1), nextMonth: CalendarView.#nav(0, 1),
      prevYear: CalendarView.#nav(-1, 0), nextYear: CalendarView.#nav(1, 0),
      today: CalendarView.#today,
      pickDay: CalendarView.#pickDay,
      addEvent: CalendarView.#addEvent,
      loadFestivals: async function () { const { addFestivalsPack } = await import("../features/festivals.js"); const n = await addFestivalsPack(); ui.notifications.info(t("Festival.PackLoaded", { n })); this.render(); },
      editEvent: CalendarView.#editEvent,
      deleteEvent: CalendarView.#deleteEvent,
      goToDate: CalendarView.#goToDate,
      openQuest: CalendarView.#openQuest,
      openManager: CalendarView.#openManager
    }
  };

  static PARTS = { main: { template: tpl("calendar-view"), scrollable: [".af-cal-month", ".af-cal-side"] } };

  static open() {
    const app = foundry.applications.instances.get("af-calendar") ?? new CalendarView();
    return app.render({ force: true });
  }

  _view = null;      // { year, month }
  _selected = null;  // número de día del mes mostrado

  async _prepareContext() {
    const { cal, own } = shownCalendar();
    const isGM = game.user.isGM;
    if (!cal) return { missing: true, isGM };
    const now = decompose(cal, worldTime());
    if (!this._view) { this._view = { year: now.year, month: now.month }; this._selected = now.day; }
    let { year, month } = this._view;
    month = Math.min(month, cal.months.length - 1);
    const m = cal.months[month];
    const len = monthLength(cal, m, year);
    const nW = cal.weekdays.length;
    const events = eventsInMonth(cal, year, month, { auto: autoEvents() });
    const first = m.intercalary || !nW ? null : firstWeekdayOf(cal, year, month);
    const start = compose(cal, { year, month, day: 1 });
    const firstDay = decompose(cal, start).totalDays;

    const cells = [];
    if (first !== null) for (let i = 0; i < first; i++) cells.push({ blank: true });
    for (let d = 1; d <= len; d++) {
      const total = firstDay + d - 1;
      const moons = (cal.moons ?? []).map(mo => {
        const p = moonPhase(mo, total), prev = moonPhase(mo, total - 1);
        const idx = phaseIndex(p);
        return idx % 2 === 0 && idx !== phaseIndex(prev) ? moonSVG(mo, p, 14) : "";
      }).join("");
      const evs = (events[d] ?? []).map(e => ({ ...e, title: escapeHTML(e.name) }));
      const weekday = first === null ? null : (first + d - 1) % nW;
      cells.push({
        day: d, today: year === now.year && month === now.month && d === now.day, selected: d === this._selected,
        rest: weekday !== null && cal.weekdays[weekday]?.rest, moons, events: evs.slice(0, 3), more: Math.max(0, evs.length - 3)
      });
    }
    while (first !== null && cells.length % nW) cells.push({ blank: true });

    // Detalle del día elegido
    let detail = null;
    if (this._selected && this._selected <= len) {
      const time = compose(cal, { year, month, day: this._selected, hour: now.hour, minute: now.minute });
      const total = firstDay + this._selected - 1;
      const diff = time - worldTime();
      detail = {
        date: formatDate(cal, time), isToday: year === now.year && month === now.month && this._selected === now.day,
        relative: Math.abs(diff) < secondsPerDay() ? null : formatDuration(diff),
        moons: (cal.moons ?? []).map(mo => { const p = moonPhase(mo, total); return { svg: moonSVG(mo, p, 22), name: mo.name, phase: t(`Calendar.Phase.${phaseIndex(p)}`) }; }),
        events: (events[this._selected] ?? []).map(e => ({ ...e, yearly: e.kind === "custom" && (e.year === null || e.year === ""), editable: isGM && own && e.kind === "custom" }))
      };
    }
    const season = seasonOf(cal, month);
    return {
      isGM, own, canEdit: isGM && own, cal, festivalsOn: opt("calendar.festivals"),
      monthName: m.name, year, era: cal.era ?? "", intercalary: m.intercalary, season,
      weekdays: first === null ? [] : cal.weekdays.map(w => ({ label: w.abbr || w.name, title: w.name, rest: w.rest })),
      cols: first === null ? 7 : nW,
      cells, detail,
      nowDate: formatDate(cal, worldTime()), nowTime: formatTime(cal, worldTime()),
      nowSeason: seasonOf(cal, now.month)?.name ?? "",
      notCurrent: year !== now.year || month !== now.month
    };
  }

  static #nav(dy, dm) {
    return function () {
      const { cal } = shownCalendar();
      if (!cal) return;
      let { year, month } = this._view;
      year += dy; month += dm;
      const n = cal.months.length;
      while (month < 0) { month += n; year--; }
      while (month >= n) { month -= n; year++; }
      // Saltar meses vacíos (p. ej. meses que sólo existen en años bisiestos)
      let guard = 0;
      while (monthLength(cal, cal.months[month], year) === 0 && guard++ < n) {
        month += dm < 0 ? -1 : 1;
        if (month < 0) { month = n - 1; year--; }
        if (month >= n) { month = 0; year++; }
      }
      this._view = { year, month };
      this._selected = null;
      this.render();
    };
  }

  static #today() { this._view = null; this._selected = null; this.render(); }

  static #pickDay(ev, el) {
    this._selected = Number(el.dataset.day);
    this.render();
  }

  static async #eventDialog(cal, ev, defaults) {
    const months = cal.months.map((m, i) => `<option value="${i}" ${i === Number(ev.month) ? "selected" : ""}>${escapeHTML(m.name)}</option>`).join("");
    const res = await promptForm(defaults ? t("Calendar.AddEvent") : t("Calendar.EditEvent"), `
      <div class="form-group"><label>${t("Common.Name")}</label><input type="text" name="name" value="${escapeHTML(ev.name)}" autofocus></div>
      <div class="form-group"><label>${t("Calendar.Day")}</label><input type="number" name="day" min="1" value="${ev.day}"></div>
      <div class="form-group"><label>${t("Calendar.Month")}</label><select name="month">${months}</select></div>
      <div class="form-group"><label>${t("Calendar.Year")}</label><input type="number" name="year" value="${ev.year ?? ""}" placeholder="${t("Calendar.Yearly")}"></div>
      <p class="hint">${t("Calendar.YearHint")}</p>
      <div class="form-group"><label>${t("Common.Color")}</label><input type="color" name="color" value="${escapeHTML(ev.color)}"></div>
      <div class="form-group"><label>${t("Calendar.VisiblePlayers")}</label><input type="checkbox" name="visible" ${ev.visible ? "checked" : ""}></div>
      <div class="form-group stacked"><label>${t("Common.Description")}</label><textarea name="description">${escapeHTML(ev.description)}</textarea></div>
      <fieldset><legend><label class="af-check"><input type="checkbox" name="isFestival" ${ev.festival ? "checked" : ""}> ${t("Festival.IsFestival")}</label></legend>
        <p class="hint">${t("Festival.Hint")}</p>
        <div class="form-group"><label>${t("Festival.Days")}</label><input type="number" name="festDays" min="1" value="${ev.festival?.days ?? 1}"></div>
        <div class="form-group"><label>${t("Festival.PriceMult")}</label><input type="number" name="festPrice" step="0.05" min="0" value="${ev.festival?.priceMult ?? 1}"></div>
        <div class="form-group"><label>${t("Festival.Stab")}</label><input type="number" name="festStab" value="${ev.festival?.stab ?? 0}"></div>
        <div class="form-group"><label>${t("Festival.Unrest")}</label><input type="number" name="festUnrest" value="${ev.festival?.unrest ?? 0}"></div>
        <div class="form-group"><label>${t("Festival.RumorLabel")}</label><input type="checkbox" name="festRumor" ${ev.festival?.rumor ? "checked" : ""}></div>
      </fieldset>`);
    if (!res) return null;
    return {
      ...ev, name: String(res.name || ev.name), day: Math.max(1, Number(res.day) || 1), month: Number(res.month) || 0,
      year: res.year === "" || res.year === null || res.year === undefined ? null : Number(res.year),
      color: res.color || ev.color, visible: !!res.visible, description: res.description ?? "",
      festival: res.isFestival ? { days: Math.max(1, Number(res.festDays) || 1), priceMult: Number(res.festPrice) || 1, stab: Number(res.festStab) || 0, unrest: Number(res.festUnrest) || 0, rumor: !!res.festRumor } : null
    };
  }

  static async #addEvent() {
    const cal = activeCalendar();
    if (!cal) return;
    const ev = await CalendarView.#eventDialog(cal, newEvent({ month: this._view.month, day: this._selected ?? 1, year: this._view.year }), true);
    if (!ev) return;
    const list = getCalendars();
    list.find(c => c.id === cal.id)?.events.push(ev);
    await saveCalendars(list);
  }

  static async #editEvent(ev, el) {
    const cal = activeCalendar();
    const cur = cal?.events.find(e => e.id === el.closest("[data-event-id]")?.dataset.eventId);
    if (!cur) return;
    const upd = await CalendarView.#eventDialog(cal, cur, false);
    if (!upd) return;
    const list = getCalendars();
    const c = list.find(x => x.id === cal.id);
    c.events = c.events.map(e => (e.id === upd.id ? upd : e));
    await saveCalendars(list);
  }

  static async #deleteEvent(ev, el) {
    const cal = activeCalendar();
    const id = el.closest("[data-event-id]")?.dataset.eventId;
    if (!cal || !id || !(await confirm(t("Calendar.DeleteEvent"), t("Calendar.ConfirmDeleteEvent")))) return;
    const list = getCalendars();
    const c = list.find(x => x.id === cal.id);
    c.events = c.events.filter(e => e.id !== id);
    await saveCalendars(list);
  }

  static async #goToDate() {
    const { cal } = shownCalendar();
    if (!cal || !game.user.isGM || !this._selected) return;
    const now = decompose(cal, worldTime());
    const target = compose(cal, { year: this._view.year, month: this._view.month, day: this._selected, hour: now.hour, minute: now.minute, second: now.second });
    const diff = target - worldTime();
    if (!diff) return;
    if (diff < 0 && !(await confirm(t("Calendar.GoTo"), t("Calendar.ConfirmBack")))) return;
    await game.time.advance(diff);
  }

  static #openQuest(ev, el) {
    const id = el.closest("[data-quest-id]")?.dataset.questId;
    if (id) game.modules.get("adventure-forge").api.openQuestLog(id);
  }

  static async #openManager() {
    const { CalendarManager } = await import("./calendar-manager.js");
    CalendarManager.open();
  }
}
