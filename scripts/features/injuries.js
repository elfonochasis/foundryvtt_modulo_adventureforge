/**
 * Lesiones duraderas: heridas que un personaje arrastra varios días (un héroe derrotado en batalla,
 * una caída, un golpe crítico). Cada lesión tiene un efecto descrito con palabras y los días que tarda en curar;
 * la simulación por días las va curando. Se guardan en el propio actor, así que valen para cualquier sistema.
 */
import { t, escapeHTML, randomId, MODULE_ID } from "../core/utils.js";
import { chat, logActivity } from "../core/events.js";
import { enabled, opt } from "../core/features.js";

const n0 = v => Number(v) || 0;
let healingPerk = () => false;
/** La enfermería (estancia) cura el doble de rápido; la registra main.js para evitar dependencias circulares. */
export function setHealingProvider(fn) { healingPerk = fn; }
export const injuriesOf = actor => actor?.getFlag?.(MODULE_ID, "injuries") ?? [];

export async function addInjury(actor, { name, effect = "", days = 7, source = "" } = {}) {
  if (!actor?.setFlag) return null;
  const inj = { id: randomId(), name: String(name || t("Injury.Unknown")), effect, days: Math.max(1, Math.round(n0(days))), left: Math.max(1, Math.round(n0(days))), source, at: game.time.worldTime };
  await actor.setFlag(MODULE_ID, "injuries", [...injuriesOf(actor), inj]);
  Hooks.callAll(`${MODULE_ID}.injury`, { actor, injury: inj });
  return inj;
}

export async function healInjury(actor, id) {
  if (!actor) return;
  await actor.setFlag(MODULE_ID, "injuries", injuriesOf(actor).filter(i => i.id !== id));
}

/** Simulación por días: las lesiones bajan sus días restantes y se curan al llegar a cero. */
export async function injuriesTick(days) {
  if (!enabled("armies") || !opt("armies.injuries") || days <= 0) return [];
  const lines = [];
  for (const actor of game.actors ?? []) {
    const list = injuriesOf(actor);
    if (!list.length) continue;
    const next = [];
    const heal = actor.hasPlayerOwner && healingPerk() ? 2 : 1;
    for (const i of list) {
      const left = n0(i.left) - days * heal;
      if (left > 0) next.push({ ...i, left });
      else lines.push(t("Injury.Healed", { actor: escapeHTML(actor.name), injury: escapeHTML(i.name) }));
    }
    await actor.setFlag(MODULE_ID, "injuries", next);
  }
  for (const l of lines) await logActivity("injury", l);
  return lines;
}

export const injuryView = actor => injuriesOf(actor).map(i => ({ ...i, pct: Math.round(100 * (1 - n0(i.left) / Math.max(1, n0(i.days)))) }));

export async function announceInjury(actor, inj) {
  await chat(t("Injury.Chat", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, injury: escapeHTML(inj.name), effect: escapeHTML(inj.effect), days: inj.days }), { actor });
}
