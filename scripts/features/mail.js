/**
 * Correo: cartas entre personajes, con la familia, con PNJ y con el GM.
 *  - Cada carta viaja con un mensajero (posta, mensajero, ave, caravana o magia) que fija días, coste y riesgo.
 *  - La distancia sale del mapa de territorios (camino más corto); sin mapa, de un valor por defecto.
 *  - Puede llevar objetos y dinero (se quitan al enviar y se recogen al recibir).
 *  - Se entrega con el paso del tiempo; las amenazas del camino pueden hacer que se pierda.
 * Opciones: «mail.postage» (cobrar el envío), «mail.loss» (pérdidas), «mail.attachments» (adjuntos).
 */
import { t, escapeHTML, randomId, setting, worldTime, secondsPerDay, refreshApps, formatGameDate, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { notify, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";

const n0 = v => Number(v) || 0;

/** Mensajeros: velocidad (hexágonos por día), coste relativo, pérdida base (%), si admite adjuntos y días mínimos. */
export const COURIERS = {
  post: { speed: 1.5, cost: 1, loss: 2, attach: true, min: 1, icon: "fa-envelope" },
  messenger: { speed: 3, cost: 5, loss: 1, attach: true, min: 0.25, icon: "fa-horse" },
  bird: { speed: 5, cost: 2, loss: 6, attach: false, min: 0.25, icon: "fa-dove" },
  caravan: { speed: 0.8, cost: 0.5, loss: 4, attach: true, min: 2, icon: "fa-cart-flatbed" },
  magic: { speed: Infinity, cost: 40, loss: 0, attach: false, min: 0, icon: "fa-wand-sparkles" }
};

export const getMail = () => getList("mail");

/** Territorio de un destinatario o remitente (personajes: donde está el grupo; parientes: el suyo). */
function territoryOf(party) {
  if (!party) return null;
  if (party.kind === "family") return getList("families").find(m => m.id === party.id)?.territoryId || null;
  if (party.kind === "actor") return (setting("party") ?? {}).territoryId || null;
  return null;
}

/** Hexágonos entre dos extremos y amenazas por el camino. */
export async function routeInfo(from, to) {
  const a = territoryOf(from), b = territoryOf(to);
  const fallback = Math.max(0, n0(setting("mailDefaultHexes")));
  if (from?.kind === "actor" && to?.kind === "actor") return { hexes: 0, threats: 0 };
  if (!a || !b) return { hexes: fallback, threats: 0 };
  if (a === b) return { hexes: 0, threats: 0 };
  try {
    const { findPath } = await import("./realms.js");
    const res = findPath(a, b);
    if (!res) return { hexes: fallback, threats: 0 };
    const ids = res.path ?? [];
    const threats = getList("threats").filter(x => ids.includes(x.territoryId)).length;
    return { hexes: Math.max(1, ids.length - 1), threats };
  } catch { return { hexes: fallback, threats: 0 }; }
}

/** Días, coste y probabilidad de pérdida de un envío. */
export async function quote(from, to, courier = "post", { attachments = false } = {}) {
  const c = COURIERS[courier] ?? COURIERS.post;
  const r = await routeInfo(from, to);
  const days = c.speed === Infinity ? 0 : Math.max(c.min, Math.round((r.hexes / c.speed) * 10) / 10);
  const base = Math.max(0, n0(setting("mailBaseCost")));
  const cost = opt("mail.postage") ? Math.round(base * c.cost * (1 + r.hexes / 5) * (attachments ? 2 : 1) * 100) / 100 : 0;
  const loss = opt("mail.loss") ? Math.min(60, c.loss + r.threats * 5) : 0;
  return { days, cost, loss, hexes: r.hexes, threats: r.threats, attach: c.attach && opt("mail.attachments") };
}

function partyName(p) {
  if (!p) return "?";
  if (p.name) return p.name;
  if (p.kind === "actor") return game.actors.get(p.id)?.name ?? "?";
  if (p.kind === "family") return getList("families").find(m => m.id === p.id)?.name ?? "?";
  if (p.kind === "npc") return game.actors.get(p.id)?.name ?? "?";
  if (p.kind === "gm") return t("Mail.GM");
  return "?";
}

/** Crea una carta en tránsito (lo llama el GM). */
async function enqueue({ from, to, subject, body, courier = "post", attachments = null, cost = 0, days = null, replyTo = "" }) {
  const q = await quote(from, to, courier, { attachments: !!(attachments?.items?.length || attachments?.currency) });
  const d = days ?? q.days;
  const lost = q.loss > 0 && Math.random() * 100 < q.loss;
  const mail = {
    id: randomId(), from: { ...from, name: partyName(from) }, to: { ...to, name: partyName(to) }, subject: String(subject ?? "").slice(0, 160) || t("Mail.NoSubject"),
    body: String(body ?? "").slice(0, 8000), courier, sentAt: worldTime(), deliverAt: Math.round(worldTime() + d * secondsPerDay()), status: "transit",
    lost, read: false, attachments: attachments ?? { items: [], currency: 0 }, claimed: false, cost, replyTo
  };
  const list = getMail(); list.push(mail);
  await saveList("mail", list);
  if (d <= 0) await mailTick();
  return mail;
}

/** Carta del sistema (sucesos de familia, encargos, avisos del GM). */
export async function sendSystemLetter({ toActorId, fromName, fromKind = "npc", fromId = "", subject, body, days = 1, attachments = null }) {
  if (!enabled("mail")) return null;
  return enqueue({ from: { kind: fromKind, id: fromId, name: fromName }, to: { kind: "actor", id: toActorId }, subject, body, courier: "post", days, attachments });
}

registerHandler("mailSend", async ({ fromActorUuid, fromKind, fromId, fromName, to, subject, body, courier, itemUuids = [], currency = 0, replyTo = "" }, user) => {
  if (!enabled("mail")) throw new Error(t("Errors.FeatureOff"));
  let from;
  let payer = null;
  if (user.isGM && fromKind && fromKind !== "actor") from = { kind: fromKind, id: fromId ?? "", name: fromName || t("Mail.GM") };
  else {
    const actor = await fromUuid(fromActorUuid);
    if (!actor || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
    from = { kind: "actor", id: actor.id };
    payer = actor;
  }
  const c = COURIERS[courier] ? courier : "post";
  const wantsAttach = (itemUuids?.length || n0(currency) > 0);
  if (wantsAttach && !(COURIERS[c].attach && opt("mail.attachments"))) throw new Error(t("Mail.NoAttach"));
  const q = await quote(from, to, c, { attachments: !!wantsAttach });
  const A = adapter();
  if (payer && !user.isGM) {
    const need = q.cost + Math.max(0, n0(currency));
    if (A.getFunds(payer) + 0.001 < need) throw new Error(t("Errors.NotEnoughFunds"));
  }
  // Adjuntos: se quitan al remitente
  const items = [];
  for (const u of itemUuids ?? []) {
    const it = await fromUuid(u);
    if (!it || (payer && it.parent?.id !== payer.id)) continue;
    const data = it.toObject(); delete data._id;
    items.push(data);
    await it.delete();
  }
  if (payer) await A.adjustFunds(payer, -(q.cost + Math.max(0, n0(currency))));
  const mail = await enqueue({ from, to, subject, body, courier: c, cost: q.cost, attachments: { items, currency: Math.max(0, n0(currency)) }, replyTo });
  await logActivity("mail", t("Mail.SentLog", { from: escapeHTML(mail.from.name), to: escapeHTML(mail.to.name) }));
  return { id: mail.id, days: q.days, cost: q.cost };
});

export const clientSendMail = payload => call("mailSend", payload);

/** ¿Puede este usuario leer la carta? */
function canSee(m, user) {
  if (user.isGM) return true;
  const own = id => game.actors.get(id)?.testUserPermission(user, "OWNER");
  return (m.to.kind === "actor" && own(m.to.id) && m.status === "delivered") || (m.from.kind === "actor" && own(m.from.id));
}

registerHandler("mailRead", async ({ id }, user) => {
  const list = getMail();
  const m = list.find(x => x.id === id);
  if (!m || !canSee(m, user)) throw new Error(t("Errors.NotFound"));
  if (m.status === "delivered" && !m.read && (user.isGM ? m.to.kind !== "actor" : true)) { m.read = true; await saveList("mail", list); }
  return true;
});
export const clientReadMail = id => call("mailRead", { id });

registerHandler("mailClaim", async ({ id, actorUuid }, user) => {
  const list = getMail();
  const m = list.find(x => x.id === id);
  if (!m || m.claimed || m.status !== "delivered" || m.to.kind !== "actor") throw new Error(t("Errors.NotFound"));
  const actor = game.actors.get(m.to.id);
  if (!actor || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
  const { giveItem } = await import("./forge.js");
  for (const data of m.attachments?.items ?? []) {
    const qty = n0(foundry.utils.getProperty(data, setting("quantityPath") || "system.quantity")) || 1;
    await giveItem(actor, data, qty);
  }
  if (n0(m.attachments?.currency)) await adapter().adjustFunds(actor, n0(m.attachments.currency));
  m.claimed = true;
  await saveList("mail", list);
  return true;
});
export const clientClaimMail = id => call("mailClaim", { id });

registerHandler("mailDelete", async ({ id }, user) => {
  const list = getMail();
  const m = list.find(x => x.id === id);
  if (!m || !canSee(m, user)) throw new Error(t("Errors.NotFound"));
  // Los jugadores solo archivan; el GM borra
  if (user.isGM) await saveList("mail", list.filter(x => x.id !== id));
  else { (m.archivedBy ??= []).push(user.id); await saveList("mail", list); }
  return true;
});
export const clientDeleteMail = id => call("mailDelete", { id });

/* ---------------- Entrega con el paso del tiempo ---------------- */

export async function mailTick() {
  if (!enabled("mail")) return [];
  const list = getMail();
  const now = worldTime();
  const lines = [];
  let changed = false;
  for (const m of list) {
    if (m.status !== "transit" || n0(m.deliverAt) > now) continue;
    changed = true;
    if (m.lost) {
      m.status = "lost";
      lines.push(t("Mail.LostLog", { from: escapeHTML(m.from.name), to: escapeHTML(m.to.name) }));
      continue;
    }
    m.status = "delivered";
    m.deliveredAt = now;
    lines.push(t("Mail.DeliveredLog", { from: escapeHTML(m.from.name), to: escapeHTML(m.to.name) }));
    const users = m.to.kind === "actor"
      ? game.users.filter(u => !u.isGM && game.actors.get(m.to.id)?.testUserPermission(u, "OWNER")).map(u => u.id)
      : game.users.filter(u => u.isGM).map(u => u.id);
    if (users.length) notify(t("Mail.Arrived", { from: m.from.name, subject: m.subject }), { userIds: users, sound: "sounds/notify.wav" });
  }
  if (changed) { await saveList("mail", list); refreshApps("mail"); }
  for (const l of lines) await logActivity("mail", l);
  return lines;
}

/* ---------------- Vistas ---------------- */

/** Buzón de un actor (o del GM si actorId es null y el usuario es GM). */
export function mailboxView(actorId, { isGM = game.user.isGM, userId = game.user.id } = {}) {
  const all = getMail();
  const fmt = s => { try { return formatGameDate(s); } catch { return ""; } };
  const row = m => ({
    ...m, fromName: m.from.name, toName: m.to.name, courierLabel: t(`Mail.Courier.${m.courier}`), courierIcon: COURIERS[m.courier]?.icon ?? "fa-envelope",
    unread: m.status === "delivered" && !m.read, transit: m.status === "transit", lostLabel: m.status === "lost",
    hasAttach: !!(m.attachments?.items?.length || n0(m.attachments?.currency)), attachNames: (m.attachments?.items ?? []).map(i => i.name).join(", "),
    currency: n0(m.attachments?.currency), canClaim: m.status === "delivered" && !m.claimed && m.to.kind === "actor" && !!(m.attachments?.items?.length || n0(m.attachments?.currency)),
    eta: m.status === "transit" ? Math.max(0, Math.ceil((n0(m.deliverAt) - worldTime()) / secondsPerDay())) : 0, sentDate: fmt(m.sentAt)
  });
  const archived = m => (m.archivedBy ?? []).includes(userId);
  const inbox = all.filter(m => !archived(m) && (actorId ? (m.to.kind === "actor" && m.to.id === actorId && m.status === "delivered") : isGM && m.to.kind !== "actor" && m.status !== "transit")).map(row).reverse();
  const sent = all.filter(m => !archived(m) && (actorId ? (m.from.kind === "actor" && m.from.id === actorId) : isGM && m.from.kind !== "actor")).map(row).reverse();
  const transit = isGM ? all.filter(m => m.status === "transit").map(row) : [];
  return { inbox, sent, transit, unread: inbox.filter(m => m.unread).length };
}

export function unreadFor(actorIds) {
  return getMail().filter(m => m.status === "delivered" && !m.read && m.to.kind === "actor" && actorIds.includes(m.to.id)).length;
}

/** Destinatarios posibles para un remitente. */
export function recipientsFor(actorId, { isGM = game.user.isGM } = {}) {
  const out = [];
  for (const a of game.actors.filter(a => a.hasPlayerOwner && a.id !== actorId)) out.push({ value: `actor:${a.id}`, label: a.name, group: t("Mail.ToPlayers") });
  for (const m of getList("families").filter(m => (isGM || m.actorId === actorId) && m.status !== "dead" && !m.hidden)) out.push({ value: `family:${m.id}`, label: `${m.name} (${t(`Family.Rel.${m.relation}`)})`, group: t("Mail.ToFamily") });
  for (const a of game.actors.filter(a => !a.hasPlayerOwner && (isGM || a.testUserPermission(game.user, "LIMITED")) && !a.getFlag?.(MODULE_ID, "kind")).slice(0, 200)) out.push({ value: `npc:${a.id}`, label: a.name, group: t("Mail.ToNpcs") });
  out.push({ value: "gm:", label: t("Mail.GM"), group: t("Mail.ToOthers") });
  return out;
}

export function parseRecipient(v) {
  const [kind, id] = String(v ?? "").split(":");
  return { kind: kind || "gm", id: id ?? "" };
}
