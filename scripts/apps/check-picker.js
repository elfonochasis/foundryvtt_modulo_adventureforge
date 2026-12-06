/* Selector de pruebas: tiradas nativas del sistema, fórmula libre, por defecto o automática */
import { t } from "../core/utils.js";
import { adapter } from "../adapters/index.js";

/**
 * Contexto para el parcial «af-check».
 * @param {string} value  valor guardado ("", "auto", "none", "sys:…" o fórmula)
 * @param {string} attrs  atributos HTML del campo que guarda el valor (p. ej. 'data-field="haggle.check"')
 */
export function checkPicker(value, attrs, { purpose = null, allowNone = false, defaultSpec = null } = {}) {
  const A = adapter();
  const opts = A.checkOptions();
  value = value ?? "";
  const known = value === "" || value === "auto" || value === "none" || opts.some(o => o.value === value);
  const groups = [];
  for (const o of opts) {
    let g = groups.find(x => x.label === o.group);
    if (!g) groups.push(g = { label: o.group ?? "", options: [] });
    g.options.push({ ...o, selected: o.value === value });
  }
  const def = defaultSpec ?? (purpose ? A.resolveSpec("", purpose) : "");
  return {
    value,
    attrs,
    groups,
    allowNone,
    isDefault: value === "",
    isAuto: value === "auto",
    isNone: value === "none",
    isFormula: !known,
    defaultLabel: def ? A.checkLabel(def) : t("Checks.Auto"),
    dcHint: A.dcHint()
  };
}

/** Engancha los selectores dentro de un elemento: copian su valor al campo real y disparan «change». */
export function bindCheckPickers(root) {
  for (const sel of root.querySelectorAll("[data-check-picker]")) {
    const input = sel.parentElement.querySelector(".af-check-formula");
    sel.addEventListener("change", () => {
      if (sel.value === "__formula") {
        input.hidden = false;
        if (!input.value || input.value.startsWith("sys:") || ["auto", "none"].includes(input.value)) input.value = "1d20";
        input.focus();
      } else {
        input.hidden = true;
        input.value = sel.value;
      }
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}

