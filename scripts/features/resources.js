/**
 * Recursos personalizados (madera, suministros, influencia, maná, moral, tesoro del reino…).
 * Cada recurso tiene un ámbito:
 *   - actor:   un valor por personaje (se guarda en la bandera del actor)
 *   - party:   un único valor compartido por el grupo
 *   - faction: un valor por facción
 *   - world:   un valor global del mundo (normalmente del GM)
 * Se usan como coste o resultado en recetas, construcción, mantenimiento, producción,
 * recompensas de misiones y actividades, y pueden regenerarse o consumirse solos con el tiempo.
 */
import { RESOURCE_PACKS as EXTRA_RESOURCE_PACKS, L } from "../data/catalog.js";
import { MODULE_ID, t, randomId, escapeHTML, partyActors, refreshApps } from "../core/utils.js";
import { getList, saveList, getObject, saveObject } from "../core/store.js";
import { registerHandler, call } from "../core/socket.js";
import { logActivity, callPre, callPost } from "../core/events.js";
import { enabled } from "../core/features.js";
import { periods, quickRoll } from "./sim-utils.js";

export const SCOPES = ["actor", "party", "faction", "world"];
const LOG_MAX = 200;

/* ---------------- Definiciones ---------------- */

export function newResource() {
  return {
    id: randomId(), name: t("Resource.NewName"), img: "modules/adventure-forge/assets/icons/resources/supplies.svg", color: "#b5762c",
    scope: "party", unit: "", initial: 0, min: 0, max: "", decimals: 0,
    visible: true, playerEditable: false, pinned: false,
    regenAmount: "", regenEvery: 0, description: ""
  };
}

export const getDefs = () => getList("resourceDefs");
export const defById = id => getDefs().find(d => d.id === id) ?? null;
/** Busca por id, por nombre exacto (sin distinguir mayúsculas) o por clave. */
export function findDef(ref) {
  if (!ref) return null;
  const s = String(ref).toLowerCase();
  return getDefs().find(d => d.id === ref || d.name?.toLowerCase() === s) ?? null;
}

/* ---------------- Paquetes predefinidos ---------------- */

const P = (key, scope, img, extra = {}) => ({ key, scope, img, ...extra });
export const RESOURCE_PACKS = {
  survival: [
    P("supplies", "party", "modules/adventure-forge/assets/icons/resources/supplies.svg", { initial: 20, regenAmount: "-1", regenEvery: 1, pinned: true, color: "#8a6a3a" }),
    P("water", "party", "modules/adventure-forge/assets/icons/resources/water.svg", { initial: 20, regenAmount: "-1", regenEvery: 1, color: "#3a7ab5" }),
    P("torches", "party", "modules/adventure-forge/assets/icons/resources/torches.svg", { initial: 10, color: "#d08a2c" }),
    P("morale", "party", "modules/adventure-forge/assets/icons/resources/morale.svg", { initial: 5, min: 0, max: 10, pinned: true, color: "#b23a32" })
  ],
  kingdom: [
    P("gold", "world", "modules/adventure-forge/assets/icons/resources/gold.svg", { initial: 100, pinned: true, color: "#d4af37" }),
    P("wood", "world", "modules/adventure-forge/assets/icons/resources/timber.svg", { initial: 20, color: "#8a5a2c" }),
    P("stone", "world", "modules/adventure-forge/assets/icons/resources/stone.svg", { initial: 20, color: "#8a8a8a" }),
    P("food", "world", "modules/adventure-forge/assets/icons/resources/grain.svg", { initial: 30, regenAmount: "-2", regenEvery: 7, color: "#c8a050" }),
    P("influence", "faction", "modules/adventure-forge/assets/icons/resources/influence.svg", { initial: 0, min: "", color: "#7a4b9a" }),
    P("unrest", "world", "modules/adventure-forge/assets/icons/resources/unrest.svg", { initial: 0, min: 0, max: 20, color: "#b23a32" })
  ],
  // v2.17: comercio, lujo, estratégicos y cultura
  ...Object.fromEntries(Object.entries(EXTRA_RESOURCE_PACKS).map(([id, rows]) => [id, rows.map(([key, scope, icon, names, extra]) =>
    P(key, scope, `modules/adventure-forge/assets/icons/resources/${icon}.svg`, { names, ...extra }))])),
  heroic: [
    P("mana", "actor", "modules/adventure-forge/assets/icons/resources/mana.svg", { initial: 10, min: 0, max: 10, regenAmount: "10", regenEvery: 1, playerEditable: true, color: "#3a6ad5" }),
    P("sanity", "actor", "modules/adventure-forge/assets/icons/resources/sanity.svg", { initial: 10, min: 0, max: 10, playerEditable: true, color: "#6a3a9a" }),
    P("inspiration", "actor", "modules/adventure-forge/assets/icons/resources/inspiration.svg", { initial: 0, min: 0, max: 3, playerEditable: true, color: "#e0b040" }),
    P("renown", "actor", "modules/adventure-forge/assets/icons/resources/renown.svg", { initial: 0, color: "#b5762c" })
  ]
};

