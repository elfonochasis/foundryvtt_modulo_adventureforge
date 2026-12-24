/* Configuración de la Forja: funciones activables y pruebas por defecto */
import { MODULE_ID, t, tpl, setting, readForm } from "../core/utils.js";
import { FEATURES, FEATURE_OPTIONS, clearFeatureCache } from "../core/features.js";
import { CHECK_PURPOSES } from "../core/settings.js";
import { adapter } from "../adapters/index.js";
import { AFMixin } from "./base.js";
import { checkPicker, bindCheckPickers } from "./check-picker.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class ForgeConfig extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-config",
    tag: "form",
    classes: ["adventure-forge", "af-config"],
    position: { width: 640, height: 720 },
    window: { title: "AF.Config.Title", icon: "fa-solid fa-sliders", resizable: true },
    form: { handler: ForgeConfig.#onSubmit, closeOnSubmit: true }
  };

  static PARTS = { main: { template: tpl("config"), scrollable: [".af-scroll"] } };

  async _prepareContext() {
    const A = adapter();
    return {
      adapter: game.i18n.localize(A.constructor.label),
      features: Object.entries(FEATURES).map(([id, deps]) => ({
        id,
        label: t(`Features.${id}.Name`),
        hint: t(`Features.${id}.Hint`),
        deps: deps.map(d => t(`Features.${d}.Name`)).join(", "),
        enabled: setting(`feature.${id}`) !== false,
        options: (FEATURE_OPTIONS[id] ?? []).map(o => ({ key: `${id}.${o}`, label: t(`FeatureOpt.${id}.${o}`), hint: t(`FeatureOpt.${id}.${o}Hint`), on: (setting("featureOptions") ?? {})[`${id}.${o}`] !== false }))
      })),
      checks: CHECK_PURPOSES.map(p => ({
        id: p,
        label: t(`Checks.Purpose.${p}`),
        picker: checkPicker(setting(`check.${p}`), `name="check.${p}"`, { allowNone: p === "save", defaultSpec: A.defaultChecks()[p] }),
        adapterDefault: A.checkLabel(A.defaultChecks()[p])
      }))
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    bindCheckPickers(this.element);
  }

  static async #onSubmit(event, form) {
    const data = foundry.utils.flattenObject(readForm(form));
    let reload = false;
    for (const id of Object.keys(FEATURES)) {
      const v = !!data[`feature.${id}`];
      if (setting(`feature.${id}`) !== v) { await game.settings.set(MODULE_ID, `feature.${id}`, v); reload = true; }
    }
    const opts = {};
    for (const [id, list] of Object.entries(FEATURE_OPTIONS)) for (const o of list) if (!data[`opt.${id}.${o}`]) opts[`${id}.${o}`] = false;
    await game.settings.set(MODULE_ID, "featureOptions", opts);
    for (const p of CHECK_PURPOSES) await game.settings.set(MODULE_ID, `check.${p}`, data[`check.${p}`] ?? "");
    clearFeatureCache();
    if (reload) foundry.applications.settings?.SettingsConfig?.reloadConfirm?.({ world: true }) ?? ui.notifications.warn(t("Config.Reload"));
  }
}
