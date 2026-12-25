/* Comportamiento común de todas las ventanas del módulo: temas, plantillas sustituibles y teclado */
import { setting, resolveTemplate } from "../core/utils.js";

export function themeClass() {
  const theme = setting("theme") || "auto";
  return `af-theme-${theme}`;
}

/** Atributos que identifican un control entre renders (para devolverle el foco). */
const FOCUS_KEYS = ["data-f", "name", "data-af-setting", "data-ev-setting", "data-opt", "data-assign", "data-field", "data-living-realm", "id"];
function focusSelector(el) {
  const parts = FOCUS_KEYS.filter(k => el.hasAttribute?.(k)).map(k => `[${k}="${CSS.escape(el.getAttribute(k))}"]`);
  return parts.length ? `${el.tagName.toLowerCase()}${parts.join("")}` : null;
}

/** Desactiva el botón mientras dura la acción (evita dobles clics que duplican datos) y lo devuelve al acabar o fallar. */
export async function withBusy(button, fn) {
  if (!button || button.disabled) return button ? undefined : fn();
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try { return await fn(); } finally { if (button.isConnected) { button.disabled = false; button.removeAttribute("aria-busy"); } }
}

export const AFMixin = Base => class extends Base {
  /** Recuerda qué control tenía el foco para devolvérselo tras redibujar. */
  async _preRender(context, options) {
    await super._preRender?.(context, options);
    const a = document.activeElement;
    this._focusRestore = this.element?.contains(a) ? { sel: focusSelector(a), start: a.selectionStart, end: a.selectionEnd } : null;
  }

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
    // Devuelve el foco al mismo control (y el cursor a su sitio) si un redibujado se lo quitó
    const fr = this._focusRestore;
    this._focusRestore = null;
    if (fr?.sel && !this.element.contains(document.activeElement)) {
      const el = this.element.querySelector(fr.sel);
      if (el) { el.focus({ preventScroll: true }); try { if (fr.start != null) el.setSelectionRange(fr.start, fr.end); } catch { /* sin selección */ } }
    }
    // Los deslizadores muestran su valor en vivo en el <output> que tengan al lado
    for (const r of this.element.querySelectorAll("input[type=range]")) {
      const out = r.parentElement?.querySelector("output");
      if (out) r.addEventListener("input", () => { out.textContent = `${out.dataset.prefix ?? ""}${r.value}${out.dataset.suffix ?? ""}`; });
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
