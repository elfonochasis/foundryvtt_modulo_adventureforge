/* Adaptador para Pathfinder 1e (pf1 v10+): monedas en la hoja, precio en oro y pruebas nativas */
import { GenericAdapter } from "./generic.js";
import { getProp, t } from "../core/utils.js";

const RATES = { pp: 10, gp: 1, sp: 0.1, cp: 0.01 };

export class Pf1Adapter extends GenericAdapter {
  static id = "pf1";
  static label = "AF.Adapters.pf1";
  static systems = ["pf1"];

  nativeCurrencyLabel() { return game.i18n.localize("PF1.CurrencyGP").length <= 3 ? game.i18n.localize("PF1.CurrencyGP") : "gp"; }

  // Sólo la moneda normal; la «sin peso» (altCurrency) queda para el jugador
  denominations() { return Object.entries(RATES).map(([k, rate]) => ({ label: k, rate, path: `system.currency.${k}` })); }

  nativeMoney(actor) { return !!actor?.system?.currency; }

  getPrice(source) { return Number(getProp(source, "system.price")) || 0; }

  quantityPath(source) { return !source || getProp(source, "system.quantity") !== undefined ? "system.quantity" : ""; }

  weight(source) {
    const w = getProp(source, "system.weight");
    return Number(typeof w === "object" ? w?.value : w) || 0;
  }

  isLootable(item) { return ["weapon", "equipment", "consumable", "loot", "container"].includes(item.type); }

  hpPath() { return "system.attributes.hp.value"; }

  xpPath(actor) { return actor?.type === "character" ? "system.details.xp.value" : ""; }

  async addXP(actor, amount) {
    const cur = Number(getProp(actor, "system.details.xp.value"));
    if (actor.type !== "character" || !Number.isFinite(cur)) return false;
    await actor.update({ "system.details.xp.value": cur + amount });
    return true;
  }

  level(actor) { return Number(actor.system?.details?.level?.value) || Number(actor.system?.details?.cr?.total) || 1; }

  checkOptions() {
    const C = CONFIG.PF1 ?? {};
    const L = v => game.i18n.localize(v?.label ?? v ?? "");
    const out = [];
    for (const [k, v] of Object.entries(C.skills ?? {})) out.push({ value: `sys:skill:${k}`, label: L(v), group: t("Checks.Skills") });
    for (const [k, v] of Object.entries(C.abilities ?? {})) out.push({ value: `sys:ability:${k}`, label: L(v), group: t("Checks.Abilities") });
    for (const [k, v] of Object.entries(C.savingThrows ?? {})) out.push({ value: `sys:save:${k}`, label: L(v), group: t("Checks.Saves") });
    return out;
  }

  defaultChecks() {
    return {
      haggle: "sys:skill:dip", lock: "sys:skill:dev", detect: "sys:skill:per", disarm: "sys:skill:dev",
      save: "sys:save:ref", search: "sys:skill:per", craft: "sys:ability:int", downtime: "sys:ability:cha", rumor: "sys:skill:dip"
    };
  }

  async _rollSystem(actor, type, key, { dc }) {
    const fn = { skill: "rollSkill", ability: "rollAbilityTest", save: "rollSavingThrow" }[type];
    if (!fn || typeof actor[fn] !== "function") return undefined;
    const target = dc === null || dc === "" || dc === undefined ? undefined : Number(dc);
    let res;
    try { res = await actor[fn](key, { skipDialog: true, dc: target }); }
    catch (err) { console.warn("Adventure Forge | pf1", err); return undefined; }
    // Devuelve el mensaje de chat (o los datos del mensaje si no se crea)
    const roll = res?.rolls?.[0] ?? res?.systemRolls?.[0] ?? (typeof res?.total === "number" ? res : null);
    if (!roll) return res === undefined ? null : undefined;
    const nat = roll.dice?.find(d => d.faces === 20)?.results?.find(r => r.active !== false)?.result ?? null;
    return { total: roll.total, success: target === undefined ? null : roll.total >= target, natural: nat };
  }
}
