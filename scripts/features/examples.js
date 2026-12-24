/**
 * Ejemplos listos para cargar desde los tutoriales o el panel: crean datos de muestra para probar cada parte
 * del módulo sin preparar nada. Todo lo que crean lleva «example: true» para poder quitarlo después.
 */
import { MODULE_ID, t, randomId, setting, setSetting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { newResource } from "./resources.js";
import { addTerrainPack, newTerritory, newRealm, newTrait } from "./realms.js";
import { addUnitPack, newArmy } from "./armies.js";
import { newThreat, defaultThreatUnits } from "./threats.js";
import { newBlueprint } from "./buildings.js";
import { cityGrid } from "./cities.js";
import { newClock } from "./clocks.js";
import { newNetwork, newNode } from "./networks.js";
import { newFaction } from "./social.js";
import { newRumor } from "./rumors.js";
import { getMarket, saveMarket, newCategory, newRegion, newRoute } from "./economy-sim.js";

const es = () => (game.i18n?.lang ?? "en").startsWith("es");
const L = (a, b) => (es() ? a : b);
const EX = { example: true };
const byName = (list, name) => list.find(x => String(x.name).toLowerCase() === String(name).toLowerCase());

/** Añade (o reutiliza por nombre) elementos en una lista; devuelve los elementos finales en orden. */
async function upsertByName(key, items) {
  const list = getList(key);
  const out = [];
  for (const it of items) {
    const found = byName(list, it.name);
    if (found) { out.push(found); continue; }
    list.push(it);
    out.push(it);
  }
  await saveList(key, list);
  return out;
}

/* =========================================================================
   Reinos 4X: mapa, reinos, ciudades con edificios, ejércitos y amenazas
   ========================================================================= */

const MAP = [
  "~CPPFFHMMMT",
  "CPGPFFHHMTT",
  "CPKPPRHPFFT",
  "~CPGPPHPPDD",
  "~CSPFFPPKDD",
  "CSSPJJPHHVD",
  "~~SSJJPHMMV"
];
const CODE = { P: "plains", G: "farmland", F: "forest", J: "jungle", H: "hills", M: "mountains", T: "tundra", S: "swamp", D: "desert", V: "volcano", C: "coast", "~": "lake", R: "ruins", K: "city" };
const NAMES = ["Altavega", "Robledal", "Peñagris", "Vado Real", "Cumbrefría", "Lodazal", "Brezal", "Costaluz", "Aguasclaras", "Puerto Sal", "Hondovalle",
  "Torreón", "Los Riscos", "Fuenteclara", "Sotobosque", "Ciénaga Negra", "Mirador", "Campoalto", "Rocanegra", "Pasoestrecho", "Arenal", "Duna Roja",
  "Villaplata", "Molinos", "Encinar", "Granero", "Collado", "Vega Baja", "Atalaya", "Picoalto", "Ribera", "Tierra Quemada", "Robleda", "Escarcha",
  "Marjal", "Sauceda", "Prados", "Yermo", "Cantera", "Olmeda", "Pozonegro", "Sierra Alta", "Cala Oculta", "Brasal", "Cuesta", "Lindero", "Hayedo",
  "Caliza", "Fuerte Gris", "Llano Seco", "Bosque Viejo", "Ventisca", "Desfiladero", "Monteluz", "Ceniza", "Salinas", "Juncal", "Vallehondo", "Roca Alta",
  "Lagunilla", "Selva Umbría", "Bruma", "Calderas", "Fresneda", "Islote", "Pinar", "Glaciar", "Rocaviva", "Musgo", "Hierbabuena", "Cenagal", "Estepa",
  "Algaida", "Cabo Viento", "Ermita", "Matorral", "Peñaflor"];

export async function exampleRealms() {
  if (!enabled("realms")) throw new Error(t("Example.FeatureOff", { feature: t("Features.realms.Name") }));
  // Recursos del reino (tesoro de facción)
  const R = enabled("resources") ? await upsertByName("resourceDefs", [
    { ...newResource(), ...EX, name: L("Oro", "Gold"), scope: "faction", initial: 600, img: "modules/adventure-forge/assets/icons/resources/gold.svg", color: "#d4af37", pinned: true },
    { ...newResource(), ...EX, name: L("Grano", "Grain"), scope: "faction", initial: 200, img: "modules/adventure-forge/assets/icons/resources/grain.svg", color: "#9bc45a" },
    { ...newResource(), ...EX, name: L("Madera", "Timber"), scope: "faction", initial: 120, img: "modules/adventure-forge/assets/icons/resources/timber.svg", color: "#8a5a2c" },
    { ...newResource(), ...EX, name: L("Piedra", "Stone"), scope: "faction", initial: 80, img: "modules/adventure-forge/assets/icons/resources/stone.svg", color: "#8a8a8a" }
  ]) : [];
  const [gold, grain, wood, stone] = R;
  const E = (res, amount) => res ? [{ resourceId: res.id, amount, factionId: "" }] : [];
  // Facciones
  const factions = await upsertByName("factions", [
    { ...newFaction(), ...EX, name: L("Corona de Valdor", "Crown of Valdor"), img: "modules/adventure-forge/assets/icons/banners/lion.svg" },
    { ...newFaction(), ...EX, name: L("Casa Hierro", "House Iron"), img: "modules/adventure-forge/assets/icons/banners/wolf.svg" }
  ]);
  // Terrenos con producción
  await addTerrainPack();
  const terrains = getList("terrains");
  const tOf = key => terrains.find(x => x.terrainKey === key) ?? terrains.find(x => x.pattern === key && !x.terrainKey) ?? byName(terrains, t(`Realm.TerrainName.${key}`));
  const yields = { plains: [...E(grain, 6)], farmland: [...E(grain, 10)], forest: [...E(wood, 6)], jungle: [...E(wood, 4)], hills: [...E(stone, 4), ...E(gold, 2)],
    mountains: [...E(stone, 6)], coast: [...E(gold, 4), ...E(grain, 3)], city: [...E(gold, 15)], ruins: [...E(gold, 3)] };
  for (const [k, y] of Object.entries(yields)) { const tr = tOf(k); if (tr && !(tr.yields ?? []).length) tr.yields = y; }
  await saveList("terrains", terrains);
  // Características
  const traits = await upsertByName("territoryTraits", [
    { ...newTrait(), ...EX, name: L("Fértil", "Fertile"), icon: "fa-wheat-awn", color: "#9bc45a", slots: 1, growth: 0.5, yields: E(grain, 6) },
    { ...newTrait(), ...EX, name: L("Minas de plata", "Silver mines"), icon: "fa-gem", color: "#c0c8d8", yields: E(gold, 12) },
    { ...newTrait(), ...EX, name: L("Frontera", "Frontier"), icon: "fa-tower-observation", color: "#d9843a", defense: 10, stability: -1 },
    { ...newTrait(), ...EX, name: L("Ruta comercial", "Trade route"), icon: "fa-route", color: "#e0b040", yields: E(gold, 6), stability: 1 }
  ]);
  // Unidades
  await addUnitPack();
  const types = getList("unitTypes");
  const U = key => types.find(x => x.key === key) ?? byName(types, t(`Army.Unit.${key}`));
  const COST = { levy: 0.2, spearmen: 0.5, swordsmen: 0.8, archers: 0.6, crossbowmen: 0.9, lightCavalry: 1.5, knights: 3, catapult: 25, ogre: 12 };
  if (gold) for (const [k, c] of Object.entries(COST)) { const u = U(k); if (u && !(u.cost ?? []).length) { u.cost = E(gold, c); u.upkeep = E(gold, Math.round(c * 5) / 100); } }
  await saveList("unitTypes", types);
  // Planos de edificio con categorías, mejoras, adyacencia y requisitos
  const BP = (id, o) => ({ ...newBlueprint(), ...EX, id: `ex-${id}`, cost: 0, days: 7, maxLevel: 2, ...o });
  const coast = tOf("coast"), hills = tOf("hills"), mountains = tOf("mountains"), city = tOf("city");
  const bps = [
    BP("farm", { name: L("Granja", "Farm"), img: "modules/adventure-forge/assets/icons/buildings/farm.svg", category: "food", resourceCosts: [...E(gold, 20), ...E(wood, 10)], resourceProduce: E(grain, 4), adjacency: "food:+10, water:+15", upgradeTo: "ex-farm2", partyBenefit: L("Comida y alojamiento gratis en las granjas de la zona.", "Free food and lodging at local farms.") }),
    BP("farm2", { name: L("Granja grande", "Large farm"), img: "modules/adventure-forge/assets/icons/buildings/largeFarm.svg", category: "food", days: 14, resourceCosts: [...E(gold, 45), ...E(wood, 20)], resourceProduce: E(grain, 9), effGrowth: 0.5, adjacency: "food:+10, water:+15" }),
    BP("mill", { name: L("Molino", "Mill"), img: "modules/adventure-forge/assets/icons/buildings/mill.svg", category: "food", requires: "ex-farm", resourceCosts: [...E(gold, 25), ...E(stone, 10)], resourceProduce: [...E(grain, 3), ...E(gold, 2)], adjacency: "food:+20, water:+10" }),
    BP("market", { name: L("Mercado", "Market"), img: "modules/adventure-forge/assets/icons/buildings/market.svg", category: "economy", resourceCosts: E(gold, 40), resourceProduce: E(gold, 8), effStability: 1, adjacency: "economy:+10, road:+5, plaza:+15", upgradeTo: "ex-bigmarket", partyBenefit: L("10 % de descuento en las tiendas de la ciudad.", "10% discount in the city's shops.") }),
    BP("bigmarket", { name: L("Gran mercado", "Grand bazaar"), img: "modules/adventure-forge/assets/icons/buildings/bazaar.svg", category: "economy", days: 21, minDevelopment: 3, resourceCosts: [...E(gold, 90), ...E(stone, 30)], resourceProduce: E(gold, 18), effInfluence: 5, adjacency: "economy:+10, plaza:+15" }),
    BP("port", { name: L("Puerto", "Harbour"), img: "modules/adventure-forge/assets/icons/buildings/harbour.svg", category: "economy", terrainIds: [coast?.id, city?.id].filter(Boolean), resourceCosts: [...E(gold, 50), ...E(wood, 30)], resourceProduce: E(gold, 10), adjacency: "water:+25, economy:+5", partyBenefit: L("Pasajes en barco a mitad de precio.", "Half-price ship passage.") }),
    BP("mine", { name: L("Mina", "Mine"), img: "modules/adventure-forge/assets/icons/buildings/mine.svg", category: "economy", terrainIds: [hills?.id, mountains?.id].filter(Boolean), resourceCosts: [...E(gold, 30), ...E(wood, 15)], resourceProduce: [...E(stone, 5), ...E(gold, 3)] }),
    BP("barracks", { name: L("Cuartel", "Barracks"), img: "modules/adventure-forge/assets/icons/buildings/barracks.svg", category: "military", resourceCosts: [...E(gold, 50), ...E(wood, 20)], effDefense: 5, unlockUnits: [U("knights")?.id, U("crossbowmen")?.id].filter(Boolean), upgradeTo: "ex-keep", partyBenefit: L("Entrenamiento: los personajes pueden contratar escoltas.", "Training: characters can hire escorts.") }),
    BP("keep", { name: L("Fortaleza", "Keep"), img: "modules/adventure-forge/assets/icons/buildings/keep.svg", category: "defense", days: 28, requires: "ex-barracks", resourceCosts: [...E(gold, 120), ...E(stone, 60)], effDefense: 15, effStability: 2, effInfluence: 4 }),
    BP("tower", { name: L("Torre de vigía", "Watchtower"), img: "modules/adventure-forge/assets/icons/buildings/watchtower.svg", category: "defense", resourceCosts: [...E(gold, 15), ...E(stone, 10)], effDefense: 8, effInfluence: 3 }),
    BP("temple", { name: L("Templo", "Temple"), img: "modules/adventure-forge/assets/icons/buildings/temple.svg", category: "religion", resourceCosts: [...E(gold, 60), ...E(stone, 25)], resourceUpkeep: E(gold, 2), effStability: 3, effInfluence: 6, adjacency: "plaza:+10", partyBenefit: L("Curación y bendiciones a mitad de precio.", "Healing and blessings at half price.") }),
    BP("library", { name: L("Biblioteca", "Library"), img: "modules/adventure-forge/assets/icons/buildings/library.svg", category: "science", resourceCosts: [...E(gold, 55), ...E(wood, 20)], effInfluence: 4, effGrowth: 0.3, adjacency: "religion:+10, science:+10", partyBenefit: L("Ventaja en tiradas de Historia y Arcanos sobre la región.", "Advantage on History and Arcana checks about the region.") }),
    BP("theater", { name: L("Teatro", "Theatre"), img: "modules/adventure-forge/assets/icons/buildings/theatre.svg", category: "culture", resourceCosts: [...E(gold, 70), ...E(wood, 25)], effStability: 2, effInfluence: 8, adjacency: "culture:+10, plaza:+10" }),
    BP("workshop", { name: L("Taller de canteros", "Masons' workshop"), img: "modules/adventure-forge/assets/icons/buildings/workshop.svg", category: "infrastructure", resourceCosts: [...E(gold, 35), ...E(stone, 20)], effSlots: 1, resourceProduce: E(stone, 2), partyBenefit: L("Reparación gratuita de armaduras y escudos.", "Free armour and shield repairs.") })
  ];
  const blueprints = getList("blueprints");
  for (const b of bps) { const i = blueprints.findIndex(x => x.id === b.id); if (i >= 0) blueprints[i] = b; else blueprints.push(b); }
  await saveList("blueprints", blueprints);
  // Reinos
  const [crown, iron] = factions;
  const realms = getList("realms").filter(r => !["ex-valdor", "ex-iron"].includes(r.id));
  const valdor = { ...newRealm(), ...EX, id: "ex-valdor", name: L("Reino de Valdor", "Kingdom of Valdor"), color: "#3a7bd5", factionId: crown.id, img: "modules/adventure-forge/assets/icons/banners/lion.svg", description: L("Reino de llanuras y puertos, rico en grano.", "A realm of plains and harbours, rich in grain.") };
  const ironR = { ...newRealm(), ...EX, id: "ex-iron", name: L("Marca de Hierro", "Iron March"), color: "#c0392b", factionId: iron.id, img: "modules/adventure-forge/assets/icons/banners/wolf.svg", description: L("Señorío minero y belicoso del este.", "A warlike mining lordship in the east.") };
  // Territorios (sustituye los del ejemplo anterior)
  const old = new Set(getList("territories").filter(x => x.example).map(x => x.id));
  let ters = getList("territories").filter(x => !old.has(x.id));
  const taken = new Set(ters.map(x => `${x.q},${x.r}`));
  const offQ = ters.length ? Math.max(...ters.map(x => x.q + Math.floor(x.r / 2))) + 3 : 0;
  const made = [];
  let i = 0;
  MAP.forEach((row, r) => [...row].forEach((ch, c) => {
    const key = CODE[ch];
    const q = c + offQ - Math.floor(r / 2);
    if (taken.has(`${q},${r}`)) return;
    const realmId = r >= 1 && r <= 5 && c <= 4 ? valdor.id : r >= 2 && c >= 6 && c <= 10 && !(r <= 2 && c >= 8) ? ironR.id : "";
    const ter = newTerritory({ ...EX, q, r, terrainId: tOf(key)?.id ?? "", realmId: key === "lake" ? "" : realmId, name: NAMES[i++ % NAMES.length], visible: true });
    ter.population = key === "city" ? 6000 + (c * 311) % 2000 : key === "lake" ? 0 : 400 + ((r * 7 + c * 13) % 9) * 300;
    ter.stability = 40 + ((r * 11 + c * 5) % 45);
    ter._c = c; ter._r = r;
    made.push(ter);
  }));
  const pos = new Map(made.map(x => [`${x._c},${x._r}`, x]));
  const at = (c, r) => pos.get(`${c},${r}`);
  const cap1 = at(2, 2), cap2 = at(8, 4);
  Object.assign(cap1, { name: "Valdor", fort: 2, development: 5, stability: 78, traitIds: [traits[3].id] });
  Object.assign(cap2, { name: L("Hierroforja", "Ironforge"), fort: 3, development: 3, stability: 64 });
  at(3, 3).traitIds = [traits[0].id]; at(2, 1).traitIds = [traits[0].id]; at(7, 3).traitIds = [traits[1].id];
  at(4, 2).traitIds = [traits[2].id]; at(6, 2).traitIds = [traits[2].id];
  const unrest = at(7, 5); unrest.stability = 14;
  // Distribución de las capitales: plaza central y calles
  const layoutCity = (ter, cells) => { ter.layout = { cols: "", rows: "", cells }; };
  layoutCity(cap1, { "3,2": "plaza", "2,2": "road", "4,2": "road", "3,1": "road", "3,3": "road", "0,4": "water", "1,4": "water", "6,0": "garden" });
  layoutCity(cap2, { "2,2": "plaza", "1,2": "road", "3,2": "road", "2,1": "road", "0,0": "blocked", "5,4": "wall" });
  for (const x of made) { delete x._c; delete x._r; }
  ters = [...ters, ...made];
  valdor.capitalId = cap1.id; ironR.capitalId = cap2.id;
  await saveList("realms", [...realms, valdor, ironR]);
  await saveList("territories", ters);
  // Edificios en las capitales (en casillas libres) y en algunos territorios
  const holdings = getList("holdings").filter(h => !h.example);
  const place = (ter, list) => {
    const grid = cityGrid(ter, { holdings });
    const free = grid.cells.filter(c => !c.type && !c.locked && !c.holdingId).sort((a, b) => a.d - b.d);
    list.forEach(([bpId, level = 1, status = "active", remaining = 0], k) => {
      const cell = free[k];
      if (!cell) return;
      const bp = bps.find(b => b.id === bpId);
      const h = { ...EX, id: randomId(), blueprintId: bpId, name: bp.name, ownerId: "", regionId: "", stockpile: "", status, remaining, level, upgrading: false, acc: 0, notes: "", territoryId: ter.id, cell: cell.key };
      holdings.push(h);
      cell.holdingId = h.id;
    });
  };
  place(cap1, [["ex-market", 2], ["ex-temple"], ["ex-farm"], ["ex-mill"], ["ex-port"], ["ex-library", 1, "building", 4], ["ex-barracks"], ["ex-theater"]]);
  place(cap2, [["ex-barracks"], ["ex-keep"], ["ex-market"], ["ex-tower"], ["ex-workshop", 1, "building", 3]]);
  place(at(3, 3), [["ex-farm", 2], ["ex-mill"]]);
  place(at(6, 3), [["ex-mine"]]);
  place(at(1, 2), [["ex-port"]]);
  await saveList("holdings", holdings);
  // Ejércitos
  const units = (...rows) => rows.map(([k, n]) => U(k) ? { id: randomId(), unitTypeId: U(k).id, count: n } : null).filter(Boolean);
  const armies = getList("armies").filter(a => !a.example);
  armies.push(
    newArmy({ ...EX, name: L("Hueste de Valdor", "Host of Valdor"), realmId: valdor.id, territoryId: cap1.id, morale: 78, command: 10, img: "modules/adventure-forge/assets/icons/units/knights.svg", units: units(["spearmen", 300], ["archers", 150], ["knights", 40]) }),
    newArmy({ ...EX, name: L("Exploradores del Norte", "Northern Scouts"), realmId: valdor.id, territoryId: at(4, 3).id, morale: 82, img: "modules/adventure-forge/assets/icons/units/lightCavalry.svg", units: units(["lightCavalry", 80]) }),
    newArmy({ ...EX, name: L("Legión de Hierro", "Iron Legion"), realmId: ironR.id, territoryId: at(6, 2).id, morale: 70, command: 5, img: "modules/adventure-forge/assets/icons/units/swordsmen.svg", units: units(["swordsmen", 250], ["crossbowmen", 150], ["lightCavalry", 100]) }),
    newArmy({ ...EX, name: L("Guardia de Hierroforja", "Ironforge Guard"), realmId: ironR.id, territoryId: cap2.id, morale: 60, img: "modules/adventure-forge/assets/icons/units/heavyInfantry.svg", units: units(["levy", 300], ["catapult", 4]) })
  );
  await saveList("armies", armies);
  // Amenazas
  const threats = getList("threats").filter(x => !x.example);
  threats.push(
    newThreat({ ...EX, kind: "bandits", name: L("Bandidos del paso", "Pass bandits"), territoryId: at(5, 3).id, level: 2, progress: 40, units: defaultThreatUnits("bandits"), reward: E(gold, 60) }),
    newThreat({ ...EX, kind: "monsters", name: L("Ogros de las Calderas", "Caldera ogres"), territoryId: at(9, 5).id, level: 3, progress: 20, units: defaultThreatUnits("monsters"), reward: [...E(gold, 120), ...E(stone, 40)] }),
    newThreat({ ...EX, kind: "cult", name: L("Culto de la Escarcha", "Frost cult"), territoryId: at(10, 1).id, level: 1, progress: 70, units: defaultThreatUnits("cult"), notes: L("Si llega a nivel 5 se extiende a los valles.", "At level 5 it spreads into the valleys.") }),
    newThreat({ ...EX, kind: "rebels", name: L("Revuelta campesina", "Peasant revolt"), territoryId: unrest.id, level: 1, progress: 50, units: defaultThreatUnits("rebels") })
  );
  await saveList("threats", threats);
  return t("Example.RealmsDone", { territories: made.length, buildings: holdings.filter(h => h.example).length });
}

/* ================= Otros ejemplos ================= */

export async function exampleClocks() {
  const a = { ...newClock(), ...EX, id: randomId(), name: L("El ritual del culto", "The cult's ritual"), segments: 6, filled: 2, color: "#6a3a9a", everyDays: 7, mode: "roll", formula: "1d6", threshold: 4, visible: true, description: L("Avanza cada semana con 4+ en 1d6.", "Advances weekly on a 4+ on 1d6.") };
  const b = { ...newClock(), ...EX, id: randomId(), name: L("El despertar del dragón", "The dragon awakens"), segments: 8, filled: 1, color: "#b23a32" };
  const c = { ...newClock(), ...EX, id: randomId(), name: L("La guardia investiga", "The watch investigates"), segments: 4, filled: 0, color: "#3a7bd5", everyDays: 3, mode: "fixed", amount: 1, visible: true };
  a.links = [{ id: randomId(), clockId: b.id, when: "complete", effect: "advance", amount: 3 }];
  c.links = [{ id: randomId(), clockId: a.id, when: "complete", effect: "retreat", amount: 2 }];
  await saveList("clocks", [...getList("clocks"), a, b, c]);
  return t("Example.ClocksDone");
}

export async function exampleNetwork() {
  const net = { ...newNetwork("political"), ...EX, name: L("La corte de Valdor", "The court of Valdor"), visible: true };
  const N = (name, x, y, group, img = "icons/svg/mystery-man.svg") => newNode({ name, x, y, group, img });
  const nodes = [N(L("Reina Elara", "Queen Elara"), 0, 0, L("Corona", "Crown"), "modules/adventure-forge/assets/icons/banners/crown.svg"), N(L("Barón Kord", "Baron Kord"), -220, 140, L("Nobleza", "Nobility")),
    N(L("Suma sacerdotisa Ilse", "High Priestess Ilse"), 220, 140, L("Templo", "Temple"), "modules/adventure-forge/assets/icons/presets/temple.svg"), N(L("Maese Orrin", "Master Orrin"), 0, 260, L("Gremios", "Guilds"), "modules/adventure-forge/assets/icons/presets/bank.svg"),
    N(L("Ser Aldric", "Ser Aldric"), -120, -160, L("Corona", "Crown"), "modules/adventure-forge/assets/icons/banners/shield.svg")];
  const E = (a, b, type, label = "") => ({ id: randomId(), from: nodes[a].id, to: nodes[b].id, type, label, strength: 2, hidden: false });
  net.nodes = nodes;
  net.edges = [E(1, 0, "vassal"), E(4, 0, "vassal", L("Campeón", "Champion")), E(2, 0, "ally"), E(1, 2, "rival", L("Tierras del templo", "Temple lands")), E(3, 1, "patron", L("Préstamos", "Loans"))];
  await saveList("networks", [...getList("networks"), net]);
  return t("Example.NetworkDone");
}

export async function exampleMarket() {
  const m = getMarket();
  const cat = (name, itemTypes, nameContains) => ({ ...newCategory(), name, itemTypes, nameContains });
  const cats = [cat(L("Armas", "Weapons"), "weapon", ""), cat(L("Comida", "Food"), "consumable", L("ración, pan", "ration, bread")), cat(L("Lujo", "Luxury"), "loot", L("joya, seda", "jewel, silk"))];
  const reg = (name, color, shopTags) => ({ ...newRegion(), name, color, shopTags });
  const regs = [reg(L("Puerto Sal", "Salt Harbour"), "#3a7bd5", L("puerto", "harbour")), reg(L("Hierroforja", "Ironforge"), "#c0392b", L("montaña, metal", "mountain, metal")), reg(L("Valdor", "Valdor"), "#d4af37", L("capital", "capital"))];
  m.categories.push(...cats.filter(c => !byName(m.categories, c.name)));
  m.regions.push(...regs.filter(r => !byName(m.regions, r.name)));
  const C = name => byName(m.categories, name)?.id, Rg = name => byName(m.regions, name)?.id;
  m.routes.push(
    { ...newRoute(), name: L("Hierro hacia la costa", "Iron to the coast"), from: Rg(regs[1].name), to: Rg(regs[0].name), category: C(cats[0].name), volume: 12 },
    { ...newRoute(), name: L("Grano para la capital", "Grain for the capital"), from: Rg(regs[0].name), to: Rg(regs[2].name), category: C(cats[1].name), volume: 15 }
  );
  await saveMarket(m);
  return t("Example.MarketDone");
}

export async function exampleSocial() {
  const facs = await upsertByName("factions", [
    { ...newFaction(), ...EX, name: L("Gremio de mercaderes", "Merchants' guild"), img: "modules/adventure-forge/assets/icons/presets/bank.svg", description: L("Controla el comercio del puerto.", "Controls harbour trade.") },
    { ...newFaction(), ...EX, name: L("Templo del Alba", "Temple of Dawn"), img: "modules/adventure-forge/assets/icons/presets/temple.svg", description: L("Sanadores y cronistas.", "Healers and chroniclers.") },
    { ...newFaction(), ...EX, name: L("Los Encapuchados", "The Hooded"), img: "modules/adventure-forge/assets/icons/presets/blackMarket.svg", hidden: true, description: L("Ladrones con códigos de honor.", "Thieves with codes of honour.") }
  ]);
  const R = (text, truth, price = 0) => ({ ...newRumor(), ...EX, text, truth, price });
  await saveList("rumors", [...getList("rumors"),
    R(L("Dicen que el barón Kord debe una fortuna al gremio.", "They say Baron Kord owes the guild a fortune."), "true", 5),
    R(L("Hay un dragón dormido bajo las Calderas.", "A dragon sleeps beneath the Calderas."), "partial", 10),
    R(L("La reina está enferma y lo oculta.", "The queen is ill and hiding it."), "false")]);
  return t("Example.SocialDone", { n: facs.length });
}

export async function exampleCalendar() {
  const { presetCalendar, getCalendars, saveCalendars } = await import("./calendar.js");
  const cal = { ...presetCalendar("fantasy"), ...EX };
  await saveCalendars([...getCalendars(), cal]);
  if (!setting("activeCalendar")) await setSetting("activeCalendar", cal.id);
  return t("Example.CalendarDone");
}

export async function exampleResources() {
  const { addResourcePack } = await import("./resources.js");
  const n = (await addResourcePack("survival")) + (await addResourcePack("heroic"));
  return t("Example.ResourcesDone", { n });
}

export async function exampleShops() {
  const { createFromPreset } = await import("./io.js");
  const made = [];
  for (const [kind, id] of [["shop", "blacksmith"], ["shop", "tavern"], ["container", "trappedChest"], ["container", "lockedChest"]]) {
    if (kind === "shop" && !enabled("shops")) continue;
    if (kind === "container" && !enabled("containers")) continue;
    const a = await createFromPreset(kind, id);
    if (a) { await a.setFlag(MODULE_ID, "example", true); made.push(a.name); }
  }
  return t("Example.ShopsDone", { list: made.join(", ") });
}

export async function exampleQuests() {
  const { newQuest, upsertQuest } = await import("./quests.js");
  const O = (text, target = 0) => ({ id: randomId(), text, done: false, hidden: false, current: 0, target, trigger: { type: "", value: "" } });
  const q1 = newQuest({ title: L("Los bandidos del paso", "The pass bandits"), status: "available", category: L("Principal", "Main"), location: L("Pasoestrecho", "Narrow Pass"),
    description: L("<p>Los bandidos asaltan las caravanas que cruzan hacia la costa. El gremio paga bien por limpiar el paso.</p>", "<p>Bandits raid the caravans heading to the coast. The guild pays well to clear the pass.</p>"),
    objectives: [O(L("Encontrar el campamento", "Find the camp")), O(L("Derrotar a los bandidos", "Defeat the bandits"), 12), O(L("Volver con el gremio", "Return to the guild"))],
    rewards: { items: [], currency: 150, xp: 300, other: "", choice: false, reputation: [], resources: [] } });
  const q2 = newQuest({ title: L("Piedra para el templo", "Stone for the temple"), status: "available", category: L("Secundaria", "Side"),
    description: L("<p>La suma sacerdotisa necesita piedra para terminar el templo de Valdor.</p>", "<p>The high priestess needs stone to finish Valdor's temple.</p>"),
    objectives: [O(L("Conseguir piedra", "Gather stone"), 40)], rewards: { items: [], currency: 50, xp: 100, other: L("Bendición del templo", "Temple blessing"), choice: false, reputation: [], resources: [] } });
  for (const q of [q1, q2]) await upsertQuest(q);
  return t("Example.QuestsDone");
}

/** Catálogo: id → { icono, función que lo requiere, creador }. */
export const EXAMPLES = {
  realms: { icon: "fa-chess-rook", feature: "realms", run: exampleRealms },
  quests: { icon: "fa-scroll", feature: "quests", run: exampleQuests },
  shops: { icon: "fa-store", feature: null, run: exampleShops },
  social: { icon: "fa-people-group", feature: "factions", run: exampleSocial },
  market: { icon: "fa-chart-line", feature: "market", run: exampleMarket },
  clocks: { icon: "fa-clock", feature: "clocks", run: exampleClocks },
  network: { icon: "fa-diagram-project", feature: "networks", run: exampleNetwork },
  calendar: { icon: "fa-calendar-days", feature: "calendar", run: exampleCalendar },
  resources: { icon: "fa-cubes", feature: "resources", run: exampleResources }
};

export async function loadExample(id) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const ex = EXAMPLES[id];
  if (!ex) throw new Error(t("Errors.NotFound"));
  if (ex.feature && !enabled(ex.feature)) throw new Error(t("Example.FeatureOff", { feature: t(`Features.${ex.feature}.Name`) }));
  const msg = await ex.run();
  ui.notifications.info(msg);
  return msg;
}

/** Quita los datos de ejemplo de las listas (y los actores de ejemplo). Las misiones se borran a mano. */
export async function removeExamples() {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  let n = 0;
  for (const key of ["resourceDefs", "factions", "territoryTraits", "blueprints", "realms", "territories", "holdings", "armies", "threats", "clocks", "networks", "rumors", "calendars"]) {
    const list = getList(key);
    const keep = list.filter(x => !x.example);
    n += list.length - keep.length;
    if (keep.length !== list.length) await saveList(key, keep);
  }
  const actors = game.actors.filter(a => a.getFlag(MODULE_ID, "example"));
  if (actors.length) { await Actor.implementation.deleteDocuments(actors.map(a => a.id)); n += actors.length; }
  ui.notifications.info(t("Example.Removed", { n }));
  return n;
}
