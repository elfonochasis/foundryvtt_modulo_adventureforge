/* Simulador de batallas: compone dos bandos con ejércitos o unidades sueltas, elige campo y simula */
import { terName } from "../features/realms.js";
import { t, tpl } from "../core/utils.js";
import { getList } from "../core/store.js";
import { getTerritories, terrainOf, parseMods } from "../features/realms.js";
import { getArmies, getUnitTypes, sidesFromArmies, applyBattle, postBattle, armySize } from "../features/armies.js";
import { simulateBattle, battleOdds, battleChart, stratagemEffects } from "../features/battles.js";
import { STRATAGEMS } from "../data/warfare.js";
import { opt } from "../core/features.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const n0 = v => Number(v) || 0;
const blankSide = () => ({ armies: [], custom: [], morale: 70, command: 0, name: "", stratagem: "none" });

export class BattleSim extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["armies", "unitTypes", "territories", "threats"];

  static DEFAULT_OPTIONS = {
    id: "af-battle-sim",
    classes: ["adventure-forge", "af-battle-sim"],
    position: { width: 1000, height: 720 },
    window: { title: "AF.Battle.Simulator", icon: "fa-solid fa-swords", resizable: true },
    actions: {
      simulate: BattleSim.#simulate,
      odds: BattleSim.#odds,
      apply: BattleSim.#apply,
      post: BattleSim.#post,
      addUnit: BattleSim.#addUnit,
      removeUnit: BattleSim.#removeUnit,
      swap: BattleSim.#swap,
      reset: BattleSim.#reset
    }
  };

  static PARTS = { main: { template: tpl("battle-sim"), scrollable: [".af-bs-sides", ".af-bs-result"] } };

  static open({ armiesA = [], armiesB = [], territoryId = "", defender = null, fort = null, siegeId = "" } = {}) {
    const app = foundry.applications.instances.get("af-battle-sim") ?? new BattleSim();
    if (armiesA.length || armiesB.length || territoryId) {
      app._sides = [{ ...blankSide(), armies: armiesA }, { ...blankSide(), armies: armiesB }];
      app._field = { ...app._field, territoryId, defender: defender ?? (territoryId ? 1 : -1), fortOverride: fort, siegeId };
      app._result = null; app._odds = null;
    }
    return app.render({ force: true });
  }

  _sides = [blankSide(), blankSide()];
  _field = { territoryId: "", terrainId: "", fort: 0, defender: -1, maxRounds: 8, fortOverride: null, siegeId: "" };
  _result = null;
  _odds = null;

  /** Bandos listos para el motor (ejércitos + unidades sueltas). */
  #buildSides() {
    const types = getUnitTypes();
    const base = sidesFromArmies(this._sides[0].armies, this._sides[1].armies, { defender: this._field.defender, territoryId: this._field.territoryId });
    const sides = base.sides.map((s, i) => {
      const cfg = this._sides[i];
      const custom = cfg.custom.map(c => {
        const ty = types.find(x => x.id === c.unitTypeId);
        return ty ? { id: `c-${i}-${ty.id}`, unitTypeId: ty.id, name: ty.name, img: ty.img, category: ty.category, count: n0(c.count), attack: n0(ty.attack), defense: n0(ty.defense), health: n0(ty.health) || 1, bonusVs: parseMods(ty.bonusVs) } : null;
      }).filter(Boolean);
      const hasArmies = cfg.armies.length > 0;
      return {
        ...s, units: [...s.units, ...custom],
        name: cfg.name || (hasArmies ? s.name : t(i ? "Battle.SideB" : "Battle.SideA")),
        color: hasArmies ? s.color : (i ? "#d0524a" : "#4a86d8"),
        morale: hasArmies && !cfg.moraleTouched ? s.morale : n0(cfg.morale),
        command: Math.max(n0(s.command), n0(cfg.command)),
        stratagem: cfg.stratagem ?? "none",
        defender: this._field.defender === i
      };
    });
    // Campo: territorio (si hay) o terreno elegido
    let terrain = base.terrain, fort = base.fort;
    if (!this._field.territoryId && this._field.terrainId) {
      const tr = terrainOf({ terrainId: this._field.terrainId });
      terrain = { defense: n0(tr.defense), mods: parseMods(tr.battleMods), name: tr.name };
    }
    if (!this._field.territoryId) fort = n0(this._field.fort);
    else if (this._field.fortOverride !== null && this._field.fortOverride !== undefined) fort = n0(this._field.fortOverride);
    return { sides, terrain, fort };
  }

  async _prepareContext() {
    const isGM = game.user.isGM;
    const types = getUnitTypes();
    const armies = getArmies();
    const built = this.#buildSides();
    const realms = getList("realms");
    const strat = stratagemEffects(built.sides);
    const sides = this._sides.map((cfg, i) => {
      const s = built.sides[i];
      const st = strat[i];
      const total = s.units.reduce((a, u) => a + u.count, 0);
      return {
        index: i, color: s.color, name: s.name, defender: s.defender, morale: s.morale, command: n0(cfg.command), total,
        armies: [
          ...armies.map(a => ({ id: a.id, name: a.name, size: armySize(a), color: realms.find(r => r.id === a.realmId)?.color ?? "#888", checked: cfg.armies.includes(a.id), taken: this._sides[1 - i].armies.includes(a.id) })),
          // Las amenazas del mapa también pueden luchar (id «threat:…»)
          ...getList("threats").filter(x => (x.units ?? []).length).map(x => {
            const id = `threat:${x.id}`;
            return { id, name: x.name, threat: true, size: Math.round((x.units ?? []).reduce((a, u) => a + n0(u.count), 0) * (1 + 0.25 * (Math.max(1, n0(x.level)) - 1))), color: x.color ?? "#a02a2a", checked: cfg.armies.includes(id), taken: this._sides[1 - i].armies.includes(id) };
          })
        ],
        units: s.units.map(u => {
          const custom = String(u.id).startsWith("c-");
          return { ...u, custom, index: custom ? cfg.custom.findIndex(c => c.unitTypeId === u.unitTypeId) : -1, catLabel: t(`Army.Cat.${u.category}`) };
        }),
        unitOptions: types.map(x => ({ value: x.id, label: x.name })),
        stratagemOptions: Object.keys(STRATAGEMS).map(k => ({ value: k, label: t(`Strat.${k}`), selected: k === (cfg.stratagem ?? "none") })),
        stratagem: st.key === "none" ? null : { label: t(`Strat.${st.key}`), hint: t(`Strat.Hint.${st.key}`), icon: STRATAGEMS[st.key].icon, unmet: st.unmet, countered: st.countered }
      };
    });
    const ters = getTerritories();
    const ctx = {
      isGM, sides, hasTypes: types.length > 0, stratagemsOn: opt("armies.stratagems"), eventsOn: opt("armies.battleEvents"),
      field: this._field,
      territoryOptions: [{ value: "", label: "—" }, ...ters.map(x => ({ value: x.id, label: terName(x), selected: x.id === this._field.territoryId }))],
      terrainOptions: [{ value: "", label: t("Battle.OpenField") }, ...getList("terrains").map(x => ({ value: x.id, label: x.name, selected: x.id === this._field.terrainId }))],
      fieldText: built.terrain?.name || t("Battle.OpenField"),
      fieldDefense: built.terrain ? n0(built.terrain.defense) + n0(built.fort) * 15 : 0,
      ready: sides.every(s => s.total > 0),
      odds: this._odds, hasArmies: this._sides.some(s => s.armies.length)
    };
    if (this._result) {
      const r = this._result;
      ctx.result = {
        winner: r.winner, winnerName: r.winner === null ? null : r.sides[r.winner].name, reason: t(`Battle.Reason.${r.reason}`),
        chart: battleChart(r, { w: 460, h: 130 }),
        sides: r.sides.map(s => ({
          ...s, lost: s.start - s.remaining, pct: s.start ? Math.round(100 * s.remaining / s.start) : 0,
          units: s.units.map(u => ({ ...u, pct: u.start ? Math.round(100 * u.count / u.start) : 0 }))
        })),
        rounds: r.rounds.map(rd => ({ round: rd.round, a: rd.sides[0], b: rd.sides[1], evA: rd.events?.[0] ? t(`Battle.Event.${rd.events[0]}`) : "", evB: rd.events?.[1] ? t(`Battle.Event.${rd.events[1]}`) : "" }))
      };
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const el = this.element;
    for (const input of el.querySelectorAll("[data-side-field]")) {
      input.addEventListener("change", ev => {
        const i = Number(ev.currentTarget.closest("[data-side]").dataset.side);
        const f = ev.currentTarget.dataset.sideField;
        const side = this._sides[i];
        if (f === "army") {
          const set = new Set(side.armies);
          ev.currentTarget.checked ? set.add(ev.currentTarget.value) : set.delete(ev.currentTarget.value);
          side.armies = [...set];
        } else if (f === "count") {
          const c = side.custom[Number(ev.currentTarget.dataset.index)];
          if (c) c.count = Math.max(0, n0(ev.currentTarget.value));
        } else if (f === "stratagem") {
          side.stratagem = ev.currentTarget.value;
        } else {
          side[f] = ev.currentTarget.type === "text" ? ev.currentTarget.value : n0(ev.currentTarget.value);
          if (f === "morale") side.moraleTouched = true;
        }
        this._result = null; this._odds = null;
        this.render();
      });
    }
    for (const input of el.querySelectorAll("[data-field-key]")) {
      input.addEventListener("change", ev => {
        const k = ev.currentTarget.dataset.fieldKey;
        this._field[k] = ["fort", "defender", "maxRounds"].includes(k) ? n0(ev.currentTarget.value) : ev.currentTarget.value;
        if (k === "territoryId") { this._field.fortOverride = null; this._field.siegeId = ""; }
        if (k === "territoryId" && ev.currentTarget.value && this._field.defender < 0) this._field.defender = 1;
        this._result = null; this._odds = null;
        this.render();
      });
    }
  }

  #options(extra = {}) {
    const b = this.#buildSides();
    return { sides: b.sides, opts: { terrain: b.terrain, fort: b.fort, maxRounds: this._field.maxRounds, ...extra } };
  }

  static #simulate() {
    const { sides, opts } = this.#options({ seed: Math.floor(Math.random() * 1e9) });
    this._result = simulateBattle(sides, opts);
    this.render();
  }

  static #odds() {
    const { sides, opts } = this.#options({ seed: Math.floor(Math.random() * 1e9) });
    this._odds = { ...battleOdds(sides, opts, 400), names: sides.map(s => s.name), colors: sides.map(s => s.color) };
    this.render();
  }

  static async #apply() {
    if (!this._result || !game.user.isGM) return;
    const conquer = this.element.querySelector("[name=conquer]")?.checked;
    await applyBattle(this._result, { territoryId: this._field.territoryId, conquer });
    if (this._field.siegeId) { const { siegeAssaultResult } = await import("../features/sieges.js"); await siegeAssaultResult(this._field.siegeId, this._result, { conquer }); }
    await postBattle(this._result, { place: getTerritories().find(x => x.id === this._field.territoryId)?.name ?? "" });
    ui.notifications.info(t("Battle.Applied"));
    this._result = null;
    this.render();
  }

  static async #post() {
    if (this._result) await postBattle(this._result, { place: getTerritories().find(x => x.id === this._field.territoryId)?.name ?? "" });
  }

  static #addUnit(event, target) {
    const i = Number(target.closest("[data-side]").dataset.side);
    const sel = this.element.querySelector(`[data-side="${i}"] [name=unitType]`);
    const cnt = this.element.querySelector(`[data-side="${i}"] [name=unitCount]`);
    if (!sel?.value) return;
    const side = this._sides[i];
    const row = side.custom.find(c => c.unitTypeId === sel.value);
    if (row) row.count += Math.max(1, n0(cnt?.value) || 100);
    else side.custom.push({ unitTypeId: sel.value, count: Math.max(1, n0(cnt?.value) || 100) });
    this._result = null; this._odds = null;
    this.render();
  }

  static #removeUnit(event, target) {
    const i = Number(target.closest("[data-side]").dataset.side);
    this._sides[i].custom.splice(Number(target.dataset.index), 1);
    this._result = null; this._odds = null;
    this.render();
  }

  static #swap() {
    this._sides.reverse();
    if (this._field.defender >= 0) this._field.defender = 1 - this._field.defender;
    this._result = null; this._odds = null;
    this.render();
  }

  static #reset() {
    this._sides = [blankSide(), blankSide()];
    this._field = { territoryId: "", terrainId: "", fort: 0, defender: -1, maxRounds: 8, fortOverride: null, siegeId: "" };
    this._result = null; this._odds = null;
    this.render();
  }
}

