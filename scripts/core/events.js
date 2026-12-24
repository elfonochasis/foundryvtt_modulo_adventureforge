/* Hooks públicos, avisos y registro de actividad */
import { MODULE_ID, setting, setSetting, escapeHTML, getSpeaker, playSound, worldTime } from "./utils.js";
import { registerBroadcast, broadcast } from "./socket.js";
import { activityBanner } from "./banner.js";

/**
 * Hook previo que se puede cancelar: si algún oyente devuelve false, la acción no se realiza.
 * El contexto se puede modificar (p. ej. ctx.total).
 */
export function callPre(name, ctx) {
  return Hooks.call(`${MODULE_ID}.pre${name[0].toUpperCase()}${name.slice(1)}`, ctx) !== false;
}

export function callPost(name, ctx) {
  Hooks.callAll(`${MODULE_ID}.${name}`, ctx);
}

/* ---------------- Mensajes de chat según el modo configurado ---------------- */

/**
 * Publica un registro de transacción según el ajuste chatLog:
 * public (chat), whisperGM (susurro), notify (aviso al GM), off.
 */
export async function logChat(content, { actor = null, force = false } = {}) {
  let mode = setting("chatLog");
  if (mode === true) mode = "public";
  if (mode === false) mode = "off";
  if (force) mode = "public";
  if (mode === "off") return null;
  if (mode === "notify") {
    const text = content.replace(/<[^>]+>/g, "");
    broadcast("toast", { text }, { userIds: game.users.filter(u => u.isGM).map(u => u.id), includeSelf: true });
    return null;
  }
  const data = { content: `<div class="adventure-forge af-chat">${content}</div>`, speaker: getSpeaker(actor) };
  if (mode === "whisperGM") data.whisper = game.users.filter(u => u.isGM).map(u => u.id);
  return ChatMessage.implementation.create(data);
}

export async function chat(content, { actor = null, whisperGM = false, flags = {} } = {}) {
  const data = { content: `<div class="adventure-forge af-chat">${content}</div>`, speaker: getSpeaker(actor), flags };
  if (whisperGM) data.whisper = game.users.filter(u => u.isGM).map(u => u.id);
  return ChatMessage.implementation.create(data);
}

/* ---------------- Avisos en pantalla con sonido ---------------- */

registerBroadcast("toast", ({ text, sound, type }) => {
  ui.notifications[type ?? "info"](text);
  if (sound && setting("sounds")) playSound(sound);
});

export function notify(text, { userIds = null, sound = null, type = "info" } = {}) {
  broadcast("toast", { text, sound, type }, { userIds, includeSelf: true });
}

/* ---------------- Registro de actividad (resumen de sesión) ---------------- */

export async function logActivity(type, text) {
  if (!game.user.isGM) return;
  const list = setting("activity") ?? [];
  list.push({ t: Date.now(), wt: worldTime(), type, text: String(text).slice(0, 500) });
  while (list.length > 400) list.shift();
  await setSetting("activity", list);
  try { activityBanner(type, text); } catch { /* sin avisos */ }
}

export function activitySince(ts) {
  return (setting("activity") ?? []).filter(e => e.t >= ts);
}

export function recapHTML(entries) {
  const groups = {};
  for (const e of entries) (groups[e.type] ??= []).push(e);
  return Object.entries(groups).map(([type, list]) =>
    `<h3>${escapeHTML(game.i18n.localize(`AF.Activity.${type}`))}</h3><ul>${list.map(e => `<li>${e.text}</li>`).join("")}</ul>`).join("");
}