/** Añade un paquete sin duplicar recursos con el mismo nombre. Devuelve cuántos se añadieron. */
export async function addResourcePack(packId) {
  const pack = RESOURCE_PACKS[packId];
  if (!pack) return 0;
  const defs = getDefs();
  const names = new Set(defs.map(d => d.name.toLowerCase()));
  const added = [];
  for (const p of pack) {
    const name = p.names ? L(game.i18n?.lang, p.names) : t(`Resource.Pack.Item.${p.key}`);
    if (names.has(name.toLowerCase())) continue;
    const { key, names: _n, ...rest } = p;
    added.push({ ...newResource(), ...rest, name });
  }
  if (added.length) await saveList("resourceDefs", [...defs, ...added]);
  return added.length;
}

/** GM: revierte un cambio del historial (aplica el cambio contrario). */
export async function revertLogEntry(index) {
  const log = getList("resourceLog");
  const e = log[index];
  if (!e || e.reverted) return;
  const def = defById(e.defId);
  if (!def) return;
  await applyChanges([{ def, owner: e.owner, delta: -e.delta }], { reason: t("Resource.Reverted") });
  const fresh = getList("resourceLog");
  const same = fresh.findIndex(x => x.t === e.t && x.defId === e.defId && x.owner === e.owner && x.delta === e.delta && !x.reverted);
  if (same >= 0) { fresh[same].reverted = true; await saveList("resourceLog", fresh); }
}

/** Recursos fijados en la barra flotante, con el valor que corresponde a este usuario. */
export function pinnedResources() {
  if (!enabled("resources")) return [];
  const actor = game.user.character ?? null;
  return getDefs().filter(d => d.pinned && (game.user.isGM || d.visible)).map(d => {
    const owner = d.scope === "actor" ? (actor ? ownerKey("actor", actor.id) : null) : d.scope === "faction" ? null : d.scope;
    if (!owner) return null;
    return { name: d.name, img: d.img, color: d.color, text: formatValue(d, getValue(d, owner)) };
  }).filter(Boolean);
}

/* ---------------- Dueños ---------------- */
// Un «dueño» es una cadena: "actor:<id>", "faction:<id>", "party" o "world"

export const ownerKey = (scope, id = null) => (scope === "actor" || scope === "faction" ? `${scope}:${id}` : scope);
export function parseOwner(key) {
  const [scope, id = null] = String(key).split(":");
  return { scope, id };
}

export function ownerName(key) {
  const { scope, id } = parseOwner(key);
  if (scope === "actor") return game.actors.get(id)?.name ?? "?";
  if (scope === "faction") return getList("factions").find(f => f.id === id)?.name ?? "?";
  return t(`Resource.Scope.${scope}`);
}

/** Todos los dueños posibles de un recurso (personajes del grupo, todas las facciones…). */
export function ownersOf(def) {
  if (def.scope === "actor") return partyActors().map(a => ownerKey("actor", a.id));
  if (def.scope === "faction") return getList("factions").map(f => ownerKey("faction", f.id));
  return [def.scope];
}

