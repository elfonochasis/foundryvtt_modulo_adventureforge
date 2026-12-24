/**
 * Exploración de hexágonos (inspirada en Forbidden Lands, Kingmaker y los hexcrawls clásicos):
 *  - Niebla de guerra: cada territorio está sin explorar (0), avistado (1) o explorado (2).
 *    Los territorios anteriores a la v2.10 no tienen el campo y cuentan como explorados.
 *  - El grupo es una ficha en el mapa. Al viajar, cada hexágono cuesta días según el terreno y el clima;
 *    se revela, se tiran encuentros y se pueden descubrir lugares de interés.
 *  - Cargos de viaje: guía, vigía, forrajeador, cazador y explorador. Cada cargo ocupado mejora una tirada.
 *  - Clima por estación: cambia una vez al día y multiplica el ritmo de marcha.
 */
import { t, escapeHTML, setting, partyActors, secondsPerDay } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { territoryIndex, findPath, terrainOf, patternOf, HEX_DIRS, hexKey } from "./realms.js";
import { makeRng, randomSeed, encounterFor, poiFor, loadDefaults, listEntries, roll } from "./generators.js";

const n0 = v => Number(v) || 0;

/* ---------------- Clima ---------------- */

/** speed: multiplicador de la marcha; enc: multiplicador de la probabilidad de encuentro. */
export const WEATHER = {
  clear: { speed: 1, enc: 1 }, cloudy: { speed: 1, enc: 1 }, rain: { speed: 0.8, enc: 0.8 }, storm: { speed: 0.5, enc: 0.6 },
  fog: { speed: 0.75, enc: 1.3 }, wind: { speed: 0.9, enc: 1 }, heat: { speed: 0.75, enc: 1 }, snow: { speed: 0.6, enc: 0.7 }, blizzard: { speed: 0.3, enc: 0.4 }
};
/** Pesos por estación: 0 primavera, 1 verano, 2 otoño, 3 invierno. */
const WEATHER_TABLE = [
  { clear: 4, cloudy: 3, rain: 3, storm: 1, fog: 2, wind: 2 },
  { clear: 6, cloudy: 2, rain: 1, storm: 2, heat: 3, wind: 1 },
  { clear: 3, cloudy: 3, rain: 3, storm: 1, fog: 3, wind: 3 },
  { clear: 2, cloudy: 3, snow: 4, blizzard: 1, fog: 2, wind: 2 }
];
export function rollWeather(season = 0, rng = Math.random) {
  const tbl = WEATHER_TABLE[((season % 4) + 4) % 4];
  const total = Object.values(tbl).reduce((a, w) => a + w, 0);
  let r = rng() * total;
  for (const [k, w] of Object.entries(tbl)) { r -= w; if (r <= 0) return k; }
  return "clear";
}
/** Estación según el mes del calendario activo (o la fijada a mano en el grupo). */
export async function currentSeason() {
  const party = setting("party") ?? {};
  if (party.season !== undefined && party.season !== "" && party.season !== null) return n0(party.season);
  try {
    const { activeCalendar, decompose } = await import("./calendar.js");
    const cal = activeCalendar();
    const d = decompose(cal);
    const months = cal.months?.length || 12;
    return Math.floor(((d.month + 0.5) / months) * 4 + 3) % 4;
  } catch { return 0; }
}
export const currentWeather = () => setting("weather")?.kind ?? "clear";
export async function setWeather(kind) {
  if (!WEATHER[kind]) return;
  await game.settings.set("adventure-forge", "weather", { ...(setting("weather") ?? {}), kind, at: game.time.worldTime });
}

/* ---------------- Niebla ---------------- */

export const fogOn = () => !!setting("fogOfWar");
/** 0 sin explorar, 1 avistado, 2 explorado (sin campo = explorado). */
export const exploreState = ter => (ter?.explored === undefined || ter?.explored === null ? 2 : n0(ter.explored));
/** ¿Lo ve un jugador? Con niebla, sólo lo avistado o explorado (y siempre que sea visible). */
export const playerSees = ter => !!ter?.visible && (!fogOn() || exploreState(ter) > 0);

