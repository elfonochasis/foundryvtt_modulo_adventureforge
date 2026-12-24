/* Adaptador para D&D 5e (dnd5e v3–v5) */
import { GenericAdapter } from "./generic.js";
import { getProp, t } from "../core/utils.js";

const RATES = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };

export class Dnd5eAdapter extends GenericAdapter {
  static id = "dnd5e";
  static label = "AF.Adapters.dnd5e";
  static systems = ["dnd5e"];

  nativeCurrencyLabel() { return game.i18n.localize("DND5E.CurrencyAbbrGP") || "gp"; }

  denominations() {
    return Object.entries(RATES).map(([k, rate]) => ({ label: k, rate, path: `system.currency.${k}` }));
  }

  nativeMoney(actor) { return !!actor?.system?.currency; }

  getPrice(source) {
    const v = Number(getProp(source, "system.price.value")) || 0;
    const d = getProp(source, "system.price.denomination") || "gp";
    return Math.round(v * (RATES[d] ?? 1) * 100) / 100;
  }

  quantityPath(source) { return !source || getProp(source, "system.quantity") !== undefined ? "system.quantity" : ""; }

  weight(source) {
    const w = getProp(source, "system.weight");
    return Number(typeof w === "object" ? w?.value : w) || 0;
  }

  isLootable(item) {
    return ["weapon", "equipment", "consumable", "tool", "loot", "container"].includes(item.type);
  }

  hpPath() { return "system.attributes.hp.value"; }

  async applyDamage(actor, amount) {
    if (typeof actor.applyDamage === "function") { await actor.applyDamage(amount); return true; }
    return super.applyDamage(actor, amount);
  }

  async addXP(actor, amount) {
    const cur = Number(getProp(actor, "system.details.xp.value"));
    if (!Number.isFinite(cur)) return false;
    await actor.update({ "system.details.xp.value": cur + amount });
    return true;
  }

  level(actor) {
    return Number(actor.system?.details?.level) || Number(actor.system?.details?.cr) || 1;
  }

  checkOptions() {
    const C = CONFIG.DND5E ?? {};
    const out = [];
    for (const [k, v] of Object.entries(C.skills ?? {})) out.push({ value: `sys:skill:${k}`, label: game.i18n.localize(v.label ?? v), group: t("Checks.Skills") });
    for (const [k, v] of Object.entries(C.abilities ?? {})) {
      const label = game.i18n.localize(v.label ?? v);
      out.push({ value: `sys:ability:${k}`, label, group: t("Checks.Abilities") });
      out.push({ value: `sys:save:${k}`, label, group: t("Checks.Saves") });
    }
    for (const [k, v] of Object.entries(C.tools ?? {})) {
      const id = v?.id ?? "";
      out.push({ value: `sys:tool:${k}`, label: id.startsWith("Compendium") ? k : game.i18n.localize(v.label ?? k), group: t("Checks.Tools") });
    }
    return out;
  }

  defaultChecks() {
    return {
      haggle: "sys:skill:per", lock: "sys:tool:thief", detect: "sys:skill:inv", disarm: "sys:tool:thief",
      save: "sys:save:dex", search: "sys:skill:prc", craft: "sys:ability:int", downtime: "sys:ability:cha", rumor: "sys:skill:inv"
    };
  }

  async _rollSystem(actor, type, key, { dc }) {
    const target = dc === null || dc === "" ? undefined : Number(dc);
    let res;
    // dnd5e v4+: rollX(config, dialog, message); versiones previas: rollX(id, options)
    const modern = typeof actor.rollAbilityCheck === "function";
    try {
      if (type === "skill") res = modern ? await actor.rollSkill({ skill: key, target }) : await actor.rollSkill(key, { targetValue: target });
      else if (type === "ability") res = modern ? await actor.rollAbilityCheck({ ability: key, target }) : await actor.rollAbilityTest(key, { targetValue: target });
      else if (type === "save") res = modern ? await actor.rollSavingThrow({ ability: key, target }) : await actor.rollAbilitySave(key, { targetValue: target });
      else if (type === "tool") {
        if (modern && actor.rollToolCheck) res = await actor.rollToolCheck({ tool: key, target });
        else {
          const tool = actor.items.find(i => i.type === "tool" && (i.system.type?.baseItem === key || i.system.baseItem === key));
          res = tool ? await tool.rollToolCheck({ targetValue: target }) : await actor.rollAbilityTest("dex", { targetValue: target });
        }
      } else return undefined;
    } catch (err) {
      console.warn("Adventure Forge | dnd5e", err);
      return undefined;
    }
    const roll = Array.isArray(res) ? res[0] : res;
    if (!roll) return null;
    return { total: roll.total, success: target === undefined ? null : roll.total >= target, natural: roll.dice?.find(d => d.faces === 20)?.results?.find(r => r.active !== false)?.result ?? null };
  }
}
