/* Taberna: juegos de apuestas, desafíos y actuaciones para los personajes */
import { panelAllowed, currentPhase } from "../features/phases.js";
import { t, tpl, setting } from "../core/utils.js";
import { enabled } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { AFMixin } from "./base.js";
import { TAVERN_GAMES, RIVALS, VENUES, gameOn, playBones, crownsStart, crownsRoll, crownsStand, crownsMult, playContest, perform } from "../features/tavern.js";
import { opt } from "../core/features.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class Tavern extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-tavern",
    classes: ["adventure-forge", "af-tavern"],
    position: { width: 720, height: 600 },
    window: { title: "AF.Tavern.Title", icon: "fa-solid fa-beer-mug-empty", resizable: true },
    actions: { drink: Tavern.#drink, sober: Tavern.#sober, game: Tavern.#game, play: Tavern.#play, roll: Tavern.#roll, stand: Tavern.#stand, perform: Tavern.#perform }
  };
  static PARTS = { main: { template: tpl("tavern") } };

  _game = "bones";
  _actorId = null;
  _crowns = null;
  _last = null;

  static open() { if (!panelAllowed("tavern")) { ui.notifications.warn(t("Phase.Locked", { phase: t(`Phase.Name.${currentPhase()}`) })); return null; } return (foundry.applications.instances.get("af-tavern") ?? new Tavern()).render({ force: true }); }

  get actor() {
    const mine = game.user.isGM ? game.actors.filter(a => a.hasPlayerOwner || a.type === "character") : game.actors.filter(a => a.isOwner);
    return game.actors.get(this._actorId) ?? game.user.character ?? mine[0] ?? null;
  }

  async _prepareContext() {
    const actor = this.actor;
    const games = Object.entries(TAVERN_GAMES).filter(([k]) => gameOn(k)).map(([k, g]) => ({ key: k, icon: g.icon, label: t(`Tavern.Game.${k}`), active: k === this._game }));
    if (opt("tavern.performance")) games.push({ key: "perform", icon: "fa-music", label: t("Tavern.Perform"), active: this._game === "perform" });
    if (opt("tavern.drinking")) games.push({ key: "drink", icon: "fa-wine-glass", label: t("Drunk.Tab"), active: this._game === "drink" });
    if (!games.some(g => g.active) && games[0]) { games[0].active = true; this._game = games[0].key; }
    const mine = (game.user.isGM ? game.actors.filter(a => a.hasPlayerOwner || a.type === "character") : game.actors.filter(a => a.isOwner)).map(a => ({ id: a.id, name: a.name, selected: a.id === actor?.id }));
    const funds = actor ? adapter().getFunds?.(actor) : null;
    return {
      actor: actor ? { name: actor.name, img: actor.img, funds: funds === null || funds === undefined ? "" : adapter().formatMoney?.(funds) ?? funds } : null,
      choices: mine, games, game: this._game, hint: t(`Tavern.Hint.${this._game}`),
      maxBet: Math.max(1, Number(setting("tavernMaxBet")) || 50),
      contest: TAVERN_GAMES[this._game]?.kind === "contests",
      rivals: Object.keys(RIVALS).map(k => ({ value: k, label: t(`Tavern.Rival.${k}`), selected: k === "average" })),
      venues: Object.keys(VENUES).map(k => ({ value: k, label: t(`Tavern.Venue.${k}`), selected: k === "common" })),
      crowns: this._crowns ? { ...this._crowns, payout: this._crowns.busted ? -1 : crownsMult(this._crowns.total) } : null,
      last: this._last, none: !games.length, ...(await this.#drinkCtx(actor))
    };
  }

  async #drinkCtx(actor) {
    if (this._game !== "drink" || !actor) return {};
    const { DRINKS, SERVINGS, SIZE_THRESHOLD, drunkOf } = await import("../features/timeflow.js");
    const d = drunkOf(actor);
    return {
      drinks: Object.keys(DRINKS).map(k => ({ value: k, label: t(`Drunk.Bev.${k}`), selected: k === "ale" })),
      servings: Object.keys(SERVINGS).map(k => ({ value: k, label: t(`Drunk.Serving.${k}`), selected: k === "mug" })),
      sizes: Object.keys(SIZE_THRESHOLD).map(k => ({ value: k, label: t(`Drunk.Size.${k}`), selected: k === d.size })),
      drunk: { ...d, label: t(`Drunk.Stage.${d.stage}`), effect: t(`Drunk.Effect.${d.stage}`), pct: Math.min(100, Math.round((d.points / ((d.threshold ?? 8) * 5)) * 100)) },
      isGM: game.user.isGM
    };
  }

  static async #drink() {
    const el = this.element;
    const { drink } = await import("../features/timeflow.js");
    await drink(this.actor, { drink: el.querySelector("[name=drink]")?.value, serving: el.querySelector("[name=serving]")?.value, size: el.querySelector("[name=size]")?.value });
    this.render();
  }
  static async #sober() { const { soberUp } = await import("../features/timeflow.js"); await soberUp(this.actor); this.render(); }

  _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[data-tv-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this.render(); });
  }

  #bet() { return Number(this.element.querySelector("[name=bet]")?.value) || 1; }
  static #game(event, target) { this._game = target.dataset.game; this._crowns = null; this._last = null; this.render(); }
  static async #play() {
    const a = this.actor; if (!a) return;
    if (this._game === "bones") { const r = await playBones(a, this.#bet()); this._last = { text: `${r.me.join(" · ")} / ${r.house.join(" · ")}`, delta: r.delta }; }
    else if (this._game === "crowns") { this._crowns = crownsStart(this.#bet()); crownsRoll(this._crowns); if (this._crowns.busted) { const d = await crownsStand(a, this._crowns); this._last = { text: this._crowns.rolls.join(" · "), delta: d }; } }
    else { const rival = this.element.querySelector("[name=rival]")?.value ?? "average"; const r = await playContest(a, this._game, this.#bet(), rival); this._last = { text: t(r.won ? "Tavern.Won" : "Tavern.Lost"), delta: r.delta }; }
    this.render();
  }
  static async #roll() {
    if (!this._crowns || this._crowns.done) return;
    crownsRoll(this._crowns);
    if (this._crowns.busted) { const d = await crownsStand(this.actor, this._crowns); this._last = { text: this._crowns.rolls.join(" · "), delta: d }; }
    this.render();
  }
  static async #stand() {
    if (!this._crowns || this._crowns.done) return;
    const d = await crownsStand(this.actor, this._crowns);
    this._last = { text: `${this._crowns.rolls.join(" · ")} = ${this._crowns.total}`, delta: d };
    this.render();
  }
  static async #perform() {
    const a = this.actor; if (!a) return;
    const r = await perform(a, this.element.querySelector("[name=venue]")?.value ?? "common");
    if (r) this._last = { text: t(r.success ? "Tavern.Applause" : "Tavern.Booed"), delta: r.tips };
    this.render();
  }
}

export const tavernEnabled = () => enabled("tavern");
