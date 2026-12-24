/**
 * Informe del turno: lo que ha pasado en los últimos días agrupado por categorías, los consejeros con lo que
 * pide atención y botones de «siguiente turno» (un día o una semana), al estilo de los juegos de estrategia.
 */
import { t, tpl } from "../core/utils.js";
import { AFMixin } from "./base.js";
import { advisorNotes } from "../features/advisors.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class TurnReport extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-turn-report",
    classes: ["adventure-forge", "af-turn-report"],
    position: { width: 820, height: 640 },
    window: { title: "AF.Turn.Title", icon: "fa-solid fa-flag-checkered", resizable: true },
    actions: {
      pick: function (event, target) { this._idx = Number(target.dataset.idx); this._mode = "report"; this.render(); },
      forecastMode: function () { this._mode = "forecast"; this.render(); },
      runForecast: async function (event, target) {
        const days = Number(target.dataset.days) || Number(this.element.querySelector("[name=fcDays]")?.value) || 7;
        this._fcBusy = true; this.render();
        try { const { forecast } = await import("../features/forecast.js"); this._fc = await forecast(days); }
        catch (err) { ui.notifications.error(err.message); }
        this._fcBusy = false; this.render();
      },
      rerollForecast: async function () {
        const { rerollSeed, forecast } = await import("../features/forecast.js");
        await rerollSeed();
        if (this._fc) { this._fcBusy = true; this.render(); this._fc = await forecast(this._fc.days); this._fcBusy = false; }
        this.render();
      },
      applyForecast: async function () {
        if (!this._fc) return;
        const { resolveBetweenSessions } = await import("../features/time.js");
        await resolveBetweenSessions(this._fc.days, { moveClock: false });
        this._fc = null; this._mode = "report"; this._idx = 0; this.render();
      },
      next: async function (event, target) {
        if (!game.user.isGM) return;
        const days = Number(target.dataset.days) || 1;
        const { resolveBetweenSessions } = await import("../features/time.js");
        await resolveBetweenSessions(days, { moveClock: !!this.element.querySelector("[name=moveClock]")?.checked });
        this._idx = 0; this.render();
      },
      goTab: async function (event, target) { const { ForgeHub } = await import("./hub.js"); const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub(); if (target.dataset.tab) app._tab = target.dataset.tab; app.render({ force: true });
  }
    }
  };
  static PARTS = { main: { template: tpl("turn-report"), scrollable: [".af-turn-main", ".af-turn-side"] } };
  static refreshOn = ["simulation", "time"];
  _idx = 0;
  _mode = "report";
  _fc = null;
  _fcBusy = false;

  static open() {
    if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("AF.Errors.GMOnly"));
    return (foundry.applications.instances.get("af-turn-report") ?? new TurnReport()).render({ force: true }); }

  async _prepareContext() {
    const reports = game.settings.get("adventure-forge", "turnReports") ?? [];
    const r = reports[this._idx] ?? null;
    return {
      isGM: game.user.isGM,
      history: reports.map((x, i) => ({ idx: i, label: t("Turn.HistoryItem", { n: x.num ?? reports.length - i, days: x.days }), date: x.date, active: this._mode !== "forecast" && i === this._idx, n: x.sections.reduce((a, s) => a + s.lines.length, 0) })),
      report: r ? { ...r, sections: r.sections.map(s => ({ ...s, label: t(`Turn.Cat.${s.cat}`), count: s.lines.length })) } : null,
      advisors: (await advisorNotes()).map(a => ({ ...a, levelLabel: t(`Advisor.Level.${a.level}`) })),
      forecastMode: this._mode === "forecast",
      fcBusy: this._fcBusy,
      fcDays: this._fc?.days ?? (Number(game.settings.get("adventure-forge", "forecastDays")) || 7),
      fcPresets: [1, 7, 30].map(d => ({ days: d, label: d === 1 ? t("Forecast.OneDay") : t("Forecast.Days", { n: d }) })),
      forecast: this._fc ? {
        ...this._fc, seedLock: game.settings.get("adventure-forge", "simSeedLock") !== false,
        sections: this._fc.sections.map(s => ({ ...s, label: t(`Turn.Cat.${s.cat}`), count: s.lines.length })),
        agenda: this._fc.agenda.map(a => ({ ...a, when: a.days === null ? "—" : a.days === 0 ? t("Forecast.Today") : t("Forecast.InDays", { n: a.days }) }))
      } : null
    };
  }
}