/** Marca un territorio explorado y sus vecinos avistados. Devuelve los ids que han cambiado. */
export function revealIn(list, terId, { radius = 1 } = {}) {
  const { byKey } = territoryIndex(list);
  const ter = list.find(x => x.id === terId);
  if (!ter) return [];
  const changed = [];
  if (exploreState(ter) < 2) { ter.explored = 2; changed.push(ter.id); }
  let ring = [ter];
  for (let i = 0; i < radius; i++) {
    const next = [];
    for (const c of ring) for (const [dq, dr] of HEX_DIRS) {
      const n = byKey.get(hexKey(c.q + dq, c.r + dr));
      if (n && exploreState(n) < 1) { n.explored = 1; changed.push(n.id); next.push(n); }
    }
    ring = next;
  }
  return changed;
}

/** GM: cambia el estado de exploración de varios territorios. */
export async function setExplored(ids, state) {
  const list = getList("territories");
  for (const ter of list) if (ids.includes(ter.id)) ter.explored = Math.max(0, Math.min(2, n0(state)));
  await saveList("territories", list);
}
export async function fogAll(state = 0) {
  const list = getList("territories");
  for (const ter of list) ter.explored = state;
  await saveList("territories", list);
}

/* ---------------- Grupo y cargos ---------------- */

export const TRAVEL_ROLES = {
  guide: { icon: "fa-compass", img: "roles/guide" },
  watch: { icon: "fa-eye", img: "roles/watch" },
  forager: { icon: "fa-basket-shopping", img: "roles/forager" },
  hunter: { icon: "fa-crosshairs", img: "roles/hunter" },
  scout: { icon: "fa-binoculars", img: "roles/scout" }
};
export const PACES = { slow: 0.67, normal: 1, fast: 1.33 };

export const getParty = () => ({ territoryId: "", trail: [], roles: {}, pace: "normal", ...(setting("party") ?? {}) });
export async function saveParty(patch) {
  await game.settings.set("adventure-forge", "party", { ...getParty(), ...patch });
}
export async function setRole(role, actorId) {
  const p = getParty();
  await saveParty({ roles: { ...p.roles, [role]: actorId || "" } });
}
export async function placeParty(territoryId) {
  const list = getList("territories");
  revealIn(list, territoryId);
  await saveList("territories", list);
  const p = getParty();
  await saveParty({ territoryId, trail: [...(p.trail ?? []), territoryId].slice(-40) });
}

/** Días que cuesta entrar en un territorio con el clima y el ritmo dados. */
export function hexDays(ter, { weather = currentWeather(), pace = "normal" } = {}) {
  const perDay = Math.max(0.25, n0(setting("partyHexesPerDay")) || 2);
  const cost = n0(terrainOf(ter).moveCost) || 1;
  return cost / perDay / (WEATHER[weather]?.speed ?? 1) / (PACES[pace] ?? 1);
}

/** Vista previa de un viaje: ruta y días por tramo. */
export function planTrip(toId) {
  const p = getParty();
  if (!p.territoryId || p.territoryId === toId) return null;
  const list = getList("territories");
  const route = findPath(p.territoryId, toId, list);
  if (!route) return null;
  const byId = new Map(list.map(x => [x.id, x]));
  let days = 0;
  const steps = route.path.slice(1).map(id => { const d = hexDays(byId.get(id), { pace: p.pace }); days += d; return { id, days: d }; });
  return { path: route.path, steps, days: Math.round(days * 10) / 10 };
}

/**
 * Viaja con el grupo hasta un territorio, hexágono a hexágono.
 * Cada hexágono: se revela, posible encuentro, posible descubrimiento; el clima cambia cada día.
 * Devuelve el diario del viaje. Sólo GM.
 */
