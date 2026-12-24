/* Comercio entre jugadores: ventana compartida, ambos aceptan y el GM ejecuta el intercambio */
import { t, tpl, escapeHTML, randomId, getDragData, partyActors, candidateActors, defaultActor, round2, promptForm, confirm, ownersOf, resolveActor } from "../core/utils.js";
import { registerHandler, registerBroadcast, broadcast, call } from "../core/socket.js";
import { chat, callPost } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { giveItem, takeItem, cleanItemData } from "./forge.js";
import { AFMixin } from "../apps/base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const sessions = new Map();

/* ================= GM: ejecutar el intercambio ================= */

/** Huella de una oferta: si cualquiera de los dos lados cambia, la huella cambia. */
function fingerprint(session) {
  const side = x => ({ u: x.userId, a: x.actorUuid, m: round2(Math.max(0, Number(x.money) || 0)), i: [...(x.items ?? [])].map(i => `${i.uuid}×${Math.max(1, Math.floor(i.qty) || 1)}`).sort() });
  return JSON.stringify([session.id, side(session.a), side(session.b)]);
}

/* El GM sólo ejecuta cuando los dos jugadores han aceptado exactamente la misma oferta */
const acceptances = new Map(); // sessionId → Map(userId → huella)

registerHandler("tradeAccept", async ({ session, accept }, user) => {
  if (user.id !== session.a.userId && user.id !== session.b.userId) throw new Error(t("Errors.NotOwner"));
  const acc = acceptances.get(session.id) ?? new Map();
  acceptances.set(session.id, acc);
  if (!accept) { acc.delete(user.id); return { done: false }; }
  acc.set(user.id, fingerprint(session));
  const fa = acc.get(session.a.userId), fb = acc.get(session.b.userId);
  if (!fa || fa !== fb) return { done: false };
  acceptances.delete(session.id);
  await executeTrade(session);
  return { done: true };
});

async function executeTrade(session) {
  const A = adapter();
  const resolved = [];
  for (const s of [session.a, session.b]) {
    const u = game.users.get(s.userId);
    const actor = await resolveActor(s.actorUuid);
    if (!u || !actor || !actor.testUserPermission(u, "OWNER")) throw new Error(t("Errors.NotOwner"));
    const items = [];
    for (const it of s.items) {
      const item = await fromUuid(it.uuid);
      if (!item || item.parent?.id !== actor.id) throw new Error(t("Errors.NotFound"));
      const qty = Math.min(Math.max(1, Math.floor(it.qty) || 1), A.getQuantity(item));
      items.push({ item, qty, data: cleanItemData(item) });
    }
    const money = round2(Math.max(0, Number(s.money) || 0));
    if (money && A.getFunds(actor) + 0.001 < money) throw new Error(t("Errors.NotEnoughFunds"));
    resolved.push({ actor, items, money });
  }
  const [x, y] = resolved;
  if (x.actor.id === y.actor.id) throw new Error(t("Errors.NotOwner"));
  for (const [from, to] of [[x, y], [y, x]]) {
    for (const it of from.items) {
      await takeItem(it.item, it.qty);
      await giveItem(to.actor, it.data, it.qty);
    }
    if (from.money) {
      await A.adjustFunds(from.actor, -from.money);
      await A.adjustFunds(to.actor, from.money);
    }
  }
  const desc = s => [...s.items.map(i => `${i.qty}× ${escapeHTML(i.item.name)}`), ...(s.money ? [A.formatMoney(s.money)] : [])].join(", ") || "—";
  await chat(`<h3><i class="fa-solid fa-handshake"></i> ${t("Trade.Done")}</h3>
    <p><strong>${escapeHTML(x.actor.name)}</strong>: ${desc(x)}</p><p><strong>${escapeHTML(y.actor.name)}</strong>: ${desc(y)}</p>`);
  callPost("tradeCompleted", { a: x.actor, b: y.actor });
  broadcast("tradeClose", { id: session.id, done: true }, { userIds: [session.a.userId, session.b.userId], includeSelf: true });
}

/* ================= Mensajes entre los dos jugadores ================= */

registerBroadcast("tradeInvite", async ({ session }) => {
  const from = await resolveActor(session.a.actorUuid);
  const to = await resolveActor(session.b.actorUuid);
  if (!to?.isOwner) return;
  const ok = await confirm(t("Trade.Title"), t("Trade.Invite", { from: escapeHTML(from?.name ?? "?"), to: escapeHTML(to.name) }));
  if (!ok) return broadcast("tradeClose", { id: session.id, declined: true }, { userIds: [session.a.userId] });
  session.b.userId = game.user.id;
  sessions.set(session.id, session);
  broadcast("tradeSync", { session }, { userIds: [session.a.userId] });
  new TradeWindow(session.id).render({ force: true });
});

registerBroadcast("tradeSync", ({ session, side, reset }) => {
  const isNew = !sessions.has(session.id);
  const local = sessions.get(session.id);
  if (local && side) {
    // Sólo se acepta el lado de quien envía; así dos cambios simultáneos no se pisan
    local[side] = session[side];
    const mine = side === "a" ? "b" : "a";
    if (reset && local[mine].ready) {
      local[mine].ready = false;
      call("tradeAccept", { session: local, accept: false });
    }
  } else sessions.set(session.id, session);
  const app = foundry.applications.instances.get(`af-trade-${session.id}`);
  if (app) app.render();
  else if (isNew || session.a.userId === game.user.id) new TradeWindow(session.id).render({ force: true });
});

