/* Adventure Forge — utilidades básicas (sin dependencias del sistema de juego) */

export const MODULE_ID = "adventure-forge";
export const SOCKET = `module.${MODULE_ID}`;

export function t(key, data) {
  const k = `AF.${key}`;
  return data ? game.i18n.format(k, data) : game.i18n.localize(k);
}

export const getProp = (o, p) => (p ? foundry.utils.getProperty(o, p) : undefined);
export const hasProp = (o, p) => (p ? foundry.utils.hasProperty(o, p) : false);
export const setProp = (o, p, v) => foundry.utils.setProperty(o, p, v);
export const randomId = () => foundry.utils.randomID();
export const deepClone = o => foundry.utils.deepClone(o);
export const round2 = v => Math.round((Number(v) || 0) * 100) / 100;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function setting(key) {
  try { return game.settings.get(MODULE_ID, key); }
  catch { return undefined; }
}

export async function setSetting(key, value) {
  return game.settings.set(MODULE_ID, key, value);
}

/* ---------------- Plantillas (con sustituciones del GM) ---------------- */

export const tpl = name => `modules/${MODULE_ID}/templates/${name}.hbs`;

/** Devuelve la ruta de plantilla, sustituida si el GM la ha redefinido en los ajustes. */
export function resolveTemplate(path) {
  let overrides = {};
  try { overrides = JSON.parse(setting("templateOverrides") || "{}"); } catch { overrides = {}; }
  const name = path.replace(`modules/${MODULE_ID}/templates/`, "").replace(/\.hbs$/, "");
  return overrides[name] || path;
}

export function renderTpl(path, data) {
  return foundry.applications.handlebars.renderTemplate(resolveTemplate(path), data);
}

/* ---------------- Texto y HTML ---------------- */

