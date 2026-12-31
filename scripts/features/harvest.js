/**
 * Despiece de criaturas.
 *  - Cada tabla de despiece se asocia a un tipo de criatura (o a nombres concretos) y lista componentes
 *    con su CD, valor, cantidad y conservación (blando, sangre, órgano, duro, esencia).
 *  - Tasar (opcional): prueba contra 8 + nivel de la criatura; revela las CD y baja 2 todas las de ese despiece.
 *  - Despiezar: una sola tirada; se obtienen todos los componentes con CD ≤ resultado. Muerte violenta +5, limpia −5.
 *  - Descomposición: con las horas desde la muerte se pierden primero la esencia, la sangre y lo blando, luego los órganos.
 *  - Cada criatura sólo se despieza una vez (bandera del actor del token).
 * El tipo, el nivel y el tamaño se leen del sistema por rutas habituales o de un ajuste propio.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPre, callPost } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { enabled, opt } from "../core/features.js";
import { getOwnedActor, giveItem } from "./forge.js";
import { materialItemData, scaleDC, ICON, addProfXP, getProfessions } from "./professions.js";
import { harvestPack, CREATURE_KEYWORDS, DECAY_HOURS, KEEP_TAG } from "../data/crafts.js";

const n0 = v => Number(v) || 0;
const lang = () => (String(game.i18n?.lang ?? "es").startsWith("es") ? "es" : "en");

export function newHarvestTable(data = {}) {
  return { id: randomId(), name: t("Harvest.NewName"), img: ICON("crafts/harvest"), creatureType: "", names: "", check: "", scaleByLevel: true, entries: [], notes: "", ...data };
}

/* ---------------- Lectura del sistema ---------------- */

const get = (o, p) => foundry.utils.getProperty(o, p);

/** Texto con el tipo de criatura según el sistema (dnd5e, pf2e, genérico) o la ruta configurada. */
export function creatureTypeText(actor) {
  const custom = setting("creatureTypePath");
  const vals = [];
  for (const p of [custom, "system.details.type.value", "system.details.type.custom", "system.details.type", "system.traits.value", "system.type", "system.tipo", "system.details.creatureType"].filter(Boolean)) {
    const v = get(actor, p);
    if (Array.isArray(v)) vals.push(...v); else if (v && typeof v !== "object") vals.push(v);
  }
  return vals.map(String).join(" ").toLowerCase();
}
/** Clave de tipo (beast, dragon…) a partir del texto del sistema; "" si no se reconoce. */
export function creatureTypeKey(actor) {
  const txt = creatureTypeText(actor);
  for (const [k, words] of Object.entries(CREATURE_KEYWORDS)) if (words.some(w => txt.includes(w))) return k;
  return "";
}
export function creatureSize(actor) {
  const s = String(get(actor, "system.traits.size.value") ?? get(actor, "system.traits.size") ?? get(actor, "system.size") ?? "").toLowerCase();
  if (s.startsWith("huge") || s.startsWith("enorme")) return "huge";
  if (["grg", "gargantuan", "colossal", "gargantuesco"].some(x => s.startsWith(x))) return "gargantuan";
  return s;
}

/** Tabla que corresponde a una criatura: primero por nombre, luego por tipo. */
export function tableFor(actor) {
  const tables = getList("harvestTables");
  const name = String(actor?.name ?? "").toLowerCase();
  const byName = tables.find(x => String(x.names ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean).some(n => name.includes(n)));
  if (byName) return byName;
  const key = creatureTypeKey(actor);
  return tables.find(x => x.creatureType === key && !String(x.names ?? "").trim()) ?? tables.find(x => x.creatureType === key) ?? null;
}

/* ---------------- Estado del cadáver ---------------- */

export const harvested = actor => !!actor?.getFlag(MODULE_ID, "harvested");
const deathTime = actor => actor?.getFlag(MODULE_ID, "deathAt") ?? null;

/** Marca la hora de la muerte (para la descomposición) si aún no la tiene. */
export async function markDeath(actor) {
  if (actor && deathTime(actor) === null && game.user === game.users.activeGM) await actor.setFlag(MODULE_ID, "deathAt", game.time.worldTime);
}

/**
 * Componentes de una criatura con la CD final.
 * opts: death ("normal" | "violent" | "clean"), appraised (bool), hours (horas desde la muerte).
 */
export function harvestPlan(actor, { death = "normal", appraised = false, hours = null } = {}) {
  const table = tableFor(actor);
  if (!table) return { table: null, entries: [], level: 0 };
  const level = Math.max(0, adapter().level(actor) || 0);
  const since = hours ?? (deathTime(actor) !== null ? (game.time.worldTime - deathTime(actor)) / 3600 : 0);
  const mod = (death === "violent" ? 5 : death === "clean" ? -5 : 0) - (appraised && opt("harvest.appraise") ? 2 : 0);
  const sizeMult = { huge: 5, gargantuan: 10 }[creatureSize(actor)] ?? 1;
  const entries = (table.entries ?? []).map(e => {
    const lost = opt("harvest.decay") && since >= (DECAY_HOURS[e.keep] ?? Infinity);
    const dc = Math.max(1, scaleDC(e.dc) + mod);
    const value = Math.round(n0(e.value) * (table.scaleByLevel && opt("harvest.scaleByLevel") ? 1 + level / 2 : 1) * 100) / 100;
    return { ...e, dc, value, lost, minutes: Math.max(1, Math.round(n0(e.dc) / 5)) * sizeMult };
  });
  return { table, entries, level, appraiseDC: scaleDC(8 + level), since: Math.round(since) };
}

