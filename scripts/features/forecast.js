/**
 * Previsión del director (v2.18): qué va a pasar en los próximos días, antes de que pase.
 *  - Simulación en seco: ejecuta la misma simulación de días sobre una copia de los datos, sin guardar nada,
 *    sin mensajes, sin tocar actores ni documentos, y devuelve el informe por categorías.
 *  - Azar fijado: la simulación real usa la misma semilla que la previsión, así que si se resuelven esos días
 *    de una vez y nada ha cambiado entretanto, ocurre exactamente lo previsto. «Otro destino» cambia la semilla.
 *  - Agenda: plazos de misiones, fiestas del calendario, cartas en camino y temporizadores dentro del plazo.
 */
import { MODULE_ID, SIM, setting, setSetting, worldTime, secondsPerDay, t, deepClone } from "../core/utils.js";
import { getList } from "../core/store.js";
import { enabled } from "../core/features.js";

/** Generador pseudoaleatorio con semilla (mulberry32). */
export function seededRandom(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export const newSeed = () => Math.floor(Math.random() * 2 ** 31) + 1;

/** Ejecuta fn con el azar (Math.random y los dados) fijado por la semilla. */
export async function withSeed(seed, fn) {
  const rnd = seededRandom(seed);
  const oldMath = Math.random;
  const dice = globalThis.CONFIG?.Dice;
  const oldUniform = dice?.randomUniform;
  Math.random = rnd;
  if (dice) dice.randomUniform = rnd;
  try { return await fn(); }
  finally { Math.random = oldMath; if (dice) dice.randomUniform = oldUniform; }
}

/** Semilla de la próxima simulación (la crea si no hay). */
export async function currentSeed() {
  let s = Number(setting("simSeed")) || 0;
  if (!s) { s = newSeed(); if (game.user?.isGM) await setSetting("simSeed", s); }
  return s;
}
export async function rerollSeed() { const s = newSeed(); await setSetting("simSeed", s); return s; }

/**
 * Ejecuta fn en seco: los ajustes del módulo se leen y escriben en una copia; los documentos, el chat,
 * los avisos, los sonidos, el reloj y el socket no se tocan. Devuelve { result, overlay }.
 */
export async function dryRun(fn) {
  const overlay = new Map();
  const S = game.settings;
  const origGet = S.get.bind(S), origSet = S.set.bind(S);
  const restore = [];
  const patch = (obj, key, value) => {
    if (!obj) return;
    const old = obj[key];
    restore.push(() => { obj[key] = old; });
    obj[key] = value;
  };
  const noop = async () => null;
  // Siempre copias: así nada modifica en el sitio los datos reales (p. ej. una lista leída y ampliada)
  patch(S, "get", (ns, key) => ns === MODULE_ID ? deepClone(overlay.has(key) ? overlay.get(key) : origGet(ns, key)) : origGet(ns, key));
  patch(S, "set", async (ns, key, value) => { if (ns === MODULE_ID) { overlay.set(key, deepClone(value)); return value; } return origSet(ns, key, value); });
  const Doc = globalThis.foundry?.abstract?.Document;
  if (Doc) {
    for (const k of ["update", "delete", "setFlag", "unsetFlag", "createEmbeddedDocuments", "updateEmbeddedDocuments", "deleteEmbeddedDocuments"]) patch(Doc.prototype, k, async function () { return this; });
    for (const k of ["create", "createDocuments", "updateDocuments", "deleteDocuments"]) patch(Doc, k, async () => []);
  }
  if (globalThis.ChatMessage) { patch(globalThis.ChatMessage, "create", noop); if (ChatMessage.implementation) patch(ChatMessage.implementation, "create", noop); }
  if (game.time) patch(game.time, "advance", noop);
  if (game.socket) patch(game.socket, "emit", () => {});
  if (globalThis.ui?.notifications) for (const k of ["info", "warn", "error", "notify"]) if (ui.notifications[k]) patch(ui.notifications, k, () => {});
  const AH = globalThis.foundry?.audio?.AudioHelper;
  if (AH?.play) patch(AH, "play", noop);
  if (globalThis.Hooks) { patch(Hooks, "callAll", () => true); patch(Hooks, "call", () => true); }
  SIM.dry = true;
  try {
    const result = await fn();
    // Deja terminar lo que quedó pendiente (registros sin await) antes de restaurar
    await new Promise(r => setTimeout(r, 40));
    return { result, overlay };
  }
  finally { SIM.dry = false; for (const r of restore.reverse()) r(); }
}

/** Agenda de los próximos días: lo que ya se sabe que va a ocurrir. */
export async function agenda(days) {
  const now = worldTime(), spd = secondsPerDay(), end = now + days * spd;
  const out = [];
  const inDays = time => Math.max(0, Math.ceil((time - now) / spd));
  if (enabled("quests")) {
    try {
      const { getQuests } = await import("./quests.js");
      for (const q of getQuests().filter(x => x.status === "active" && x.deadline && x.deadline <= end)) out.push({ icon: "fa-hourglass-end", kind: "quest", days: inDays(q.deadline), text: t("Forecast.Deadline", { title: q.title }) });
    } catch { /* sin misiones */ }
  }
  try {
    for (const m of getList("mail").filter(x => x.status === "transit" && Number(x.deliverAt) <= end)) out.push({ icon: "fa-envelope", kind: "mail", days: inDays(m.deliverAt), text: t("Forecast.Mail", { subject: m.subject || "—" }) });
  } catch { /* sin correo */ }
  if (enabled("calendar")) {
    try {
      const C = await import("./calendar.js");
      const cal = C.activeCalendar();
      if (cal && C.valid(cal)) {
        const seen = new Set();
        for (let d = 1; d <= days; d++) {
          const dt = C.decompose(cal, now + d * spd);
          const evs = C.eventsInMonth(cal, dt.year, dt.month, { forPlayers: false })[dt.day] ?? [];
          for (const e of evs) { const k = `${e.id}-${dt.year}`; if (seen.has(k)) continue; seen.add(k); out.push({ icon: e.festival ? "fa-masks-theater" : "fa-calendar-day", kind: "calendar", days: d, text: e.name }); }
        }
      }
    } catch { /* sin calendario */ }
  }
  try {
    const st = setting("exploreClock") ?? {};
    for (const tm of st.timers ?? []) out.push({ icon: "fa-stopwatch", kind: "timer", days: null, text: t("Forecast.Timer", { label: tm.label, left: tm.left }) });
  } catch { /* sin temporizadores */ }
  return out.sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
}

/**
 * Previsión de N días: la simulación en seco con la semilla actual, más la agenda.
 * Devuelve { days, seed, sections, lines, agenda, changes }.
 */
export async function forecast(days = 7) {
  if (!game.user?.isGM) throw new Error(t("Errors.GMOnly"));
  days = Math.max(1, Math.min(365, Math.floor(Number(days) || 7)));
  const seed = await currentSeed();
  const { runSimulation } = await import("./time.js");
  const before = { holdings: getList("holdings").length, armies: getList("armies").length, threats: getList("threats").length };
  const { result, overlay } = await dryRun(() => runSimulation(days, { seed }));
  const pick = k => overlay.has(k) ? overlay.get(k) : null;
  const changes = [];
  const th = pick("threats"); if (th && th.length !== before.threats) changes.push(t("Forecast.Threats", { n: th.length - before.threats }));
  return { days, seed, sections: result?.sections ?? [], lines: [...(result ?? [])], agenda: await agenda(days), changes };
}
