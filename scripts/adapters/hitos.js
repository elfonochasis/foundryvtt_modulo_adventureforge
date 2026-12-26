/**
 * Adaptador para el Sistema Hitos (sistema «hitos»).
 * - Dinero en system.dinero (número), igual que su integración con Item Piles.
 * - Precio numérico en system.precioNum o, si es 0, deducido del texto system.price.
 * - Tiradas con game.hitos.Dice.rollCheck / rollStat pasando la dificultad: el resultado queda en flags.hitos.success.
 */
import { GenericAdapter } from "./generic.js";
import { getProp, t, parseLooseNumber } from "../core/utils.js";

const SYS = "hitos";
const BASIC = ["ffisica", "combate", "percepcion", "subterfugio", "interaccion", "cultura", "profesion"];
const LABELS = {
  ffisica: "Hitos.FFisica", combate: "Hitos.Combate", percepcion: "Hitos.Percepcion", subterfugio: "Hitos.Subterfugio",
  interaccion: "Hitos.Interaccion", cultura: "Hitos.Cultura", profesion: "Hitos.Profesion", ocultismo: "Hitos.Ocultismo",
  psiquico: "Hitos.Psiquico", brujeria: "Hitos.Brujeria", arcanas: "Hitos.Arcanas", tempodinamica: "Hitos.Tempodinamica"
};
const ATTRS = { for: "Hitos.FOR", ref: "Hitos.REF", vol: "Hitos.VOL", int: "Hitos.INT" };

export class HitosAdapter extends GenericAdapter {
  static id = "hitos";
  static label = "AF.Adapters.hitos";
  static systems = [SYS];

  get H() { return game.hitos ?? {}; }

  nativeCurrencyLabel() { return game.i18n.localize("Hitos.Dinero").toLowerCase(); }

  nativeMoney(actor) { return actor?.system && "dinero" in actor.system && typeof actor.system.dinero === "number"; }

  _nativeFunds(actor) { return Number(actor.system.dinero) || 0; }

  async _nativeAdjust(actor, delta) {
    const v = Math.round(((Number(actor.system.dinero) || 0) + delta) * 100) / 100;
    if (v < -0.001) throw new Error(t("Errors.NotEnoughFunds"));
    return actor.update({ "system.dinero": Math.max(0, v) });
  }

  getPrice(source) {
    const n = Number(getProp(source, "system.precioNum"));
    if (n > 0) return n;
    return parseLooseNumber(getProp(source, "system.price")) ?? 0;
  }

  quantityPath(source) { return !source || getProp(source, "system.quantity") !== undefined ? "system.quantity" : ""; }

  isLootable(item) { return ["item", "weapon", "armor", "implante"].includes(item.type); }

  getHP(actor) {
    const r = actor.system?.resistencia;
    return r ? { value: Number(r.value) || 0, max: Number(r.max) || null } : null;
  }

  async applyDamage(actor, amount) {
    if (typeof actor.applyDamage === "function") { await actor.applyDamage(amount); return true; }
    return false;
  }

  async addXP() { return false; }

  xpPath() { return ""; }

  level() { return 1; }

  isDefeated(actor, combatant) {
    if (combatant?.defeated) return true;
    return actor.statuses?.has?.("dead") || actor.statuses?.has?.("unconscious") || false;
  }

  skillLabel(k) {
    const g = this.H.currentGame?.();
    return game.i18n.localize(g?.skillLabels?.[k] ?? LABELS[k] ?? k);
  }

  checkOptions() {
    const g = this.H.currentGame?.();
    const skills = g?.skills ?? BASIC;
    return [
      ...skills.filter(k => !k.startsWith("adicional")).map(k => ({ value: `sys:skill:${k}`, label: this.skillLabel(k), group: t("Checks.Skills") })),
      ...Object.entries(ATTRS).map(([k, l]) => ({ value: `sys:attr:${k}`, label: game.i18n.localize(l), group: t("Checks.Abilities") })),
      { value: "sys:stat:aguante", label: game.i18n.localize("Hitos.Aguante"), group: t("Checks.Saves") },
      { value: "sys:stat:entereza", label: game.i18n.localize("Hitos.Entereza"), group: t("Checks.Saves") }
    ];
  }

  defaultChecks() {
    return {
      haggle: "sys:skill:interaccion", lock: "sys:skill:subterfugio", detect: "sys:skill:percepcion", disarm: "sys:skill:subterfugio",
      save: "sys:attr:ref", search: "sys:skill:percepcion", craft: "sys:skill:profesion", downtime: "sys:skill:profesion", rumor: "sys:skill:interaccion"
    };
  }

  async _rollSystem(actor, type, key, { dc }) {
    const Dice = this.H.Dice;
    if (!Dice) return undefined;
    const difficulty = dc === null || dc === "" || dc === undefined ? null : Number(dc);
    let msg;
    if (type === "skill") msg = await Dice.rollCheck(actor, { skill: key, difficulty });
    else if (type === "attr") msg = await Dice.rollCheck(actor, { attribute: key, difficulty });
    else if (type === "stat") msg = await Dice.rollStat(actor, key, { difficulty });
    else return undefined;
    if (!msg) return null;
    const f = msg.flags?.[SYS] ?? {};
    return { total: f.total ?? msg.rolls?.[0]?.total ?? null, success: f.success ?? null };
  }
}
