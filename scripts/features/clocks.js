/**
 * Relojes de facción interconectados.
 * Cada reloj avanza a mano, cada N días (cantidad fija o tirada) o empujado por otros relojes.
 * Al avanzar o completarse puede mover otros relojes (avanzar, retroceder, reiniciar)
 * y lanzar acciones: mensaje, misión, reputación o macro.
 */
import { t, randomId, escapeHTML, partyActors } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { chat, logActivity, notify, callPost } from "../core/events.js";
import { enabled } from "../core/features.js";
import { periods, quickRoll } from "./sim-utils.js";

export function newClock() {
  return {
    id: randomId(), name: t("Clock.NewName"), factionId: "", segments: 6, filled: 0, color: "#b23a32",
    description: "", visible: false, completed: false, repeat: false,
    everyDays: 0, mode: "fixed", amount: 1, formula: "1d6", threshold: 4, acc: 0,
    onComplete: { chat: true, message: "", questId: "", questStatus: "available", factionId: "", rep: 0, macroUuid: "" },
    links: []
  };
}

export const newLink = () => ({ id: randomId(), clockId: "", when: "complete", effect: "advance", amount: 1 });

/**
 * Avanza (delta > 0) o retrocede (delta < 0) un reloj y propaga los enlaces.
 * Trabaja sobre la lista en memoria; devuelve los efectos a ejecutar tras guardar.
 */
function step(list, id, delta, out, depth = 0) {
  const c = list.find(x => x.id === id);
  if (!c || depth > 8 || !delta) return;
  const before = c.filled;
  c.filled = Math.max(0, Math.min(c.segments, c.filled + delta));
  const moved = c.filled - before;
  if (!moved && !(delta < 0 && c.completed)) return;
  if (moved) out.lines.push(t(moved > 0 ? "Clock.LogAdvance" : "Clock.LogReduce", { name: escapeHTML(c.name), filled: c.filled, segments: c.segments }));
  if (moved > 0) for (const l of c.links.filter(x => x.when === "advance")) applyLink(list, l, out, depth);
  if (c.filled < c.segments) c.completed = false;
  if (c.filled >= c.segments && !c.completed) {
    c.completed = true;
    out.lines.push(t("Clock.LogComplete", { name: escapeHTML(c.name) }));
    out.completed.push({ ...c, onComplete: { ...c.onComplete } });
    for (const l of c.links.filter(x => x.when === "complete")) applyLink(list, l, out, depth);
    if (c.repeat) { c.filled = 0; c.completed = false; }
  }
}

function applyLink(list, link, out, depth) {
  const target = list.find(x => x.id === link.clockId);
  if (!target) return;
  const n = Number(link.amount) || 1;
  if (link.effect === "advance") step(list, target.id, n, out, depth + 1);
  else if (link.effect === "reduce") step(list, target.id, -n, out, depth + 1);
  else if (link.effect === "reset") {
    target.filled = 0;
    target.completed = false;
    out.lines.push(t("Clock.LogReset", { name: escapeHTML(target.name) }));
  }
}

/** Acciones al completar un reloj (se ejecutan después de guardar). */
async function runEffects(out) {
  for (const c of out.completed) {
    const oc = c.onComplete ?? {};
    if (oc.chat) {
      await chat(`<div class="af-clock-done"><h3><i class="fa-solid fa-hourglass-end"></i> ${escapeHTML(c.name)}</h3>${oc.message ? `<p>${escapeHTML(oc.message)}</p>` : ""}</div>`, { whisperGM: !c.visible });
    }
    if (oc.questId && enabled("quests")) {
      const { patchQuest } = await import("./quests.js");
      await patchQuest(oc.questId, q => { q.status = oc.questStatus || "available"; });
    }
    if (oc.factionId && oc.rep && enabled("factions")) {
      const { changeRep } = await import("./social.js");
      for (const a of partyActors()) await changeRep(oc.factionId, a.id, Number(oc.rep));
    }
    if (oc.macroUuid) {
      const macro = await fromUuid(oc.macroUuid);
      try { await macro?.execute({ clock: c }); } catch (err) { console.warn("Adventure Forge | macro del reloj", err); }
    }
    if (c.visible) notify(t("Clock.Completed", { name: c.name }), { sound: "sounds/notify.wav" });
    callPost("clockCompleted", { clock: c });
  }
}

/** Avanza un reloj a mano (GM) y propaga. */
export async function advanceClock(id, delta = 1) {
  const list = getList("clocks");
  const out = { lines: [], completed: [] };
  step(list, id, delta, out);
  await saveList("clocks", list);
  for (const l of out.lines) await logActivity("clock", l);
  await runEffects(out);
  return out.lines;
}

/** Fija los segmentos llenos (clic en el reloj). */
export async function setClock(id, filled) {
  const c = getList("clocks").find(x => x.id === id);
  if (!c) return;
  return advanceClock(id, Math.max(0, Math.min(c.segments, filled)) - c.filled);
}

/** Avance automático por días. */
export async function clocksTick(days) {
  if (!enabled("clocks") || days <= 0) return [];
  const list = getList("clocks");
  const out = { lines: [], completed: [] };
  for (const c of list) {
    const n = periods(c, days, c.everyDays);
    for (let i = 0; i < n; i++) {
      let amount = Number(c.amount) || 1;
      if (c.mode === "roll") {
        const total = await quickRoll(c.formula || "1d6");
        amount = c.threshold ? (total >= Number(c.threshold) ? amount : 0) : total;
      }
      if (amount) step(list, c.id, amount, out);
    }
  }
  await saveList("clocks", list);
  for (const l of out.lines) await logActivity("clock", l);
  await runEffects(out);
  return out.lines;
}

/* ---------------- Dibujo ---------------- */

/** SVG del reloj; cada segmento lleva data-segment (1..n) para poder pulsarlo. */
export function clockSVG(c, size = 96) {
  const n = Math.max(1, Number(c.segments) || 1);
  const r = size / 2 - 3, cx = size / 2, cy = size / 2;
  const color = c.color || "#b23a32";
  let paths = "";
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const d = n === 1 ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z` : `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
    paths += `<path d="${d}" data-segment="${i + 1}" class="${i < c.filled ? "filled" : ""}" style="${i < c.filled ? `fill:${color}` : ""}"/>`;
  }
  return `<svg class="af-clock-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${escapeHTML(c.name)} ${c.filled}/${n}">${paths}<circle cx="${cx}" cy="${cy}" r="${r}" class="af-clock-rim"/></svg>`;
}

export function clocksView({ forPlayers = false } = {}) {
  const list = getList("clocks").filter(c => !forPlayers || c.visible);
  const factions = getList("factions");
  return list.map(c => ({
    ...c,
    svg: clockSVG(c),
    factionName: factions.find(f => f.id === c.factionId)?.name ?? "",
    pct: Math.round((100 * c.filled) / Math.max(1, c.segments))
  }));
}