export async function travelParty(toId, { advanceTime = setting("travelAdvancesTime"), seed = randomSeed(), stopOnEncounter = true } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  await loadDefaults();
  const trip = planTrip(toId);
  if (!trip) throw new Error(t("Explore.NoRoute"));
  const rng = makeRng(seed);
  const p = getParty();
  const roles = p.roles ?? {};
  const has = r => !!roles[r] && !!game.actors.get(roles[r]);
  const list = getList("territories");
  const byId = new Map(list.map(x => [x.id, x]));
  const threats = getList("threats");
  const season = await currentSeason();
  const encBase = Math.max(0, Math.min(100, n0(setting("encounterChance")))) / 100;
  let weather = currentWeather();
  let dayClock = 0, totalDays = 0;
  const log = [];
  const trail = [...(p.trail ?? [])];
  let at = p.territoryId, stopped = false, forage = 0;
  for (const step of trip.steps) {
    const ter = byId.get(step.id);
    const terrainKey = patternOf(terrainOf(ter));
    const days = hexDays(ter, { weather, pace: p.pace });
    totalDays += days; dayClock += days;
    // Un cambio de clima por día completo
    while (dayClock >= 1) { dayClock -= 1; weather = rollWeather(season, rng); }
    const entry = { id: ter.id, name: ter.name, days: Math.round(days * 10) / 10, weather, events: [] };
    const wasNew = exploreState(ter) < 2;
    revealIn(list, ter.id, { radius: has("scout") ? 2 : 1 });
    if (wasNew) entry.events.push({ icon: "fa-map", text: t("Explore.Explored") });
    // Descubrimientos: el guía aumenta la probabilidad
    for (const poi of ter.pois ?? []) {
      if (poi.discovered) continue;
      if (rng() < (has("guide") ? 0.75 : 0.45)) { poi.discovered = true; entry.events.push({ icon: "fa-location-dot", text: t("Explore.Found", { name: poi.name }), poi: true }); }
    }
    // Encuentro: más probable con amenazas, menos con ritmo lento; el vigía evita la sorpresa
    const here = threats.filter(x => x.territoryId === ter.id);
    const chance = Math.min(0.95, encBase * (WEATHER[weather]?.enc ?? 1) * (p.pace === "fast" ? 1.25 : p.pace === "slow" ? 0.8 : 1) + here.length * 0.3);
    const hit = rng() < chance;
    if (hit && !here.length && rng() < 0.4) {
      // Escena sin combate: da color al viaje y no lo detiene
      const own = listEntries(`scene.${terrainKey}`);
      entry.events.push({ icon: "fa-eye", text: t("Explore.Scene", { what: own.length && rng() < 0.7 ? roll(`scene.${terrainKey}`, rng) : roll("scene.common", rng) }) });
    } else if (hit) {
      const what = here.length && rng() < 0.6 ? here[0].name : encounterFor(terrainKey, rng);
      const surprise = !has("watch") && rng() < 0.4;
      entry.events.push({ icon: "fa-dragon", text: t(surprise ? "Explore.Ambush" : "Explore.Encounter", { what }), encounter: true });
      if (stopOnEncounter) stopped = true;
    }
    // Forrajeo y caza
    if (has("forager") && rng() < 0.5) forage += 1 + Math.floor(rng() * 2);
    if (has("hunter") && rng() < 0.35) forage += 1 + Math.floor(rng() * 3);
    at = ter.id; trail.push(ter.id);
    log.push(entry);
    if (stopped) break;
  }
  await saveList("territories", list);
  totalDays = Math.round(totalDays * 10) / 10;
  await saveParty({ territoryId: at, trail: trail.slice(-40) });
  await game.settings.set("adventure-forge", "weather", { kind: weather, at: game.time.worldTime });
  // Comida: cada miembro consume una ración por día; el forrajeo suma
  const food = await applyFood(totalDays, forage);
  const html = journeyHTML(log, { totalDays, food, stopped, forage });
  await ChatMessage.create({ content: html, speaker: ChatMessage.getSpeaker({ alias: t("Explore.Journal") }), whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id) });
  if (advanceTime && totalDays > 0) await game.time.advance(Math.round(totalDays * secondsPerDay()));
  Hooks.callAll("adventure-forge.partyTravel", { log, totalDays, at });
  return { log, totalDays, at, stopped, food };
}

async function applyFood(days, forage) {
  const resId = setting("travelFoodResource");
  if (!resId) return null;
  try {
    const { defById, changeResource, resolveOwner } = await import("./resources.js");
    const def = defById(resId);
    if (!def) return null;
    const members = Math.max(1, partyActors().length);
    const delta = Math.round(forage - Math.ceil(days) * members);
    if (delta) await changeResource(def.id, resolveOwner(def, {}), { delta, reason: t("Explore.Journal") });
    return { name: def.name, delta };
  } catch (err) { console.warn(err); return null; }
}

