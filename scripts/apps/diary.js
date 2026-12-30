/* Diario de aventuras: el centro de los jugadores (misiones, facciones, relaciones, rumores, logros, fabricación, banco…) */
import { terName } from "../features/realms.js";
import {
  MODULE_ID, t, tpl, enrich, escapeHTML, partyActors, candidateActors, defaultActor, setting, confirm, formatGameDate
} from "../core/utils.js";
import { enabled } from "../core/features.js";
import { getList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import {
  STATUSES, STATUS_ICONS, visibleQuests, getQuest, deleteQuest, upsertQuest, newQuest, setStatus,
  shareQuest, distributeRewards, progressObjective, effectiveRewards, deadlineText
} from "../features/quests.js";
import { standing, getRelations } from "../features/social.js";
import { knownRumors } from "../features/rumors.js";
import { recipesFor, recipeStatus, clientCraft, clientDowntime, activityStatus } from "../features/crafting.js";
import { resourcesPlayerView, changeResource, defById, describeEntries } from "../features/resources.js";
import { getBank, clientBank } from "../features/bank.js";
import { startTrade } from "../features/trade.js";
import { QuestEditor } from "./quest-editor.js";
import { AFMixin } from "./base.js";
import { customContext } from "./collections.js";
import { marketView, marketIsPublic } from "../features/economy-sim.js";
import { clocksView } from "../features/clocks.js";
import { getNetworks } from "../features/networks.js";
import { holdingsView, blueprintsView, clientBuild, clientUpgrade } from "../features/buildings.js";
import { NetworkEditor } from "./network-editor.js";
import { CalendarView } from "./calendar-view.js";
import { RealmMap } from "./realm-map.js";
import { realmsView, getTerritories, territoryView } from "../features/realms.js";
import { armiesView } from "../features/armies.js";
import { threatsView } from "../features/threats.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

const TABS = [
  { id: "quests", icon: "fa-scroll", feature: "quests" },
  { id: "factions", icon: "fa-flag", feature: "factions" },
  { id: "relations", icon: "fa-people-arrows", feature: "relations" },
  { id: "rumors", icon: "fa-ear-listen", feature: "rumors" },
  { id: "achievements", icon: "fa-trophy", feature: "achievements" },
  { id: "crafting", icon: "fa-hammer", feature: "crafting" },
  { id: "downtime", icon: "fa-mug-hot", feature: "downtime" },
  { id: "bank", icon: "fa-building-columns", feature: "bank" },
  { id: "market", icon: "fa-scale-unbalanced-flip", feature: "market" },
  { id: "clocks", icon: "fa-hourglass-half", feature: "clocks" },
  { id: "networks", icon: "fa-diagram-project", feature: "networks" },
  { id: "domains", icon: "fa-building", feature: "buildings" },
  { id: "resources", icon: "fa-cubes", feature: "resources" },
  { id: "realms", icon: "fa-chess-rook", feature: "realms" }
];

export class QuestLog extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["realms", "territories", "armies", "threats", "holdings", "resources", "calendar", "market", "clocks", "networks", "holdings", "blueprints", "simulation", "quests", "factions", "relations", "rumors", "achievements", "recipes", "downtime", "bank", "collections", "time"];

  static DEFAULT_OPTIONS = {
    id: "af-quest-log",
    classes: ["adventure-forge", "af-quest-log"],
    position: { width: 940, height: 720 },
    window: { title: "AF.Log.Title", icon: "fa-solid fa-book-open", resizable: true },
    actions: {
      afTab: QuestLog.#tab,
      openCalendar: () => CalendarView.open(),
      openRealmMap: (event, target) => RealmMap.open({ territoryId: target.dataset.terId, armyId: target.dataset.armyId, threatId: target.dataset.threatId, cityId: target.dataset.cityId }),
      resStep: QuestLog.#resStep,
      select: QuestLog.#select,
      newQuest: QuestLog.#newQuest,
      editQuest: QuestLog.#editQuest,
      deleteQuest: QuestLog.#deleteQuest,
      duplicateQuest: QuestLog.#duplicateQuest,
      toggleObjective: QuestLog.#toggleObjective,
      stepObjective: QuestLog.#stepObjective,
      toggleTrack: QuestLog.#toggleTrack,
      share: QuestLog.#share,
      distribute: QuestLog.#distribute,
      openDoc: QuestLog.#openDoc,
      toggleStatusFilter: QuestLog.#toggleStatusFilter,
      craft: QuestLog.#craft,
      downtime: QuestLog.#downtime,
      bank: QuestLog.#bank,
      trade: () => startTrade(),
      workshop: async () => (await import("./workshop.js")).Workshop.open(),
      mailbox: async () => (await import("./mailbox.js")).Mailbox.open(),
      playerHub: async () => (await import("./player-hub.js")).PlayerHub.open(),
      openNetwork: QuestLog.#openNetwork,
      buildHere: QuestLog.#buildHere,
      upgradeMine: QuestLog.#upgradeMine
    }
  };

  static PARTS = { main: { template: tpl("diary"), scrollable: [".af-quest-list", ".af-quest-detail", ".af-diary-pane"] } };

  _tab = "quests";
  _selected = null;
  _search = "";
  _hiddenStatuses = new Set(["failed"]);
  _actorId = null;

  static open(questId) {
    const app = foundry.applications.instances.get("af-quest-log") ?? new QuestLog();
    if (questId) { app._selected = questId; app._tab = "quests"; }
    app.render({ force: true });
    return app;
  }

  get actor() {
    return candidateActors().find(a => a.id === this._actorId) ?? defaultActor();
  }

  async _prepareContext() {
    const isGM = game.user.isGM;
    const tabs = TABS.filter(x => enabled(x.feature)).map(x => ({ ...x, label: t(`Log.Tab.${x.id}`), active: x.id === this._tab }));
    if (!tabs.some(x => x.active) && tabs.length) { this._tab = tabs[0].id; tabs[0].active = true; }
    const actor = this.actor;
    const ctx = {
      isGM, tab: this._tab, tabs, search: this._search,
      canTrade: enabled("trade") && !isGM,
      canWorkshop: enabled("professions") || enabled("harvest") || enabled("crafting"),
      canMail: enabled("mail") || enabled("families"),
      canCalendar: enabled("calendar"), gameDate: enabled("calendar") ? formatGameDate() : "",
      actor,
      actors: candidateActors().map(a => ({ id: a.id, name: a.name, selected: a.id === actor?.id }))
    };
    switch (this._tab) {
      case "quests": Object.assign(ctx, await this.#questsContext()); break;
      case "factions": ctx.factions = this.#factionsContext(); break;
      case "relations": ctx.relations = this.#relationsContext(); break;
      case "rumors": ctx.rumors = this.#rumorsContext(); break;
      case "achievements": ctx.achievements = this.#achievementsContext(); break;
      case "crafting": ctx.recipes = this.#craftingContext(actor); break;
      case "downtime": ctx.activities = getList("downtime").filter(a => a.enabled || isGM).map(a => ({ ...a, ...activityStatus(a, actor) })); break;
      case "resources": ctx.res = resourcesPlayerView(actor); ctx.resActor = actor?.name ?? ""; break;
      case "realms": {
        const ters = getTerritories().filter(x => isGM || x.visible);
        ctx.realmsList = realmsView().filter(r => isGM || r.visible).map(r => ({
          ...r, territoriesList: ters.filter(x => x.realmId === r.id).map(x => territoryView(x))
        }));
        ctx.armiesVisible = enabled("armies") ? armiesView().filter(a => isGM || a.visible) : [];
        ctx.threatsVisible = threatsView({ isGM });
        // Beneficios para el grupo de los edificios activos en territorios visibles
        const bps = getList("blueprints");
        const terIds = new Map(ters.map(x => [x.id, terName(x)]));
        ctx.partyBenefits = getList("holdings").filter(h => h.status === "active" && terIds.has(h.territoryId)).map(h => {
          const bp = bps.find(b => b.id === h.blueprintId);
          return bp?.partyBenefit ? { name: h.name, place: terIds.get(h.territoryId), text: bp.partyBenefit, territoryId: h.territoryId } : null;
        }).filter(Boolean);
        break;
      }
      case "bank": Object.assign(ctx, this.#bankContext(actor)); break;
      case "market": ctx.market = isGM || marketIsPublic() ? marketView() : null; break;
      case "clocks": ctx.clocks = clocksView({ forPlayers: !isGM }); break;
      case "networks": ctx.networks = getNetworks({ forPlayers: !isGM }).map(n => ({ id: n.id, name: n.name, type: n.type, count: n.nodes.filter(x => isGM || !x.hidden).length })); break;
      case "domains": {
        const ids = isGM ? null : candidateActors().map(a => a.id);
        ctx.holdings = holdingsView({ actorIds: ids });
        ctx.blueprints = blueprintsView(actor, { playerOnly: !isGM });
        break;
      }
    }
    return ctx;
  }

  /* ---------------- Misiones ---------------- */

  async #questsContext() {
    const isGM = game.user.isGM;
    const A = adapter();
    const quests = visibleQuests();
    const tracked = new Set(setting("trackedQuests"));
    const q = this._search.toLowerCase();
    const groups = STATUSES.filter(s => isGM || s !== "hidden").map(status => ({
      status,
      label: t(`Quest.Status.${status}`),
      icon: STATUS_ICONS[status],
      collapsed: this._hiddenStatuses.has(status),
      quests: quests.filter(x => x.status === status && (!q || x.title.toLowerCase().includes(q) || (x.category ?? "").toLowerCase().includes(q)))
        .sort((a, b) => (a.category ?? "").localeCompare(b.category ?? "") || a.title.localeCompare(b.title))
        .map(x => ({ ...x, selected: x.id === this._selected, tracked: tracked.has(x.id), searchKey: `${x.title} ${x.category ?? ""}`.toLowerCase(), deadline: deadlineText(x) }))
    }));
    if (!this._selected || !quests.some(x => x.id === this._selected)) this._selected = groups.flatMap(g => g.quests)[0]?.id ?? null;
    const sel = this._selected ? quests.find(x => x.id === this._selected) : null;
    if (!sel) return { groups, detail: null };
    const objectives = sel.objectives.filter(o => isGM || !o.hidden).map(o => ({ ...o, counter: o.target > 0 ? `${o.current}/${o.target}` : null }));
    const rewards = effectiveRewards(sel);
    const outcome = sel.outcomes?.find(o => o.id === sel.outcome);
    const factions = getList("factions");
    const all = visibleQuests();
    return {
      groups,
      detail: {
        ...sel,
        statusLabel: t(`Quest.Status.${sel.status}`),
        statusIcon: STATUS_ICONS[sel.status],
        descriptionHTML: await enrich(sel.description),
        gmNotesHTML: isGM ? await enrich(sel.gmNotes) : "",
        objectives,
        progress: objectives.length ? Math.round(100 * objectives.filter(o => o.done).length / objectives.length) : null,
        rewards,
        currencyText: rewards.currency ? A.formatMoney(rewards.currency) : null,
        reputation: (rewards.reputation ?? []).map(r => ({ ...r, name: factions.find(f => f.id === r.factionId)?.name ?? "?" })),
        resRewards: enabled("resources") ? (rewards.resources ?? []).map(e => ({ text: describeEntries([e]), color: defById(e.resourceId)?.color })).filter(e => e.text) : [],
        hasRewards: !!(rewards.items?.length || rewards.currency || rewards.xp || rewards.other || rewards.reputation?.length || (enabled("resources") && rewards.resources?.length)),
        tracked: setting("trackedQuests").includes(sel.id),
        deadline: deadlineText(sel),
        outcomeLabel: outcome?.label ?? null,
        assigneeNames: (sel.assignees ?? []).map(id => game.actors.get(id)?.name).filter(Boolean).join(", "),
        requiresNames: isGM ? (sel.requires ?? []).map(id => all.find(x => x.id === id || x.page.id === id)?.title ?? id).join(", ") : "",
        custom: customContext("quest", sel.custom, { forPlayer: !isGM }).filter(c => c.value !== "" && c.value !== false),
        statusOptions: STATUSES.map(s => ({ value: s, label: t(`Quest.Status.${s}`), selected: s === sel.status }))
      }
    };
  }

  /* ---------------- Otras pestañas ---------------- */

  #viewActors() {
    return game.user.isGM ? partyActors() : candidateActors();
  }

  #factionsContext() {
    const actors = this.#viewActors();
    return getList("factions").filter(f => game.user.isGM || !f.hidden).map(f => ({
      ...f,
      standings: actors.map(a => ({ name: a.name, img: a.img, ...standing(f.rep?.[a.id]) }))
    }));
  }

  #relationsContext() {
    const actors = this.#viewActors();
    const rel = getRelations();
    return Object.entries(rel).filter(([, r]) => game.user.isGM || !r.hidden).map(([npcId, r]) => {
      const npc = game.actors.get(npcId);
      if (!npc) return null;
      return {
        id: npcId, name: npc.name, img: npc.img, hidden: r.hidden, notes: r.notes,
        standings: actors.map(a => ({ name: a.name, img: a.img, ...standing(r.values?.[a.id]) }))
      };
    }).filter(Boolean);
  }

  #rumorsContext() {
    const ids = this.#viewActors().map(a => a.id);
    const list = game.user.isGM ? getList("rumors") : knownRumors(ids);
    return list.map(r => ({ ...r, truthLabel: t(`Rumor.Truth${r.truth === "true" ? "True" : r.truth === "false" ? "False" : "Partial"}`) }));
  }

  #achievementsContext() {
    const actors = this.#viewActors();
    return getList("achievements").map(a => {
      const holders = actors.filter(x => a.awarded?.[x.id]);
      return { ...a, holders: holders.map(h => h.name).join(", "), earned: holders.length > 0, secret: a.hidden && !holders.length && !game.user.isGM };
    });
  }

  static async #resStep(event, target) {
    const c = target.closest("[data-res-cell]");
    const def = defById(c.dataset.defId);
    const step = (10 ** -(Math.max(0, Number(def?.decimals) || 0))) * (event.shiftKey ? 10 : 1);
    await changeResource(c.dataset.defId, c.dataset.owner, { delta: Number(target.dataset.dir) * step }).catch(err => ui.notifications.error(err.message));
  }

  #craftingContext(actor) {
    return recipesFor(actor).map(r => {
      const st = recipeStatus(r, actor);
      return { ...r, ...st, resultName: r.result?.name ?? r.name };
    });
  }

  #bankContext(actor) {
    const A = adapter();
    const acc = actor ? getBank().accounts[actor.id] : null;
    return {
      balance: A.formatMoney(acc?.balance ?? 0),
      loans: (acc?.loans ?? []).map(l => ({ ...l, principalText: A.formatMoney(l.principal) })),
      funds: actor ? A.formatMoney(A.getFunds(actor)) : null
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const el = this.element;
    for (const input of el.querySelectorAll("[data-res-value]")) {
      input.addEventListener("change", ev => {
        const c = ev.currentTarget.closest("[data-res-cell]");
        changeResource(c.dataset.defId, c.dataset.owner, { set: Number(ev.currentTarget.value) || 0 }).catch(err => ui.notifications.error(err.message));
      });
    }
    el.querySelector("[data-quest-search]")?.addEventListener("input", ev => {
      this._search = ev.currentTarget.value;
      const q = this._search.toLowerCase();
      for (const li of el.querySelectorAll("[data-quest-row]")) li.hidden = !!q && !li.dataset.search.includes(q);
    });
    el.querySelector("[data-status-select]")?.addEventListener("change", ev => setStatus(this._selected, ev.currentTarget.value));
    el.querySelector("[data-select-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this.render(); });
  }

  /* ---------------- Acciones ---------------- */

  static #tab(event, target) { this._tab = target.dataset.tab; this.render(); }
  static #select(event, target) { this._selected = target.closest("[data-quest-id]").dataset.questId; this.render(); }

  static #toggleStatusFilter(event, target) {
    const s = target.dataset.status;
    if (this._hiddenStatuses.has(s)) this._hiddenStatuses.delete(s);
    else this._hiddenStatuses.add(s);
    this.render();
  }

  static async #newQuest() {
    const q = await upsertQuest(newQuest());
    this._selected = q.id;
    new QuestEditor({ questId: q.id }).render({ force: true });
  }

  static #editQuest() {
    if (this._selected) new QuestEditor({ questId: this._selected }).render({ force: true });
  }

  static async #deleteQuest() {
    const q = getQuest(this._selected);
    if (!q) return;
    if (!(await confirm(t("Quest.Delete"), t("Quest.ConfirmDelete", { title: escapeHTML(q.title) })))) return;
    await deleteQuest(q.id);
    this._selected = null;
  }

  static async #duplicateQuest() {
    const q = getQuest(this._selected);
    if (!q) return;
    const copy = await upsertQuest({ ...foundry.utils.deepClone({ ...q, page: null }), id: null, title: `${q.title} (${t("Common.Copy")})`, status: "hidden", rewardsGiven: false });
    this._selected = copy.id;
  }

  static async #toggleObjective(event, target) {
    if (!game.user.isGM) return;
    const oid = target.closest("[data-objective-id]").dataset.objectiveId;
    const q = getQuest(this._selected);
    const o = q?.objectives.find(x => x.id === oid);
    if (!o) return;
    await progressObjective(q.id, oid, o.target > 0 ? (o.done ? -o.target : o.target) : 0);
  }

  static async #stepObjective(event, target) {
    event.stopPropagation();
    if (!game.user.isGM) return;
    const oid = target.closest("[data-objective-id]").dataset.objectiveId;
    await progressObjective(this._selected, oid, Number(target.dataset.delta) || 1);
  }

  static async #toggleTrack(event, target) {
    const id = target.closest("[data-quest-id]")?.dataset.questId ?? this._selected;
    const list = new Set(setting("trackedQuests"));
    if (list.has(id)) list.delete(id); else list.add(id);
    await game.settings.set(MODULE_ID, "trackedQuests", [...list]);
    Hooks.callAll(`${MODULE_ID}.questsChanged`);
    this.render();
  }

  static async #share() {
    const q = getQuest(this._selected);
    if (q) await shareQuest(q);
  }

  static async #distribute() {
    const q = getQuest(this._selected);
    if (!q) return;
    if (q.rewardsGiven && !(await confirm(t("Quest.Distribute"), t("Quest.AlreadyGiven")))) return;
    await distributeRewards(q);
  }

  static async #openDoc(event, target) {
    if (!target.dataset.uuid) return;   // quien encarga puede venir de otro mundo y no tener ficha aquí
    const doc = await fromUuid(target.dataset.uuid);
    if (!doc) return ui.notifications.warn(t("Errors.NotFound"));
    if (doc.testUserPermission && !doc.testUserPermission(game.user, "LIMITED")) return ui.notifications.warn(t("Errors.NoPermission"));
    doc.sheet.render({ force: true });
  }

  static async #craft(event, target) {
    const actor = this.actor;
    const r = getList("recipes").find(x => x.id === target.closest("[data-recipe-id]").dataset.recipeId);
    if (!actor) return ui.notifications.warn(t("Errors.NoActor"));
    if (r) await clientCraft(r, actor);
    this.render();
  }

  static async #downtime(event, target) {
    const actor = this.actor;
    const a = getList("downtime").find(x => x.id === target.closest("[data-activity-id]").dataset.activityId);
    if (!actor) return ui.notifications.warn(t("Errors.NoActor"));
    if (a) await clientDowntime(a, actor);
  }

  static #openNetwork(event, target) {
    new NetworkEditor({ networkId: target.closest("[data-net-id]").dataset.netId }).render({ force: true });
  }

  static async #buildHere(event, target) {
    const actor = this.actor;
    if (!actor && !game.user.isGM) return ui.notifications.warn(t("Errors.NoActor"));
    await clientBuild({ blueprintId: target.closest("[data-blueprint-id]").dataset.blueprintId, payerUuid: actor?.uuid ?? null, ownerId: actor?.id ?? "" });
    this.render();
  }

  static async #upgradeMine(event, target) {
    await clientUpgrade(target.closest("[data-holding-id]").dataset.holdingId, this.actor);
    this.render();
  }

  static async #bank(event, target) {
    const actor = this.actor;
    if (!actor) return ui.notifications.warn(t("Errors.NoActor"));
    const op = target.dataset.op;
    const row = target.closest("[data-bank-row]");
    const amount = Number(row?.querySelector("input[type=number]")?.value) || 0;
    await clientBank(op, actor, amount, target.closest("[data-loan-id]")?.dataset.loanId ?? null);
    this.render();
  }
}

