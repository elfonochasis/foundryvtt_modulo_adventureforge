/* Hoja de página de diario para las misiones (se ve también desde el diario normal de Foundry) */
import { MODULE_ID, tpl, enrich, t } from "../core/utils.js";
import { QUEST_TYPE, toQuest, STATUS_ICONS } from "../features/quests.js";
import { QuestLog } from "./diary.js";
import { QuestEditor } from "./quest-editor.js";

export function registerQuestPageSheet() {
  const Base = foundry.applications.sheets?.journal?.JournalEntryPageHandlebarsSheet;
  if (!Base) return;

  class QuestPageSheet extends Base {
    static DEFAULT_OPTIONS = {
      classes: ["adventure-forge", "af-quest-page"],
      actions: { openInLog: QuestPageSheet.#openInLog, openEditor: QuestPageSheet.#openEditor }
    };

    static VIEW_PARTS = { content: { template: tpl("quest-page"), root: true } };

    static EDIT_PARTS = Object.fromEntries(Object.entries({
      header: Base.EDIT_PARTS?.header,
      content: { template: tpl("quest-page-edit") },
      footer: Base.EDIT_PARTS?.footer
    }).filter(([, v]) => v));

    async _prepareContext(options) {
      const ctx = await super._prepareContext(options);
      const q = toQuest(this.document);
      ctx.q = q;
      ctx.af = {
        descriptionHTML: await enrich(q.description),
        statusLabel: t(`Quest.Status.${q.status}`),
        statusIcon: STATUS_ICONS[q.status],
        objectives: q.objectives.filter(o => game.user.isGM || !o.hidden),
        isGM: game.user.isGM
      };
      return ctx;
    }

    static #openInLog() { QuestLog.open(this.document.uuid); }
    static #openEditor() { new QuestEditor({ questId: this.document.uuid }).render({ force: true }); }
  }

  foundry.applications.apps.DocumentSheetConfig.registerSheet(JournalEntryPage, MODULE_ID, QuestPageSheet, {
    types: [QUEST_TYPE], makeDefault: true, label: "AF.Quest.PageSheet"
  });
}
