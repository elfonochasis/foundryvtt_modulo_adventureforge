/**
 * Semillas y compartir: generar un mundo a partir de un código (o una frase), copiar el código del mundo
 * actual, y exportar o importar paquetes con la configuración elegida.
 */
import { MODULE_ID, t, tpl, setting, dialogClasses } from "../core/utils.js";
import { AFMixin } from "./base.js";
import { encodeSeed, decodeSeed, previewSeed, generateFromSeed, currentSeed, SEED_DEFAULTS } from "../features/seeds.js";
import { planPreviewSVG, randomSeed } from "../features/generators.js";
import { CATEGORIES, shareSummary, exportPackage, importPackageFromFile, applyPackage } from "../features/share.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class ShareWindow extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-share",
    classes: ["adventure-forge", "af-share"],
    position: { width: 820, height: 680 },
    window: { title: "AF.Share.Title", icon: "fa-solid fa-share-nodes", resizable: true },
    actions: {
      afTab: function (event, target) { this._tab = target.dataset.tab; this.render(); },
      seedPreview: ShareWindow.#preview,
      seedRandom: function () { this._seedCode = encodeSeed({ ...SEED_DEFAULTS, ...(this._seedOpts ?? {}), seed: randomSeed() }); this._seedOpts = null; this.#doPreview(); },
      seedCopy: async function () { const code = this._seedCode || currentSeed(); if (!code) return; try { await navigator.clipboard.writeText(code); ui.notifications.info(t("Seed.Copied")); } catch { ui.notifications.info(code); } },
      seedGenerate: ShareWindow.#generate,
      exportPkg: ShareWindow.#export,
      pickImport: ShareWindow.#pickImport,
      applyImport: ShareWindow.#applyImport
    }
  };
  static PARTS = { main: { template: tpl("share") } };

  _tab = "seed";
  _seedCode = "";
  _preview = null;
  _import = null;

  static open(tab) { const app = foundry.applications.instances.get("af-share") ?? new ShareWindow(); if (tab) app._tab = tab; return app.render({ force: true }); }

  async _prepareContext() {
    const ctx = { tab: this._tab, current: currentSeed(), currentText: setting("worldSeed")?.text ?? "", code: this._seedCode || currentSeed() || "", preview: this._preview };
    ctx.tabs = ["seed", "export", "import"].map(id => ({ id, label: t(`Share.Tab.${id}`), icon: { seed: "fa-seedling", export: "fa-file-export", import: "fa-file-import" }[id], active: id === this._tab }));
    if (this._tab === "seed" && this._preview?.opts) {
      const o = this._preview.opts;
      ctx.params = ["shape", "cols", "rows", "water", "mountains", "forest", "ruins", "realms", "realmShare", "threats", "poiDensity", "rumors", "factions"].map(k => ({ key: k, label: t(`Seed.Param.${k}`), value: k === "shape" ? t(`Wizard.World.Choice.${o.shape}`) : o[k] }));
      ctx.params.push({ key: "fog", label: t("Seed.Param.fog"), value: o.fog ? t("Common.Yes") : t("Common.No") }, { key: "shops", label: t("Seed.Param.shops"), value: o.shops ? t("Common.Yes") : t("Common.No") });
    }
    if (this._tab === "export") {
      const sum = await shareSummary();
      ctx.cats = CATEGORIES.map(c => ({ key: c, label: t(`Share.Cat.${c}`), hint: t(`Share.CatHint.${c}`), count: sum[c]?.count ?? 0, on: (sum[c]?.count ?? 0) > 0 && c !== "other" }));
      ctx.worldTitle = game.world?.title ?? "";
      ctx.user = game.user.name;
    }
    if (this._tab === "import" && this._import) {
      const { pkg, summary, sameSystem } = this._import;
      ctx.imp = { meta: pkg.meta ?? {}, system: pkg.system, sameSystem, version: pkg.moduleVersion ?? "", cats: summary.map(s => ({ ...s, label: t(`Share.Cat.${s.cat}`), on: true })) };
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[name=seedCode]")?.addEventListener("change", ev => { this._seedCode = ev.currentTarget.value.trim(); this.#doPreview(); });
  }

  async #doPreview() {
    const code = this.element?.querySelector("[name=seedCode]")?.value?.trim() || this._seedCode;
    if (!code) { this._preview = null; return this.render(); }
    const res = await previewSeed(code);
    if (res.error) { this._preview = { error: t(`Seed.Error.${res.error}`) }; return this.render(); }
    this._seedCode = res.code;
    this._preview = { svg: planPreviewSVG(res.plan, { size: 9 }), opts: res.opts, text: res.opts.text ?? "", realms: res.plan.realms.map(r => r.name), threats: res.plan.threats.length, cells: res.plan.cells.length };
    this.render();
  }
  static async #preview() { return this.#doPreview(); }

  static async #generate() {
    const code = this.element.querySelector("[name=seedCode]")?.value?.trim() || this._seedCode;
    const o = decodeSeed(code);
    if (!o || o.error) return ui.notifications.warn(t("Seed.Bad"));
    const replace = !!this.element.querySelector("[name=seedReplace]")?.checked;
    if (replace && !(await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Seed.Title") }, content: `<p>${t("Wizard.World.ReplaceWarn")}</p>` }))) return;
    const res = await generateFromSeed(code, { replace });
    ui.notifications.info(t("Seed.Done", res));
    this._seedCode = res.code;
    const { RealmMap } = await import("./realm-map.js");
    RealmMap.open({ fit: true });
    this.render();
  }

  static async #export() {
    const el = this.element;
    const cats = CATEGORIES.filter(c => el.querySelector(`[name="cat.${c}"]`)?.checked);
    if (!cats.length) return ui.notifications.warn(t("Share.NothingSelected"));
    await exportPackage(cats, { name: el.querySelector("[name=pkgName]")?.value, author: el.querySelector("[name=pkgAuthor]")?.value, description: el.querySelector("[name=pkgDesc]")?.value });
    ui.notifications.info(t("Share.Exported"));
  }

  static async #pickImport() {
    try { this._import = await importPackageFromFile(); } catch (err) { ui.notifications.error(err.message); this._import = null; }
    this.render();
  }

  static async #applyImport() {
    if (!this._import) return;
    const el = this.element;
    const cats = this._import.summary.map(s => s.cat).filter(c => el.querySelector(`[name="imp.${c}"]`)?.checked);
    const mode = el.querySelector("[name=impMode]:checked")?.value ?? "merge";
    if (mode === "replace" && !(await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Share.Title") }, content: `<p>${t("Share.ReplaceWarn")}</p>` }))) return;
    const res = await applyPackage(this._import.pkg, { categories: cats, mode });
    ui.notifications.info(t("Share.Imported", res));
    this._import = null;
    this.render();
  }
}
