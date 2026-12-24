/**
 * Mapas del mundo listos para cargar (v2.17): La Marca del Este y la Costa de la Espada.
 * Cada mapa es una rejilla hexagonal con terreno, reinos, capitales y lugares con nombre, generada con tools/build-maps.py.
 * Al cargarlo se crean los terrenos que falten, las características de asentamiento, los reinos y los territorios.
 * Lo creado lleva «worldMap: <id>» para poder quitarlo o sustituirlo después.
 */
import { t, randomId, setSetting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { addTerrainPack, addSettlementTraits, newTerritory, newRealm } from "./realms.js";
import { SETTLEMENT_STATS, L } from "../data/catalog.js";

export const WORLD_MAPS = {
  marca: () => import("../data/maps/marca.js"),
  faerun: () => import("../data/maps/faerun.js")
};

/** Código de la rejilla → clave de terreno. */
export const MAP_CODES = { "~": "sea", w: "lake", p: "plains", e: "steppe", f: "forest", j: "jungle", h: "hills", m: "mountains", d: "desert", t: "tundra", g: "glacier",
  s: "swamp", v: "savanna", a: "taiga", o: "volcano", q: "oasis", c: "farmland", b: "beach", r: "reef", l: "plateau", x: "badlands" };

const POP = { plains: 900, steppe: 500, forest: 350, jungle: 300, hills: 600, mountains: 200, desert: 80, tundra: 60, glacier: 0, swamp: 150, savanna: 450, taiga: 200,
  volcano: 0, oasis: 600, farmland: 1500, beach: 300, reef: 0, plateau: 400, badlands: 120, sea: 0, lake: 0 };
const WATER = new Set(["sea", "lake", "reef"]);

/** Lista de mapas para la interfaz (sin cargar los datos). */
export function worldMapList() {
  const lang = game.i18n?.lang;
  return [
    { id: "marca", label: L(lang, ["La Marca del Este", "La Marca del Este"]), icon: "fa-skull" },
    { id: "faerun", label: L(lang, ["Costa de la Espada (Reinos Olvidados)", "Sword Coast (Forgotten Realms)"]), icon: "fa-dragon" }
  ];
}

export async function getWorldMap(id) {
  const loader = WORLD_MAPS[id];
  if (!loader) throw new Error(t("WorldMap.Unknown"));
  return (await loader()).default;
}

const axial = (c, r) => ({ q: c - (r - (r & 1)) / 2, r });
const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;

/**
 * Carga un mapa del mundo. Sustituye el mapa del mundo cargado antes (y, con replace, también los territorios de ejemplo).
 * Los territorios propios se conservan y el mapa se coloca a su derecha si se solaparan.
 */
export async function loadWorldMap(id, { replace = true, seaRing = true } = {}) {
  if (!enabled("realms")) throw new Error(t("Example.FeatureOff", { feature: t("Features.realms.Name") }));
  const map = await getWorldMap(id);
  const lang = game.i18n?.lang;
  await addTerrainPack();
  const traits = await addSettlementTraits();
  const terrains = getList("terrains");
  const tOf = key => terrains.find(x => x.terrainKey === key) ?? terrains.find(x => x.pattern === key && !x.terrainKey) ?? terrains.find(x => x.name === t(`Realm.TerrainName.${key}`));
  const tName = key => tOf(key)?.name ?? t(`Realm.TerrainName.${key}`);

  // Quitar el mapa anterior (y los ejemplos, si se sustituye)
  const drop = x => x.worldMap || (replace && x.example);
  const oldTers = getList("territories");
  const dropped = new Set(oldTers.filter(drop).map(x => x.id));
  let ters = oldTers.filter(x => !dropped.has(x.id));
  let realms = getList("realms").filter(r => !r.worldMap && !(replace && r.example));
  const taken = new Set(ters.map(x => `${x.q},${x.r}`));
  const offQ = ters.length ? Math.max(...ters.map(x => x.q + Math.floor(x.r / 2))) + 4 : 0;

  // Reinos
  const realmObjs = map.realms.map(([key, es, en, color, banner]) => ({
    ...newRealm(), id: `wm-${map.id}-${key}`, worldMap: map.id, name: L(lang, [es, en]), color,
    img: `modules/adventure-forge/assets/icons/banners/${banner}.svg`, description: ""
  }));

  // Lugares y regiones
  // Lugares: nombre por idioma (el quinto dato es el nombre en español, si lo tiene); la clave es el original
  const places = new Map(map.places.map(([key, c, r, kind, es]) => [`${c},${r}`, { key, name: L(lang, [es || key, key]), kind }]));
  const placeKey = new Map();
  const regions = map.regions.map(([name, c, r]) => ({ name, ...axial(c, r) }));
  const made = [];
  map.rows.forEach((row, r) => [...row].forEach((code, c) => {
    if (code === "." || (code === "~" && !seaRing)) return;
    const key = MAP_CODES[code] ?? "plains";
    const a = axial(c, r);
    const q = a.q + offQ;
    if (taken.has(`${q},${r}`)) return;
    const realmCh = map.realmRows?.[r]?.[c] ?? ".";
    const realm = realmCh !== "." ? realmObjs[realmCh.charCodeAt(0) - 97] : null;
    const place = places.get(`${c},${r}`);
    // Nombre: el lugar; si no, la región más cercana; si no, el terreno
    let name = place?.name;
    if (!name) {
      let best = null, bd = 7;
      for (const g of regions) { const d = hexDist(a, g); if (d < bd) { bd = d; best = g; } }
      name = best?.name ?? tName(key);
    }
    const stats = place ? SETTLEMENT_STATS[place.kind] ?? SETTLEMENT_STATS.landmark : null;
    const seed = (c * 73856093) ^ (r * 19349663);
    const jitter = ((seed >>> 0) % 1000) / 1000;
    const ter = newTerritory({
      q, r, terrainId: tOf(key)?.id ?? "", realmId: WATER.has(key) ? "" : realm?.id ?? "", name, visible: true, worldMap: map.id,
      hideLabel: !place,
      population: stats ? stats[0] : Math.round((POP[key] ?? 300) * (0.6 + jitter * 0.8)),
      development: stats ? stats[1] : (WATER.has(key) || !POP[key] ? 0 : 1),
      fort: stats ? stats[2] : 0,
      stability: 45 + Math.round(jitter * 30),
      traitIds: place && traits[place.kind] ? [traits[place.kind]] : [],
      notes: place ? "" : ""
    });
    if (WATER.has(key)) ter.population = 0;
    if (place) placeKey.set(place.key, ter);
    made.push(ter);
  }));
  // Capitales
  for (let i = 0; i < realmObjs.length; i++) {
    const cap = placeKey.get(map.realms[i][5]);
    if (cap) { realmObjs[i].capitalId = cap.id; cap.realmId = realmObjs[i].id; }
  }
  realms = [...realms, ...realmObjs.filter(r => made.some(x => x.realmId === r.id))];
  // Una facción por reino (su tesoro son los recursos de la facción), si las facciones están activas
  if (enabled("factions")) {
    const { newFaction } = await import("./social.js");
    const factions = getList("factions").filter(f => !f.worldMap);
    for (const r of realms.filter(x => x.worldMap === map.id)) {
      const f = { ...newFaction(), id: `wmf-${r.id}`, worldMap: map.id, name: r.name, img: r.img };
      factions.push(f); r.factionId = f.id;
    }
    await saveList("factions", factions);
  }
  ters = [...ters, ...made];
  await saveList("realms", realms);
  await saveList("territories", ters);
  // Quitar edificios, ejércitos y amenazas que se quedaron sin territorio
  if (dropped.size) {
    for (const key of ["holdings", "armies", "threats"]) {
      const list = getList(key);
      const keep = list.filter(x => !dropped.has(x.territoryId));
      if (keep.length !== list.length) await saveList(key, keep);
    }
  }
  // Escala del mapa: distancia por casilla y casillas por día a pie
  try {
    await setSetting("partyHexesPerDay", map.hexesPerDay);
    await setSetting("hexKm", map.kmPerHex);
    await setSetting("worldMapId", map.id);
    // Etiquetas de región: sólo las que no coinciden con un lugar; el mar se distingue
    const byKey = new Map(made.map(x => [`${x.q},${x.r}`, x]));
    await setSetting("worldMapLabels", regions.filter(g => !map.places.some(p => p[0] === g.name)).map(g => {
      const q = g.q + offQ; const at = byKey.get(`${q},${g.r}`);
      const water = !at || WATER.has(terrains.find(x => x.id === at.terrainId)?.terrainKey ?? "") || /^(Mar|Golfo|Océano|Sea|Gulf|Ocean)\b/i.test(g.name);
      return { name: g.name, q, r: g.r, water };
    }));
  } catch (err) { console.warn("Adventure Forge | escala del mapa", err); }
  return { territories: made.length, realms: realmObjs.length, places: map.places.length, name: L(lang, map.name), credit: L(lang, map.credit) };
}

/** Quita el mapa del mundo cargado (territorios y reinos marcados). */
export async function removeWorldMap() {
  const ters = getList("territories");
  const gone = new Set(ters.filter(x => x.worldMap).map(x => x.id));
  await saveList("territories", ters.filter(x => !x.worldMap));
  await saveList("realms", getList("realms").filter(r => !r.worldMap));
  const facs = getList("factions");
  if (facs.some(f => f.worldMap)) await saveList("factions", facs.filter(f => !f.worldMap));
  for (const key of ["holdings", "armies", "threats"]) {
    const list = getList(key);
    const keep = list.filter(x => !gone.has(x.territoryId));
    if (keep.length !== list.length) await saveList(key, keep);
  }
  try { await setSetting("worldMapId", ""); await setSetting("worldMapLabels", []); } catch { /* sin ajuste */ }
  return gone.size;
}
