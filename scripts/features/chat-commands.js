/* Comandos de chat /af:
 *   /af                         → buscador rápido
 *   /af fecha | date            → anuncia la fecha y la hora de juego
 *   /af recurso Madera +5 grupo → ajusta un recurso (+n, -n o =n; dueño: grupo, mundo, nombre de actor o de facción)
 *   /af ayuda | help            → lista de comandos
 */
import { MODULE_ID, t, escapeHTML, formatGameDate } from "../core/utils.js";
import { getList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { findDef, ownerKey, changeResource, formatValue } from "./resources.js";

const api = () => game.modules.get(MODULE_ID).api;
const reply = (html, whisper = true) => ChatMessage.implementation.create({
  content: `<div class="adventure-forge af-chat-cmd">${html}</div>`,
  speaker: ChatMessage.implementation.getSpeaker(),
  whisper: whisper ? [game.user.id] : []
});

function help() {
  const rows = ["Find", "Date", "Resource", "Help"].map(k => `<li><code>${t(`ChatCmd.${k}.Usage`)}</code> — ${t(`ChatCmd.${k}.Hint`)}</li>`).join("");
  return reply(`<h3><i class="fa-solid fa-terminal"></i> ${t("ChatCmd.Title")}</h3><ul>${rows}</ul>`);
}

/** Resuelve el dueño escrito por el usuario para un recurso. */
function ownerFrom(def, words) {
  const w = words.join(" ").trim().toLowerCase();
  if (def.scope === "party" || def.scope === "world") return def.scope;
  if (def.scope === "faction") {
    const f = getList("factions").find(x => x.name.toLowerCase() === w) ?? getList("factions").find(x => x.name.toLowerCase().startsWith(w));
    return f ? ownerKey("faction", f.id) : null;
  }
  const actor = w ? game.actors.find(a => a.name.toLowerCase() === w) ?? game.actors.find(a => a.name.toLowerCase().startsWith(w)) : game.user.character;
  return actor ? ownerKey("actor", actor.id) : null;
}

async function resourceCmd(args) {
  if (!enabled("resources")) return reply(t("ChatCmd.Disabled"));
  // El nombre puede tener espacios: se busca la cantidad (+n, -n, =n) y lo anterior es el nombre
  const i = args.findIndex(a => /^[+\-=]?\d+([.,]\d+)?$/.test(a));
  if (i < 1) return reply(`<code>${t("ChatCmd.Resource.Usage")}</code>`);
  const def = findDef(args.slice(0, i).join(" "));
  if (!def) return reply(t("ChatCmd.NoResource", { name: escapeHTML(args.slice(0, i).join(" ")) }));
  const owner = ownerFrom(def, args.slice(i + 1));
  if (!owner) return reply(t("ChatCmd.NoOwner"));
  const raw = args[i].replace(",", ".");
  const opts = raw.startsWith("=") ? { set: Number(raw.slice(1)) } : { delta: Number(raw) };
  const res = await changeResource(def.id, owner, { ...opts, reason: t("ChatCmd.Reason") });
  if (res) return reply(`${escapeHTML(def.name)}: ${formatValue(def, res.before)} → <strong>${formatValue(def, res.after)}</strong>`);
  return null;
}

export function registerChatCommands() {
  Hooks.on("chatMessage", (log, message) => {
    const m = message.trim().match(/^\/af(?:\s+(.*))?$/i);
    if (!m) return true;
    const [cmd = "", ...args] = (m[1] ?? "").split(/\s+/).filter(Boolean);
    const c = cmd.toLowerCase();
    (async () => {
      if (!c) return api().quickFind();
      if (["fecha", "date"].includes(c)) return reply(`<i class="fa-solid fa-calendar-days"></i> <strong>${escapeHTML(formatGameDate())}</strong>`, false);
      if (["recurso", "resource", "res"].includes(c)) return resourceCmd(args);
      if (["ayuda", "help", "?"].includes(c)) return help();
      return help();
    })().catch(err => ui.notifications.error(err.message));
    return false;
  });
}

