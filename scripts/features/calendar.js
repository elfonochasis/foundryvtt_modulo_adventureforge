/* Calendarios personalizados: meses, semanas, bisiestos, estaciones, lunas, eventos y formato de fechas.
 * Agnóstico de sistema: trabaja sobre los segundos de game.time.worldTime.
 * Se puede sincronizar con el calendario del núcleo de Foundry (CONFIG.time.worldCalendarConfig). */
import { MODULE_ID, t, randomId, setting, escapeHTML, deepClone, worldTime, setCalendarProvider } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";

const mod = (a, n) => ((a % n) + n) % n;
const MAX_YEARS = 200000;

/* ---------------- Modelo ---------------- */

export function newMonth(data = {}) {
  return { id: randomId(), name: "", abbr: "", days: 30, leapDays: null, intercalary: false, ...data };
}
export function newWeekday(data = {}) { return { id: randomId(), name: "", abbr: "", rest: false, ...data }; }
export function newSeason(data = {}) { return { id: randomId(), name: "", monthStart: 0, monthEnd: 2, color: "#6a9a4a", ...data }; }
export function newMoon(data = {}) { return { id: randomId(), name: "", cycle: 28, offset: 0, color: "#e8e4d0", ...data }; }
export function newEvent(data = {}) {
  return { id: randomId(), name: t("Calendar.NewEvent"), month: 0, day: 1, year: null, color: "#b5762c", description: "", visible: true, ...data };
}

export function newCalendar(data = {}) {
  return {
    id: randomId(), name: t("Calendar.NewName"), description: "",
    yearZero: 1, era: "", firstWeekday: 0,
    hoursPerDay: 24, minutesPerHour: 60, secondsPerMinute: 60,
    leap: { interval: 0, start: 0 },
    format: game.i18n?.lang === "es" ? "{W}, {D} de {M} de {Y}{E}" : "{W}, {D} {M} {Y}{E}",
    months: [], weekdays: [], seasons: [], moons: [], events: [],
    ...deepClone(data)
  };
}

/* ---------------- Plantillas ---------------- */

const NAMES = {
  es: {
    greg: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
    week: ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"],
    seasons: ["Invierno", "Primavera", "Verano", "Otoño"],
    fantasy: ["Escarcha", "Deshielo", "Siembra", "Lluvias", "Flores", "Solsticio", "Cosecha", "Vendimia", "Brumas", "Hojarasca", "Nieblas", "Hielo"],
    fweek: ["Lunadía", "Fuegodía", "Aguadía", "Vientodía", "Tierradía", "Estrelladía", "Soldía"],
    festival: "Días de Fiesta", moon: "Luna", moon2: "Luna Roja",
    lunar: ["Lobo", "Nieve", "Gusano", "Rosa", "Flor", "Fresa", "Ciervo", "Esturión", "Maíz", "Cazador", "Castor", "Frío", "Azul"],
    yearDay: "Día del Año", era: " d.F.", lunarEra: " E.L."
  },
  en: {
    greg: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    week: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    seasons: ["Winter", "Spring", "Summer", "Autumn"],
    fantasy: ["Frost", "Thaw", "Sowing", "Rains", "Blossom", "Highsun", "Harvest", "Vintage", "Mists", "Leaffall", "Fogs", "Ice"],
    fweek: ["Moonday", "Fireday", "Waterday", "Windday", "Earthday", "Starday", "Sunday"],
    festival: "Festival Days", moon: "Moon", moon2: "Red Moon",
    lunar: ["Wolf", "Snow", "Worm", "Pink", "Flower", "Strawberry", "Buck", "Sturgeon", "Corn", "Hunter", "Beaver", "Cold", "Blue"],
    yearDay: "Year Day", era: " A.F.", lunarEra: " L.E."
  }
};
const abbr = s => s.slice(0, 3);
const seasons4 = (n, ranges) => ranges.map(([a, b], i) => newSeason({ name: n.seasons[i], monthStart: a, monthEnd: b, color: ["#7aa6c2", "#6a9a4a", "#d0a038", "#b5622c"][i] }));