export function escapeHTML(str) {
  return String(str ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

export function stripHTML(html, max = 240) {
  const div = document.createElement("div");
  div.innerHTML = html ?? "";
  const text = (div.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export const TextEditorImpl = () => foundry.applications.ux.TextEditor.implementation;

export async function enrich(html) {
  return TextEditorImpl().enrichHTML(html ?? "", { secrets: game.user.isGM });
}

export function getDragData(event) {
  try { return TextEditorImpl().getDragEventData(event) ?? {}; }
  catch { return {}; }
}

/* ---------------- Formularios ---------------- */

/** Lee los campos con [name] de un elemento y devuelve un objeto expandido. */
export function readForm(root) {
  const flat = {};
  for (const el of root.querySelectorAll("[name]")) {
    const name = el.getAttribute("name");
    if (!name) continue;
    if (el.type === "checkbox") flat[name] = el.checked;
    else if (el.type === "radio") { if (el.checked) flat[name] = el.value; }
    else if (el.type === "number") flat[name] = el.value === "" ? null : Number(el.value);
    else if (el.tagName === "SELECT" && el.multiple) flat[name] = [...el.selectedOptions].map(o => o.value);
    else flat[name] = el.value ?? "";
  }
  return foundry.utils.expandObject(flat);
}

export function toArray(obj) {
  if (!obj) return [];
  if (Array.isArray(obj)) return obj;
  return Object.keys(obj).sort((a, b) => Number(a) - Number(b)).map(k => obj[k]);
}

export function parseValue(input) {
  const dtype = input.dataset.dtype;
  if (input.type === "checkbox") return input.checked;
  if (dtype === "Number") return Number(input.value) || 0;
  if (dtype === "NumberOrNull") return input.value === "" ? null : Number(input.value);
  if (dtype === "Percent") return (Number(input.value) || 0) / 100;
  if (dtype === "List") return input.value.split(",").map(s => s.trim()).filter(Boolean);
  return input.value;
}

/* ---------------- Documentos ---------------- */

export function isForge(actor) {
  return actor?.getFlag?.(MODULE_ID, "kind") ?? null;
}

export function itemTypeLabel(type) {
  const key = CONFIG.Item?.typeLabels?.[type];
  return key ? game.i18n.localize(key) : (type ?? "");
}

export function actorTypes() {
  const types = game.documentTypes?.Actor ?? Object.keys(CONFIG.Actor.dataModels ?? {});
  return types.filter(ty => ty !== "base" && ty !== CONST.BASE_DOCUMENT_TYPE && !ty.startsWith(`${MODULE_ID}.`));
}

/** Personajes que puede usar el usuario actual (todos los de jugadores si es GM). */
export function candidateActors() {
  return game.actors.filter(a => !isForge(a) && (game.user.isGM ? a.hasPlayerOwner : a.isOwner));
}

export function partyActors() {
  return game.actors.filter(a => !isForge(a) && a.hasPlayerOwner);
}

export function defaultActor() {
  const controlled = canvas?.ready ? canvas.tokens?.controlled?.[0]?.actor : null;
  if (controlled && !isForge(controlled) && controlled.isOwner) return controlled;
  if (game.user.character && !isForge(game.user.character)) return game.user.character;
  return candidateActors()[0] ?? null;
}

/** Usuarios (no GM) que poseen un actor. */
export function ownersOf(actor) {
  return game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER"));
}

export function getSpeaker(actor) {
  return ChatMessage.implementation.getSpeaker(actor ? { actor } : {});
}

export async function resolveActor(uuid) {
  if (!uuid) return null;
  const doc = await fromUuid(uuid);
  return doc?.actor ?? doc ?? null;
}

/* ---------------- Tiempo de juego ---------------- */

export function worldTime() {
  return game.time?.worldTime ?? 0;
}

/* Un calendario propio del módulo puede sustituir al del núcleo (ver features/calendar.js) */
let calendarProvider = () => null;
export function setCalendarProvider(fn) { calendarProvider = fn; }
const customCalendar = () => { try { return calendarProvider(); } catch { return null; } };

export function secondsPerDay() {
  const custom = customCalendar();
  if (custom) return custom.secondsPerDay();
  const c = game.time?.calendar;
  const days = c?.days ?? c?.config?.days;
  const h = days?.hoursPerDay, m = days?.minutesPerHour, s = days?.secondsPerMinute;
  return h && m && s ? h * m * s : 86400;
}

export function hoursPerDay() {
  const custom = customCalendar();
  if (custom) return custom.hoursPerDay();
  const c = game.time?.calendar;
  return (c?.days ?? c?.config?.days)?.hoursPerDay || 24;
}

export function hourOfDay() {
  const custom = customCalendar();
  if (custom) return custom.hourOfDay(worldTime());
  const comp = game.time?.components;
  if (comp && Number.isFinite(comp.hour)) return comp.hour;
  const spd = secondsPerDay();
  return Math.floor(((worldTime() % spd) + spd) % spd / (spd / hoursPerDay()));
}

/** Fecha de juego legible (calendario propio activo o el del núcleo). */
export function formatGameDate(seconds = worldTime()) {
  const custom = customCalendar();
  if (custom) return custom.format(seconds);
  try {
    const c = game.time?.calendar;
    // El formato por defecto del núcleo es una marca de tiempo («0000-01-02 00:00:00»): se monta una fecha legible
    const tc = c?.timeToComponents?.(seconds), m = tc && c.months?.values?.[tc.month];
    if (m) return t("Time.CoreDate", { d: tc.dayOfMonth + 1, m: game.i18n.localize(m.name), y: tc.year + (Number(c.years?.yearZero) || 0), h: String(tc.hour).padStart(2, "0"), mm: String(tc.minute).padStart(2, "0") });
    if (c?.format) return c.format(seconds);
  } catch { /* formato no disponible */ }
  return `${t("Time.Day")} ${Math.floor(seconds / secondsPerDay()) + 1}`;
}

export function formatDuration(seconds) {
  const spd = secondsPerDay();
  const neg = seconds < 0;
  seconds = Math.abs(seconds);
  const d = Math.floor(seconds / spd);
  const h = Math.floor((seconds % spd) / (spd / hoursPerDay()));
  const txt = d ? `${d} ${t("Time.Days")}${h ? ` ${h} ${t("Time.Hours")}` : ""}` : `${h} ${t("Time.Hours")}`;
  return neg ? t("Time.Ago", { t: txt }) : txt;   // un plazo vencido se lee «hace 1 d», no «−1 d»
}

/* ---------------- Interfaz ---------------- */

/** Ruta de un icono del módulo (assets/icons/<carpeta>/<clave>.svg, de game-icons.net, CC BY 3.0). */
export const afIcon = (folder, key) => `modules/${MODULE_ID}/assets/icons/${folder}/${key}.svg`;
export const AF_ICON_ROOT = `modules/${MODULE_ID}/assets/icons`;

/** Selector de imagen: si no hay imagen o es un icono del módulo, abre directamente la biblioteca de iconos. */
export function editImage(current, callback) {
  const FP = foundry.applications.apps.FilePicker.implementation;
  const own = !current || current.startsWith(AF_ICON_ROOT) || current.startsWith("icons/svg/");
  const fp = new FP({ type: "image", current: own ? (current?.startsWith(AF_ICON_ROOT) ? current : `${AF_ICON_ROOT}/`) : current, callback });
  return fp.browse(own ? (current?.startsWith(AF_ICON_ROOT) ? current.replace(/[^/]+$/, "") : AF_ICON_ROOT) : undefined);
}

/** Clases para que los diálogos de Foundry que abre el módulo lleven su tema. */
export const dialogClasses = () => ["adventure-forge", `af-theme-${setting("theme") || "auto"}`];

export async function confirm(title, content) {
  const { DialogV2 } = foundry.applications.api;
  return DialogV2.confirm({ classes: dialogClasses(), window: { title }, content: `<p>${content}</p>`, rejectClose: false });
}

export async function promptForm(title, content, label) {
  const { DialogV2 } = foundry.applications.api;
  return DialogV2.prompt({ classes: dialogClasses(),
    window: { title },
    content: `<div class="adventure-forge af-dialog">${content}</div>`,
    ok: { label: label ?? t("Common.Confirm"), callback: (ev, btn) => readForm(btn.form) },
    rejectClose: false
  });
}

export async function promptQty({ title, max = null, extra = "" }) {
  const res = await promptForm(title, `${extra}
    <div class="form-group"><label>${t("Common.Quantity")}</label>
    <input type="number" name="qty" value="1" min="1" step="1" ${max ? `max="${max}"` : ""} autofocus></div>`);
  if (!res) return null;
  const q = Math.max(1, Math.floor(res.qty) || 1);
  return max ? Math.min(q, max) : q;
}

export function playSound(src) {
  if (!src) return;
  try { foundry.audio.AudioHelper.play({ src, volume: 0.6, autoplay: true, loop: false }, false); } catch { /* sin audio */ }
}

/** Re-renderiza las aplicaciones abiertas del módulo que dependen de cierta clave. */
/* Re-render agrupado: varias llamadas seguidas (ajuste + actor + historial…) producen un solo render por ventana.
 * Si el usuario está escribiendo en la ventana, se espera a que salga del campo para no quitarle el foco. */
const pendingApps = new Set();
let refreshTimer = null;
const isEditing = app => {
  const el = document.activeElement;
  return !!el && app.element?.contains(el) && el.matches?.("input:not([type=checkbox]):not([type=radio]):not([type=color]):not([type=range]), textarea, [contenteditable]");
};
function flushRefresh() {
  refreshTimer = null;
  for (const app of pendingApps) {
    pendingApps.delete(app);
    if (!app.rendered) continue;
    if (isEditing(app)) {
      document.activeElement.addEventListener("blur", () => setTimeout(() => app.rendered && app.render(), 0), { once: true });
      continue;
    }
    app.render();
  }
}
/** Estado de la simulación: «dry» mientras se calcula una previsión (nada se guarda ni se refresca). */
export const SIM = { dry: false };

export function refreshApps(key) {
  if (SIM.dry) return;
  for (const app of foundry.applications.instances.values()) {
    if (app.constructor.refreshOn?.includes(key) && app.rendered) pendingApps.add(app);
  }
  if (pendingApps.size && !refreshTimer) refreshTimer = setTimeout(flushRefresh, 30);
}

/** Trozo de update que borra la clave `hoja` de `ruta`: { ...borrar("flags.x", "kind") }. */
export const borrar = (ruta, hoja) => globalThis._del ? { [`${ruta}.${hoja}`]: _del } : { [`${ruta}.-=${hoja}`]: null }; // v13: «-=»

export function saveJSON(data, filename) {
  const fn = foundry.utils.saveDataToFile;
  fn(JSON.stringify(data, null, 2), "application/json", filename);
}

export function pickFile(accept = ".json") {
  return new Promise(resolve => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      resolve(file ? await file.text() : null);
    });
    input.click();
  });
}

/** Número tolerante: «1.000 mo», «12,5», «7 po». */
export function parseLooseNumber(v) {
  if (typeof v === "number") return v;
  const m = String(v ?? "").match(/-?\d[\d.,]*/);
  if (!m) return null;
  let s = m[0];
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
  s = s.replace(",", ".");
  const n = parseFloat(s);
  return Number.isNaN(n) ? null : n;
}
