/**
 * Buzón y familia: cartas recibidas, enviadas y en camino, redactar con adjuntos (arrastrando objetos)
 * y la familia del personaje (con «Escribir» a cada pariente). El GM escribe como cualquier PNJ o pariente
 * y gestiona las familias.
 */
import { terName } from "../features/realms.js";
import { MODULE_ID, t, tpl, escapeHTML, getDragData, setting, formatGameDate } from "../core/utils.js";
import { enabled, opt } from "../core/features.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { AFMixin } from "./base.js";
import { COURIERS, quote, mailboxView, recipientsFor, parseRecipient, clientSendMail, clientReadMail, clientClaimMail, clientDeleteMail } from "../features/mail.js";
import { pcAgeOf, familyView, generateFamily, newRelative, familyTags, STATUSES, clientFamilyNote, familyToNetwork, bornFromAge } from "../features/families.js";
import { guard } from "../features/phases.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const n0 = v => Number(v) || 0;

export class Mailbox extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-mailbox",
    classes: ["adventure-forge", "af-mailbox"],
    position: { width: 900, height: 660 },
    window: { title: "AF.Mail.Title", icon: "fa-solid fa-envelope", resizable: true },
    actions: {
      afTab: function (event, target) { this._tab = target.dataset.tab; this._open = null; this.render(); },
      openMail: async function (event, target) { this._open = target.closest("[data-mail]").dataset.mail; const m = getList("mail").find(x => x.id === this._open); if (m?.status === "delivered" && !m.read) await clientReadMail(this._open); this.render(); },
      claim: async function () { if (this._open) { await clientClaimMail(this._open); this.render(); } },
      archive: async function () { if (this._open) { await clientDeleteMail(this._open); this._open = null; this.render(); } },
      reply: function () { const m = getList("mail").find(x => x.id === this._open); if (!m) return; this._draft = { ...this.#blank(), to: `${m.from.kind === "actor" ? "actor" : m.from.kind}:${m.from.id ?? ""}`, subject: `${t("Mail.Re")} ${m.subject}`, replyTo: m.id, asKind: m.to.kind !== "actor" ? m.to.kind : "", asId: m.to.id ?? "", asName: m.to.name ?? "" }; this._tab = "compose"; this.render(); },
      write: function (event, target) { this._draft = { ...this.#blank(), to: target.dataset.to }; this._tab = "compose"; this.render(); },
      send: Mailbox.#send,
      removeAttach: function (event, target) { this._draft.items.splice(Number(target.dataset.index), 1); this.render(); },
      deliverNow: async function () { const list = getList("mail"); for (const m of list) if (m.status === "transit") m.deliverAt = 0; await saveList("mail", list); const { mailTick } = await import("../features/mail.js"); await mailTick(); this.render(); },
      famGenerate: async function () { const a = this.actor; if (!a) return; const size = this.element.querySelector("[name=famSize]")?.value ?? "normal"; const seed = Number(this.element.querySelector("[name=famSeed]")?.value) || undefined; await generateFamily(a, { size, seed, replace: !!this.element.querySelector("[name=famReplace]")?.checked }); this.render(); },
      famAdd: async function () { const a = this.actor; if (!a) return; await saveList("families", [...getList("families"), newRelative(a.id)]); this.render(); },
      famDelete: async function (event, target) { const id = target.closest("[data-fam]").dataset.fam; await saveList("families", getList("families").filter(m => m.id !== id)); this.render(); },
      famTree: async function () { const a = this.actor; if (!a) return; const net = await familyToNetwork(a); const { NetworkEditor } = await import("./network-editor.js"); (foundry.applications.instances.get(`af-network-${net.id}`) ?? new NetworkEditor({ networkId: net.id })).render({ force: true }); }
    }
  };
  static PARTS = { main: { template: tpl("mailbox") } };
  static refreshOn = ["mail", "families", "time"];

  _tab = "inbox";
  _open = null;
  _actorId = null;
  _draft = null;

  static open({ actorId = null, tab = null } = {}) {
    const app = foundry.applications.instances.get("af-mailbox") ?? new Mailbox();
    if (actorId) app._actorId = actorId;
    if (tab) app._tab = tab;
    return app.render({ force: true });
  }

  get actor() {
    const mine = game.user.isGM ? game.actors.filter(a => a.hasPlayerOwner) : game.actors.filter(a => a.isOwner && a.hasPlayerOwner);
    if (this._actorId === "gm" && game.user.isGM) return null;
    return game.actors.get(this._actorId) ?? game.user.character ?? mine[0] ?? null;
  }

  #blank() { return { to: "", subject: "", body: "", courier: "post", items: [], currency: 0, replyTo: "", asKind: "", asId: "", asName: "" }; }

  async _prepareContext() {
    const isGM = game.user.isGM;
    const actor = this.actor;
    const gmBox = isGM && this._actorId === "gm";
    const choices = (isGM ? game.actors.filter(a => a.hasPlayerOwner) : game.actors.filter(a => a.isOwner && a.hasPlayerOwner)).map(a => ({ id: a.id, name: a.name, selected: !gmBox && a.id === actor?.id }));
    const tabs = [
      { id: "inbox", icon: "fa-inbox", on: enabled("mail") }, { id: "sent", icon: "fa-paper-plane", on: enabled("mail") }, { id: "compose", icon: "fa-pen-nib", on: enabled("mail") },
      { id: "transit", icon: "fa-truck-fast", on: enabled("mail") && isGM }, { id: "family", icon: "fa-people-roof", on: enabled("families") && !gmBox }
    ].filter(x => x.on);
    if (!tabs.some(x => x.id === this._tab) && tabs.length) this._tab = tabs[0].id;
    const box = enabled("mail") ? mailboxView(gmBox ? null : actor?.id) : { inbox: [], sent: [], transit: [], unread: 0 };
    const ctx = {
      isGM, gmBox, choices, tab: this._tab, tabs: tabs.map(x => ({ ...x, label: t(`Mail.Tab.${x.id}`), active: x.id === this._tab, badge: x.id === "inbox" ? box.unread : 0 })),
      actor: actor ? { id: actor.id, name: actor.name, img: actor.img } : null, ...box
    };
    const all = [...box.inbox, ...box.sent, ...box.transit];
    if (this._open) { const m = all.find(x => x.id === this._open); if (m) ctx.open = { ...m, bodyHTML: escapeHTML(m.body).replace(/\n/g, "<br>"), canReply: m.from.kind !== "system" && (m.to.kind !== "actor" || m.to.id === actor?.id) }; }
    if (this._tab === "compose" && enabled("mail")) {
      this._draft ??= this.#blank();
      const d = this._draft;
      const fromId = gmBox ? null : actor?.id;
      const recips = recipientsFor(fromId);
      const groups = [];
      for (const r of recips) { let g = groups.find(x => x.label === r.group); if (!g) groups.push(g = { label: r.group, options: [] }); g.options.push({ ...r, selected: r.value === d.to }); }
      if (!d.to && recips.length) d.to = recips[0].value;
      const from = gmBox || d.asKind ? { kind: d.asKind || "gm", id: d.asId } : { kind: "actor", id: actor?.id };
      const q = await quote(from, parseRecipient(d.to), d.courier, { attachments: !!(d.items.length || n0(d.currency)) });
      ctx.draft = { ...d, groups, quote: { ...q, costText: q.cost ? adapter().formatMoney(q.cost) : t("Mail.Free"), daysText: q.days ? t("Mail.Days", { n: q.days }) : t("Mail.Instant") },
        couriers: Object.keys(COURIERS).map(k => ({ value: k, label: t(`Mail.Courier.${k}`), selected: k === d.courier })), attachOk: q.attach,
        asOptions: isGM ? [{ value: "", label: actor && !gmBox ? actor.name : t("Mail.GM") }, ...getList("families").filter(m => m.status !== "dead").map(m => ({ value: `family:${m.id}`, label: `${m.name} · ${t(`Family.Rel.${m.relation}`)}`, selected: d.asKind === "family" && d.asId === m.id })), ...game.actors.filter(a => !a.hasPlayerOwner && !a.getFlag?.(MODULE_ID, "kind")).slice(0, 200).map(a => ({ value: `npc:${a.id}`, label: a.name, selected: d.asKind === "npc" && d.asId === a.id }))] : null };
    }
    if (this._tab === "family" && actor && enabled("families")) {
      ctx.family = familyView(actor.id);
      ctx.pcAge = pcAgeOf(actor.id);
      ctx.relOptions = familyTags();
      ctx.statusOptions = STATUSES.map(s => ({ value: s, label: t(`Family.Status.${s}`) }));
      ctx.attitudeOptions = [-2, -1, 0, 1, 2].map(v => ({ value: v, label: t(`Family.Attitude.${v}`) }));
      ctx.territories = getList("territories").map(x => ({ value: x.id, label: terName(x) }));
      ctx.familyEvents = opt("families.events");
      ctx.mailOn = enabled("mail");
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const el = this.element;
    el.querySelector("[data-mb-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this._open = null; this._draft = null; this.render(); });
    // Borrador: se guarda al escribir y se recalcula el presupuesto al cambiar destino o mensajero
    for (const i of el.querySelectorAll("[data-draft]")) i.addEventListener("change", ev => {
      const k = ev.currentTarget.dataset.draft;
      const v = ev.currentTarget.value;
      if (k === "as") { const [kind, id] = v.split(":"); this._draft.asKind = kind || ""; this._draft.asId = id ?? ""; }
      else this._draft[k] = k === "currency" ? Math.max(0, n0(v)) : v;
      if (["to", "courier", "as", "currency"].includes(k)) this.render();
    });
    // Adjuntar: arrastrar objetos del personaje a la carta
    const zone = el.querySelector("[data-attach-drop]");
    zone?.addEventListener("dragover", ev => ev.preventDefault());
    zone?.addEventListener("drop", async ev => {
      ev.preventDefault();
      const data = getDragData(ev);
      if (data?.type !== "Item") return;
      const item = await fromUuid(data.uuid);
      if (!item?.parent || (!game.user.isGM && item.parent.id !== this.actor?.id)) return ui.notifications.warn(t("Errors.DropOwnItem"));
      if (!this._draft.items.some(x => x.uuid === item.uuid)) this._draft.items.push({ uuid: item.uuid, name: item.name, img: item.img });
      this.render();
    });
    // Familia: campos editables (GM) y notas del jugador
    for (const i of el.querySelectorAll("[data-fam-field]")) i.addEventListener("change", async ev => {
      const id = ev.currentTarget.closest("[data-fam]").dataset.fam, f = ev.currentTarget.dataset.famField;
      const list = getList("families"); const m = list.find(x => x.id === id); if (!m) return;
      const v = ev.currentTarget.type === "checkbox" ? ev.currentTarget.checked : ev.currentTarget.value;
      if (f === "age") m.born = bornFromAge(n0(v)); else if (f === "attitude") m.attitude = n0(v); else m[f] = v;
      await saveList("families", list);
    });
    for (const i of el.querySelectorAll("[data-fam-note]")) i.addEventListener("change", ev => clientFamilyNote(ev.currentTarget.closest("[data-fam]").dataset.fam, ev.currentTarget.value));
    // Soltar un Actor sobre un pariente lo enlaza
    for (const row of el.querySelectorAll("[data-fam]")) {
      row.addEventListener("dragover", ev => ev.preventDefault());
      row.addEventListener("drop", async ev => {
        if (!game.user.isGM) return;
        const data = getDragData(ev);
        if (data?.type !== "Actor") return;
        const a = await fromUuid(data.uuid);
        const list = getList("families"); const m = list.find(x => x.id === row.dataset.fam);
        if (!a || !m) return;
        m.npcUuid = a.uuid; if (!m.name || m.name === t("Family.NewName")) m.name = a.name;
        await saveList("families", list);
      });
    }
  }

  static async #send() {
    if (!guard("mail")) return;
    const d = this._draft;
    const el = this.element;
    d.subject = el.querySelector("[data-draft=subject]")?.value ?? d.subject;
    d.body = el.querySelector("[data-draft=body]")?.value ?? d.body;
    if (!d.body.trim()) return ui.notifications.warn(t("Mail.Empty"));
    const actor = this.actor;
    const gmBox = game.user.isGM && this._actorId === "gm";
    const res = await clientSendMail({
      fromActorUuid: actor?.uuid, fromKind: gmBox ? (d.asKind || "gm") : d.asKind || "", fromId: d.asId, fromName: d.asName || "",
      to: parseRecipient(d.to), subject: d.subject, body: d.body, courier: d.courier, itemUuids: d.items.map(i => i.uuid), currency: n0(d.currency), replyTo: d.replyTo
    });
    if (res) {
      ui.notifications.info(res.days ? t("Mail.SentIn", { n: res.days }) : t("Mail.SentNow"));
      this._draft = null; this._tab = "sent"; this.render();
    }
  }
}