export const CALENDAR_PRESETS = {
  gregorian: n => newCalendar({
    name: t("Calendar.Preset.gregorian"), yearZero: 1, firstWeekday: 0, leap: { interval: 4, start: 0 },
    months: n.greg.map((name, i) => newMonth({ name, abbr: abbr(name), days: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i], leapDays: i === 1 ? 29 : null })),
    weekdays: n.week.map((name, i) => newWeekday({ name, abbr: abbr(name), rest: i === 6 })),
    seasons: seasons4(n, [[11, 1], [2, 4], [5, 7], [8, 10]]),
    moons: [newMoon({ name: n.moon, cycle: 29.53, offset: 0 })]
  }),
  fantasy: n => {
    const months = n.fantasy.map(name => newMonth({ name, abbr: abbr(name), days: 30 }));
    months.splice(6, 0, newMonth({ name: n.festival, abbr: abbr(n.festival), days: 5, intercalary: true }));
    return newCalendar({
      name: t("Calendar.Preset.fantasy"), yearZero: 1000, era: n.era, firstWeekday: 0,
      months, weekdays: n.fweek.map((name, i) => newWeekday({ name, abbr: abbr(name), rest: i === 6 })),
      seasons: seasons4(n, [[12, 1], [2, 4], [5, 8], [9, 11]]),
      moons: [newMoon({ name: n.moon, cycle: 30, offset: 0 }), newMoon({ name: n.moon2, cycle: 11, offset: 5, color: "#d06048" })]
    });
  },
  lunar: n => {
    const months = n.lunar.map(name => newMonth({ name, abbr: abbr(name), days: 28 }));
    months.push(newMonth({ name: n.yearDay, abbr: abbr(n.yearDay), days: 1, leapDays: 2, intercalary: true }));
    return newCalendar({
      name: t("Calendar.Preset.lunar"), yearZero: 1, era: n.lunarEra, firstWeekday: 0, leap: { interval: 4, start: 0 },
      months, weekdays: n.week.map((name, i) => newWeekday({ name, abbr: abbr(name), rest: i === 6 })),
      seasons: seasons4(n, [[12, 2], [3, 5], [6, 8], [9, 11]]),
      moons: [newMoon({ name: n.moon, cycle: 28, offset: 0 })]
    });
  }
};

// v2.17: calendario de La Marca del Este (doce meses de 30 días, semanas de siete)
const MARCA_MONTHS = ["Sibitum", "Elunum", "Magratum", "Sunumum", "Tirum", "Elulum", "Kinunum", "Tamhrum", "Nabrum", "Mamitum", "Kissum", "Eburum"];
CALENDAR_PRESETS.marca = n => newCalendar({
  name: t("Calendar.Preset.marca"), yearZero: 1, firstWeekday: 0,
  months: MARCA_MONTHS.map(name => newMonth({ name, abbr: abbr(name), days: 30 })),
  weekdays: n.fweek.map((name, i) => newWeekday({ name, abbr: abbr(name), rest: i === 6 })),
  seasons: seasons4(n, [[12, 2], [3, 5], [6, 8], [9, 11]]),
  moons: [newMoon({ name: n.moon, cycle: 30, offset: 0 })]
});

export function presetCalendar(id) {
  const n = NAMES[game.i18n?.lang] ?? NAMES.en;
  return CALENDAR_PRESETS[id]?.(n) ?? newCalendar();
}

/* ---------------- Acceso ---------------- */

export const getCalendars = () => getList("calendars");
export const saveCalendars = list => saveList("calendars", list);

/** Calendario propio activo (null = se usa el del núcleo de Foundry). */
export function activeCalendar() {
  if (!enabled("calendar")) return null;
  const id = setting("activeCalendar");
  if (!id) return null;
  const cal = getCalendars().find(c => c.id === id);
  return cal && valid(cal) ? cal : null;
}

export function valid(cal) {
  return cal?.months?.some(m => Number(m.days) > 0 || Number(m.leapDays) > 0) && spd(cal) > 0;
}

/* ---------------- Cálculo ---------------- */

export const spd = cal => (Number(cal.hoursPerDay) || 24) * (Number(cal.minutesPerHour) || 60) * (Number(cal.secondsPerMinute) || 60);

