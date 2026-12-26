/**
 * Adaptador genérico: funciona con cualquier sistema mediante rutas configurables.
 * Los adaptadores de sistema heredan de él y sustituyen sólo lo que necesitan.
 *
 * Formato de las pruebas («check spec»):
 *   - "sys:<tipo>:<clave>"  → tirada nativa del sistema (habilidad, característica, salvación…)
 *   - cualquier otra cadena → fórmula de dados con los datos de tirada del actor (1d20 + @x)
 *   - cadena vacía          → éxito automático
 */
import {
  MODULE_ID, t, setting, getProp, hasProp, round2, escapeHTML, getSpeaker, parseLooseNumber, stripHTML
} from "../core/utils.js";

const DENOM_RATES = { pp: 10, gp: 1, ep: 0.5, sp: 0.1, cp: 0.01 };
// Rutas habituales en sistemas populares; los ajustes hpPath/xpPath/levelPath mandan sobre ellas
const HP_PATHS = ["system.attributes.hp.value", "system.hp.value", "system.health.value", "system.attributes.health.value", "system.pv.value", "system.pv.valor", "system.derived.hp.value", "system.stats.hp.value"];
const XP_PATHS = ["system.details.xp.value", "system.xp.value", "system.experience.value", "system.details.experience.value", "system.attributes.xp.value", "system.px.value", "system.xp"];
const LEVEL_PATHS = ["system.details.level.value", "system.details.level", "system.level.value", "system.level", "system.attributes.level.value", "system.details.cr"];

export class GenericAdapter {
  static id = "generic";
  static label = "AF.Adapters.generic";
  static systems = [];

  get id() { return this.constructor.id; }

  /* ================= Dinero ================= */

  get moneyMode() { return setting("currencyMode") ?? "system"; }

  /** Etiqueta de la moneda: la del ajuste si se ha escrito, si no la del sistema. */
  currencyLabel() {
    return setting("currencyLabel") || (this.moneyMode === "system" ? this.nativeCurrencyLabel() : "") || "gp";
  }

  nativeCurrencyLabel() { return ""; }

