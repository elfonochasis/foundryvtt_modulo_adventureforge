/**
 * Adaptador para Aventuras en la Marca del Este (sistema «marca-del-este»).
 * - Dinero en system.money.{pt,oro,electrum,plata,cobre}; los valores en cobre vienen de CONFIG.MARCA.variant.coins.
 * - Precio de los objetos en system.cost (en oro).
 * - Las pruebas usan el motor de la variante (CONFIG.MARCA.engine): el resultado queda en flags["marca-del-este"].outcome.
 */
import { GenericAdapter } from "./generic.js";
import { getProp, t } from "../core/utils.js";

const SYS = "marca-del-este";
const ABIL = ["fue", "des", "con", "int", "sab", "car"];

export class MarcaAdapter extends GenericAdapter {
  static id = "marca-del-este";
  static label = "AF.Adapters.marca";
  static systems = [SYS];

  get M() { return CONFIG.MARCA ?? {}; }
  coins() { return [...(this.M.variant?.coins ?? [])].sort((a, b) => b.value - a.value); }
  mainCoin() { return this.coins().find(c => c.value === 100) ?? this.coins()[0]; }

  nativeCurrencyLabel() { return this.mainCoin()?.short ?? "mo"; }

  nativeMoney(actor) { return !!actor?.system?.money; }

  /** Fondos expresados en la moneda principal (oro). */
  _nativeFunds(actor) {
    const copper = this.coins().reduce((s, c) => s + (actor.system.money[c.key] || 0) * c.value, 0);
    return copper / (this.mainCoin()?.value || 100);
  }

  async _nativeAdjust(actor, delta) {
    const unit = this.mainCoin()?.value || 100;
    const copper = Math.round(Math.abs(delta) * unit);
    if (delta < 0) {
      if (typeof actor.spendCopper === "function") {
        const ok = await actor.spendCopper(copper);
        if (!ok) throw new Error(t("Errors.NotEnoughFunds"));
        return;
      }
    }
    const coins = this.coins().map(c => ({ key: c.key, val: c.value, n: actor.system.money[c.key] || 0, mainUnit: c.value === unit, path: `system.money.${c.key}` }));
    const result = GenericAdapter.makeChange(coins, delta < 0 ? -copper : copper);
    if (!result) throw new Error(t("Errors.NotEnoughFunds"));
    return actor.update(Object.fromEntries(result.map(c => [c.path, c.n])));
  }

  getPrice(source) { return Number(getProp(source, "system.cost")) || 0; }

  quantityPath(source) { return !source || getProp(source, "system.quantity") !== undefined ? "system.quantity" : ""; }

  weight(source) {
    return this.M.variant?.weightUnit === "VE" ? Number(getProp(source, "system.ve")) || 0 : Number(getProp(source, "system.weight")) || 0;
  }

  isLootable(item) { return ["weapon", "armor", "equipment", "consumable"].includes(item.type); }

  /** El nivel de los PNJ son sus Dados de Golpe. */
  xpPath(actor) { return actor?.type === "character" ? "system.details.xp.value" : ""; }

  hpPath() { return "system.hp.value"; }

  async applyDamage(actor, amount) {
    if (typeof actor.applyDamage === "function") { await actor.applyDamage(amount); return true; }
    return super.applyDamage(actor, amount);
  }

  async addXP(actor, amount) {
    const cur = Number(getProp(actor, "system.details.xp.value"));
    if (actor.type !== "character" || !Number.isFinite(cur)) return false;
    await actor.update({ "system.details.xp.value": cur + amount });
    return true;
  }

  level(actor) { return Number(actor.system?.details?.level) || Number(actor.system?.hd?.count) || 1; }

  isDefeated(actor, combatant) {
    return !!combatant?.defeated || ["dead", "down"].includes(actor.system?.status) || (actor.system?.hp?.value ?? 1) <= 0;
  }

  checkOptions() {
    const L = k => game.i18n.localize(k);
    const out = ABIL.map(k => ({ value: `sys:ability:${k}`, label: L(`MARCA.Abilities.${k}`), group: t("Checks.Abilities") }));
    for (const k of this.M.saves ?? []) out.push({ value: `sys:save:${k}`, label: L(`MARCA.Saves.${k}`), group: t("Checks.Saves") });
    // Las habilidades sólo existen en las variantes que las usan (Estelar); en las demás, skillList no existe
    if (this.M.variant?.skills) for (const sk of this.M.skills ?? []) {
      if (sk?.key) out.push({ value: `sys:skill:${sk.key}`, label: L(sk.label ?? sk.key), group: t("Checks.Skills") });
    }
    return out;
  }

  defaultChecks() {
    const saves = this.M.saves ?? [];
    const save = saves.includes("aliento") ? "sys:save:aliento" : saves[0] ? `sys:save:${saves[0]}` : "sys:ability:des";
    return {
      haggle: "sys:ability:car", lock: "sys:ability:des", detect: "sys:ability:sab", disarm: "sys:ability:des",
      save, search: "sys:ability:sab", craft: "sys:ability:int", downtime: "sys:ability:car", rumor: "sys:ability:car"
    };
  }

  /** En la Marca la dificultad la fija la regla (tirada bajo característica, salvación o ND de Crónicas). */
  dcHint() { return t("Checks.SystemDC"); }

  async _rollSystem(actor, type, key) {
    const E = this.M.engine;
    if (!E) return undefined;
    let msg;
    if (type === "save") msg = this.M.saves?.includes(key) ? await E.rollSave(actor, key) : await E.rollAbility(actor, key);
    else if (type === "skill" && E.rollSkill) msg = await E.rollSkill(actor, key);
    else if (type === "ability") msg = await E.rollAbility(actor, key);
    else return undefined;
    if (!msg) return null;
    const outcome = msg.getFlag?.(SYS, "outcome") ?? msg.flags?.[SYS]?.outcome;
    // El sistema guarda outcome como "success" | "fail" | "crit" | "fumble"
    return { total: msg.rolls?.[0]?.total ?? null, success: outcome === "success" || outcome === "crit", natural: msg.rolls?.[0]?.dice?.[0]?.faces === 20 ? msg.rolls[0].dice[0].total : null };
  }
}