export function isLeap(cal, displayYear) {
  const n = Number(cal.leap?.interval) || 0;
  return n > 0 && mod(displayYear - (Number(cal.leap?.start) || 0), n) === 0;
}

export function monthLength(cal, m, displayYear) {
  const base = Math.max(0, Number(m.days) || 0);
  const leap = m.leapDays === null || m.leapDays === undefined || m.leapDays === "" ? base : Math.max(0, Number(m.leapDays) || 0);
  return isLeap(cal, displayYear) ? leap : base;
}

function yearInfo(cal, displayYear) {
  let days = 0, weekDays = 0;
  for (const m of cal.months) {
    const l = monthLength(cal, m, displayYear);
    days += l;
    if (!m.intercalary) weekDays += l;
  }
  return { days, weekDays };
}

export const daysInYear = (cal, y) => yearInfo(cal, y).days;

/** Segundos de mundo → componentes de fecha. */
export function decompose(cal, seconds = worldTime()) {
  const S = spd(cal);
  let total = Math.floor(seconds / S);
  let rest = seconds - total * S;
  const totalDays = total;
  const y0 = Number(cal.yearZero) || 0;
  let year = y0, wd = 0, guard = 0;
  if (total >= 0) {
    for (let info = yearInfo(cal, year); total >= info.days && info.days > 0 && guard++ < MAX_YEARS; info = yearInfo(cal, year)) {
      total -= info.days; wd += info.weekDays; year++;
    }
  } else {
    while (total < 0 && guard++ < MAX_YEARS) {
      year--;
      const info = yearInfo(cal, year);
      if (!info.days) break;
      total += info.days; wd -= info.weekDays;
    }
  }
  const dayOfYear = total;
  let month = 0;
  for (let i = 0; i < cal.months.length; i++) {
    const l = monthLength(cal, cal.months[i], year);
    if (total < l) { month = i; break; }
    total -= l;
    if (!cal.months[i].intercalary) wd += l;
    month = i;
  }
  const m = cal.months[month];
  const nW = cal.weekdays?.length || 0;
  const weekday = !nW || m?.intercalary ? null : mod((Number(cal.firstWeekday) || 0) + wd + total, nW);
  const sph = (Number(cal.minutesPerHour) || 60) * (Number(cal.secondsPerMinute) || 60);
  const hour = Math.floor(rest / sph); rest -= hour * sph;
  const minute = Math.floor(rest / (Number(cal.secondsPerMinute) || 60));
  const second = Math.floor(rest - minute * (Number(cal.secondsPerMinute) || 60));
  return { year, month, day: total + 1, dayOfYear, weekday, hour, minute, second, totalDays, leap: isLeap(cal, year) };
}

/** Componentes → segundos de mundo. */
export function compose(cal, { year, month = 0, day = 1, hour = 0, minute = 0, second = 0 }) {
  const y0 = Number(cal.yearZero) || 0;
  let days = 0;
  if (year >= y0) for (let y = y0; y < year && y - y0 < MAX_YEARS; y++) days += daysInYear(cal, y);
  else for (let y = year; y < y0 && y0 - y < MAX_YEARS; y++) days -= daysInYear(cal, y);
  for (let i = 0; i < Math.min(month, cal.months.length); i++) days += monthLength(cal, cal.months[i], year);
  days += Math.max(0, day - 1);
  const spm = Number(cal.secondsPerMinute) || 60;
  return days * spd(cal) + ((hour * (Number(cal.minutesPerHour) || 60)) + minute) * spm + second;
}

/** Día de la semana del día 1 de un mes (null si el mes es intercalar). */
export function firstWeekdayOf(cal, year, month) {
  return decompose(cal, compose(cal, { year, month, day: 1 })).weekday;
}

/** Estación de un mes; los rangos pueden «envolver» el fin de año (p. ej. 11 → 1). */
export function seasonOf(cal, month) {
  return (cal.seasons ?? []).find(s => {
    const a = Number(s.monthStart) || 0, b = Number(s.monthEnd) || 0;
    return a <= b ? month >= a && month <= b : month >= a || month <= b;
  }) ?? null;
}