registerBroadcast("tradeClose", ({ id, declined, done }) => {
  if (declined) ui.notifications.info(t("Trade.Declined"));
  else if (!done) ui.notifications.info(t("Trade.Cancelled"));
  sessions.delete(id);
  foundry.applications.instances.get(`af-trade-${id}`)?.close({ fromRemote: true });
});

/* ================= Inicio ================= */

export async function startTrade() {
  { const { guard } = await import("./phases.js"); if (!guard("trade")) return null; }
  const mine = candidateActors();
  const others = partyActors().filter(a => !a.isOwner && ownersOf(a).some(u => u.active));
  if (!mine.length || !others.length) return ui.notifications.warn(t("Trade.NoPartner"));
  const res = await promptForm(t("Trade.Title"), `
    <div class="form-group"><label>${t("Trade.Yours")}</label><select name="mine">${mine.map(a => `<option value="${a.uuid}" ${a.id === defaultActor()?.id ? "selected" : ""}>${escapeHTML(a.name)}</option>`).join("")}</select></div>
    <div class="form-group"><label>${t("Trade.With")}</label><select name="other">${others.map(a => `<option value="${a.uuid}">${escapeHTML(a.name)}</option>`).join("")}</select></div>`, t("Trade.Propose"));
  if (!res) return;
  const target = await resolveActor(res.other);
  const userIds = ownersOf(target).filter(u => u.active).map(u => u.id);
  const session = {
    id: randomId(),
    a: { userId: game.user.id, actorUuid: res.mine, items: [], money: 0, ready: false },
    b: { userId: userIds[0], actorUuid: res.other, items: [], money: 0, ready: false }
  };
  sessions.set(session.id, session);
  broadcast("tradeInvite", { session }, { userIds });
  ui.notifications.info(t("Trade.Waiting"));
}

/* ================= Ventana ================= */

export class TradeWindow extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    classes: ["adventure-forge", "af-trade"],
    position: { width: 640, height: "auto" },
    window: { title: "AF.Trade.Title", icon: "fa-solid fa-handshake" },
    actions: {
      removeItem: TradeWindow.#removeItem,
      toggleReady: TradeWindow.#toggleReady,
      cancel: TradeWindow.#cancel
    }
  };

  static PARTS = { main: { template: tpl("trade") } };

  constructor(id) {
    super({ id: `af-trade-${id}` });
    this.sessionId = id;
  }

  get session() { return sessions.get(this.sessionId); }
  get mySide() { return this.session?.a.userId === game.user.id ? "a" : "b"; }

  async _prepareContext() {
    const s = this.session;
    if (!s) return {};
    const A = adapter();
    const side = async key => {
      const d = s[key];
      const actor = await resolveActor(d.actorUuid);
      return { ...d, key, name: actor?.name ?? "?", img: actor?.img, mine: key === this.mySide, moneyText: A.formatMoney(d.money) };
    };
    return { me: await side(this.mySide), them: await side(this.mySide === "a" ? "b" : "a"), currency: A.currencyLabel() };
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[data-trade-money]")?.addEventListener("change", ev => {
      this.#mutate(side => { side.money = Math.max(0, Number(ev.currentTarget.value) || 0); });
    });
    for (const input of this.element.querySelectorAll("[data-trade-qty]")) {
      input.addEventListener("change", ev => {
        const uuid = ev.currentTarget.dataset.tradeQty;
        const v = Math.max(1, Number(ev.currentTarget.value) || 1);
        this.#mutate(side => { const it = side.items.find(i => i.uuid === uuid); if (it) it.qty = v; });
      });
    }
  }

  /** Cambia mi lado, anula las confirmaciones y sincroniza. */
  #mutate(fn, { keepReady = false } = {}) {
    const s = this.session;
    if (!s) return;
    const me = s[this.mySide];
    const wasReady = me.ready;
    fn(me);
    if (!keepReady) {
      me.ready = false;
      const them = s[this.mySide === "a" ? "b" : "a"];
      them.ready = false;
    }
    const other = this.mySide === "a" ? s.b.userId : s.a.userId;
    broadcast("tradeSync", { session: s, side: this.mySide, reset: !keepReady }, { userIds: [other] });
    this.render();
    // Cada jugador comunica al GM su aceptación de esta oferta concreta; el GM ejecuta cuando coinciden
    if (me.ready) call("tradeAccept", { session: s, accept: true });
    else if (wasReady) call("tradeAccept", { session: s, accept: false });
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = getDragData(event);
    if (data?.type !== "Item") return;
    const item = await fromUuid(data.uuid);
    const s = this.session;
    if (!item || item.parent?.uuid !== s[this.mySide].actorUuid) return ui.notifications.warn(t("Errors.DropOwnItem"));
    this.#mutate(side => {
      if (!side.items.some(i => i.uuid === item.uuid)) side.items.push({ uuid: item.uuid, name: item.name, img: item.img, qty: 1, max: adapter().getQuantity(item) });
    });
  }

  static #removeItem(event, target) {
    const uuid = target.closest("[data-uuid]").dataset.uuid;
    this.#mutate(side => { side.items = side.items.filter(i => i.uuid !== uuid); });
  }

  static #toggleReady() {
    this.#mutate(side => { side.ready = !side.ready; }, { keepReady: true });
  }

  static #cancel() {
    const s = this.session;
    if (s) broadcast("tradeClose", { id: s.id }, { userIds: [s.a.userId, s.b.userId], includeSelf: true });
  }

  async close(options = {}) {
    const s = this.session;
    if (s && !options.fromRemote) broadcast("tradeClose", { id: s.id }, { userIds: [s.a.userId === game.user.id ? s.b.userId : s.a.userId] });
    sessions.delete(this.sessionId);
    return super.close(options);
  }
}
