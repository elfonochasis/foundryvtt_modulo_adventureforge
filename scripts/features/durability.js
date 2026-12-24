/**
 * Desgaste del equipo (opcional).
 *  - Cada objeto con seguimiento tiene puntos de durabilidad (PD). Por defecto el máximo es 3 más su calidad,
 *    su material y 2 por bonificador mágico (si el sistema lo indica).
 *  - «Desgaste» resta 1 PD (o lo indicado) a los objetos equipados del grupo; se usa tras un combate o un descanso.
 *  - Al llegar a 0 el objeto sube un grado de daño (dañado, muy dañado, destrozado) y recupera los PD.
 *    El módulo no toca las estadísticas del sistema: el grado se muestra en el nombre y en el panel.
 *  - Reparar cuesta un % del precio por grado y deja el objeto como nuevo.
 */
import { t, escapeHTML, setting, MODULE_ID, partyActors } from "../core/utils.js";
import { opt } from "../core/features.js";
import { chat } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { QUALITIES } from "../data/crafts.js";

const n0 = v => Number(v) || 0;
export const DAMAGE_STEPS = ["ok", "damaged", "battered", "ruined"];

/** Tipos de objeto con seguimiento (ajuste, separados por comas). */
const trackedTypes = () => String(setting("durabilityTypes") || "weapon,armor,equipment,shield").split(",").map(s => s.trim()).filter(Boolean);
export function isTracked(item) {
  if (item.getFlag(MODULE_ID, "durability")?.off) return false;
  return !!item.getFlag(MODULE_ID, "durability") || trackedTypes().includes(item.type);
}
/** ¿Está equipado? Rutas habituales; si el sistema no lo indica, cuenta como equipado. */
export function isEquipped(item) {
  const v = foundry.utils.getProperty(item, "system.equipped") ?? foundry.utils.getProperty(item, "system.equipped.value") ?? foundry.utils.getProperty(item, "system.equipado");
  if (typeof v === "object" && v) return v.carryType ? v.carryType === "worn" || v.carryType === "held" : true;
  return v === undefined ? true : !!v;
}

export function maxDurability(item) {
  const crafted = item.getFlag(MODULE_ID, "crafted");
  const q = QUALITIES.find(x => x.key === crafted?.quality);
  const magic = n0(foundry.utils.getProperty(item, "system.magicalBonus") ?? foundry.utils.getProperty(item, "system.bonus"));
  const custom = item.getFlag(MODULE_ID, "durability")?.max;
  return Math.max(1, custom ?? (n0(setting("durabilityBase")) || 3) + (q?.durability ?? 0) + magic * 2 + (crafted?.materialId ? 1 : 0));
}
export function durabilityOf(item) {
  const d = item.getFlag(MODULE_ID, "durability") ?? {};
  const max = maxDurability(item);
  const step = Math.max(0, Math.min(3, n0(d.step)));
  return { max, value: d.value === undefined ? max : Math.max(0, Math.min(max, n0(d.value))), step, stepKey: DAMAGE_STEPS[step] };
}

/** Resta PD a una lista de objetos; devuelve las líneas de los que cambian de grado. */
export async function wearItems(items, amount = 1) {
  const changed = [];
  for (const item of items) {
    const d = durabilityOf(item);
    if (d.step >= 3) continue;
    let value = d.value - amount, step = d.step;
    while (value <= 0 && step < 3) { step++; value += d.max; }
    await item.setFlag(MODULE_ID, "durability", { ...(item.getFlag(MODULE_ID, "durability") ?? {}), value: Math.max(0, value), step });
    if (step !== d.step) {
      await renameForStep(item, step);
      changed.push(`${escapeHTML(item.parent?.name ?? "")}: ${escapeHTML(item.name)} → ${escapeHTML(t(`Durability.Step.${DAMAGE_STEPS[step]}`))}`);
    }
  }
  return changed;
}
/** Añade o quita el sufijo de daño del nombre: «Espada larga [dañada]». */
async function renameForStep(item, step) {
  if (!opt("durability.renameItems")) return;
  const base = item.name.replace(/\s*\[[^\]]*\]$/, "");
  const name = step ? `${base} [${t(`Durability.Suffix.${DAMAGE_STEPS[step]}`)}]` : base;
  if (name !== item.name) await item.update({ name });
}

/** Desgaste de todo el equipo equipado del grupo (o de los actores indicados). */
export async function wearParty(amount = 1, actors = partyActors()) {
  const items = actors.flatMap(a => a.items.filter(i => isTracked(i) && isEquipped(i)));
  const lines = await wearItems(items, amount);
  await chat(`<strong>${t("Durability.WearDone", { n: items.length, amount })}</strong>${lines.length ? `<ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>` : ""}`);
  return { items: items.length, lines };
}

/** Coste de reparar: % del precio por grado de daño (mínimo 1 si hay grado). */
export function repairCost(item) {
  const d = durabilityOf(item);
  if (!d.step && d.value >= d.max) return 0;
  const pct = n0(setting("repairPct")) || 10;
  return Math.max(d.step ? 1 : 0, Math.round(adapter().getPrice(item) * pct / 100 * Math.max(1, d.step) * 100) / 100);
}
/** Repara: si payer, cobra el coste con el adaptador; deja el objeto como nuevo. */
export async function repairItem(item, { payer = null } = {}) {
  const cost = repairCost(item);
  if (payer && cost) {
    const funds = adapter().getFunds(payer);
    if (funds < cost) throw new Error(t("Errors.NotEnoughFunds"));
    await adapter().adjustFunds(payer, -cost);
  }
  // Desgaste por reparación (opción): cada arreglo puede dejar el objeto un poco peor para siempre
  const prev = item.getFlag(MODULE_ID, "durability") ?? {};
  let max = maxDurability(item);
  let repairs = n0(prev.repairs) + 1;
  if (opt("durability.repairWear") && max > 1 && Math.random() * 100 < (n0(setting("repairWearChance")) || 0)) max -= 1;
  await item.setFlag(MODULE_ID, "durability", { ...prev, ...(max < maxDurability(item) ? { max } : {}), value: max, step: 0, repairs });
  await renameForStep(item, 0);
  return cost;
}

export function durabilityView(actors = partyActors()) {
  return actors.map(a => ({
    id: a.id, name: a.name, img: a.img,
    items: a.items.filter(i => isTracked(i)).map(i => {
      const d = durabilityOf(i);
      return { id: i.id, uuid: i.uuid, name: i.name, img: i.img, equipped: isEquipped(i), ...d, pct: Math.round(100 * d.value / d.max), stepLabel: t(`Durability.Step.${d.stepKey}`), cost: repairCost(i), costText: adapter().formatMoney(repairCost(i)), pips: Array.from({ length: Math.min(d.max, 12) }, (_, k) => ({ on: k < d.value })) };
    })
  })).filter(a => a.items.length);
}
