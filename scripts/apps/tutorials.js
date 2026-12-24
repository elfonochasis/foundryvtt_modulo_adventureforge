/**
 * Tutoriales integrados: guía paso a paso de cada parte del módulo, con botones que abren la ventana
 * correspondiente y ejemplos que se cargan con un clic. El contenido vive en lang/tutorials/<idioma>.json.
 */
import { MODULE_ID, t, tpl, escapeHTML, setting, setSetting, confirm } from "../core/utils.js";
import { enabled } from "../core/features.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
let CACHE = null;

/** Carga el contenido en el idioma del usuario (o en inglés). */
export async function loadTutorials() {
  if (CACHE) return CACHE;
  const lang = (game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en";
  for (const l of [lang, "en"]) {
    try {
      const res = await fetch(`modules/${MODULE_ID}/lang/tutorials/${l}.json`);
      if (res.ok) { CACHE = await res.json(); return CACHE; }
    } catch { /* siguiente idioma */ }
  }
  CACHE = { groups: {}, topics: [] };
  return CACHE;
}
export function setTutorialData(data) { CACHE = data; }

/** **negrita**, *cursiva*, `teclas` y {fa-icono} sobre texto escapado. */
export function richText(s) {
  return escapeHTML(String(s ?? ""))
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<kbd>$1</kbd>")
    .replace(/\{(fa-[a-z0-9-]+)\}/g, '<i class="fa-solid $1" aria-hidden="true"></i>');
}

export class Tutorials extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-tutorials",
    classes: ["adventure-forge", "af-tutorials"],
    position: { width: 900, height: 680 },
    window: { title: "AF.Tutorial.Title", icon: "fa-solid fa-graduation-cap", resizable: true },
    actions: {
      pick: Tutorials.#pick,
      run: Tutorials.#run,
      example: Tutorials.#example,
      allExamples: Tutorials.#allExamples,
      removeExamples: Tutorials.#removeExamples,
      markSeen: Tutorials.#markSeen,
      next: Tutorials.#next
    }
  };

  static PARTS = { main: { template: tpl("tutorials"), scrollable: [".af-tut-nav", ".af-tut-main"] } };

  static open(topicId = null) {
    const app = foundry.applications.instances.get("af-tutorials") ?? new Tutorials();
    if (topicId) app._topic = topicId;
    return app.render({ force: true });
  }

  _topic = "start";

  async _prepareContext() {
    const data = await loadTutorials();
    const isGM = game.user.isGM;
    const seen = setting("tutorialsSeen") ?? {};
    // Sólo los temas de funciones activas (y los de GM sólo para el GM)
    const topics = data.topics.filter(x => !x.feature || enabled(x.feature));
    if (!topics.some(x => x.id === this._topic)) this._topic = topics[0]?.id;
    const groups = Object.entries(data.groups ?? {}).map(([id, label]) => ({
      id, label, topics: topics.filter(x => x.group === id).map(x => ({ id: x.id, icon: x.icon, title: x.title, active: x.id === this._topic, seen: !!seen[x.id] }))
    })).filter(g => g.topics.length);
    const cur = topics.find(x => x.id === this._topic);
    const idx = topics.indexOf(cur);
    const { EXAMPLES } = await import("../features/examples.js");
    return {
      isGM, groups,
      progress: { done: topics.filter(x => seen[x.id]).length, total: topics.length },
      topic: cur ? {
        ...cur, introHTML: richText(cur.intro), seen: !!seen[cur.id],
        steps: cur.steps.map((s, i) => ({ n: i + 1, title: s.title, html: richText(s.text), action: s.action ? JSON.stringify(s.action) : "", gmOnly: s.action && /^(hub|config|battleSim)/.test(s.action.open ?? "") })),
        tips: (cur.tips ?? []).map(richText),
        example: cur.example && EXAMPLES[cur.example] && isGM ? { id: cur.example, icon: EXAMPLES[cur.example].icon, label: t(`Example.Name.${cur.example}`) } : null,
        next: topics[idx + 1] ? { id: topics[idx + 1].id, title: topics[idx + 1].title } : null
      } : null
    };
  }

  static #pick(event, target) { this._topic = target.dataset.topic; this.render(); }
  static #next(event, target) { this._topic = target.dataset.topic; this.render(); }

  static async #markSeen() {
    const seen = { ...(setting("tutorialsSeen") ?? {}) };
    seen[this._topic] = !seen[this._topic];
    await setSetting("tutorialsSeen", seen);
    this.render();
  }

  /** Ejecuta la acción de un paso: abrir una ventana concreta. */
  static async #run(event, target) {
    let a = null;
    try { a = JSON.parse(target.dataset.run); } catch { return; }
    await runTutorialAction(a);
  }

  static async #example(event, target) {
    const { loadExample } = await import("../features/examples.js");
    target.disabled = true;
    try { await loadExample(target.dataset.example); } catch (err) { ui.notifications.error(err.message); }
    finally { target.disabled = false; }
  }

  static async #allExamples(event, target) {
    if (!(await confirm(t("Example.LoadAll"), t("Example.LoadAllConfirm")))) return;
    const { EXAMPLES, loadExample } = await import("../features/examples.js");
    target.disabled = true;
    for (const [id, ex] of Object.entries(EXAMPLES)) {
      if (ex.feature && !enabled(ex.feature)) continue;
      try { await loadExample(id); } catch (err) { console.warn(`Adventure Forge | ${id}`, err); }
    }
    target.disabled = false;
  }

  static async #removeExamples() {
    if (!(await confirm(t("Example.Remove"), t("Example.RemoveConfirm")))) return;
    const { removeExamples } = await import("../features/examples.js");
    await removeExamples();
  }
}

/** Abre la ventana que pide un paso de tutorial. */
export async function runTutorialAction(a) {
  const open = a?.open ?? "";
  if (open.startsWith("hub:")) {
    const { ForgeHub } = await import("./hub.js");
    const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub();
    app._tab = open.slice(4);
    return app.render({ force: true });
  }
  if (open.startsWith("wizard:")) return (await import("./wizard.js")).Wizard.open(open.slice(7));
  switch (open) {
    case "realmMap": return (await import("./realm-map.js")).RealmMap.open();
    case "mapImport": return (await import("./map-import.js")).MapImport.open();
    case "eventEditor": return (await import("./event-editor.js")).EventEditor.open();
    case "battleSim": return (await import("./battle-sim.js")).BattleSim.open();
    case "diary": return (await import("./diary.js")).QuestLog.open();
    case "calendar": return (await import("./calendar-view.js")).CalendarView.open();
    case "quickFind": return (await import("./quick-find.js")).QuickFind.open();
    case "workshop": return (await import("./workshop.js")).Workshop.open();
    case "tavern": return (await import("./tavern.js")).Tavern.open();
    case "playerHub": return (await import("./player-hub.js")).PlayerHub.open();
    case "mail": return (await import("./mailbox.js")).Mailbox.open();
    case "share": return (await import("./share.js")).ShareWindow.open();
    case "turn": return (await import("./turn-report.js")).TurnReport.open();
    case "library": return (await import("./library.js")).LibraryWindow.open();
    case "config": { const { ForgeConfig } = await import("./config.js"); return new ForgeConfig().render({ force: true }); }
  }
}
