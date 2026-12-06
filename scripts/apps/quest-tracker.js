/* Rastreador de misiones flotante (HUD), con contadores y plazos */
import { MODULE_ID, tpl, setting, renderTpl } from "../core/utils.js";
import { themeClass } from "./base.js";
import { visibleQuests, deadlineText } from "../features/quests.js";
import { QuestLog } from "./diary.js";

export class QuestTracker {
  static #el = null;

  /** Rastrea automáticamente las misiones que pasan a estar activas. */
  static async autoTrack() {
    const active = visibleQuests().filter(q => q.status === "active").map(q => q.id);
    const seen = new Set(setting("seenActive"));
    const fresh = active.filter(id => !seen.has(id));
    if (!fresh.length) return;
    const tracked = new Set(setting("trackedQuests"));
    fresh.forEach(id => { tracked.add(id); seen.add(id); });
    await game.settings.set(MODULE_ID, "seenActive", [...seen]);
    await game.settings.set(MODULE_ID, "trackedQuests", [...tracked]);
  }

  static async render() {
    if (!setting("showTracker")) {
      this.#el?.remove();
      this.#el = null;
      return;
    }
    const tracked = new Set(setting("trackedQuests"));
    const quests = visibleQuests()
      .filter(q => tracked.has(q.id) && ["active", "available"].includes(q.status))
      .map(q => ({
        id: q.id,
        title: q.title,
        deadline: deadlineText(q),
        objectives: q.objectives.filter(o => game.user.isGM || !o.hidden).map(o => ({ ...o, counter: o.target > 0 ? `${o.current}/${o.target}` : null }))
      }));
    const html = await renderTpl(tpl("quest-tracker"), { quests, collapsed: setting("trackerCollapsed") });
    if (!this.#el) {
      this.#el = document.createElement("aside");
      this.#el.id = "af-quest-tracker";
      this.#el.classList.add("adventure-forge", themeClass());
      this.#el.setAttribute("aria-live", "polite");
      document.body.append(this.#el);
      const pos = setting("trackerPos") ?? {};
      this.#el.style.top = `${pos.top ?? 90}px`;
      this.#el.style.left = `${pos.left ?? 110}px`;
      this.#el.addEventListener("click", ev => this.#onClick(ev));
      this.#el.addEventListener("pointerdown", ev => this.#onDragStart(ev));
    }
    this.#el.innerHTML = html;
    this.#el.hidden = !quests.length;
  }

  static async #onClick(ev) {
    const action = ev.target.closest("[data-tracker-action]")?.dataset.trackerAction;
    if (action === "collapse") {
      await game.settings.set(MODULE_ID, "trackerCollapsed", !setting("trackerCollapsed"));
      this.render();
    } else if (action === "open") {
      QuestLog.open(ev.target.closest("[data-quest-id]")?.dataset.questId);
    } else if (action === "untrack") {
      const id = ev.target.closest("[data-quest-id]").dataset.questId;
      await game.settings.set(MODULE_ID, "trackedQuests", setting("trackedQuests").filter(x => x !== id));
      this.render();
    }
  }

  static #onDragStart(ev) {
    if (!ev.target.closest(".af-tracker-handle") || ev.target.closest("[data-tracker-action]")) return;
    ev.preventDefault();
    const el = this.#el;
    const startX = ev.clientX, startY = ev.clientY, startLeft = el.offsetLeft, startTop = el.offsetTop;
    const move = e => {
      el.style.left = `${Math.max(0, startLeft + e.clientX - startX)}px`;
      el.style.top = `${Math.max(0, startTop + e.clientY - startY)}px`;
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      game.settings.set(MODULE_ID, "trackerPos", { top: el.offsetTop, left: el.offsetLeft });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
}
