/**
 * Fiestas del calendario: eventos con efectos que se aplican solos cuando llega el día.
 *  - Precios: crean un suceso de mercado temporal (los precios de las tiendas cambian mientras dura).
 *  - Reinos: estabilidad de sus territorios y malestar.
 *  - Rumores: la fiesta trae un rumor nuevo.
 * Un evento del calendario es fiesta si tiene el bloque «festival»; se edita en el diálogo del evento.
 * Idea de las listas de fiestas y celebraciones para campañas; las fiestas del paquete son propias.
 */
import { t, escapeHTML, randomId } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { chat, logActivity } from "../core/events.js";
import { enabled, opt } from "../core/features.js";

const n0 = v => Number(v) || 0;
const lang = () => ((game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en");

/** [posición en el año 0-1, día, [es, en], [descripción es, en], días, precio ×, estabilidad, malestar, rumor] */
const PACK = [
  [0.0, 1, ["Noche de Faroles", "Lantern Night"], ["Se encienden faroles en todas las ventanas para despedir el año.", "Lanterns are lit in every window to see the year out."], 1, 1.1, 1, 0, true],
  [0.08, 14, ["Feria del Deshielo", "Thaw Fair"], ["Los pastores bajan a vender lana y queso.", "Shepherds come down to sell wool and cheese."], 3, 0.9, 0, 0, false],
  [0.17, 10, ["Día de los Gremios", "Guild Day"], ["Los gremios desfilan con sus estandartes y eligen maestros.", "Guilds parade their banners and elect masters."], 1, 1.0, 1, 0, true],
  [0.25, 1, ["Fiesta de la Siembra", "Sowing Feast"], ["Se bendicen las semillas y se baila en los campos.", "Seeds are blessed and people dance in the fields."], 2, 1.0, 2, -1, false],
  [0.33, 20, ["Justas de Primavera", "Spring Jousts"], ["Caballeros de todo el reino compiten en la liza.", "Knights from all over the realm compete in the lists."], 3, 1.2, 1, 0, true],
  [0.42, 15, ["Noche de las Hogueras", "Bonfire Night"], ["Grandes hogueras en las colinas para la noche más corta.", "Great bonfires on the hills for the shortest night."], 1, 1.1, 1, -1, true],
  [0.5, 5, ["Mercado del Río", "River Market"], ["Barcas de mercaderes llenan el río con mercancía exótica.", "Merchant boats crowd the river with exotic goods."], 5, 0.85, 0, 0, true],
  [0.58, 12, ["Fiesta de la Cosecha", "Harvest Festival"], ["La gran comida comunal tras recoger el grano.", "The great communal meal after the grain is in."], 3, 0.9, 2, -1, false],
  [0.67, 1, ["Día de los Difuntos", "Day of the Dead"], ["Las familias visitan las tumbas y dejan comida a los muertos.", "Families visit graves and leave food for the dead."], 1, 1.0, 0, 0, true],
  [0.75, 18, ["Vendimia", "Grape Harvest"], ["Se pisa la uva y corre el vino nuevo.", "Grapes are trodden and new wine flows."], 2, 0.9, 1, 0, false],
  [0.83, 7, ["Feria de Ganado", "Cattle Fair"], ["Compraventa de animales antes del invierno.", "Livestock is bought and sold before winter."], 3, 0.95, 0, 0, false],
  [0.92, 21, ["Larga Noche", "Long Night"], ["Se cuentan historias junto al fuego en la noche más larga.", "Stories are told by the fire on the longest night."], 1, 1.05, 1, 0, true]
];

export const isFestival = ev => !!ev?.festival;

/** Añade las fiestas del paquete al calendario activo (sin duplicar). */
export async function addFestivalsPack() {
  const { getCalendars, saveCalendars, activeCalendar } = await import("./calendar.js");
  const cal = activeCalendar();
  if (!cal) return 0;
  const list = getCalendars();
  const c = list.find(x => x.id === cal.id);
  if (!c) return 0;
  const months = Math.max(1, (c.months ?? []).filter(m => !m.intercalary).length || (c.months ?? []).length);
  const real = (c.months ?? []).map((m, i) => ({ m, i })).filter(x => !x.m.intercalary);
  const L = lang() === "es" ? 0 : 1;
  let added = 0;
  for (const [pos, day, name, desc, days, price, stab, unrest, rumor] of PACK) {
    if ((c.events ?? []).some(e => e.name === name[L])) continue;
    const idx = real[Math.min(real.length - 1, Math.round(pos * (months - 1)))]?.i ?? 0;
    const len = Number(c.months[idx]?.days) || 28;
    (c.events ??= []).push({
      id: randomId(), name: name[L], month: idx, day: Math.min(day, len), year: null, color: "#c08a2a", description: desc[L], visible: true,
      festival: { days, priceMult: price, stab, unrest, rumor }
    });
    added++;
  }
  await saveCalendars(list);
  return added;
}

/** Fiestas que caen en una fecha (día del calendario activo). */
function festivalsOn(cal, d) {
  return (cal.events ?? []).filter(e => isFestival(e) && Number(e.month) === d.month && Number(e.day) === d.day && (e.year === null || e.year === "" || e.year === undefined || Number(e.year) === d.year));
}

/** Aplica los efectos de una fiesta que empieza. */
export async function startFestival(ev, { at = game.time.worldTime, spd = 86400 } = {}) {
  const f = ev.festival ?? {};
  const effects = [];
  // Precios: suceso de mercado temporal
  if (enabled("economy") && n0(f.priceMult) && n0(f.priceMult) !== 1) {
    const list = getList("economyEvents").filter(e => e.id !== `fest-${ev.id}`);
    list.push({ id: `fest-${ev.id}`, name: ev.name, active: true, multiplier: n0(f.priceMult), itemTypes: "", nameContains: "", shopTags: "", description: ev.description ?? "", until: at + Math.max(1, n0(f.days)) * spd, festival: true });
    await saveList("economyEvents", list);
    effects.push(t("Festival.Prices", { pct: Math.round((n0(f.priceMult) - 1) * 100) }));
  }
  // Reinos: estabilidad y malestar
  if (enabled("realms") && (n0(f.stab) || n0(f.unrest))) {
    const ters = getList("territories");
    for (const x of ters) if (x.realmId && n0(f.stab)) x.stability = Math.max(0, Math.min(100, n0(x.stability) + n0(f.stab)));
    await saveList("territories", ters);
    if (n0(f.unrest) && opt("realms.unrest")) {
      const realms = getList("realms");
      for (const r of realms) r.unrest = Math.max(0, Math.min(20, n0(r.unrest) + n0(f.unrest)));
      await saveList("realms", realms);
    }
    if (n0(f.stab)) effects.push(t("Festival.Stability", { n: n0(f.stab) > 0 ? `+${n0(f.stab)}` : n0(f.stab) }));
  }
  // Rumor
  if (f.rumor && enabled("rumors")) {
    try {
      const { generate, createFromResult } = await import("./generators.js");
      await createFromResult(await generate("rumor"));
      effects.push(t("Festival.Rumor"));
    } catch (err) { console.warn(err); }
  }
  const text = t("Festival.Starts", { name: escapeHTML(ev.name), days: Math.max(1, n0(f.days)) }) + (effects.length ? ` ${effects.join(" · ")}` : "");
  await chat(`<i class="fa-solid fa-champagne-glasses"></i> ${text}${ev.description ? `<br><small>${escapeHTML(ev.description)}</small>` : ""}`);
  await logActivity("festival", text);
  Hooks.callAll("adventure-forge.festival", { event: ev, effects });
  return effects;
}

/** Simulación por días: detecta las fiestas de los días pasados y retira los sucesos de mercado caducados. */
export async function festivalsTick(days) {
  if (!enabled("calendar") || !opt("calendar.festivals") || days <= 0) return [];
  const { activeCalendar, decompose, spd } = await import("./calendar.js");
  const cal = activeCalendar();
  if (!cal) return [];
  const s = spd(cal), now = game.time.worldTime;
  const lines = [];
  for (let k = Math.min(days, 400) - 1; k >= 0; k--) {
    const at = now - k * s;
    const d = decompose(cal, at);
    for (const ev of festivalsOn(cal, d)) { await startFestival(ev, { at, spd: s }); lines.push(t("Festival.Starts", { name: escapeHTML(ev.name), days: Math.max(1, n0(ev.festival?.days)) })); }
  }
  const evs = getList("economyEvents");
  const left = evs.filter(e => !(e.festival && n0(e.until) && n0(e.until) <= now));
  if (left.length !== evs.length) await saveList("economyEvents", left);
  return lines;
}
