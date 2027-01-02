/**
 * Adaptador para Vieja Escuela (sistema «vieja-escuela-ve»).
 * - Dinero en system.dinero.valor (un único número) salvo en ambientaciones con «nivel adquisitivo»,
 *   donde se usa el monedero del módulo. La moneda viene de la ambientación (mo, Ryō, $…).
 * - Precio en system.precio (texto: «10 mo») y cantidad en system.cantidad (sólo equipo).
 * - Pruebas con el motor del sistema (tirarPrueba) pasando la dificultad que indique el módulo.
 */
import { GenericAdapter } from "./generic.js";
import { getProp, t, parseLooseNumber } from "../core/utils.js";

const SYS = "vieja-escuela-ve";
const ATTR = { fue: "Fuerza", des: "Destreza", con: "Constitución", int: "Inteligencia", sab: "Sabiduría", car: "Carisma" };

export class ViejaEscuelaAdapter extends GenericAdapter {
  static id = "vieja-escuela";
  static label = "AF.Adapters.viejaEscuela";
  static systems = [SYS];

  #motor = null;

  /** Ambientación activa (la de un personaje cualquiera). */
  amb(actor = null) {
    const a = actor ?? game.actors?.find(x => x.type === "personaje");
    try { return a?.amb ?? null; } catch { return null; }
  }

  nativeCurrencyLabel() { return this.amb()?.dinero?.moneda || "mo"; }

  nativeMoney(actor) {
    if (!actor?.system?.dinero || !("valor" in actor.system.dinero)) return false;
    return this.amb(actor)?.dinero?.modo !== "nivel";
  }

  _nativeFunds(actor) { return Number(actor.system.dinero.valor) || 0; }

  async _nativeAdjust(actor, delta) {
    const v = Math.round(((Number(actor.system.dinero.valor) || 0) + delta) * 100) / 100;
    if (v < -0.001) throw new Error(t("Errors.NotEnoughFunds"));
    return actor.update({ "system.dinero.valor": Math.max(0, v) });
  }

  getPrice(source) { return parseLooseNumber(getProp(source, "system.precio")) ?? 0; }

  quantityPath(source) {
    if (!source) return "system.cantidad";
    return getProp(source, "system.cantidad") !== undefined ? "system.cantidad" : "";
  }

  weight(source) { return Number(getProp(source, "system.bultos")) || 0; }

  isLootable(item) { return ["arma", "armadura", "equipo", "implante"].includes(item.type); }

  hpPath() { return "system.pv.valor"; }

  getHP(actor) {
    const pv = actor.system?.pv;
    return pv ? { value: Number(pv.valor) || 0, max: Number(pv.max) || null } : null;
  }

  async applyDamage(actor, amount) {
    if (typeof actor.recibirDano === "function") { await actor.recibirDano(amount); return true; }
    return super.applyDamage(actor, amount);
  }

  xpPath(actor) { return actor?.type === "personaje" ? "system.px" : ""; }

  async addXP(actor, amount) {
    if (actor.type !== "personaje") return false;
    await actor.update({ "system.px": (Number(actor.system.px) || 0) + amount });
    return true;
  }

  level(actor) { return Number(actor.system?.nivel) || 1; }

  isDefeated(actor, combatant) { return !!combatant?.defeated || (this.getHP(actor)?.value ?? 1) <= 0; }

  skills() { return this.amb()?.habilidades?.lista ?? []; }

  checkOptions() {
    const out = Object.entries(ATTR).map(([k, label]) => ({ value: `sys:attr:${k}`, label, group: t("Checks.Abilities") }));
    for (const h of this.skills()) out.push({ value: `sys:skill:${h.key}`, label: h.label ?? h.key, group: t("Checks.Skills") });
    return out;
  }

  defaultChecks() {
    const has = k => this.skills().some(h => h.key === k);
    const alert = has("alerta") ? "sys:skill:alerta" : "sys:attr:sab";
    return {
      haggle: "sys:attr:car", lock: "sys:attr:des", detect: alert, disarm: "sys:attr:des",
      save: "sys:attr:des", search: alert, craft: "sys:attr:int", downtime: "sys:attr:car", rumor: "sys:attr:car"
    };
  }

  async motor() {
    if (this.#motor) return this.#motor;
    try { this.#motor = await import(`/systems/${SYS}/module/dice/motor.mjs`); }
    catch { this.#motor = null; }
    return this.#motor;
  }

  async _rollSystem(actor, type, key, { dc, flavor }) {
    if (!["attr", "skill"].includes(type)) return undefined;
    const motor = await this.motor();
    const dificultad = dc === null || dc === "" || dc === undefined ? undefined : Number(dc);
    let r;
    if (motor?.tirarPrueba) {
      const S = actor.system;
      const h = this.skills().find(x => x.key === key);
      const partes = type === "attr"
        ? [{ etiqueta: key.toUpperCase(), valor: S.mods?.[key] ?? 0, siempre: true }]
        : [{ etiqueta: h?.label ?? key, valor: S.habilidades?.[key] ?? 0, siempre: true }];
      r = await motor.tirarPrueba({
        actor, tipo: type === "attr" ? "atributo" : "habilidad", subtipo: key, clave: key,
        titulo: type === "attr" ? ATTR[key] : (h?.label ?? key), subtitulo: flavor || "",
        partes, ambitos: [`${type === "attr" ? "atributo" : "habilidad"}:${key}`], dificultad, permitirAtributo: type === "skill"
      });
    } else {
      r = type === "attr" ? await actor.tirarAtributo?.(key) : await actor.tirarHabilidad?.(key);
    }
    if (!r) return null;
    return { total: r.total ?? null, success: r.exito ?? null };
  }
}