/**
 * Dueño que paga o recibe en un contexto.
 * ctx: { actor, factionId, party: true } — entry.factionId tiene prioridad para recursos de facción.
 */
export function resolveOwner(def, ctx = {}, entry = {}) {
  if (!def) return null;
  if (def.scope === "actor") return ctx.actor ? ownerKey("actor", ctx.actor.id) : null;
  if (def.scope === "faction") {
    const fid = entry.factionId || ctx.factionId;
    return fid ? ownerKey("faction", fid) : null;
  }
  return def.scope;
}

/* ---------------- Valores ---------------- */

const num = v => (v === "" || v === null || v === undefined ? null : Number(v));

export function clamp(def, value) {
  const dec = Math.max(0, Number(def.decimals) || 0);
  let v = Math.round((Number(value) || 0) * 10 ** dec) / 10 ** dec;
  const min = num(def.min), max = num(def.max);
  if (min !== null && Number.isFinite(min)) v = Math.max(min, v);
  if (max !== null && Number.isFinite(max)) v = Math.min(max, v);
  return v;
}

export function getValue(def, owner) {
  if (typeof def === "string") def = defById(def);
  if (!def || !owner) return 0;
  const { scope, id } = parseOwner(owner);
  let v;
  if (scope === "actor") v = game.actors.get(id)?.getFlag(MODULE_ID, "resources")?.[def.id];
  else {
    const pools = getObject("resourcePools");
    v = scope === "faction" ? pools.faction?.[id]?.[def.id] : pools[scope]?.[def.id];
  }
  return v === undefined || v === null ? clamp(def, def.initial) : Number(v);
}

