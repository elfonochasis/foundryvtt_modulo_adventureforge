/**
 * El paso del tiempo en los objetos y en la información:
 *  - Perecederos: la carne, el pescado y las comidas se estropean; se pueden salar o secar una vez.
 *  - Rumores: con los días se quedan viejos y dejan de interesar.
 *  - Embriaguez: se pasa con las horas.
 * Opciones: «professions.spoilage», «rumors.expire», «tavern.drinking».
 */
import { t, escapeHTML, setting, worldTime, secondsPerDay, partyActors, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { chat } from "../core/events.js";

const n0 = v => Number(v) || 0;
const flag = (i, k) => i?.getFlag?.(MODULE_ID, k) ?? i?.flags?.[MODULE_ID]?.[k];

/** Días que tarda en estropearse cada categoría (0 = no se estropea). */
export const SPOIL_DAYS = { meat: 2, fish: 1, meal: 2, plant: 6, essence: 10 };

/** Datos de bandera de caducidad para un objeto nuevo (lo usan la recolección, el despiece y la cocina). */
export function spoilFlags(tag, { meal = false, humid = false } = {}) {
  if (!opt("professions.spoilage")) return {};
  const base = n0(setting("spoilDays")) || 1;
  const d = meal ? SPOIL_DAYS.meal : SPOIL_DAYS[tag] ?? 0;
  if (!d) return {};
  const days = Math.max(0.5, d * base - (humid ? 1 : 0));
  return { spoilsAt: Math.round(worldTime() + days * secondsPerDay()) };
}

export function spoilState(item) {
  const at = n0(flag(item, "spoilsAt"));
  if (!at) return null;
  if (flag(item, "rotten")) return { rotten: true, days: 0 };
  return { rotten: false, days: Math.max(0, Math.round(((at - worldTime()) / secondsPerDay()) * 10) / 10), preserved: !!flag(item, "preserved") };
}

/** Estropea lo que ha caducado en el inventario del grupo. */
export async function spoilageTick({ actors = partyActors() } = {}) {
  if (!opt("professions.spoilage")) return [];
  const now = worldTime();
  const lines = [];
  for (const a of actors) {
    for (const i of a.items ?? []) {
      const at = n0(flag(i, "spoilsAt"));
      if (!at || flag(i, "rotten") || at > now) continue;
      await i.update({ name: t("Spoil.RottenName", { name: i.name }), [`flags.${MODULE_ID}.rotten`]: true });
      lines.push(t("Spoil.Rotted", { item: escapeHTML(i.name), actor: escapeHTML(a.name) }));
    }
  }
  return lines;
}

registerHandler("preserveItem", async ({ itemUuid }, user) => {
  const item = await fromUuid(itemUuid);
  if (!item?.parent || !(user.isGM || item.parent.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
  if (flag(item, "preserved") || flag(item, "rotten") || !flag(item, "spoilsAt")) throw new Error(t("Spoil.CantPreserve"));
  await item.update({ [`flags.${MODULE_ID}.spoilsAt`]: n0(flag(item, "spoilsAt")) + 5 * secondsPerDay(), [`flags.${MODULE_ID}.preserved`]: true });
  return true;
});
export const clientPreserve = item => call("preserveItem", { itemUuid: item.uuid });

/** Rumores viejos: dejan de mostrarse a los jugadores pasados N días (el GM los conserva marcados). */
export async function rumorsTick() {
  if (!enabled("rumors") || !opt("rumors.expire")) return [];
  const life = n0(setting("rumorLifetime"));
  if (life <= 0) return [];
  const list = getList("rumors");
  const now = worldTime();
  const lines = [];
  let changed = false;
  for (const r of list) {
    if (r.createdAt === undefined) { r.createdAt = now; changed = true; continue; }
    if (!r.stale && now - n0(r.createdAt) >= life * secondsPerDay()) { r.stale = true; changed = true; lines.push(t("Rumor.Stale", { text: escapeHTML(String(r.text).slice(0, 60)) })); }
  }
  if (changed) await saveList("rumors", list);
  return lines;
}

/* ---------------- Embriaguez ---------------- */

export const DRUNK_STAGES = ["sober", "tipsy", "merry", "drunk", "smashed", "out"];
/** Bebidas: [clave, fuerza]. El tamaño multiplica. Umbral por tamaño de la criatura. */
export const DRINKS = { water: 0, smallBeer: 1, ale: 2, cider: 3, wine: 4, strongWine: 6, spirits: 10, dwarvenSpirits: 16 };
export const SERVINGS = { sip: 0.5, cup: 1, mug: 2, jug: 4, pitcher: 8 };
export const SIZE_THRESHOLD = { tiny: 2, small: 4, medium: 8, large: 16, huge: 32 };

export function drunkOf(actor) {
  const d = actor?.getFlag?.(MODULE_ID, "drunk") ?? actor?.flags?.[MODULE_ID]?.drunk;
  if (!d) return { points: 0, stage: "sober", idx: 0 };
  // Se pasa 1 punto por hora
  const hours = Math.max(0, (worldTime() - n0(d.at)) / 3600);
  const points = Math.max(0, n0(d.points) - hours);
  const thr = SIZE_THRESHOLD[d.size] ?? 8;
  const idx = Math.min(DRUNK_STAGES.length - 1, Math.floor(points / thr));
  return { points: Math.round(points * 10) / 10, stage: DRUNK_STAGES[idx], idx, threshold: thr, size: d.size ?? "medium" };
}

/** Bebe: suma fuerza × tamaño. Devuelve el estado nuevo (y lo anuncia si cambia de fase). */
export async function drink(actor, { drink = "ale", serving = "mug", size = null } = {}) {
  if (!opt("tavern.drinking")) return null;
  const before = drunkOf(actor);
  const pts = before.points + (DRINKS[drink] ?? 2) * (SERVINGS[serving] ?? 1);
  await actor.setFlag(MODULE_ID, "drunk", { points: pts, at: worldTime(), size: size ?? before.size ?? "medium" });
  const after = drunkOf(actor);
  if (after.idx !== before.idx) await chat(t("Drunk.Now", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, stage: t(`Drunk.Stage.${after.stage}`), effect: t(`Drunk.Effect.${after.stage}`) }), { actor });
  return after;
}
export async function soberUp(actor) { await actor.unsetFlag?.(MODULE_ID, "drunk"); }
