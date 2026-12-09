/* Utilidades comunes de la simulación por días */

/** Acumula días y devuelve cuántos periodos completos han pasado (guarda el resto en obj.acc). */
export function periods(obj, days, every) {
  every = Number(every) || 0;
  if (every <= 0 || days <= 0) return 0;
  obj.acc = (Number(obj.acc) || 0) + days;
  const n = Math.floor(obj.acc / every + 1e-9);
  obj.acc = Math.round((obj.acc - n * every) * 1000) / 1000;
  return n;
}

/** Tira una fórmula sin mensaje de chat. */
export async function quickRoll(formula, data = {}) {
  try { return (await new Roll(String(formula), data).evaluate()).total; }
  catch { return 0; }
}

/** Polilínea SVG para una mini-gráfica. */
export function sparkline(values, { w = 120, h = 28, color = "currentColor" } = {}) {
  if (!values?.length) return "";
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? w / (values.length - 1) : w;
  const pts = values.map((v, i) => `${(i * step).toFixed(1)},${(h - ((v - min) / span) * (h - 4) - 2).toFixed(1)}`).join(" ");
  return `<svg class="af-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="1.5" points="${pts}"/></svg>`;
}
