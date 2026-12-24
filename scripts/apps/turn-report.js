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
      pick: function (event, target) { this._idx = Number(target.dataset.idx); this.render(); },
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

  static open() {
    if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("AF.Errors.GMOnly"));
    return (foundry.applications.instances.get("af-turn-report") ?? new TurnReport()).render({ force: true }); }

  async _prepareContext() {
    const reports = game.settings.get("adventure-forge", "turnReports") ?? [];
    const r = reports[this._idx] ?? null;
    return {
      isGM: game.user.isGM,
      history: reports.map((x, i) => ({ idx: i, label: t("Turn.HistoryItem", { n: x.num ?? reports.length - i, days: x.days }), date: x.date, active: i === this._idx, n: x.sections.reduce((a, s) => a + s.lines.length, 0) })),
      report: r ? { ...r, sections: r.sections.map(s => ({ ...s, label: t(`Turn.Cat.${s.cat}`), count: s.lines.length })) } : null,
      advisors: (await advisorNotes()).map(a => ({ ...a, levelLabel: t(`Advisor.Level.${a.level}`) }))
    };
  }
}