function journeyHTML(log, { totalDays, food, stopped, forage }) {
  const rows = log.map(e => `<li><strong>${escapeHTML(e.name)}</strong> <small>${e.days} d · ${escapeHTML(t(`Weather.${e.weather}`))}</small>${e.events.length ? `<ul>${e.events.map(ev => `<li><i class="fa-solid ${ev.icon}"></i> ${escapeHTML(ev.text)}</li>`).join("")}</ul>` : ""}</li>`).join("");
  const foot = [t("Explore.TotalDays", { days: totalDays })];
  if (forage) foot.push(t("Explore.Foraged", { n: forage }));
  if (food) foot.push(`${escapeHTML(food.name)}: ${food.delta > 0 ? "+" : ""}${food.delta}`);
  if (stopped) foot.push(t("Explore.Stopped"));
  return `<div class="af-journey"><h3><i class="fa-solid fa-person-hiking"></i> ${escapeHTML(t("Explore.Journal"))}</h3><ol>${rows}</ol><p>${foot.join(" · ")}</p></div>`;
}

/* ---------------- Lugares de interés ---------------- */

export async function addPoi(territoryId, poi = null) {
  await loadDefaults();
  const list = getList("territories");
  const ter = list.find(x => x.id === territoryId);
  if (!ter) return null;
  const p = poi ?? poiFor(patternOf(terrainOf(ter)), makeRng(randomSeed()));
  (ter.pois ??= []).push(p);
  await saveList("territories", list);
  return p;
}
export async function patchPoi(territoryId, poiId, patch) {
  const list = getList("territories");
  const ter = list.find(x => x.id === territoryId);
  const poi = ter?.pois?.find(x => x.id === poiId);
  if (!poi) return;
  if (patch === null) ter.pois = ter.pois.filter(x => x.id !== poiId);
  else Object.assign(poi, patch);
  await saveList("territories", list);
}

/** Tira un encuentro en un territorio y lo envía al chat (al GM). */
export async function rollEncounterAt(territoryId) {
  await loadDefaults();
  const ter = getList("territories").find(x => x.id === territoryId);
  if (!ter) return null;
  const rng = makeRng(randomSeed());
  const what = encounterFor(patternOf(terrainOf(ter)), rng);
  await ChatMessage.create({
    content: `<div class="af-journey"><h3><i class="fa-solid fa-dragon"></i> ${escapeHTML(ter.name)}</h3><p>${escapeHTML(t("Explore.Encounter", { what }))}</p></div>`,
    speaker: ChatMessage.getSpeaker({ alias: t("Explore.Journal") }), whisper: ChatMessage.getWhisperRecipients("GM").map(u => u.id)
  });
  return what;
}

/** Datos para la interfaz: grupo, cargos, clima. */
export function explorationView() {
  const p = getParty();
  const ter = getList("territories").find(x => x.id === p.territoryId);
  const w = currentWeather();
  return {
    placed: !!ter, territoryId: p.territoryId, territoryName: ter?.name ?? "", pace: p.pace,
    weather: w, weatherLabel: t(`Weather.${w}`), weatherImg: `modules/adventure-forge/assets/icons/weather/${w}.svg`, weatherSpeed: WEATHER[w]?.speed ?? 1,
    roles: Object.entries(TRAVEL_ROLES).map(([k, r]) => {
      const a = game.actors.get(p.roles?.[k] ?? "");
      return { key: k, icon: r.icon, img: `modules/adventure-forge/assets/icons/${r.img}.svg`, label: t(`Explore.Role.${k}`), hint: t(`Explore.RoleHint.${k}`), actorId: a?.id ?? "", actorName: a?.name ?? "", actorImg: a?.img ?? "" };
    }),
    paces: Object.keys(PACES).map(k => ({ key: k, label: t(`Explore.Pace.${k}`), active: k === p.pace })),
    weathers: Object.keys(WEATHER).map(k => ({ key: k, label: t(`Weather.${k}`), active: k === w })),
    fog: fogOn()
  };
}
