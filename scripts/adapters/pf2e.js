/* Adaptador para Pathfinder 2e (pf2e): monedas como objetos y grados de éxito */
import { GenericAdapter } from "./generic.js";
import { getProp, t, round2 } from "../core/utils.js";

const SKILLS = ["acrobatics", "arcana", "athletics", "crafting", "deception", "diplomacy", "intimidation", "medicine",
  "nature", "occultism", "performance", "religion", "society", "stealth", "survival", "thievery"];
const SAVES = ["fortitude", "reflex", "will"];

function toCoins(gp) {
  let c = Math.round(gp * 100);
  const gold = Math.floor(c / 100); c -= gold * 100;
  const sp = Math.floor(c / 10); c -= sp * 10;
  return { pp: 0, gp: gold, sp, cp: c };
}

export class Pf2eAdapter extends GenericAdapter {
  static id = "pf2e";
  static label = "AF.Adapters.pf2e";
  static systems = ["pf2e"];

  nativeCurrencyLabel() { return "gp"; }

  nativeMoney(actor) { return !!actor?.inventory?.coins; }

  _nativeFunds(actor) {
    const coins = actor.inventory.coins;
    return coins.goldValue ?? ((coins.pp ?? 0) * 10 + (coins.gp ?? 0) + (coins.sp ?? 0) / 10 + (coins.cp ?? 0) / 100);
  }

  async _nativeAdjust(actor, delta) {
    if (delta > 0) return actor.inventory.addCoins(toCoins(delta));
    const ok = await actor.inventory.removeCoins(toCoins(-delta), { byValue: true });
    if (ok === false) throw new Error(t("Errors.NotEnoughFunds"));
    return ok;
  }

  getPrice(source) {
    const v = getProp(source, "system.price.value") ?? {};
    const per = Number(getProp(source, "system.price.per")) || 1;
    const gp = (v.pp ?? 0) * 10 + (v.gp ?? 0) + (v.sp ?? 0) / 10 + (v.cp ?? 0) / 100;
    return round2(gp / per);
  }

  quantityPath(source) { return !source || getProp(source, "system.quantity") !== undefined ? "system.quantity" : ""; }

  weight(source) {
    const b = getProp(source, "system.bulk.value");
    return Number(b) || 0;
  }

  isLootable(item) {
    return ["weapon", "armor", "shield", "equipment", "consumable", "treasure", "backpack", "book", "ammo"].includes(item.type);
  }

  hpPath() { return "system.attributes.hp.value"; }

  async addXP(actor, amount) {
    const cur = Number(getProp(actor, "system.details.xp.value"));
    if (!Number.isFinite(cur)) return false;
    await actor.update({ "system.details.xp.value": cur + amount });
    return true;
  }

  level(actor) { return Number(actor.level) || Number(actor.system?.details?.level?.value) || 1; }

  checkOptions() {
    const label = slug => {
      const cfg = CONFIG.PF2E?.skills?.[slug];
      const raw = cfg?.label ?? cfg ?? `PF2E.Skill.${slug[0].toUpperCase()}${slug.slice(1)}`;
      const loc = game.i18n.localize(raw);
      return loc === raw && raw.startsWith("PF2E.") ? slug[0].toUpperCase() + slug.slice(1) : loc;
    };
    return [
      { value: "sys:perception:perception", label: game.i18n.localize("PF2E.PerceptionLabel") || "Perception", group: t("Checks.Skills") },
      ...SKILLS.map(s => ({ value: `sys:skill:${s}`, label: label(s), group: t("Checks.Skills") })),
      ...SAVES.map(s => ({ value: `sys:save:${s}`, label: game.i18n.localize(CONFIG.PF2E?.saves?.[s] ?? s), group: t("Checks.Saves") }))
    ];
  }

  defaultChecks() {
    return {
      haggle: "sys:skill:diplomacy", lock: "sys:skill:thievery", detect: "sys:perception:perception", disarm: "sys:skill:thievery",
      save: "sys:save:reflex", search: "sys:perception:perception", craft: "sys:skill:crafting", downtime: "sys:skill:society", rumor: "sys:skill:society"
    };
  }

  async _rollSystem(actor, type, key, { dc }) {
    const stat = type === "skill" ? actor.skills?.[key] : type === "save" ? actor.saves?.[key] : type === "perception" ? actor.perception : null;
    if (!stat?.roll) return undefined;
    const args = dc === null || dc === "" || dc === undefined ? {} : { dc: { value: Number(dc) } };
    const roll = await stat.roll(args);
    if (!roll) return null;
    const deg = roll.degreeOfSuccess ?? roll.options?.degreeOfSuccess;
    const success = args.dc ? (Number.isFinite(deg) ? deg >= 2 : roll.total >= Number(dc)) : null;
    return { total: roll.total, success, degree: deg, natural: deg === 3 ? 20 : deg === 0 ? 1 : null };
  }
}
