/**
 * Exploración de hexágonos (inspirada en Forbidden Lands, Kingmaker y los hexcrawls clásicos):
 *  - Niebla de guerra: cada territorio está sin explorar (0), avistado (1) o explorado (2).
 *    Los territorios anteriores a la v2.10 no tienen el campo y cuentan como explorados.
 *  - El grupo es una ficha en el mapa. Al viajar, cada hexágono cuesta días según el terreno y el clima;
 *    se revela, se tiran encuentros y se pueden descubrir lugares de interés.
 *  - Cargos de viaje: guía, vigía, forrajeador, cazador y explorador. Cada cargo ocupado mejora una tirada.
 *  - Clima por estación: cambia una vez al día y multiplica el ritmo de marcha.
 */
import { terName } from "./realms.js";
import { TRANSPORTS, TRANSPORT_GROUPS, TERRAIN_GROUP, L as LANG } from "../data/catalog.js";
import { t, escapeHTML, setting, partyActors, secondsPerDay } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { opt, enabled } from "../core/features.js";
import { territoryIndex, findPath, terrainOf, patternOf, HEX_DIRS, hexKey, chaseChance, fleeModOf } from "./realms.js";
import { makeRng, randomSeed, wildEncounter, wildEncounterText, poiFor, loadDefaults, listEntries, roll } from "./generators.js";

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
  scout: { icon: "fa-binoculars", img: "roles/scout" },
  mapper: { icon: "fa-map", img: "roles/diplomat" },
  quartermaster: { icon: "fa-box", img: "roles/steward" },
  chronicler: { icon: "fa-feather", img: "roles/counselor" }
};

/**
 * Fichas de terreno por estación: cada terreno tiene su mala época (el invierno cierra los pasos, la primavera
 * desborda las ciénagas, el verano abrasa el desierto). Multiplica los días de marcha. 0 primavera … 3 invierno.
 */
export const SEASON_TERRAIN = {
  mountains: [1.1, 1, 1.1, 1.5], hills: [1.05, 1, 1.05, 1.2], tundra: [1.1, 1, 1.15, 1.4], swamp: [1.35, 1.1, 1.15, 1],
  marsh: [1.35, 1.1, 1.15, 1], desert: [1, 1.4, 1, 0.9], jungle: [1.15, 1.2, 1.1, 1], forest: [1.05, 1, 1.1, 1.15], farmland: [1.1, 1, 1, 1.05]
};
export const seasonFactor = (terrainKey, season) => SEASON_TERRAIN[terrainKey]?.[season] ?? 1;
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
/** Terrenos húmedos que desgastan el equipo (opción «durability.climateWear»). */
export const WET_TERRAINS = ["jungle", "swamp", "coast", "marsh"];

export function hexDays(ter, { weather = currentWeather(), pace = "normal", season = null } = {}) {
  const sf = season === null || !opt("realms.seasonTerrain") ? 1 : seasonFactor(patternOf(terrainOf(ter)), season);
  return hexDaysBase(ter, { weather, pace }) * travelSpeedFactor(ter) * sf;
}

/** Establos del grupo (×0,9) y barco activo en hexágonos de agua (según su velocidad). */
export function travelSpeedFactor(ter) {
  let f = 1;
  try { if (_perks?.().has("travel:speed")) f *= 0.9; } catch { /* sin estancias */ }
  try { const s = _ship?.(); const water = ["coast", "lake", "sea", "ocean", "river"].includes(patternOf(terrainOf(ter ?? {}))); if (s && water) f /= Math.max(0.5, s.speed || 1); } catch { /* sin barcos */ }
  return f;
}
let _perks = null, _ship = null;
const WATER_PATTERNS = ["coast", "lake", "sea", "ocean", "river", "reef"];
export function setTravelProviders({ perks, ship } = {}) { if (perks) _perks = perks; if (ship) _ship = ship; }

function hexDaysBase(ter, { weather = currentWeather(), pace = "normal", transport = getParty().transport } = {}) {
  const perDay = Math.max(0.05, n0(setting("partyHexesPerDay")) || 2);
  const cost = n0(terrainOf(ter).moveCost) || 1;
  return cost / perDay / (WEATHER[weather]?.speed ?? 1) / (PACES[pace] ?? 1) / transportFactor(ter, transport);
}

