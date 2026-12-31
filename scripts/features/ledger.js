/**
 * Libro del grupo (inspirado en los registros de West Marches de Karl Otto Kristoffersen):
 *  - Contratados: porteadores, portaantorchas, guías y guardias con sueldo diario y lealtad; cobran en cada viaje.
 *  - Rencillas: quién os la tiene jurada, o a quién se la tenéis, y en qué quedó.
 *  - Caídos: los personajes que no volvieron, con cómo, dónde y cuándo, y su epitafio.
 *  - Informe de expedición: si el grupo lleva cronista, cada viaje se apunta en un diario.
 */
import { t, randomId, escapeHTML, formatGameDate } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";

export const HIRELING_ROLES = ["porter", "torchbearer", "guide", "guard", "cook", "scout", "healer", "sage"];
export const HIRELING_STATUS = ["active", "resting", "gone", "dead"];
export const GRUDGE_STATUS = ["open", "revenge", "settled", "forgiven"];

/** Sueldo diario orientativo de cada oficio (en la moneda del mundo). */
const WAGE = { porter: 1, torchbearer: 1, cook: 1, guard: 2, guide: 3, scout: 3, healer: 4, sage: 5 };

export const newHireling = (role = "porter") => ({ id: randomId(), img: "icons/svg/mystery-man.svg", name: t("Ledger.NewHireling"), role, wage: WAGE[role] ?? 1, loyalty: 7, status: "active", notes: "" });
export const newGrudge = () => ({ id: randomId(), name: t("Ledger.NewGrudge"), offense: "", holder: "", status: "open", notes: "" });
export const newFallen = () => ({ id: randomId(), img: "icons/svg/skull.svg", name: t("Ledger.NewFallen"), player: "", death: "", place: "", date: "", epitaph: "" });

/** Sueldos de los contratados en activo para un viaje de tantos días (se cobran días empezados). */
export function wagesFor(days) {
  const active = getList("hirelings").filter(h => h.status === "active");
  const total = active.reduce((s, h) => s + (Number(h.wage) || 0), 0) * Math.max(0, Math.ceil(days));
  return { count: active.length, total: Math.round(total * 100) / 100 };
}

/**
 * Lealtad de un contratado: 2d6 contra su lealtad cuando el viaje se pone feo. Si sale por encima, se planta
 * (pide más paga o se va). Devuelve los que flaquean.
 */
export function loyaltyChecks(rng = Math.random) {
  return getList("hirelings").filter(h => h.status === "active").filter(h => 2 + Math.floor(rng() * 6) + Math.floor(rng() * 6) > (Number(h.loyalty) || 7)).map(h => h.name);
}

/** Apunta un caído en el registro (por ejemplo, desde West Marches al marcar a alguien como muerto). */
export async function addFallen(data = {}) {
  const list = getList("fallen");
  const f = { ...newFallen(), date: formatGameDate(), ...data };
  list.push(f);
  await saveList("fallen", list);
  return f;
}

/** Informe de expedición: una página por viaje en el diario del cronista. */
export async function chronicle(html, { title = "" } = {}) {
  if (!globalThis.JournalEntry) return null;
  const name = t("Ledger.Report");
  let j = game.journal?.find(x => x.getFlag?.("adventure-forge", "expeditionReport"));
  if (!j) j = await JournalEntry.create({ name, flags: { "adventure-forge": { expeditionReport: true } } });
  const date = formatGameDate();
  await j.createEmbeddedDocuments("JournalEntryPage", [{ name: title || date || name, type: "text", text: { content: `${date ? `<p><em>${escapeHTML(date)}</em></p>` : ""}${html}`, format: 1 } }]);
  return j;
}