  formatMoney(v) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return "∞";
    return `${round2(v).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 })} ${this.currencyLabel()}`;
  }

  /** ¿El actor guarda el dinero en su propia hoja? */
  nativeMoney(actor) {
    const dens = this.denominations();
    return dens.length > 0 && hasProp(actor, dens[0].path);
  }

  denominations() {
    const raw = setting("currencyDenominations") ?? "";
    return raw.split(",").map(s => s.trim()).filter(Boolean).map(s => {
      const [label, rate, path] = s.split(":").map(x => x?.trim());
      return { label, rate: Number(rate) || 1, path };
    }).filter(d => d.path).sort((a, b) => b.rate - a.rate);
  }

  getFunds(actor) {
    if (!actor) return 0;
    if (this.moneyMode === "none") return Infinity;
    if (this.moneyMode === "flag" || !this.nativeMoney(actor)) return Number(actor.getFlag(MODULE_ID, "wallet")) || 0;
    return round2(this._nativeFunds(actor));
  }

  async adjustFunds(actor, delta) {
    delta = round2(delta);
    if (!actor || !delta || this.moneyMode === "none") return;
    if (this.moneyMode === "flag" || !this.nativeMoney(actor)) {
      const v = round2((Number(actor.getFlag(MODULE_ID, "wallet")) || 0) + delta);
      if (v < -0.001) throw new Error(t("Errors.NotEnoughFunds"));
      return actor.setFlag(MODULE_ID, "wallet", Math.max(0, v));
    }
    return this._nativeAdjust(actor, delta);
  }

  _nativeFunds(actor) {
    return this.denominations().reduce((s, d) => s + (Number(getProp(actor, d.path)) || 0) * d.rate, 0);
  }

  /** Reparte entre denominaciones: paga primero con lo pequeño y devuelve el cambio. */
  async _nativeAdjust(actor, delta) {
    const dens = this.denominations();
    const unit = Math.min(...dens.map(d => d.rate));
    const coins = dens.map(d => ({ ...d, val: Math.round(d.rate / unit), n: Math.max(0, Math.floor(Number(getProp(actor, d.path)) || 0)) }));
    const result = GenericAdapter.makeChange(coins, delta / unit);
    if (!result) throw new Error(t("Errors.NotEnoughFunds"));
    const update = {};
    for (const c of result) update[c.path] = c.n;
    return actor.update(update);
  }

  /**
   * Algoritmo de cambio. coins ordenadas de mayor a menor valor ({val, n}); amount en unidades mínimas.
   * Devuelve las monedas resultantes o null si no alcanza.
   */
  static makeChange(coins, amount) {
    coins = coins.map(c => ({ ...c }));
    if (amount > 0) {
      let rem = Math.round(amount);
      let start = coins.findIndex(c => c.mainUnit || c.rate <= 1);
      if (start < 0) start = coins.length - 1;
      for (let i = start; i < coins.length && rem > 0; i++) {
        const k = Math.floor(rem / coins[i].val);
        coins[i].n += k;
        rem -= k * coins[i].val;
      }
      return coins;
    }
    let cost = Math.ceil(-amount - 1e-9);
    if (coins.reduce((s, c) => s + c.n * c.val, 0) < cost) return null;
    for (let i = coins.length - 1; i >= 0 && cost > 0; i--) {
      const use = Math.min(coins[i].n, Math.floor(cost / coins[i].val));
      coins[i].n -= use;
      cost -= use * coins[i].val;
    }
    if (cost > 0) {
      for (let i = coins.length - 1; i >= 0; i--) {
        if (coins[i].n > 0 && coins[i].val >= cost) {
          coins[i].n--;
          let change = coins[i].val - cost;
          cost = 0;
          for (let j = i + 1; j < coins.length; j++) {
            const k = Math.floor(change / coins[j].val);
            coins[j].n += k;
            change -= k * coins[j].val;
          }
          break;
        }
      }
    }
    return cost > 0 ? null : coins;
  }

  /* ================= Objetos ================= */

  getPrice(source) {
    const path = setting("pricePath");
    const candidates = path ? [path] : ["system.price.value", "system.price", "system.cost", "system.value", "system.precio"];
    for (const p of candidates) {
      const n = this._normalizePrice(getProp(source, p), source);
      if (n !== null && Number.isFinite(n)) return round2(n);
    }
    return 0;
  }

  _normalizePrice(v, source) {
    if (v === null || v === undefined || v === "") return null;
    if (typeof v === "number") {
      const denom = getProp(source, "system.price.denomination");
      return denom && DENOM_RATES[denom] !== undefined ? v * DENOM_RATES[denom] : v;
    }
    if (typeof v === "string") return parseLooseNumber(v);
    if (typeof v === "object") {
      if ("value" in v) return this._normalizePrice(v.value, source);
      let s = 0, found = false;
      for (const [k, m] of Object.entries(DENOM_RATES)) if (typeof v[k] === "number") { s += v[k] * m; found = true; }
      return found ? s : null;
    }
    return null;
  }

  /** Ruta de cantidad para este objeto ("" si el objeto no se apila). */
  quantityPath(source) {
    const p = setting("quantityPath") ?? "system.quantity";
    return p && (!source || hasProp(source, p)) ? p : "";
  }

  getQuantity(source) {
    const p = this.quantityPath(source);
    if (!p) return 1;
    const v = Number(getProp(source, p));
    return Number.isFinite(v) && v > 0 ? v : 1;
  }

  description(source) {
    for (const p of ["system.description.value", "system.description", "system.descripcion", "system.notes"]) {
      const v = getProp(source, p);
      if (typeof v === "string" && v) return stripHTML(v);
    }
    return "";
  }

  weight(source) {
    const p = setting("weightPath") || "system.weight";
    const v = getProp(source, p);
    return Number(typeof v === "object" ? v?.value : v) || 0;
  }

  /** ¿Se puede saquear este objeto de un cadáver? */
  isLootable(item) {
    const exclude = (setting("unlootableTypes") ?? "").split(",").map(s => s.trim()).filter(Boolean);
    return !exclude.includes(item.type);
  }

  /* ================= Personajes ================= */

  /** Ruta de la vida: la del ajuste o, si está vacío, la primera ruta habitual que exista en el actor. */
  hpPath(actor) { return setting("hpPath") || GenericAdapter.probe(actor, HP_PATHS); }

  /** Primera ruta con valor numérico en el actor ("" si ninguna). */
  static probe(actor, paths) {
    return (actor && paths.find(p => getProp(actor, p) !== undefined && getProp(actor, p) !== null && Number.isFinite(Number(getProp(actor, p))))) || "";
  }

  getHP(actor) {
    const p = this.hpPath(actor);
    if (!p) return null;
    const v = Number(getProp(actor, p));
    return Number.isFinite(v) ? { value: v, max: Number(getProp(actor, p.replace(/value$/, "max"))) || null } : null;
  }

  async applyDamage(actor, amount) {
    const hp = this.getHP(actor);
    if (!hp || !amount) return false;
    await actor.update({ [this.hpPath(actor)]: Math.max(0, hp.value - amount) });
    return true;
  }

  xpPath(actor) { return setting("xpPath") || GenericAdapter.probe(actor, XP_PATHS); }

  async addXP(actor, amount) {
    const p = this.xpPath(actor);
    const cur = Number(getProp(actor, p));
    if (!p || !Number.isFinite(cur)) return false;
    await actor.update({ [p]: cur + amount });
    return true;
  }

  level(actor) {
    const p = setting("levelPath") || GenericAdapter.probe(actor, LEVEL_PATHS);
    return Number(getProp(actor, p)) || 1;
  }

  /** Qué ha detectado el adaptador en un actor: lo enseña Panel → Datos para comprobar la integración. */
  diagnose(actor) {
    const hp = actor ? this.getHP(actor) : null;
    const xpPath = actor ? this.xpPath(actor) : "";
    const native = actor ? this.moneyMode === "system" && this.nativeMoney(actor) : false;
    return [
      { key: "money", ok: !actor || this.moneyMode !== "system" || native, value: this.moneyMode === "none" ? t("Integration.NoMoney") : `${actor ? this.formatMoney(this.getFunds(actor)) : this.currencyLabel()} · ${t(native ? "Integration.Sheet" : "Integration.Wallet")}` },
      { key: "hp", ok: !!hp, value: hp ? [`${hp.value}${hp.max ? ` / ${hp.max}` : ""}`, this.hpPath(actor)].filter(Boolean).join(" · ") : t("Integration.Missing") },
      { key: "xp", ok: !!xpPath, value: xpPath ? `${getProp(actor, xpPath)} · ${xpPath}` : t("Integration.Missing") },
      { key: "level", ok: true, value: actor ? String(this.level(actor)) : "—" },
      { key: "checks", ok: this.checkOptions().length > 0, value: this.checkOptions().length ? t("Integration.NativeChecks", { n: this.checkOptions().length }) : t("Integration.Formulas") }
    ];
  }

  isDefeated(actor, combatant = null) {
    if (combatant?.defeated) return true;
    if (actor?.statuses?.has?.(CONFIG.specialStatusEffects?.DEFEATED ?? "dead")) return true;
    const hp = this.getHP(actor);
    return hp ? hp.value <= 0 : false;
  }

  /* ================= Tiradas ================= */

  /** Opciones de tirada nativa: [{ value: "sys:skill:per", label, group }] */
  checkOptions() { return []; }

  /** Pruebas por defecto para cada situación del módulo. */
  defaultChecks() {
    return { haggle: "1d20", lock: "1d20", detect: "1d20", disarm: "1d20", save: "1d20", search: "1d20", craft: "1d20", downtime: "1d20", rumor: "1d20" };
  }

  /** Texto de ayuda si el sistema decide la dificultad por sí mismo (tiradas bajo característica, etc.). */
  dcHint() { return null; }

  checkLabel(spec) {
    if (!spec) return t("Checks.Default");
    if (spec === "auto") return t("Checks.Auto");
    const opt = this.checkOptions().find(o => o.value === spec);
    return opt ? opt.label : spec;
  }

  /** Resuelve la prueba configurada (o la predeterminada del módulo). */
  resolveSpec(spec, purpose) {
    if (spec !== undefined && spec !== null && spec !== "") return spec;
    const fromSettings = purpose ? setting(`check.${purpose}`) : "";
    return fromSettings || (purpose ? this.defaultChecks()[purpose] : "") || "";
  }

  /**
   * Tira una prueba con el actor. Se ejecuta en el cliente del jugador.
   * @returns {Promise<{total:number|null, success:boolean|null}|null>} null si se cancela
   */
  async rollCheck(actor, spec, { dc = null, flavor = "", purpose = null } = {}) {
    spec = this.resolveSpec(spec, purpose);
    if (!spec || spec === "auto") return { total: null, success: true, auto: true };
    if (spec.startsWith("sys:")) {
      const [, type, ...rest] = spec.split(":");
      const res = await this._rollSystem(actor, type, rest.join(":"), { dc, flavor });
      if (res !== undefined) return res;
    }
    return this._rollFormula(actor, spec, { dc, flavor });
  }

  /** Sustituir en adaptadores de sistema. undefined = no soportado (se usará como fórmula). */
  async _rollSystem() { return undefined; }

  async _rollFormula(actor, formula, { dc, flavor }) {
    let roll;
    try { roll = await new Roll(String(formula), actor?.getRollData?.() ?? {}).evaluate(); }
    catch (err) { ui.notifications.error(`${t("Errors.BadFormula")}: ${formula}`); throw err; }
    const hasDC = dc !== null && dc !== undefined && dc !== "";
    const success = hasDC ? roll.total >= Number(dc) : null;
    let fl = `<strong>${escapeHTML(flavor ?? "")}</strong>`;
    if (hasDC && setting("showDC")) fl += ` <span class="af-dc">${t("Common.DC")} ${dc}</span>`;
    if (hasDC) fl += ` — <span class="af-${success ? "success" : "failure"}">${t(success ? "Common.Success" : "Common.Failure")}</span>`;
    await roll.toMessage({ speaker: getSpeaker(actor), flavor: fl });
    // Resultado natural del primer dado de 20 caras (para contratiempos e inspiraciones)
    const d20 = roll.dice?.find(d => d.faces === 20);
    return { total: roll.total, success, natural: d20?.results?.find(r => r.active !== false)?.result ?? null };
  }
}
