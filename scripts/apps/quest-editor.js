/* Editor de misiones (sólo GM): general, objetivos, recompensas, ramas y cadenas, notas */
import { t, tpl, getDragData, readForm, toArray, randomId, editImage, enrich, partyActors, worldTime, secondsPerDay } from "../core/utils.js";
import { getList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getQuest, getQuests, upsertQuest, STATUSES } from "../features/quests.js";
import { forgeActors, makeEntry } from "../features/forge.js";
import { AFMixin } from "./base.js";
import { customContext } from "./collections.js";
import { entriesContext, getDefs, newEntry } from "../features/resources.js";
import { enabled } from "../core/features.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const TRIGGERS = ["", "item", "kill", "region", "talk", "custom"];

export class QuestEditor extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["adventure-forge", "af-quest-editor"],
    position: { width: 760, height: 840 },
    window: { icon: "fa-solid fa-feather-pointed", resizable: true },
    form: { handler: QuestEditor.#onSubmit, submitOnChange: false, closeOnSubmit: false },
    actions: {
      afTab: QuestEditor.#tab,
      addObjective: QuestEditor.#addObjective,
      removeObjective: QuestEditor.#removeObjective,
      moveObjective: QuestEditor.#moveObjective,
      removeReward: QuestEditor.#removeReward,
      addReputation: QuestEditor.#addReputation,
      addResReward: QuestEditor.#addResReward,
      removeResReward: QuestEditor.#removeResReward,
      removeReputation: QuestEditor.#removeReputation,
      addOutcome: QuestEditor.#addOutcome,
      removeOutcome: QuestEditor.#removeOutcome,
      removeOutcomeItem: QuestEditor.#removeOutcomeItem,
      removeGiver: QuestEditor.#removeGiver,
      removeJournal: QuestEditor.#removeJournal,
      clearDeadline: QuestEditor.#clearDeadline,
      editImage: QuestEditor.#editImage,
      saveClose: QuestEditor.#saveClose
    }
  };

  static PARTS = { form: { template: tpl("quest-editor"), scrollable: [".af-scroll"] } };

  _tab = "general";

  constructor(options = {}) {
    super({ ...options, id: `af-quest-editor-${String(options.questId).replace(/\W/g, "-")}` });
    this.questId = options.questId;
    this.quest = getQuest(options.questId);
    if (this.quest) delete this.quest.page;
  }

  get title() { return `${t("Quest.Edit")}: ${this.quest?.title ?? ""}`; }

  _canRender(options) {
    if (!this.quest) { ui.notifications.warn(t("Errors.NotFound")); return false; }
    return super._canRender?.(options);
  }

  async _prepareContext() {
    const q = this.quest;
    const factions = getList("factions");
    const others = getQuests().filter(x => x.id !== q.id).map(x => ({ id: x.id, title: x.title }));
    const party = partyActors();
    const spd = secondsPerDay();
    return {
      q,
      tab: this._tab,
      currency: adapter().currencyLabel(),
      statuses: STATUSES.map(s => ({ value: s, label: t(`Quest.Status.${s}`), selected: s === q.status })),
      objectives: q.objectives.map(o => ({
        ...o,
        triggers: TRIGGERS.map(v => ({ value: v, label: v ? t(`Quest.Trigger.${v}`) : "—", selected: v === (o.trigger?.type ?? "") }))
      })),
      reputation: (q.rewards.reputation ?? []).map((r, i) => ({ ...r, index: i, factions: factions.map(f => ({ value: f.id, label: f.name, selected: f.id === r.factionId })) })),
      hasFactions: factions.length > 0,
      resRewards: entriesContext(q.rewards.resources ?? []),
      hasResources: enabled("resources") && getDefs().length > 0,
      outcomes: (q.outcomes ?? []).map(o => ({
        ...o,
        rewards: { currency: 0, xp: 0, other: "", items: [], ...(o.rewards ?? {}) },
        unlockOptions: others.map(x => ({ ...x, selected: o.unlocks?.includes(x.id) }))
      })),
      requireOptions: others.map(x => ({ ...x, selected: q.requires?.includes(x.id) })),
      assignees: party.map(a => ({ id: a.id, name: a.name, img: a.img, checked: q.assignees?.includes(a.id) })),
      boards: [{ value: "", label: "—" }, ...forgeActors("board").map(b => ({ value: b.id, label: b.name, selected: b.id === q.board }))],
      deadlineDays: q.deadline ? Math.round(((q.deadline - worldTime()) / spd) * 10) / 10 : "",
      custom: customContext("quest", q.custom)
    };
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const PM = foundry.applications.elements?.HTMLProseMirrorElement;
    for (const holder of this.element.querySelectorAll("[data-editor]")) {
      const name = holder.dataset.editor;
      const value = foundry.utils.getProperty(this.quest, name) ?? "";
      let input;
      try {
        input = PM.create({ name, value, enriched: await enrich(value), toggled: false, height: 240 });
      } catch {
        input = document.createElement("textarea");
        input.name = name;
        input.rows = 8;
        input.value = value;
      }
      holder.replaceChildren(input);
    }
  }

  /** Copia los valores visibles del formulario al borrador. */
  #sync() {
    if (!this.element) return;
    const data = readForm(this.element);
    const q = this.quest;
    for (const key of ["title", "status", "category", "location", "level", "description", "gmNotes", "board"]) {
      if (key in data) q[key] = data[key] ?? "";
    }
    if ("failOnDeadline" in data) q.failOnDeadline = !!data.failOnDeadline;
    if ("deadlineDays" in data) {
      const d = data.deadlineDays;
      q.deadline = d === null || d === "" ? null : worldTime() + Number(d) * secondsPerDay();
    }
    if (data.objectives) {
      q.objectives = toArray(data.objectives).map(o => ({
        id: o.id || randomId(), text: o.text ?? "", done: !!o.done, hidden: !!o.hidden,
        current: Number(o.current) || 0, target: Number(o.target) || 0,
        trigger: { type: o.triggerType ?? "", value: o.triggerValue ?? "" }
      }));
    }
    if (data.rewards) {
      const r = data.rewards;
      q.rewards.currency = Number(r.currency) || 0;
      q.rewards.xp = Number(r.xp) || 0;
      q.rewards.other = r.other ?? "";
      q.rewards.choice = !!r.choice;
      const qtys = toArray(r.items);
      q.rewards.items.forEach((it, i) => { if (qtys[i]?.qty) it.qty = Math.max(1, Number(qtys[i].qty)); });
      if (r.reputation) q.rewards.reputation = toArray(r.reputation).map(x => ({ factionId: x.factionId ?? "", amount: Number(x.amount) || 0 }));
      if (r.resources) q.rewards.resources = toArray(r.resources).map(x => ({ resourceId: x.resourceId ?? "", amount: String(x.amount ?? "1").trim() || "1", factionId: x.factionId ?? "" }));
    }
    if (data.outcomes) {
      const list = toArray(data.outcomes);
      q.outcomes = q.outcomes.map((o, i) => {
        const f = list[i] ?? {};
        return {
          ...o,
          label: f.label ?? o.label,
          description: f.description ?? o.description,
          unlocks: Array.isArray(f.unlocks) ? f.unlocks : o.unlocks,
          rewards: { ...(o.rewards ?? {}), currency: Number(f.currency) || 0, xp: Number(f.xp) || 0, other: f.other ?? "" }
        };
      });
    }
    if (Array.isArray(data.requires)) q.requires = data.requires;
    if (data.assignees) q.assignees = Object.entries(data.assignees).filter(([, v]) => v).map(([k]) => k);
    if (data.custom) q.custom = { ...(q.custom ?? {}), ...data.custom };
  }

  async #onDrop(event) {
    event.preventDefault();
    const data = getDragData(event);
    if (!data?.uuid) return;
    this.#sync();
    const doc = await fromUuid(data.uuid);
    if (!doc) return;
    const outcomeId = event.target.closest?.("[data-outcome-drop]")?.dataset.outcomeDrop;
    if (doc.documentName === "Item") {
      const e = makeEntry(doc, { qty: adapter().getQuantity(doc) });
      const reward = { id: e.id, uuid: doc.uuid, name: e.name, img: e.img, qty: e.qty, data: e.data };
      if (outcomeId) {
        const o = this.quest.outcomes.find(x => x.id === outcomeId);
        if (o) { o.rewards ??= {}; (o.rewards.items ??= []).push(reward); }
      } else this.quest.rewards.items.push(reward);
    } else if (doc.documentName === "Actor") {
      this.quest.giver = { uuid: doc.uuid, name: doc.name, img: doc.img };
    } else if (doc.documentName === "JournalEntry" || doc.documentName === "JournalEntryPage") {
      this.quest.journal = { uuid: doc.uuid, name: doc.name };
    } else return;
    this.render();
  }

  async #save() {
    this.#sync();
    const saved = await upsertQuest(this.quest);
    this.quest = { ...saved };
    delete this.quest.page;
    return saved;
  }

  static async #onSubmit() { await this.#save(); ui.notifications.info(t("Notify.Saved")); }
  static async #saveClose() { await this.#save(); this.close(); }

  static #tab(event, target) { this.#sync(); this._tab = target.dataset.tab; this.render(); }

  static #addObjective() {
    this.#sync();
    this.quest.objectives.push({ id: randomId(), text: "", done: false, hidden: false, current: 0, target: 0, trigger: { type: "", value: "" } });
    this.render();
  }

  static #removeObjective(event, target) {
    this.#sync();
    const id = target.closest("[data-objective-id]").dataset.objectiveId;
    this.quest.objectives = this.quest.objectives.filter(o => o.id !== id);
    this.render();
  }

  static #moveObjective(event, target) {
    this.#sync();
    const id = target.closest("[data-objective-id]").dataset.objectiveId;
    const list = this.quest.objectives;
    const i = list.findIndex(o => o.id === id);
    const j = i + (target.dataset.dir === "up" ? -1 : 1);
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    this.render();
  }

  static #removeReward(event, target) {
    this.#sync();
    const id = target.closest("[data-reward-id]").dataset.rewardId;
    this.quest.rewards.items = this.quest.rewards.items.filter(r => r.id !== id);
    this.render();
  }

  static #addReputation() {
    this.#sync();
    const f = getList("factions")[0];
    (this.quest.rewards.reputation ??= []).push({ factionId: f?.id ?? "", amount: 10 });
    this.render();
  }

  static #addResReward() {
    this.#sync();
    (this.quest.rewards.resources ??= []).push({ ...newEntry(), amount: "1" });
    this.render();
  }

  static #removeResReward(event, target) {
    this.#sync();
    this.quest.rewards.resources.splice(Number(target.dataset.index), 1);
    this.render();
  }

  static #removeReputation(event, target) {
    this.#sync();
    this.quest.rewards.reputation.splice(Number(target.dataset.index), 1);
    this.render();
  }

  static #addOutcome() {
    this.#sync();
    this.quest.outcomes.push({ id: randomId(), label: t("Quest.NewOutcome"), description: "", rewards: { currency: 0, xp: 0, other: "", items: [] }, unlocks: [] });
    this.render();
  }

  static #removeOutcome(event, target) {
    this.#sync();
    const id = target.closest("[data-outcome-id]").dataset.outcomeId;
    this.quest.outcomes = this.quest.outcomes.filter(o => o.id !== id);
    this.render();
  }

  static #removeOutcomeItem(event, target) {
    this.#sync();
    const o = this.quest.outcomes.find(x => x.id === target.closest("[data-outcome-id]").dataset.outcomeId);
    const rid = target.closest("[data-reward-id]").dataset.rewardId;
    if (o?.rewards?.items) o.rewards.items = o.rewards.items.filter(r => r.id !== rid);
    this.render();
  }

  static #removeGiver() { this.#sync(); this.quest.giver = null; this.render(); }
  static #removeJournal() { this.#sync(); this.quest.journal = null; this.render(); }
  static #clearDeadline() { this.#sync(); this.quest.deadline = null; this.render(); }

  static #editImage() {
    this.#sync();
    editImage(this.quest.img, path => { this.quest.img = path; this.render(); });
  }
}
