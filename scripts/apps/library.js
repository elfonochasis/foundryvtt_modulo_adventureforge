/**
 * Biblioteca de la Forja: importa contenido de ejemplo de todas las funciones, adaptado al sistema del mundo,
 * y da acceso a los compendios que trae el módulo.
 */
import { MODULE_ID, t, tpl } from "../core/utils.js";
import { AFMixin } from "./base.js";
import { LIBRARY_PARTS, libraryPreview, importLibrary } from "../features/library.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const ICONS = { items: "fa-box", shops: "fa-store", containers: "fa-box-open", quests: "fa-scroll", tables: "fa-table-list", macros: "fa-terminal", crafts: "fa-hammer", realms: "fa-chess-rook", war: "fa-shield-halved", calendar: "fa-calendar-days" };

export class LibraryWindow extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-library",
    classes: ["adventure-forge", "af-library"],
    position: { width: 760, height: 660 },
    window: { title: "AF.Library.Title", icon: "fa-solid fa-book-atlas", resizable: true },
    actions: {
      import: LibraryWindow.#import,
      openPack: function (event, target) { game.packs.get(target.dataset.pack)?.render({ force: true }); },
      all: function (event, target) { for (const c of this.element.querySelectorAll("[name^='part.']")) c.checked = target.dataset.on === "1"; }
    }
  };
  static PARTS = { main: { template: tpl("library"), scrollable: [".af-lib"] } };

  static open() {
    if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("AF.Errors.GMOnly"));
    return (foundry.applications.instances.get("af-library") ?? new LibraryWindow()).render({ force: true });
  }

  async _prepareContext() {
    const p = libraryPreview();
    const packs = [...game.packs].filter(pk => pk.metadata.packageName === MODULE_ID || pk.collection === "world.forge-library").map(pk => ({ id: pk.collection, label: pk.metadata.label, type: pk.documentName, icon: { Item: "fa-box", Actor: "fa-store", JournalEntry: "fa-book", RollTable: "fa-table-list", Macro: "fa-terminal" }[pk.documentName] ?? "fa-book" }));
    return {
      isGM: game.user.isGM, system: p.system, systemTitle: p.systemTitle, generic: p.system === "generic",
      parts: LIBRARY_PARTS.map(k => ({ key: k, icon: ICONS[k], label: t(`Library.Part.${k}`), hint: t(`Library.PartHint.${k}`), count: p.counts[k] })),
      packs, last: this._last
    };
  }

  static async #import() {
    const parts = LIBRARY_PARTS.filter(k => this.element.querySelector(`[name="part.${k}"]`)?.checked);
    if (!parts.length) return ui.notifications.warn(t("Share.NothingSelected"));
    const compendium = !!this.element.querySelector("[name=compendium]")?.checked;
    const res = await importLibrary(parts, { compendium });
    this._last = Object.entries(res).map(([k, n]) => ({ label: k === "compendium" ? t("Library.CompendiumMade") : t(`Library.Part.${k}`), n }));
    ui.notifications.info(t("Library.Done"));
    this.render();
  }
}