registerHandler("harvest", async ({ tokenActorUuid, actorUuid, total, success, death, appraised, skip = [] }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const corpse = await fromUuid(tokenActorUuid);
  if (!corpse) throw new Error(t("Errors.NotFound"));
  if (harvested(corpse)) throw new Error(t("Harvest.Already"));
  const plan = harvestPlan(corpse, { death, appraised });
  if (!plan.table) throw new Error(t("Harvest.NoTable"));
  const ctx = { actor, corpse, plan, total, success };
  if (!callPre("harvest", ctx)) throw new Error(t("Errors.Cancelled"));
  const got = [];
  let minutes = 0;
  for (const e of plan.entries) {
    if (e.lost || skip.includes(e.name)) continue;
    const ok = ctx.total === null || ctx.total === undefined ? ctx.success !== false && e === plan.entries[0] : n0(ctx.total) >= e.dc;
    if (!ok) continue;
    const qty = Math.max(1, (await new Roll(String(e.qty || "1")).evaluate()).total);
    const name = `${e.name} (${corpse.name})`;
    await giveItem(actor, materialItemData(name, { img: ICON("crafts/component"), value: e.value, description: e.notes ?? "", flags: { component: e.keep, use: e.use ?? "", creature: plan.table.creatureType, tag: e.tag || KEEP_TAG[e.keep] || "" } }), qty);
    got.push(`${qty} × ${escapeHTML(name)}`);
    minutes += e.minutes;
  }
  await corpse.setFlag(MODULE_ID, "harvested", true);
  // Veneno: fallar por 5 o más con una criatura venenosa expone al que despieza
  const venom = plan.entries.find(e => e.keep === "venom" && !e.lost);
  const exposed = opt("harvest.venom") && !!venom && ctx.total !== null && ctx.total !== undefined && n0(ctx.total) <= venom.dc - 5;
  const prof = getProfessions().find(p => p.key === "hunting" || p.key === "leatherworking");
  if (prof && got.length) await addProfXP(actor, prof.id, Math.max(1, Math.round(plan.level / 2)));
  await chat(t(got.length ? "Harvest.Success" : "Harvest.Failure", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, creature: escapeHTML(corpse.name), minutes })
    + (got.length ? `<ul>${got.map(l => `<li>${l}</li>`).join("")}</ul>` : "")
    + (exposed ? `<p class="af-warn"><i class="fa-solid fa-skull-crossbones"></i> ${t("Harvest.Exposed", { actor: escapeHTML(actor.name), venom: escapeHTML(venom.name) })}</p>` : ""), { actor });
  await logActivity("harvest", `${escapeHTML(actor.name)} → ${escapeHTML(corpse.name)}: ${got.length}`);
  callPost("harvest", { ...ctx, got });
  return { got, minutes, exposed };
});

/** Tasación (sólo informa al que tira). Devuelve true si acierta. */
export async function clientAppraise(corpse, actor, table) {
  const plan = harvestPlan(corpse);
  const r = await adapter().rollCheck(actor, table?.check, { dc: plan.appraiseDC, flavor: t("Harvest.AppraiseFlavor", { creature: corpse.name }), purpose: "search" });
  return !!r?.success;
}
export async function clientHarvest(corpse, actor, { death = "normal", appraised = false, skip = [] } = {}) {
  const plan = harvestPlan(corpse, { death, appraised });
  if (!plan.table) return ui.notifications.warn(t("Harvest.NoTable"));
  const minDC = Math.min(...plan.entries.filter(e => !e.lost).map(e => e.dc));
  const r = await adapter().rollCheck(actor, plan.table.check, { dc: Number.isFinite(minDC) ? minDC : null, flavor: t("Harvest.Flavor", { creature: corpse.name }), purpose: "craft" });
  if (!r) return null;
  return call("harvest", { tokenActorUuid: corpse.uuid, actorUuid: actor.uuid, total: r.total, success: r.success, death, appraised, skip });
}

export async function addHarvestPack() {
  const list = getList("harvestTables");
  for (const h of harvestPack(lang())) if (!list.some(x => x.name === h.name || (h.key ? x.key === h.key : x.creatureType === h.creatureType && !String(x.names ?? "").trim()))) list.push(newHarvestTable({ ...h, entries: h.entries.map(e => ({ ...e, id: randomId(), notes: "" })) }));
  await saveList("harvestTables", list);
  return list.length;
}

// Apunta la hora de la muerte en cuanto una criatura cae, para que la descomposición cuente desde ahí.
if (globalThis.Hooks) {
  Hooks.on("updateCombatant", (combatant, change) => { if (change?.defeated && enabled("harvest")) markDeath(combatant.actor); });
  Hooks.on("updateActor", actor => {
    if (game.user !== game.users?.activeGM || !enabled("harvest") || actor.hasPlayerOwner || deathTime(actor) !== null) return;
    try { if (adapter().isDefeated(actor)) markDeath(actor); } catch { /* sistema sin PG legibles */ }
  });
}