/** Fase lunar en [0, 1): 0 = nueva, 0.5 = llena. */
export function moonPhase(moon, totalDays) {
  const c = Number(moon.cycle) || 0;
  if (c <= 0) return 0;
  return mod(totalDays + (Number(moon.offset) || 0), c) / c;
}
export const phaseIndex = p => Math.round(p * 8) % 8;

export function moonSVG(moon, p, size = 18) {
  const r = size / 2 - 1;
  const waxing = p < 0.5;
  const rx = Math.abs(r * Math.cos(2 * Math.PI * p)).toFixed(2);
  const crescent = p < 0.25 || p > 0.75;
  const s1 = waxing ? 1 : 0;
  const s2 = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
  const lit = phaseIndex(p) === 0 ? "" : `<path d="M0,${-r} A${r},${r} 0 0 ${s1} 0,${r} A${rx},${r} 0 0 ${s2} 0,${-r}Z" fill="${escapeHTML(moon.color || "#e8e4d0")}"/>`;
  const label = `${moon.name}: ${t(`Calendar.Phase.${phaseIndex(p)}`)}`;
  return `<svg class="af-moon" viewBox="${-size / 2} ${-size / 2} ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${escapeHTML(label)}" data-tooltip="${escapeHTML(label)}"><circle r="${r}" class="af-moon-dark"/>${lit}</svg>`;
}

/* ---------------- Formato ---------------- */

const pad = (n, l = 2) => String(n).padStart(l, "0");
const ordinal = n => (game.i18n?.lang === "es" ? `${n}º` : `${n}${["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th"}`);

export function formatDate(cal, seconds = worldTime(), format = null) {
  const d = decompose(cal, seconds);
  const m = cal.months[d.month] ?? {};
  const w = d.weekday === null ? null : cal.weekdays[d.weekday];
  const season = seasonOf(cal, d.month);
  const tokens = {
    D: d.day, DD: pad(d.day), Do: ordinal(d.day),
    W: w?.name ?? m.name ?? "", w: w?.abbr || w?.name || "",
    M: m.name ?? "", m: m.abbr || m.name || "", MM: pad(d.month + 1),
    Y: d.year, E: cal.era ?? "", S: season?.name ?? "",
    H: d.hour, HH: pad(d.hour), mm: pad(d.minute), ss: pad(d.second)
  };
  let out = String(format ?? cal.format ?? "{W}, {D} {M} {Y}{E}").replace(/\{(\w+)\}/g, (all, k) => (k in tokens ? tokens[k] : all));
  // En los días intercalares, «{W}, » repetiría el nombre del mes: se quita el día de la semana
  if (w === null && /\{W\}/.test(format ?? cal.format ?? "")) out = out.replace(new RegExp(`^${escapeRegExp(m.name ?? "")},\\s*`), "");
  return out.trim();
}
const escapeRegExp = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const formatTime = (cal, seconds = worldTime()) => {
  const d = decompose(cal, seconds);
  return `${pad(d.hour)}:${pad(d.minute)}`;
};

/* ---------------- Eventos ---------------- */

/** Eventos de un mes concreto: propios del calendario + automáticos (plazos de misiones, obras). */
export function eventsInMonth(cal, year, month, { forPlayers = !game.user?.isGM, auto = [] } = {}) {
  const byDay = {};
  const push = (day, ev) => (byDay[day] ??= []).push(ev);
  for (const e of cal.events ?? []) {
    if (forPlayers && !e.visible) continue;
    if (Number(e.month) !== month) continue;
    if (e.year !== null && e.year !== "" && e.year !== undefined && Number(e.year) !== year) continue;
    push(Number(e.day) || 1, { ...e, kind: "custom" });
  }
  for (const a of auto) {
    const d = decompose(cal, a.time);
    if (d.year === year && d.month === month) push(d.day, a);
  }
  return byDay;
}

/* ---------------- Núcleo de Foundry ---------------- */

