/**
 * Taller: la ventana de oficios para jugadores y GM.
 *  - Oficios: niveles del personaje y fuentes de recolección del lugar donde está el grupo.
 *  - Proyectos: empezar recetas en modo proyecto (con material especial) y trabajar en los proyectos abiertos.
 *  - Despiece: criaturas derrotadas de la escena; tasar, elegir cómo murió y despiezar.
 *  - Equipo: durabilidad del equipo del personaje, reparar (GM) y desguazar objetos.
 */
import { terName } from "../features/realms.js";
import { panelAllowed, currentPhase } from "../features/phases.js";
import { t, tpl, MODULE_ID, getDragData, dialogClasses } from "../core/utils.js";
import { getList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { AFMixin } from "./base.js";
import { getProfessions, profView, nodesAt, clientGather, toolBonus, eatMeal, wellFedOf, depletionView } from "../features/professions.js";
import { workplaceOptions, currentWorkplace } from "../features/workplace.js";
import { harvestPlan, clientHarvest, clientAppraise, harvested, tableFor, creatureTypeKey } from "../features/harvest.js";
import { getProjects, projectView, clientStartProject, clientWork, clientScrap, clientSalvage, getMaterials } from "../features/projects.js";
import { recipesFor, recipeStatus, clientLearnSchematic } from "../features/crafting.js";
import { durabilityView } from "../features/durability.js";
import { getCompanions, companionView, companionAction, clientTrain } from "../features/companions.js";
import { upgradeView, clientUpgrade, getUpgrades } from "../features/upgrades.js";
import { injuryView, healInjury } from "../features/injuries.js";
import { curseOf, curseItem, revealCurse, liftCurse } from "../features/curses.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class Workshop extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-workshop",
    classes: ["adventure-forge", "af-workshop"],
    position: { width: 860, height: 720 },
    window: { title: "AF.Workshop.Title", icon: "fa-solid fa-hammer", resizable: true },
    actions: {
      afTab: Workshop.#tab, gather: Workshop.#gather, start: Workshop.#start, projectWork: Workshop.#work, projectScrap: Workshop.#scrap,
      pickCorpse: Workshop.#pickCorpse, appraise: Workshop.#appraise, harvest: Workshop.#harvest, salvage: Workshop.#salvage,
      companion: Workshop.#companion, train: Workshop.#train, upgrade: Workshop.#upgrade,
      healInjury: async function (event, target) { await healInjury(this.actor, target.dataset.injury); this.render(); },
      curse: Workshop.#curse,
      eat: async function (event, target) { const it = this.actor?.items.get(target.closest("[data-item]").dataset.item); if (it) { await eatMeal(this.actor, it); this.render(); } },
      mixAdd: function (event, target) { const id = target.closest("[data-item]").dataset.item; this._mix ??= []; if (this._mix.length < 6) this._mix.push(id); this.render(); },
      mixRemove: function (event, target) { this._mix.splice(Number(target.dataset.index), 1); this.render(); },
      mixClear: function () { this._mix = []; this.render(); },
      mixKind: function (event, target) { this._mixKind = target.dataset.kind; this.render(); },
      mixBrew: async function () {
        const actor = this.actor; if (!actor || !this._mix?.length) return;
        const { clientMix } = await import("../features/essences.js");
        const items = this._mix.map(id => actor.items.get(id)).filter(Boolean);
        // Un mismo objeto puede ir varias veces si tiene cantidad suficiente; aquí se usa una unidad por hueco
        const res = await clientMix(actor, items, { kind: this._mixKind ?? "potion", name: this.element.querySelector("[name=mixName]")?.value ?? "" });
        if (res) { this._mix = []; ui.notifications.info(res.ok ? t("Essence.MadeShort", { item: res.name }) : t("Essence.FailedShort")); }
        this.render();
      },
      preserve: async function (event, target) { const it = this.actor?.items.get(target.closest("[data-item]").dataset.item); if (it) { try { const { clientPreserve } = await import("../features/timeflow.js"); await clientPreserve(it); } catch (err) { ui.notifications.warn(err.message); } this.render(); } },
      learn: async function (event, target) { const it = this.actor?.items.get(target.closest("[data-item]").dataset.item); if (it) { try { await clientLearnSchematic(this.actor, it); } catch (err) { ui.notifications.warn(err.message); } this.render(); } }
    }
  };
  static PARTS = { main: { template: tpl("workshop") } };
  static refreshOn = ["professions", "gatherNodes", "harvestTables", "materials", "craftProjects", "recipes", "territories", "exploration", "forge", "companions", "upgrades"];

  _tab = "professions";
  _actorId = null;
  _corpse = null;
  _death = "normal";
  _appraised = {};

  static open({ tab, corpse } = {}) {
    if (!panelAllowed("workshop")) { ui.notifications.warn(t("Phase.Locked", { phase: t(`Phase.Name.${currentPhase()}`) })); return null; }
    const app = foundry.applications.instances.get("af-workshop") ?? new Workshop();
    if (tab) app._tab = tab;
    if (corpse) app._corpse = corpse;
    return app.render({ force: true });
  }

  /** Personajes elegibles: los del jugador; para el GM, los de los jugadores o, si no hay, cualquier actor que no sea de la Forja. */
  static candidates() {
    if (!game.user.isGM) return game.actors.filter(a => a.isOwner && !a.getFlag(MODULE_ID, "kind"));
    const pcs = game.actors.filter(a => (a.hasPlayerOwner || a.type === "character") && !a.getFlag(MODULE_ID, "kind"));
    return pcs.length ? pcs : game.actors.filter(a => !a.getFlag(MODULE_ID, "kind"));
  }

  get actor() {
    const mine = Workshop.candidates();
    return game.actors.get(this._actorId) ?? game.user.character ?? mine[0] ?? null;
  }

  async _prepareContext() {
    const actor = this.actor;
    const isGM = game.user.isGM;
    const choices = Workshop.candidates().map(a => ({ id: a.id, name: a.name, selected: a.id === actor?.id }));
    const tabs = [
      { id: "professions", icon: "fa-screwdriver-wrench", on: enabled("professions") },
      { id: "projects", icon: "fa-toolbox", on: enabled("crafting") },
      { id: "harvest", icon: "fa-drumstick-bite", on: enabled("harvest") },
      { id: "alchemy", icon: "fa-flask-vial", on: opt("crafting.essences") },
      { id: "equipment", icon: "fa-shield-halved", on: enabled("durability") || enabled("crafting") || enabled("upgrades") || enabled("curses") || opt("armies.injuries") },
      { id: "companions", icon: "fa-paw", on: enabled("companions") }
    ].filter(x => x.on).map(x => ({ ...x, label: t(`Workshop.Tab.${x.id}`), active: x.id === this._tab }));
    if (!tabs.some(x => x.active) && tabs.length) { this._tab = tabs[0].id; tabs[0].active = true; }
    const ctx = { isGM, actor: actor ? { id: actor.id, name: actor.name, img: actor.img } : null, choices, tabs, tab: this._tab };
    if (!actor) return ctx;

    if (this._tab === "professions") {
      ctx.profs = getProfessions().map(p => { const v = profView(p, actor); const tb = toolBonus(p, actor); return { ...v, kindLabel: t(`Prof.Kind.${p.kind}`), tools: tb.have.join(", "), missingTools: tb.missing.join(", ") }; });
      const { getParty } = await import("../features/exploration.js");
      const terId = getParty().territoryId;
      const ter = getList("territories").find(x => x.id === terId);
      ctx.place = terName(ter) || "";
      ctx.nodes = (await nodesAt(terId, { actor })).map(n => ({ ...n, disabled: n.locked || n.noUses }));
      ctx.depletion = opt("professions.depletion") && terId ? depletionView(terId) : null;
      if (opt("professions.spoilage")) {
        const { spoilState } = await import("../features/timeflow.js");
        ctx.perishables = actor.items.map(i => ({ i, s: spoilState(i) })).filter(x => x.s).map(({ i, s }) => ({ id: i.id, name: i.name, img: i.img, ...s })).sort((a, b) => a.days - b.days).slice(0, 20);
      }
      if (opt("professions.meals")) {
        const fed = wellFedOf(actor);
        ctx.mealsOn = true;
        ctx.wellFed = fed ? { name: fed.name, effect: fed.effect } : null;
        ctx.meals = actor.items.filter(i => i.getFlag(MODULE_ID, "meal")).map(i => ({ id: i.id, name: i.name, img: i.img, effect: i.getFlag(MODULE_ID, "meal"), qty: adapter().getQuantity?.(i) ?? 1 }));
      }
    }
    if (this._tab === "projects") {
      ctx.recipes = recipesFor(actor).filter(r => r.mode === "project").map(r => {
        const st = recipeStatus(r, actor);
        const prof = getProfessions().find(p => p.id === r.professionId);
        const lvl = prof ? profView(prof, actor).level : null;
        return { id: r.id, name: r.name, img: r.result?.img || r.img || prof?.img || "icons/svg/item-bag.svg", ready: st.ready && (!prof || lvl >= Number(r.minLevel || 0)), ingredients: st.ingredients, prof: prof?.name ?? "", minLevel: r.minLevel, target: r.progressTarget || 3, materialSlot: Number(r.materialUnits) > 0, materialUnits: r.materialUnits };
      });
      ctx.materials = getMaterials().map(m => ({ id: m.id, name: m.name, category: t(`Material.Cat.${m.category}`) }));
      for (const r of ctx.recipes) for (const i of r.ingredients ?? []) if (String(i.name).startsWith("@")) i.name = t("Tag.AnyOf", { tag: t(`Tag.${String(i.name).slice(1).toLowerCase()}`) });
      if (opt("crafting.workplace")) ctx.workplaces = workplaceOptions(actor, "*", currentWorkplace()).map(o => ({ ...o, label: `${o.label} (${o.mod > 0 ? "+" : ""}${o.mod})` }));
      if (opt("crafting.schematics")) {
        const recipes = getList("recipes");
        ctx.schematics = actor.items.filter(i => i.getFlag(MODULE_ID, "schematic")).map(i => {
          const r = recipes.find(x => x.id === i.getFlag(MODULE_ID, "schematic"));
          return { id: i.id, name: i.name, img: i.img, recipe: r?.name ?? "?", known: !!r && (r.known ?? []).includes(actor.id) };
        });
      }
      ctx.projects = getProjects().filter(p => p.status === "active").map(projectView);
    }
    if (this._tab === "alchemy") {
      const { essencesOf, planMixture, ESSENCE_ICONS, MAX_INGREDIENTS } = await import("../features/essences.js");
      const icon = e => ({ key: e, icon: ESSENCE_ICONS[e], label: t(`Essence.Name.${e}`) });
      this._mix = (this._mix ?? []).filter(id => actor.items.get(id));
      const kind = this._mixKind ?? "potion";
      ctx.ingredients = actor.items.map(i => ({ i, e: essencesOf(i) })).filter(x => x.e.length).map(({ i, e }) => ({ id: i.id, name: i.name, img: i.img, qty: adapter().getQuantity?.(i) ?? 1, essences: e.map(icon), used: this._mix.filter(x => x === i.id).length }))
        .map(x => ({ ...x, canAdd: this._mix.length < MAX_INGREDIENTS && x.used < x.qty }));
      const bench = this._mix.map(id => actor.items.get(id)).filter(Boolean);
      const plan = planMixture(bench.map(i => ({ name: i.name, essences: essencesOf(i) })), { kind });
      ctx.mix = { kind, potion: kind === "potion", bomb: kind === "bomb", slots: Array.from({ length: MAX_INGREDIENTS }, (_, n) => bench[n] ? { index: n, name: bench[n].name, img: bench[n].img, essences: essencesOf(bench[n]).map(icon) } : { index: n, empty: true }),
        effects: plan.effects, dc: plan.dc, value: plan.value ? adapter().formatMoney(plan.value) : "", hours: plan.hours, valid: plan.valid, leftover: plan.leftover ? icon(plan.leftover) : null, wasted: plan.wasted, has: bench.length > 0 };
    }
    if (this._tab === "harvest") {
      const tokens = (canvas?.tokens?.placeables ?? []).filter(tk => tk.actor && adapter().isDefeated(tk.actor, tk.combatant));
      ctx.corpses = tokens.map(tk => ({ uuid: tk.actor.uuid, name: tk.name, img: tk.document.texture?.src ?? tk.actor.img, done: harvested(tk.actor), table: tableFor(tk.actor)?.name ?? "", active: tk.actor.uuid === this._corpse }));
      const corpseTk = tokens.find(tk => tk.actor.uuid === this._corpse);
      const corpse = this._corpse ? (corpseTk?.actor ?? await fromUuid(this._corpse)) : null;
      if (corpse) {
        const appraised = !!this._appraised[this._corpse];
        const plan = harvestPlan(corpse, { death: this._death, appraised });
        ctx.corpse = {
          uuid: corpse.uuid, name: corpseTk?.name ?? corpse.name, img: corpseTk?.document.texture?.src ?? corpse.img, done: harvested(corpse), type: creatureTypeKey(corpse) ? t(`Harvest.Type.${creatureTypeKey(corpse)}`) : "—",
          level: plan.level, table: plan.table?.name ?? "", appraiseDC: plan.appraiseDC, appraised: appraised && opt("harvest.appraise"), appraiseOn: opt("harvest.appraise"), since: plan.since,
          deaths: ["clean", "normal", "violent"].map(k => ({ key: k, label: t(`Harvest.Death.${k}`), active: k === this._death })),
          entries: plan.entries.map(e => ({ ...e, showDC: appraised || isGM, keepLabel: t(`Harvest.Keep.${e.keep}`), useLabel: e.use ? t(`Harvest.Use.${e.use}`) : "" }))
        };
      }
    }
    if (this._tab === "companions") {
      ctx.companions = getCompanions().filter(c => c.ownerId === actor.id).map(c => companionView(c, { isGM }));
    }
    if (this._tab === "equipment") {
      ctx.injuries = opt("armies.injuries") ? injuryView(actor) : [];
      ctx.cursesOn = enabled("curses");
      if (ctx.cursesOn) ctx.curseItems = actor.items.filter(i => isGM || curseOf(i)?.revealed).slice(0, 80).map(i => {
        const c = curseOf(i);
        return { uuid: i.uuid, name: i.name, img: i.img, cursed: !!c, revealed: !!c?.revealed, effect: c && (isGM || c.revealed) ? `${c.effect} (${c.trigger}) · ${c.removal}` : "" };
      }).filter(i => isGM ? true : i.cursed);
      ctx.upgradesOn = enabled("upgrades") && getUpgrades().length > 0;
      if (ctx.upgradesOn) ctx.upgradable = upgradeView(actor).map(u => ({ ...u, focus: !!this._focus && u.uuid.endsWith(`.${this._focus}`) }));
      ctx.durabilityOn = enabled("durability");
      ctx.gear = durabilityView([actor])[0]?.items ?? [];
      ctx.salvageable = enabled("crafting") ? actor.items.filter(i => adapter().isLootable?.(i) ?? true).slice(0, 60).map(i => ({ uuid: i.uuid, name: i.name, img: i.img, crafted: !!i.getFlag(MODULE_ID, "crafted") })) : [];
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[data-ws-actor]")?.addEventListener("change", ev => { this._actorId = ev.currentTarget.value; this.render(); });
    this.element.querySelector("[data-workplace]")?.addEventListener("change", ev => game.settings.set(MODULE_ID, "workplace", ev.currentTarget.value));
    // Arrastrar y soltar objetos del sistema: esquema → aprender, comida → comer, perecedero → conservar, zona de desguace → desguazar
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = getDragData(event);
    if (data?.type !== "Item") return;
    const item = await fromUuid(data.uuid);
    const actor = this.actor;
    if (!item || !actor) return;
    if (item.parent?.id !== actor.id) return ui.notifications.warn(t("Errors.DropOwnItem"));
    const F = k => item.getFlag?.(MODULE_ID, k);
    try {
      if (event.target.closest?.("[data-ws-drop=bench]")) {
        const { essencesOf } = await import("../features/essences.js");
        if (!essencesOf(item).length) return ui.notifications.warn(t("Essence.NoEssence"));
        this._mix ??= []; if (this._mix.length < 6) this._mix.push(item.id);
      } else if (event.target.closest?.("[data-ws-drop=salvage]")) {
        if (await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Salvage.Title") }, content: `<p>${t("Salvage.Confirm", { item: item.name })}</p>` })) await clientSalvage(item, actor);
      } else if (F("schematic") && opt("crafting.schematics")) await clientLearnSchematic(actor, item);
      else if (F("meal") && opt("professions.meals")) await eatMeal(actor, item);
      else if (F("spoilsAt") && !F("preserved") && opt("professions.spoilage")) { const { clientPreserve } = await import("../features/timeflow.js"); await clientPreserve(item); }
      else if (enabled("upgrades")) { this._tab = "equipment"; this._focus = item.id; }
      else return ui.notifications.info(t("Workshop.DropNothing"));
    } catch (err) { ui.notifications.warn(err.message); }
    this.render();
  }

  static #tab(event, target) { this._tab = target.dataset.tab; this.render(); }
  static async #gather(event, target) {
    const node = getList("gatherNodes").find(n => n.id === target.closest("[data-node]").dataset.node);
    if (node && this.actor) { await clientGather(node, this.actor); this.render(); }
  }
  static async #start(event, target) {
    const row = target.closest("[data-recipe]");
    const recipe = getList("recipes").find(r => r.id === row.dataset.recipe);
    const mat = row.querySelector("[data-material]")?.value ?? "";
    if (recipe && this.actor) { try { await clientStartProject(recipe, this.actor, mat); } catch (err) { ui.notifications.warn(err.message); } this.render(); }
  }
  static async #work(event, target) {
    const p = getProjects().find(x => x.id === target.closest("[data-project]").dataset.project);
    if (p && this.actor) { await clientWork(p, this.actor); this.render(); }
  }
  static async #scrap(event, target) {
    const p = getProjects().find(x => x.id === target.closest("[data-project]").dataset.project);
    if (!p || !this.actor) return;
    const ok = await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Project.Scrap") }, content: `<p>${t("Project.ScrapConfirm", { item: p.name })}</p>` });
    if (ok) { await clientScrap(p, this.actor); this.render(); }
  }
  static #pickCorpse(event, target) {
    if (target.dataset.death) this._death = target.dataset.death; else this._corpse = target.dataset.uuid;
    this.render();
  }
  static async #appraise() {
    const corpse = await fromUuid(this._corpse);
    if (!corpse || !this.actor) return;
    const ok = await clientAppraise(corpse, this.actor, tableFor(corpse));
    this._appraised[this._corpse] = ok;
    if (!ok) ui.notifications.info(t("Harvest.AppraiseFail"));
    this.render();
  }
  static async #harvest() {
    const corpse = await fromUuid(this._corpse);
    if (!corpse || !this.actor) return;
    const skip = [...this.element.querySelectorAll("[data-skip]:not(:checked)")].map(i => i.dataset.skip);
    await clientHarvest(corpse, this.actor, { death: this._death, appraised: !!this._appraised[this._corpse], skip });
    this.render();
  }
  static async #companion(event, target) {
    const box = target.closest("[data-companion]");
    const c = getCompanions().find(x => x.id === box?.dataset.companion);
    if (!c) return;
    const value = target.dataset.value ?? (target.dataset.from ? box.querySelector(`[name=${target.dataset.from}]`)?.value : "") ?? "";
    await companionAction(c, target.dataset.op, { value });
    this.render();
  }
  static async #train(event, target) {
    const box = target.closest("[data-companion]");
    const c = getCompanions().find(x => x.id === box?.dataset.companion);
    if (!c) return;
    await clientTrain(c, box.querySelector("[name=learn]")?.value ?? "");
    this.render();
  }
  static async #upgrade(event, target) {
    const row = target.closest("[data-item-uuid]");
    const item = await fromUuid(row.dataset.itemUuid);
    const id = row.querySelector("[name=upgrade]")?.value;
    if (!item || !id || !this.actor) return;
    const ok = await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Upgrade.Title") }, content: `<p>${t("Upgrade.Confirm", { item: item.name, cost: row.dataset.cost })}</p>` });
    if (ok) { await clientUpgrade(item, this.actor, id); this.render(); }
  }
  static async #curse(event, target) {
    const item = await fromUuid(target.closest("[data-item-uuid]").dataset.itemUuid);
    if (!item || !game.user.isGM) return;
    const op = target.dataset.op;
    if (op === "apply") await curseItem(item); else if (op === "reveal") await revealCurse(item); else if (op === "lift") await liftCurse(item);
    this.render();
  }
  static async #salvage(event, target) {
    const item = await fromUuid(target.closest("[data-item-uuid]").dataset.itemUuid);
    if (!item || !this.actor) return;
    const ok = await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Salvage.Title") }, content: `<p>${t("Salvage.Confirm", { item: item.name })}</p>` });
    if (ok) { await clientSalvage(item, this.actor); this.render(); }
  }
}