/* ---------------- Transportes ---------------- */

/** Rapidez de un transporte en un terreno respecto a ir a pie (1 = igual). */
export function transportFactor(ter, key) {
  if (!key || key === "foot" || !opt("realms.transports")) return 1;
  const tr = TRANSPORTS.find(x => x[0] === key);
  if (!tr) return 1;
  const group = TERRAIN_GROUP[patternOf(terrainOf(ter ?? {}))] ?? "plains";
  const i = TRANSPORT_GROUPS.indexOf(group);
  const foot = TRANSPORTS[0][2][i] || 1;
  return Math.max(0.1, (tr[2][i] || foot) / foot);
}
export const transportOptions = (current = getParty().transport ?? "foot") =>
  TRANSPORTS.map(([key, names, , icon]) => ({ key, value: key, icon, label: LANG(game.i18n?.lang, names), selected: key === current, active: key === current }));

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
  const seasonNoted = new Set();
  const marches = enabled("marches") ? await import("./marches.js") : null;
  let lastRing = marches ? (marches.dangerRing(byId.get(p.territoryId), list) ?? 0) : 0;
  for (const step of trip.steps) {
    const ter = byId.get(step.id);
    const terrainKey = patternOf(terrainOf(ter));
    const days = hexDays(ter, { weather, pace: p.pace, season });
    totalDays += days; dayClock += days;
    // Un cambio de clima por día completo
    while (dayClock >= 1) { dayClock -= 1; weather = rollWeather(season, rng); }
    const entry = { id: ter.id, name: terName(ter), days: Math.round(days * 10) / 10, weather, events: [] };
    // La mala estación del terreno, una vez por viaje y terreno
    const sf = opt("realms.seasonTerrain") ? seasonFactor(terrainKey, season) : 1;
    if (sf >= 1.15 && !seasonNoted.has(terrainKey)) { seasonNoted.add(terrainKey); entry.events.push({ icon: "fa-snowflake", text: t(`Explore.SeasonHard.${terrainKey}`, { pct: Math.round((sf - 1) * 100) }) }); }
    // Perderse (opción «realms.getLost»): según el terreno y el clima; el guía reduce el riesgo a la mitad
    if (opt("realms.getLost")) {
      const { lostChanceOf } = await import("./realms.js");
      const fogMod = weather === "fog" || weather === "blizzard" ? 1.5 : weather === "storm" ? 1.25 : 1;
      const chance = lostChanceOf(terrainOf(ter)) * fogMod * (has("guide") ? 0.5 : 1);
      if (rng() * 100 < chance) {
        const lost = Math.max(0.25, days * 0.5);
        totalDays += lost; dayClock += lost; entry.days = Math.round((days + lost) * 10) / 10;
        const dir = t(`Explore.Dir.${["n", "ne", "e", "se", "s", "sw", "w", "nw"][Math.floor(rng() * 8)]}`);
        entry.events.push({ icon: "fa-compass", text: t("Explore.Lost", { dir, days: Math.round(lost * 10) / 10 }) });
      }
    }
    // Viento en el mar (opción «ships.wind»): 1d12 al día cambia la velocidad del barco; a vela puede perder el rumbo o inundarse
    const ship = _ship?.();
    if (ship && WATER_PATTERNS.includes(terrainKey) && opt("ships.wind")) {
      const { windFor, damageShip } = await import("./ships.js");
      const w = windFor(ship, 2 + Math.floor(rng() * 6) + Math.floor(rng() * 6));
      const adj = days / Math.max(0.2, w.factor) - days;
      totalDays += adj; dayClock += adj;
      entry.days = Math.round((entry.days + adj) * 10) / 10;
      entry.events.push({ icon: "fa-wind", text: t("Ships.WindDay", { wind: t(`Ships.Wind.${w.key}`), roll: w.roll, pct: Math.round(w.factor * 100) }) });
      if (rng() * 100 < w.lost) {
        const lost = Math.max(0.25, days * 0.5);
        totalDays += lost; dayClock += lost; entry.days = Math.round((entry.days + lost) * 10) / 10;
        entry.events.push({ icon: "fa-compass", text: t("Ships.OffCourse", { days: Math.round(lost * 10) / 10 }) });
      }
      if (rng() * 100 < w.flood) {
        const dmg = Math.max(n0(ship.threshold), Math.ceil(n0(ship.maxHp) * (0.05 + rng() * 0.1)));
        const res = await damageShip(ship.id, dmg);
        entry.events.push({ icon: "fa-water", text: t(res?.sunk ? "Ships.Sunk" : "Ships.Flooded", { name: ship.name, dmg: res?.dmg ?? dmg }) });
        if (res?.sunk) stopped = true;
      }
    }
    const wasNew = exploreState(ter) < 2;
    revealIn(list, ter.id, { radius: has("scout") ? 2 : 1 });
    if (wasNew) entry.events.push({ icon: "fa-map", text: t("Explore.Explored") });
    // Descubrimientos: el guía aumenta la probabilidad
    for (const poi of ter.pois ?? []) {
      if (poi.discovered) continue;
      if (rng() < (has("guide") ? 0.75 : 0.45) + (has("mapper") ? 0.15 : 0)) { poi.discovered = true; entry.events.push({ icon: "fa-location-dot", text: t("Explore.Found", { name: poi.name }), poi: true }); }
    }
    // Encuentro: más probable con amenazas, menos con ritmo lento; el vigía evita la sorpresa
    const here = threats.filter(x => x.territoryId === ter.id);
    // West Marches: cuanto más lejos de la base, más peligro
    const ring = marches ? marches.dangerRing(ter, list) : null;
    if (ring !== null && ring > lastRing) entry.events.push({ icon: "fa-skull", text: t("Marches.RingEnter", { n: ring, pct: Math.round(marches.ringBonus(ring) * 100) }) });
    if (ring !== null) lastRing = ring;
    const chance = Math.min(0.95, encBase * (WEATHER[weather]?.enc ?? 1) * (p.pace === "fast" ? 1.25 : p.pace === "slow" ? 0.8 : 1) + here.length * 0.3 + (ring ? marches.ringBonus(ring) : 0));
    const hit = rng() < chance;
    if (hit && !here.length && rng() < 0.4) {
      // Escena sin combate: da color al viaje y no lo detiene
      const what = sceneFor(ter, rng);
      if (what) entry.events.push({ icon: "fa-eye", text: t("Explore.Scene", { what }) });
    } else if (hit) {
      if (here.length && rng() < 0.6) {
        const surprise = !has("watch") && rng() < 0.4;
        entry.events.push({ icon: "fa-dragon", text: t(surprise ? "Explore.Ambush" : "Explore.Encounter", { what: here[0].name }), encounter: true });
        if (stopOnEncounter) stopped = true;
      } else {
        // Regla 60/40: rastros, gente, peligros y hallazgos; los rastros pueden llevar a un lugar cercano ya conocido
        const near = list.filter(o => o.id !== ter.id && Math.abs((o.q ?? 0) - (ter.q ?? 0)) + Math.abs((o.r ?? 0) - (ter.r ?? 0)) <= 3).flatMap(o => (o.pois ?? []).map(x => x.name)).filter(Boolean);
        const e = wildEncounter(terrainKey, rng, { near });
        const extra = e.leads ?? e.hook ?? (e.options ? e.options.join(" / ") : e.exit) ?? "";
        const fight = e.category === "creature";
        const surprise = fight && !has("watch") && rng() < 0.4;
        entry.events.push({ icon: { creature: "fa-dragon", sign: "fa-shoe-prints", npc: "fa-user", hazard: "fa-triangle-exclamation", discovery: "fa-gem" }[e.category] ?? "fa-dragon",
          text: `${t(surprise ? "Explore.Ambush" : "Explore.Encounter", { what: `${t(`Gen.EncCat.${e.category}`)}: ${e.what}` })}${extra ? ` (${extra})` : ""}${e.reaction ? ` · ${t("Gen.Field.reaction")} ${e.reaction}` : ""}`, encounter: fight || e.category === "hazard" });
        if (stopOnEncounter && (fight || e.category === "hazard")) stopped = true;
      }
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
  // Desgaste por el clima: la humedad de la selva, el pantano o la costa oxida y pudre el equipo (una vez por viaje)
  const wet = log.some(e => WET_TERRAINS.includes(patternOf(terrainOf(byId.get(e.id)))));
  let worn = 0;
  if (wet && opt("durability.climateWear") && rng() * 100 < Math.max(0, n0(setting("climateWearChance")))) {
    try { const { wearParty } = await import("./durability.js"); const r = await wearParty(1); worn = n0(r?.items); if (worn) log.at(-1)?.events.push({ icon: "fa-droplet", text: t("Explore.ClimateWear") }); } catch { /* sin desgaste */ }
  }
  // Comida: cada miembro consume una ración por día; el forrajeo suma
  const food = await applyFood(totalDays, forage);
  // Contratados: cobran por día empezado; si el viaje se torció, alguno puede plantarse
  let wages = null, wavering = [];
  if (enabled("ledger")) {
    const { wagesFor, loyaltyChecks } = await import("./ledger.js");
    wages = wagesFor(totalDays);
    if (!wages.count) wages = null;
    if (stopped) wavering = loyaltyChecks(rng);
  }
  // Intendente: cuánto queda y cuánto cuesta volver a la base (el punto de no retorno)
  let supply = null;
  if (has("quartermaster") && food?.left !== undefined) {
    const baseId = setting("marchesBase");
    const back = baseId && baseId !== at ? planTrip(baseId)?.days ?? null : 0;
    const daysLeft = Math.floor(food.left / Math.max(1, partyActors().length));
    supply = { daysLeft, back, turn: back !== null && daysLeft <= Math.ceil(back) + 1 };
  }
  const html = journeyHTML(log, { totalDays, food, stopped, forage, wages, wavering, supply });
  // Cronista: el viaje queda escrito en el informe de expedición
  if (has("chronicler")) { try { const { chronicle } = await import("./ledger.js"); await chronicle(html, { title: `${terName(byId.get(p.territoryId)) ?? ""} → ${terName(byId.get(at)) ?? ""}` }); } catch (err) { console.warn(err); } }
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
    const owner = resolveOwner(def, {});
    if (delta) await changeResource(def.id, owner, { delta, reason: t("Explore.Journal") });
    const { getValue } = await import("./resources.js");
    return { name: def.name, delta, left: Number(getValue(def, owner)) || 0 };
  } catch (err) { console.warn(err); return null; }
}

