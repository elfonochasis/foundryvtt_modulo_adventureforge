/* Comportamiento común de todas las ventanas del módulo: temas, plantillas sustituibles y teclado */
import { setting, resolveTemplate } from "../core/utils.js";

export function themeClass() {
  const theme = setting("theme") || "auto";
  return `af-theme-${theme}`;
}

export const AFMixin = Base => class extends Base {
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    for (const part of Object.values(parts)) if (part?.template) part.template = resolveTemplate(part.template);
    return parts;
  }

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element.classList.add(themeClass());
    // Accesibilidad: Intro o espacio activan los elementos con data-action que no son botones
    this.element.addEventListener("keydown", ev => {
      if (ev.key !== "Enter" && ev.key !== " ") return;
      const el = ev.target.closest?.("[data-action]");
      if (!el || ["BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) return;
      ev.preventDefault();
      el.click();
    });
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    // Los deslizadores muestran su valor en vivo en el <output> que tengan al lado
    for (const r of this.element.querySelectorAll("input[type=range]")) {
      const out = r.parentElement?.querySelector("output");
      if (out) r.addEventListener("input", () => { out.textContent = r.value; });
    }
    // Los desplegables <details data-remember="clave"> conservan su estado entre renders
    this._openDetails ??= new Map();
    for (const d of this.element.querySelectorAll("details[data-remember]")) {
      const k = d.dataset.remember;
      if (this._openDetails.has(k)) d.open = this._openDetails.get(k);
      d.addEventListener("toggle", () => this._openDetails.set(k, d.open));
    }
    for (const el of this.element.querySelectorAll("a[data-action], [data-action]:not(button):not(input):not(select)")) {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
      if (!el.hasAttribute("role")) el.setAttribute("role", "button");
      const tip = el.dataset.tooltip;
      if (tip && !el.hasAttribute("aria-label")) el.setAttribute("aria-label", game.i18n.localize(tip));
    }
    for (const el of this.element.querySelectorAll("button[data-tooltip]:not([aria-label])")) {
      el.setAttribute("aria-label", game.i18n.localize(el.dataset.tooltip));
    }
  }
};
