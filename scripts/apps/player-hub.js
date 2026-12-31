/**
 * «Mi aventura»: la ventana de cada jugador. Un vistazo a su personaje (dinero, estado, avisos) y
 * una baldosa por cada cosa que puede hacer. Las baldosas se abren o cierran según la fase que marque el GM.
 * El GM ve lo mismo con un selector de fase y puede abrir o cerrar paneles al vuelo.
 */
import { MODULE_ID, t, tpl, formatGameDate, worldTime, secondsPerDay } from "../core/utils.js";
import { enabled, opt } from "../core/features.js";
import { getList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { AFMixin } from "./base.js";
import { PHASES, PHASE_ICONS, currentPhase, panelsFor, panelAllowed, setPhase, setRule, guard } from "../features/phases.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const n0 = v => Number(v) || 0;

/** Abre el panel de un jugador (comprobando la fase). */
export async function openPanel(panel, { actor = null, data = {} } = {}) {
  if (!guard(panel)) return null;
  switch (panel) {
    case "quests": { const { QuestLog } = await import("./diary.js"); return QuestLog.open(); }
    case "map": { const { RealmMap } = await import("./realm-map.js"); return RealmMap.open(); }
    case "calendar": { const { CalendarView } = await import("./calendar-view.js"); return CalendarView.open(); }
    case "family": case "mail": { const { Mailbox } = await import("./mailbox.js"); return Mailbox.open({ actorId: actor?.id, tab: panel === "family" ? "family" : "inbox" }); }
    case "workshop": { const { Workshop } = await import("./workshop.js"); return Workshop.open(); }
    case "crafting": case "downtime": case "bank": case "realms": {
      const { QuestLog } = await import("./diary.js");
      const app = QuestLog.open(); app._tab = panel === "realms" ? "realms" : panel; app.render(); return app;
    }
    case "shops": {
      const shop = data.shopId ? game.actors.get(data.shopId) : null;
      if (shop) return shop.sheet.render({ force: true });
      return null;
    }
    case "tavern": { const { Tavern } = await import("./tavern.js"); return Tavern.open(); }
    case "trade": { const { startTrade } = await import("../features/trade.js"); return startTrade(); }
    case "ships": { if (game.user.isGM) { const { ForgeHub } = await import("./hub.js"); const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub(); app._tab = "ships"; return app.render({ force: true }); } return null; }
  }
  return null;
}

export class PlayerHub extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-player-hub",
    classes: ["adventure-forge", "af-player-hub"],
    position: { width: 760, height: 640 },
    window: { title: "AF.PlayerHub.Title", icon: "fa-solid fa-compass", resizable: true },
    actions: {
      open: async function (event, target) { await openPanel(target.dataset.panel, { actor: this.actor, data: { shopId: target.dataset.shop } }); },
      phase: async function (event, target) { await setPhase(target.dataset.phase); this.render(); },
      marchesPlan: async function (event, target) {
        const { planAction } = await import("../features/marches.js");
        const op = target.dataset.op;
        const goal = this.element.querySelector("[name=planGoal]")?.value, when = this.element.querySelector("[name=planWhen]")?.value;
        const { withBusy } = await import("./base.js");
        try { await withBusy(target, () => planAction({ op, planId: target.dataset.plan, goal, when, actorId: op === "remove" ? null : this.actor?.id })); }
        catch (err) { ui.notifications.warn(err.message); }
      },
      influence: async function (event, target) {
        const { clientInfluence } = await import("../features/estates.js");
        const terId = target.closest("[data-territory]").dataset.territory;
        const op = target.dataset.op;
        const el = this.element;
        const res = await clientInfluence(this.actor, terId, op, { days: Number(el.querySelector("[name=infDays]")?.value) || 1, points: Number(el.querySelector("[name=infPoints]")?.value) || 1, favor: target.dataset.favor });
        if (res?.detail && op === "favor") ui.notifications.info(String(res.detail).slice(0, 120));
        this.render();
      },
      toggleRule: async function (event, target) { await setRule(currentPhase(), target.dataset.panel, !panelAllowed(target.dataset.panel, { user: { isGM: false } })); this.render(); }
    }
  };
  static PARTS = { main: { template: tpl("player-hub") } };
  static refreshOn = ["phase", "playerHub", "mail", "families", "quests", "time", "forge", "craftProjects", "ships"];

  _actorId = null;

  static open() { return (foundry.applications.instances.get("af-player-hub") ?? new PlayerHub()).render({ force: true }); }

  get actor() {
    const mine = game.user.isGM ? game.actors.filter(a => a.hasPlayerOwner) : game.actors.filter(a => a.isOwner && a.hasPlayerOwner);
    return game.actors.get(this._actorId) ?? game.user.character ?? mine[0] ?? null;
  }

  async _prepareContext() {
    const isGM = game.user.isGM;
    const actor = this.actor;
    const A = adapter();
    const phase = currentPhase();
    const choices = (isGM ? game.actors.filter(a => a.hasPlayerOwner) : game.actors.filter(a => a.isOwner && a.hasPlayerOwner)).map(a => ({ id: a.id, name: a.name, selected: a.id === actor?.id }));
    const ctx = {
      isGM, choices, phasesOn: enabled("phases"), phase, phaseLabel: t(`Phase.Name.${phase}`), phaseIcon: PHASE_ICONS[phase], phaseHint: t(`Phase.Hint.${phase}`),
      phases: PHASES.map(p => ({ key: p, label: t(`Phase.Name.${p}`), icon: PHASE_ICONS[p], active: p === phase })),
      date: formatGameDate(), actor: actor ? { id: actor.id, name: actor.name, img: actor.img, funds: A.formatMoney(A.getFunds(actor)) } : null
    };
    if (!actor) return ctx;
    // Estado del personaje: lo que importa hoy
    const status = [];
    try { const { wellFedOf } = await import("../features/professions.js"); const w = wellFedOf(actor); if (w) status.push({ icon: "fa-utensils", label: t("Meal.WellFed"), tip: w.effect, kind: "good" }); } catch { /* */ }
    try { if (opt("tavern.drinking")) { const { drunkOf } = await import("../features/timeflow.js"); const d = drunkOf(actor); if (d.idx > 0) status.push({ icon: "fa-wine-glass", label: t(`Drunk.Stage.${d.stage}`), tip: t(`Drunk.Effect.${d.stage}`), kind: d.idx >= 3 ? "bad" : "warn" }); } } catch { /* */ }
    try { if (opt("armies.injuries")) { const { injuriesOf } = await import("../features/injuries.js"); for (const i of injuriesOf(actor)) status.push({ icon: "fa-user-injured", label: i.name, tip: i.effect, kind: "bad" }); } } catch { /* */ }
    if (opt("professions.spoilage")) {
      const soon = actor.items.filter(i => { const at = n0(i.getFlag?.(MODULE_ID, "spoilsAt")); return at && !i.getFlag(MODULE_ID, "rotten") && at - worldTime() < secondsPerDay(); });
      if (soon.length) status.push({ icon: "fa-hourglass-end", label: t("Spoil.Soon", { n: soon.length }), tip: soon.map(i => i.name).join(", "), kind: "warn" });
    }
    ctx.status = status;
    // Datos de cada baldosa
    const info = {};
    try { const { visibleQuests } = await import("../features/quests.js"); const q = visibleQuests().filter(x => x.status === "active" && (!x.assignees?.length || x.assignees.includes(actor.id))); info.quests = q.length ? t("PlayerHub.Active", { n: q.length }) : t("PlayerHub.NoneActive"); } catch { /* */ }
    if (enabled("mail")) { const { unreadFor } = await import("../features/mail.js"); const n = unreadFor([actor.id]); info.mail = n ? t("PlayerHub.Unread", { n }) : t("PlayerHub.NoMail"); ctx.unread = n; }
    if (enabled("families")) { const { familyView } = await import("../features/families.js"); const f = familyView(actor.id); const alerts = f.filter(m => m.alert).length; info.family = f.length ? (alerts ? t("PlayerHub.FamilyAlerts", { n: alerts }) : t("PlayerHub.FamilyCount", { n: f.length })) : t("PlayerHub.NoFamily"); ctx.familyAlerts = alerts; }
    if (enabled("crafting")) { const n = getList("craftProjects").filter(p => p.status === "active" && (p.actorIds ?? []).includes(actor.id)).length; info.workshop = n ? t("PlayerHub.Projects", { n }) : ""; }
    if (enabled("ships")) { const { activeShip } = await import("../features/ships.js"); const s = activeShip(); info.ships = s ? s.name : ""; }
    if (enabled("bank")) { try { const { getBank } = await import("../features/bank.js"); const b = getBank()?.accounts?.[actor.id]; if (b) info.bank = A.formatMoney(n0(b.balance)); } catch { /* */ } }
    // Tiendas de la escena (las que el jugador puede ver)
    const shops = enabled("shops") ? (canvas?.scene?.tokens?.contents ?? []).map(tk => tk.actor).filter(a => a?.getFlag?.(MODULE_ID, "kind") === "shop" && (isGM || a.testUserPermission(game.user, "LIMITED"))) : [];
    ctx.shops = [...new Map(shops.map(s => [s.id, { id: s.id, name: s.name, img: s.img }])).values()].slice(0, 8);
    ctx.tiles = panelsFor(phase).filter(p => p.key !== "shops" && (p.key !== "ships" || isGM)).map(p => ({ ...p, info: info[p.key] ?? "", badge: p.key === "mail" ? ctx.unread : p.key === "family" ? ctx.familyAlerts : 0 }));
    if (opt("realms.influence")) {
      const terId = (game.settings.get(MODULE_ID, "party") ?? {}).territoryId;
      if (terId) { const { influenceView } = await import("../features/estates.js"); ctx.influence = influenceView(actor.id, terId); }
    }
    if (enabled("marches")) { const { playerMarches } = await import("../features/marches.js"); ctx.marches = playerMarches(actor); }
    ctx.shopsAllowed = panelAllowed("shops");
    ctx.shopsOn = enabled("shops");
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    // Sin personaje sólo hay un aviso y tres botones: la ventana se ajusta a ellos
    if (!context.actor && options.isFirstRender) this.setPosition({ height: "auto" });
    this.element.querySelector("[data-ph-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this.render(); });
    // Soltar un objeto en «Correo» abre una carta con él adjunto; en «Taller», lo lleva al taller
    for (const tile of this.element.querySelectorAll("[data-panel=mail], [data-panel=workshop]")) {
      tile.addEventListener("dragover", ev => ev.preventDefault());
      tile.addEventListener("drop", async ev => {
        ev.preventDefault();
        const { getDragData } = await import("../core/utils.js");
        const data = getDragData(ev);
        if (data?.type !== "Item") return;
        const item = await fromUuid(data.uuid);
        if (!item || item.parent?.id !== this.actor?.id) return ui.notifications.warn(t("Errors.DropOwnItem"));
        if (tile.dataset.panel === "mail") {
          if (!guard("mail")) return;
          const { Mailbox } = await import("./mailbox.js");
          const app = foundry.applications.instances.get("af-mailbox") ?? new Mailbox();
          app._actorId = this.actor.id; app._tab = "compose";
          app._draft = { to: "", subject: "", body: "", courier: "post", items: [{ uuid: item.uuid, name: item.name, img: item.img }], currency: 0, replyTo: "", asKind: "", asId: "", asName: "" };
          app.render({ force: true });
        } else {
          const app = await openPanel("workshop");
          if (app) { app._tab = "equipment"; app._focus = item.id; app.render(); }
        }
      });
    }
  }
}