function journeyHTML(log, { totalDays, food, stopped, forage, wages = null, wavering = [], supply = null }) {
  const rows = log.map(e => `<li><strong>${escapeHTML(e.name)}</strong> <small>${e.days} d · ${escapeHTML(t(`Weather.${e.weather}`))}</small>${e.events.length ? `<ul>${e.events.map(ev => `<li><i class="fa-solid ${ev.icon}"></i> ${escapeHTML(ev.text)}</li>`).join("")}</ul>` : ""}</li>`).join("");
  const foot = [t("Explore.TotalDays", { days: totalDays })];
  if (forage) foot.push(t("Explore.Foraged", { n: forage }));
  if (food) foot.push(`${escapeHTML(food.name)}: ${food.delta > 0 ? "+" : ""}${food.delta}`);
  if (stopped) foot.push(t("Explore.Stopped"));
  if (wages) foot.push(t("Ledger.WagesPaid", { n: wages.count, total: wages.total }));
  if (wavering.length) foot.push(t("Ledger.Wavering", { names: wavering.join(", ") }));
  if (supply) foot.push(supply.back === null ? t("Explore.SupplyNoBase", { days: supply.daysLeft }) : t(supply.turn ? "Explore.SupplyTurn" : "Explore.Supply", { days: supply.daysLeft, back: Math.round(supply.back * 10) / 10 }));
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
  const what = wildEncounterText(patternOf(terrainOf(ter)), rng);
  await ChatMessage.create({
    content: `<div class="af-journey"><h3><i class="fa-solid fa-dragon"></i> ${escapeHTML(terName(ter))}</h3><p>${escapeHTML(t("Explore.Encounter", { what }))}</p></div>`,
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
    placed: !!ter, territoryId: p.territoryId, territoryName: terName(ter) || "", pace: p.pace,
    weather: w, weatherLabel: t(`Weather.${w}`), weatherImg: `modules/adventure-forge/assets/icons/weather/${w}.svg`, weatherSpeed: WEATHER[w]?.speed ?? 1,
    roles: Object.entries(TRAVEL_ROLES).map(([k, r]) => {
      const a = game.actors.get(p.roles?.[k] ?? "");
      return { key: k, icon: r.icon, img: `modules/adventure-forge/assets/icons/${r.img}.svg`, label: t(`Explore.Role.${k}`), hint: t(`Explore.RoleHint.${k}`), actorId: a?.id ?? "", actorName: a?.name ?? "", actorImg: a?.img ?? "" };
    }),
    paces: Object.keys(PACES).map(k => ({ key: k, label: t(`Explore.Pace.${k}`), active: k === p.pace })),
    transports: opt("realms.transports") ? transportOptions(p.transport ?? "foot") : [],
    weathers: Object.keys(WEATHER).map(k => ({ key: k, label: t(`Weather.${k}`), active: k === w })),
    chase: (() => {
      const fleeing = Math.max(1, partyActors().length || 4), pursuers = fleeing * 2;
      const terrain = ter ? terrainOf(ter) : null;
      return { fleeing, pursuers, terrain: terrain?.name ?? "—", terrainMod: terrain ? fleeModOf(terrain) : 0, chance: chaseChance({ fleeing, pursuers, terrain }).chance };
    })(),
    fog: fogOn()
  };
}

/* ---------------- Escenas de viaje ---------------- */

/**
 * Escena sin combate según el lugar: en territorios desarrollados (ciudades) escenas urbanas,
 * en el resto escenas de camino o del terreno. Devuelve null si la característica está apagada.
 */
export function sceneFor(ter, rng = Math.random) {
  if (!opt("realms.travelScenes")) return null;
  const key = patternOf(terrainOf(ter ?? {}));
  if (n0(ter?.development) >= 3 && listEntries("scene.urban").length && rng() < 0.7) return roll("scene.urban", rng);
  if (rng() < 0.35 && listEntries("scene.road").length) return roll("scene.road", rng);
  const own = listEntries(`scene.${key}`);
  return own.length && rng() < 0.7 ? roll(`scene.${key}`, rng) : roll("scene.common", rng);
}

/** Dificultad extra para recolectar según el clima (y el forrajeador del grupo la reduce). */
export const WEATHER_GATHER = { clear: 0, cloudy: 0, wind: 1, heat: 1, rain: 2, fog: 3, snow: 3, storm: 5, blizzard: 6 };
export function gatherWeatherMod(actor) {
  if (!opt("professions.weatherMods")) return 0;
  const p = getParty();
  const forager = actor && p.roles?.forager === actor.id ? -2 : 0;
  return (WEATHER_GATHER[currentWeather()] ?? 0) + forager;
}

/* ---------------- Reloj de exploración ---------------- */

/** Seis tramos del día de cuatro horas cada uno. */
export const DAY_STAGES = ["earlyMorning", "morning", "afternoon", "evening", "night", "lateNight"];
const clockState = () => ({ spent: 0, timers: [], ...(setting("exploreClock") ?? {}) });
const saveClock = s => game.settings.set("adventure-forge", "exploreClock", s);

/** Hora del día (0-24) según el calendario activo o las 24 h de Foundry. */
async function hourNow() {
  try {
    const { activeCalendar, decompose } = await import("./calendar.js");
    const cal = activeCalendar();
    if (cal) { const d = decompose(cal); return { hour: d.hour ?? 0, minute: d.minute ?? 0, hpd: Number(cal.hoursPerDay) || 24 }; }
  } catch { /* sin calendario */ }
  const secs = game.time.worldTime % 86400;
  return { hour: Math.floor(secs / 3600), minute: Math.floor((secs % 3600) / 60), hpd: 24 };
}

/**
 * Gasta tramos de tiempo (por defecto 10 minutos cada uno): avanza el reloj, consume temporizadores
 * y cada N tramos comprueba si hay un encuentro o una escena en el lugar del grupo.
 */
export async function spendTime(segments = 1, label = "", { random = Math.random } = {}) {
  if (!opt("realms.exploreClock")) return null;
  segments = Math.max(1, Math.round(n0(segments)));
  const mins = Math.max(1, n0(setting("exploreTurnMinutes")) || 10);
  const every = Math.max(1, n0(setting("exploreCheckEvery")) || 3);
  const chance = Math.max(0, Math.min(100, n0(setting("exploreCheckChance") ?? 17))) / 100;
  const s = clockState();
  const out = { label, segments, events: [], expired: [] };
  for (let i = 0; i < segments; i++) {
    s.spent = n0(s.spent) + 1;
    for (const tm of s.timers) tm.left = n0(tm.left) - 1;
    if (s.spent % every === 0 && random() < chance * (WEATHER[currentWeather()]?.enc ?? 1)) {
      const ter = getList("territories").find(x => x.id === getParty().territoryId);
      await loadDefaults();
      if (random() < 0.5) { const sc = sceneFor(ter, random); if (sc) out.events.push({ icon: "fa-eye", text: sc }); }
      else out.events.push({ icon: "fa-dragon", text: t("Explore.Encounter", { what: wildEncounterText(patternOf(terrainOf(ter ?? {})), random, { night: ["night", "lateNight"].includes(DAY_STAGES[s.spent % DAY_STAGES.length]) }) }) });
    }
  }
  out.expired = s.timers.filter(tm => tm.left <= 0).map(tm => tm.label);
  s.timers = s.timers.filter(tm => tm.left > 0);
  await saveClock(s);
  await game.time.advance(segments * mins * 60);
  const lines = [
    `<p><i class="fa-solid fa-hourglass-half"></i> ${escapeHTML(label || t("Clock.Spent"))}: ${t("Clock.Minutes", { n: segments * mins })}</p>`,
    ...out.expired.map(x => `<p><i class="fa-solid fa-bell"></i> ${escapeHTML(t("Clock.TimerDone", { label: x }))}</p>`),
    ...out.events.map(e => `<p><i class="fa-solid ${e.icon}"></i> ${escapeHTML(e.text)}</p>`)
  ];
  await ChatMessage.create({ content: `<div class="af-journey">${lines.join("")}</div>`, speaker: ChatMessage.getSpeaker({ alias: t("Clock.Title") }), whisper: out.events.length ? ChatMessage.getWhisperRecipients("GM").map(u => u.id) : [] });
  return out;
}

export async function addTimer(label, segments) {
  const s = clockState();
  s.timers.push({ id: Math.random().toString(36).slice(2, 10), label: String(label || t("Clock.Timer")), left: Math.max(1, Math.round(n0(segments))), total: Math.max(1, Math.round(n0(segments))) });
  await saveClock(s);
}
export async function removeTimer(id) { const s = clockState(); s.timers = s.timers.filter(x => x.id !== id); await saveClock(s); }

export async function clockView() {
  const { hour, minute, hpd } = await hourNow();
  const stageLen = hpd / 6;
  const stage = Math.min(5, Math.floor(hour / stageLen));
  const mins = Math.max(1, n0(setting("exploreTurnMinutes")) || 10);
  const seg = Math.floor(minute / mins);
  const perHour = Math.max(1, Math.round(60 / mins));
  const s = clockState();
  return {
    on: opt("realms.exploreClock"), mins, hour, minute: String(minute).padStart(2, "0"),
    stages: DAY_STAGES.map((k, i) => ({ key: k, label: t(`Clock.Stage.${k}`), active: i === stage, past: i < stage })),
    segments: Array.from({ length: Math.min(12, perHour) }, (_, i) => ({ on: i < seg })),
    every: Math.max(1, n0(setting("exploreCheckEvery")) || 3), untilCheck: Math.max(1, n0(setting("exploreCheckEvery")) || 3) - (n0(s.spent) % (Math.max(1, n0(setting("exploreCheckEvery")) || 3))),
    timers: s.timers.map(x => ({ ...x, pct: Math.round(100 * n0(x.left) / Math.max(1, n0(x.total))) })),
    actions: [["search", 1], ["lock", 1], ["door", 1], ["map", 2], ["shortRest", 6], ["longRest", 48]].map(([k, n]) => ({ key: k, n, label: t(`Clock.Action.${k}`) }))
  };
}