export function formatValue(def, v) {
  const dec = Math.max(0, Number(def.decimals) || 0);
  const n = Number(v) || 0;
  const txt = n.toLocaleString(game.i18n?.lang, { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return def.unit ? `${txt} ${def.unit}` : txt;
}

/** GM: fija valores. changes = [{ def, owner, value }] → se agrupan escrituras por actor y una sola en el ajuste. */
async function writeValues(changes) {
  const pools = getObject("resourcePools");
  let poolsDirty = false;
  const actorUpdates = new Map();
  for (const { def, owner, value } of changes) {
    const { scope, id } = parseOwner(owner);
    if (scope === "actor") {
      const actor = game.actors.get(id);
      if (!actor) continue;
      const upd = actorUpdates.get(actor) ?? {};
      upd[`flags.${MODULE_ID}.resources.${def.id}`] = value;
      actorUpdates.set(actor, upd);
    } else if (scope === "faction") {
      ((pools.faction ??= {})[id] ??= {})[def.id] = value;
      poolsDirty = true;
    } else {
      (pools[scope] ??= {})[def.id] = value;
      poolsDirty = true;
    }
  }
  for (const [actor, upd] of actorUpdates) await actor.update(upd);
  if (poolsDirty) await saveObject("resourcePools", pools);
}

async function writeLog(entries) {
  if (!entries.length) return;
  const log = getList("resourceLog");
  log.push(...entries);
  await saveList("resourceLog", log.slice(-LOG_MAX));
}

/**
 * GM: aplica cambios. deltas = [{ defId|def, owner, delta, set?, reason? }]
 * Devuelve [{ def, owner, before, after, delta }] con el cambio real (tras límites).
 */
export async function applyChanges(deltas, { reason = "", silent = false } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const defs = getDefs();
  const pending = new Map(); // def.id|owner → valor acumulado en esta operación
  const results = [];
  for (const d of deltas) {
    const def = d.def ?? defs.find(x => x.id === d.defId);
    if (!def || !d.owner) continue;
    const k = `${def.id}|${d.owner}`;
    const before = pending.has(k) ? pending.get(k) : getValue(def, d.owner);
    const after = clamp(def, d.set !== undefined ? d.set : before + (Number(d.delta) || 0));
    pending.set(k, after);
    results.push({ def, owner: d.owner, before, after, delta: after - before, reason: d.reason ?? reason });
  }
  const changed = results.filter(r => r.delta !== 0);
  const ctx = { changes: changed, reason };
  if (!callPre("resources", ctx)) throw new Error(t("Errors.Cancelled"));
  await writeValues([...pending.entries()].map(([k, value]) => {
    const [id, owner] = k.split("|");
    return { def: defs.find(x => x.id === id), owner, value };
  }));
  const now = Date.now(), wt = game.time?.worldTime ?? 0;
  await writeLog(changed.map(r => ({ t: now, wt, defId: r.def.id, owner: r.owner, delta: r.delta, value: r.after, reason: r.reason })));
  refreshApps("resources");
  callPost("resources", ctx);
  Hooks.callAll(`${MODULE_ID}.resourcesChanged`);
  if (!silent) for (const r of changed) checkThresholds(r);
  return results;
}

/** Avisos al llegar al mínimo o al máximo. */
function checkThresholds(r) {
  const min = num(r.def.min), max = num(r.def.max);
  if (min !== null && r.after <= min && r.before > min) ui.notifications?.warn(t("Resource.Depleted", { name: r.def.name, owner: ownerName(r.owner) }));
  if (max !== null && r.after >= max && r.before < max) ui.notifications?.info(t("Resource.Full", { name: r.def.name, owner: ownerName(r.owner) }));
}

/* ---------------- Peticiones desde los clientes ---------------- */

registerHandler("resourceChange", async ({ defId, owner, delta, set, reason }, user) => {
  const def = defById(defId);
  if (!def) throw new Error(t("Errors.NotFound"));
  if (!user.isGM) {
    // Los jugadores sólo pueden tocar recursos editables de sus propios personajes
    const { scope, id } = parseOwner(owner);
    const actor = scope === "actor" ? game.actors.get(id) : null;
    if (!def.playerEditable || !actor?.testUserPermission(user, "OWNER")) throw new Error(t("Errors.GMOnly"));
  }
  const [res] = await applyChanges([{ def, owner, delta, set, reason: reason || (user.isGM ? "" : t("Resource.ByPlayer", { user: user.name })) }]);
  return res ? { before: res.before, after: res.after } : null;
});

/** Cambiar un recurso desde cualquier cliente (el GM lo valida). */
export async function changeResource(defId, owner, { delta, set, reason } = {}) {
  return call("resourceChange", { defId, owner, delta, set, reason });
}

/* ---------------- Costes y ganancias ---------------- */
// Una entrada es { resourceId, amount, factionId? }. amount admite fórmulas en las ganancias («1d4+1»).

export const newEntry = () => ({ resourceId: getDefs()[0]?.id ?? "", amount: 1, factionId: "" });

function staticAmount(entry, mult = 1) {
  const n = Number(entry.amount);
  return Number.isFinite(n) ? n * mult : null;
}

/** Estado de unos costes para un contexto: [{ def, name, amount, have, ok, owner }] y si se pueden pagar. */
export function checkCosts(entries = [], ctx = {}, mult = 1) {
  const rows = [];
  for (const e of entries ?? []) {
    const def = defById(e.resourceId);
    if (!def) continue;
    const amount = staticAmount(e, mult) ?? 0;
    if (!amount) continue;
    const owner = resolveOwner(def, ctx, e);
    // Sin dueño (p. ej. el GM construye sin pagador) no se cobra
    const have = owner ? getValue(def, owner) : null;
    const min = num(def.min) ?? -Infinity; // sin mínimo se puede quedar en negativo (deudas)
    const ok = owner === null ? !!ctx.free : have - amount >= min - 1e-9;
    rows.push({ def, id: def.id, name: def.name, img: def.img, color: def.color, amount, amountText: formatValue(def, amount), have, haveText: have === null ? "—" : formatValue(def, have), ok, owner, ownerName: owner ? ownerName(owner) : "—" });
  }
  return { rows, ok: rows.every(r => r.ok) };
}

/** GM: cobra unos costes; lanza un error (y no cobra nada) si falta algo. */
export async function payCosts(entries, ctx = {}, mult = 1, reason = "") {
  const st = checkCosts(entries, ctx, mult);
  const missing = st.rows.find(r => !r.ok);
  if (missing) throw new Error(t("Resource.NotEnough", { name: missing.name, owner: missing.ownerName, have: missing.haveText, need: missing.amountText }));
  const deltas = st.rows.filter(r => r.owner).map(r => ({ def: r.def, owner: r.owner, delta: -r.amount }));
  return deltas.length ? applyChanges(deltas, { reason }) : [];
}

/** GM: concede ganancias (admite fórmulas). Devuelve líneas de texto para el chat o el resumen. */
export async function grantGains(entries, ctx = {}, mult = 1, reason = "") {
  const deltas = [];
  for (const e of entries ?? []) {
    const def = defById(e.resourceId);
    if (!def) continue;
    // ctx.actors: reparte un recurso de personaje a varios (p. ej. recompensas de misión)
    const owners = def.scope === "actor" && ctx.actors?.length
      ? ctx.actors.map(a => ownerKey("actor", a.id))
      : [resolveOwner(def, ctx, e)].filter(Boolean);
    for (const o of owners) {
      const amount = (staticAmount(e) ?? (await quickRoll(String(e.amount || 0)))) * mult;
      if (amount) deltas.push({ def, owner: o, delta: amount });
    }
  }
  if (!deltas.length) return [];
  const res = await applyChanges(deltas, { reason });
  return res.filter(r => r.delta).map(r => describeChange(r));
}

export function describeChange(r) {
  const sign = r.delta > 0 ? "+" : "−";
  return `${escapeHTML(r.def.name)} ${sign}${formatValue(r.def, Math.abs(r.delta))} (${escapeHTML(ownerName(r.owner))} → ${formatValue(r.def, r.after)})`;
}

/** Texto corto de una lista de entradas: «3 Madera, 1d4 Suministros». */
export function describeEntries(entries = [], mult = 1) {
  return (entries ?? []).map(e => {
    const def = defById(e.resourceId);
    if (!def) return null;
    const n = staticAmount(e, mult);
    return `${n !== null ? formatValue(def, n) : `${mult !== 1 ? `${mult}×` : ""}${e.amount}`} ${def.name}`;
  }).filter(Boolean).join(", ");
}

/* ---------------- Paso del tiempo ---------------- */

/** Regeneración / consumo automático: cada recurso con «cada N días» aplica su fórmula a todos sus dueños. */
export async function resourcesTick(days) {
  if (!enabled("resources") || days <= 0) return [];
  const pools = getObject("resourcePools");
  const acc = (pools.acc ??= {});
  const deltas = [];
  for (const def of getDefs()) {
    const every = Number(def.regenEvery) || 0;
    if (every <= 0 || !String(def.regenAmount ?? "").trim()) continue;
    const holder = { acc: acc[def.id] ?? 0 };
    const n = periods(holder, days, every);
    acc[def.id] = holder.acc;
    if (!n) continue;
    for (const owner of ownersOf(def)) {
      let total = 0;
      for (let i = 0; i < n; i++) total += Number(await quickRoll(String(def.regenAmount))) || 0;
      if (total) deltas.push({ def, owner, delta: total });
    }
  }
  await saveObject("resourcePools", { ...getObject("resourcePools"), acc });
  if (!deltas.length) return [];
  const res = await applyChanges(deltas, { reason: t("Resource.Regen") });
  const lines = res.filter(r => r.delta).map(r => describeChange(r));
  for (const l of lines) await logActivity("resource", l);
  return lines;
}

/* ---------------- Vistas ---------------- */

function cell(def, owner, { editable = false } = {}) {
  const v = getValue(def, owner);
  const max = num(def.max);
  return {
    defId: def.id, owner, value: v, text: formatValue(def, v), editable, color: def.color,
    pct: max ? Math.max(0, Math.min(100, Math.round(100 * v / max))) : null,
    step: 10 ** -(Math.max(0, Number(def.decimals) || 0))
  };
}

const defView = d => ({ id: d.id, name: d.name, img: d.img, color: d.color, unit: d.unit, scope: d.scope, description: d.description, max: num(d.max), regen: d.regenEvery ? `${d.regenAmount} / ${d.regenEvery} ${t("Time.Days")}` : "" });

/** Datos para el panel del GM: grupo, mundo, personajes y facciones. */
export function resourcesGMView() {
  const defs = getDefs();
  const by = s => defs.filter(d => d.scope === s);
  const party = partyActors();
  const factions = getList("factions");
  const full = getList("resourceLog");
  const log = full.map((e, index) => ({ e, index })).slice(-30).reverse().map(({ e, index }) => {
    const def = defs.find(d => d.id === e.defId);
    return def ? { ...e, index, name: def.name, color: def.color, owner: ownerName(e.owner), deltaText: `${e.delta > 0 ? "+" : "−"}${formatValue(def, Math.abs(e.delta))}`, positive: e.delta > 0, valueText: formatValue(def, e.value), when: new Date(e.t).toLocaleTimeString(game.i18n.lang) } : null;
  }).filter(Boolean);
  return {
    hasDefs: defs.length > 0,
    shared: ["party", "world"].flatMap(s => by(s).map(d => ({ ...defView(d), scopeLabel: t(`Resource.Scope.${s}`), cell: cell(d, s, { editable: true }) }))),
    actorDefs: by("actor").map(defView),
    actors: by("actor").length ? party.map(a => ({ id: a.id, name: a.name, img: a.img, cells: by("actor").map(d => cell(d, ownerKey("actor", a.id), { editable: true })) })) : [],
    factionDefs: by("faction").map(defView),
    factions: by("faction").length ? factions.map(f => ({ id: f.id, name: f.name, img: f.img, cells: by("faction").map(d => cell(d, ownerKey("faction", f.id), { editable: true })) })) : [],
    log
  };
}

/** Datos para el diario de un jugador: su personaje, el grupo, y lo visible del mundo y las facciones. */
export function resourcesPlayerView(actor) {
  const defs = getDefs().filter(d => game.user.isGM || d.visible);
  const row = (d, owner, editable) => ({ ...defView(d), cell: cell(d, owner, { editable }) });
  const canEdit = d => game.user.isGM || (d.playerEditable && actor?.isOwner);
  return {
    hasAny: defs.length > 0,
    mine: actor ? defs.filter(d => d.scope === "actor").map(d => row(d, ownerKey("actor", actor.id), canEdit(d))) : [],
    party: defs.filter(d => d.scope === "party").map(d => row(d, "party", game.user.isGM)),
    world: defs.filter(d => d.scope === "world").map(d => row(d, "world", game.user.isGM)),
    factions: defs.filter(d => d.scope === "faction").length
      ? getList("factions").filter(f => game.user.isGM || !f.hidden).map(f => ({
        name: f.name, img: f.img,
        rows: defs.filter(d => d.scope === "faction").map(d => row(d, ownerKey("faction", f.id), game.user.isGM))
      }))
      : []
  };
}

/** Opciones para selects: [{ value, label }] */
export const resourceOptions = () => ({ "": "—", ...Object.fromEntries(getDefs().map(d => [d.id, d.name])) });

/** Para el editor genérico: filas de una lista de entradas con sus opciones. */
export function entriesContext(entries = []) {
  const defs = getDefs();
  const factions = getList("factions");
  return (entries ?? []).map((e, index) => {
    const def = defs.find(d => d.id === e.resourceId);
    return {
      ...e, index,
      options: defs.map(d => ({ value: d.id, label: d.name, selected: d.id === e.resourceId })),
      isFaction: def?.scope === "faction",
      factions: factions.map(f => ({ value: f.id, label: f.name, selected: f.id === e.factionId })),
      scopeLabel: def ? t(`Resource.Scope.${def.scope}`) : ""
    };
  });
}

export const resourcesEnabled = () => enabled("resources") && getDefs().length > 0;