/** Convierte un calendario propio al formato CalendarConfig de Foundry v13+. */
export function toCoreConfig(cal) {
  const leap = Number(cal.leap?.interval) || 0;
  const yi = yearInfo(cal, (Number(cal.leap?.start) || 0) + 1);
  return {
    name: cal.name, description: cal.description ?? "",
    years: { yearZero: Number(cal.yearZero) || 0, firstWeekday: Number(cal.firstWeekday) || 0, leapYear: leap ? { leapStart: Number(cal.leap.start) || 0, leapInterval: leap } : null },
    months: { values: cal.months.map((m, i) => ({ name: m.name, abbreviation: m.abbr || m.name, ordinal: i + 1, days: Number(m.days) || 0, leapDays: m.leapDays === null || m.leapDays === "" ? undefined : Number(m.leapDays), intercalary: !!m.intercalary })) },
    days: {
      values: cal.weekdays.map((w, i) => ({ name: w.name, abbreviation: w.abbr || w.name, ordinal: i + 1, isRestDay: !!w.rest })),
      daysPerYear: yi.days, hoursPerDay: Number(cal.hoursPerDay) || 24, minutesPerHour: Number(cal.minutesPerHour) || 60, secondsPerMinute: Number(cal.secondsPerMinute) || 60
    },
    seasons: { values: (cal.seasons ?? []).map(s => ({ name: s.name, monthStart: (Number(s.monthStart) || 0) + 1, monthEnd: (Number(s.monthEnd) || 0) + 1 })) }
  };
}

/** Crea un calendario propio a partir del calendario actual del núcleo (o de un sistema como dnd5e o pf2e). */
export function fromCore() {
  const c = game.time?.calendar;
  if (!c) return null;
  const src = typeof c.toObject === "function" ? c.toObject() : c;
  const loc = s => (s ? game.i18n.localize(s) : "");
  const months = src.months?.values ?? [];
  const days = src.days ?? {};
  const cal = newCalendar({
    name: loc(src.name) || t("Calendar.FromCore"), description: loc(src.description),
    yearZero: Number(src.years?.yearZero) || 0,
    firstWeekday: Number(src.years?.firstWeekday) || 0,
    hoursPerDay: days.hoursPerDay || 24, minutesPerHour: days.minutesPerHour || 60, secondsPerMinute: days.secondsPerMinute || 60,
    leap: src.years?.leapYear ? { interval: Number(src.years.leapYear.leapInterval) || 0, start: Number(src.years.leapYear.leapStart) || 0 } : { interval: 0, start: 0 },
    months: months.map(m => newMonth({ name: loc(m.name), abbr: loc(m.abbreviation), days: Number(m.days) || 0, leapDays: m.leapDays ?? null, intercalary: !!m.intercalary })),
    weekdays: (days.values ?? []).map(w => newWeekday({ name: loc(w.name), abbr: loc(w.abbreviation), rest: !!w.isRestDay })),
    seasons: (src.seasons?.values ?? []).filter(s => s.monthStart !== undefined && s.monthStart !== null).map(s => newSeason({ name: loc(s.name), monthStart: Math.max(0, (Number(s.monthStart) || 1) - 1), monthEnd: Math.max(0, (Number(s.monthEnd) || 1) - 1) }))
  });
  return cal;
}

/** Llamar en init: si el GM lo pide, el calendario activo sustituye al del núcleo. */
export function applyToCore() {
  try {
    if (!setting("calendarSyncCore")) return false;
    const cal = activeCalendar();
    if (!cal || !CONFIG.time) return false;
    CONFIG.time.worldCalendarConfig = toCoreConfig(cal);
    return true;
  } catch (err) {
    console.warn(`${MODULE_ID} | no se pudo sincronizar el calendario con el núcleo`, err);
    return false;
  }
}

/** Reinicia el calendario del núcleo con la configuración actual (si la versión de Foundry lo permite). */
export function reinitCore() {
  if (!applyToCore()) return;
  try { game.time?.initializeCalendar?.(); } catch (err) { console.warn(`${MODULE_ID} | initializeCalendar`, err); }
}

/* ---------------- Proveedor para el resto del módulo ---------------- */

setCalendarProvider(() => {
  const cal = activeCalendar();
  if (!cal) return null;
  return {
    secondsPerDay: () => spd(cal),
    hoursPerDay: () => Number(cal.hoursPerDay) || 24,
    hourOfDay: s => decompose(cal, s).hour,
    format: (s, f) => formatDate(cal, s, f)
  };
});
