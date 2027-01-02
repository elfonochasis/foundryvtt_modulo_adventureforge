/**
 * Biblioteca de la Forja: contenido listo para importar.
 *  - Objetos genéricos (armas, armaduras, consumibles, equipo, materiales y tesoros) con datos para cada sistema
 *    compatible por defecto (D&D 5e, Pathfinder 2e, La Marca del Este, Vieja Escuela, Hitos) y un perfil genérico.
 *  - Tiendas, cofres, tablones, misiones de ejemplo, tablas aleatorias y macros.
 * Sin dependencias de Foundry: lo usan el importador del juego y la herramienta que compila los compendios.
 * Textos y cifras propios.
 */

import { ITEMS_EXTRA, SHOPS_EXTRA, CONTAINERS_EXTRA, QUESTS_EXTRA, TABLES_EXTRA, MACROS_EXTRA } from "./library-extra.js";

const L = (lang, pair) => (Array.isArray(pair) ? pair[lang === "es" ? 0 : 1] : pair);

/** [clave, tipo, [es, en], precio en oro, peso, [descripción es, en], extra] */
const ITEMS = [
  // Armas: extra.dmg = [dados, tipo de daño], extra.cat = sencilla|marcial, extra.props
  ["dagger", "weapon", ["Daga", "Dagger"], 2, 1, ["Hoja corta y fácil de esconder; se puede lanzar.", "A short, easily hidden blade; can be thrown."], { dmg: ["1d4", "piercing"], cat: "simple", melee: true, props: ["fin", "lgt", "thr"], group: "knife" }],
  ["shortsword", "weapon", ["Espada corta", "Shortsword"], 10, 2, ["Espada ligera para luchar de cerca.", "A light sword for close fighting."], { dmg: ["1d6", "piercing"], cat: "martial", melee: true, props: ["fin", "lgt"], group: "sword" }],
  ["longsword", "weapon", ["Espada larga", "Longsword"], 15, 3, ["La espada de los caballeros; a una o dos manos.", "The knight's sword; one or two hands."], { dmg: ["1d8", "slashing"], cat: "martial", melee: true, props: ["ver"], group: "sword" }],
  ["handaxe", "weapon", ["Hacha de mano", "Handaxe"], 5, 2, ["Hacha pequeña, útil también para cortar leña.", "A small axe, handy for firewood too."], { dmg: ["1d6", "slashing"], cat: "simple", melee: true, props: ["lgt", "thr"], group: "axe" }],
  ["spear", "weapon", ["Lanza", "Spear"], 1, 3, ["Asta con punta de hierro; barata y versátil.", "An iron-tipped shaft; cheap and versatile."], { dmg: ["1d6", "piercing"], cat: "simple", melee: true, props: ["thr", "ver"], group: "spear" }],
  ["mace", "weapon", ["Maza", "Mace"], 5, 4, ["Cabeza de hierro con pestañas que abolla armaduras.", "A flanged iron head that dents armour."], { dmg: ["1d6", "bludgeoning"], cat: "simple", melee: true, props: [], group: "club" }],
  ["warhammer", "weapon", ["Martillo de guerra", "Warhammer"], 15, 2, ["Martillo de combate con pico en el reverso.", "A battle hammer with a spike on the back."], { dmg: ["1d8", "bludgeoning"], cat: "martial", melee: true, props: ["ver"], group: "hammer" }],
  ["quarterstaff", "weapon", ["Bastón", "Quarterstaff"], 0.2, 4, ["Vara de madera dura; sirve también para caminar.", "A hardwood staff; doubles as a walking stick."], { dmg: ["1d6", "bludgeoning"], cat: "simple", melee: true, props: ["ver"], group: "club" }],
  ["shortbow", "weapon", ["Arco corto", "Shortbow"], 25, 2, ["Arco de caza ligero.", "A light hunting bow."], { dmg: ["1d6", "piercing"], cat: "simple", melee: false, props: ["amm", "two"], group: "bow", range: 80 }],
  ["crossbow", "weapon", ["Ballesta ligera", "Light crossbow"], 25, 5, ["Fácil de usar, lenta de recargar.", "Easy to use, slow to reload."], { dmg: ["1d8", "piercing"], cat: "simple", melee: false, props: ["amm", "lod", "two"], group: "bow", range: 80 }],
  // Armaduras: extra.ac (bono), extra.cat = light|medium|heavy|shield
  ["leather", "armor", ["Armadura de cuero", "Leather armour"], 10, 10, ["Cuero endurecido con aceite y cera.", "Leather hardened with oil and wax."], { ac: 1, base: 11, cat: "light" }],
  ["chainshirt", "armor", ["Camisote de mallas", "Chain shirt"], 50, 20, ["Mallas de hierro bajo la ropa.", "Iron rings worn under clothing."], { ac: 3, base: 13, cat: "medium" }],
  ["scale", "armor", ["Cota de escamas", "Scale mail"], 50, 45, ["Placas solapadas sobre cuero.", "Overlapping plates on leather."], { ac: 4, base: 14, cat: "medium" }],
  ["plate", "armor", ["Armadura de placas", "Plate armour"], 1500, 65, ["Placas forjadas a medida; protege mucho y pesa más.", "Fitted forged plates; great protection, greater weight."], { ac: 8, base: 18, cat: "heavy" }],
  ["shield", "armor", ["Escudo", "Shield"], 10, 6, ["Escudo de madera reforzado con hierro.", "An iron-rimmed wooden shield."], { ac: 2, base: 2, cat: "shield" }],
  // Consumibles: extra.use = potion|food|ammo|trinket, extra.heal / extra.meal
  ["healingPotion", "consumable", ["Poción de curación", "Healing potion"], 50, 0.5, ["Líquido rojo y espeso que cierra heridas.", "A thick red liquid that closes wounds."], { use: "potion", heal: "2d4+2", essences: ["water", "life"] }],
  ["antidote", "consumable", ["Antídoto", "Antidote"], 50, 0.5, ["Amargo y eficaz contra la mayoría de venenos.", "Bitter and effective against most poisons."], { use: "potion", essences: ["water", "life"] }],
  ["alchemistFire", "consumable", ["Fuego de alquimista", "Alchemist's fire"], 50, 1, ["Frasco que arde al romperse.", "A flask that bursts into flame when shattered."], { use: "trinket", dmg: ["1d4", "fire"], essences: ["fire", "fire"] }],
  ["holyWater", "consumable", ["Agua bendita", "Holy water"], 25, 1, ["Quema a los muertos que caminan.", "Burns the walking dead."], { use: "trinket", dmg: ["2d6", "radiant"], essences: ["life", "life"] }],
  ["rations", "consumable", ["Raciones de viaje (1 día)", "Rations (1 day)"], 0.5, 2, ["Pan duro, queso, cecina y frutos secos.", "Hard bread, cheese, jerky and nuts."], { use: "food", meal: ["Saciado: aguanta el día de marcha.", "Fed: lasts a day's march."] }],
  ["arrows", "consumable", ["Flechas (20)", "Arrows (20)"], 1, 1, ["Carcaj con veinte flechas.", "A quiver of twenty arrows."], { use: "ammo", qty: 20 }],
  ["bandages", "consumable", ["Vendas", "Bandages"], 0.5, 0.5, ["Tiras de lino limpio.", "Strips of clean linen."], { use: "trinket" }],
  ["oil", "consumable", ["Frasco de aceite", "Flask of oil"], 0.1, 1, ["Para lámparas, o para prender fuego.", "For lamps, or for starting fires."], { use: "trinket", essences: ["fire", "earth"] }],
  // Equipo
  ["rope", "gear", ["Cuerda de cáñamo (15 m)", "Hemp rope (50 ft)"], 1, 10, ["Resistente y algo áspera.", "Strong and a little rough."], {}],
  ["lantern", "gear", ["Linterna", "Lantern"], 5, 2, ["Linterna de aceite con postigo.", "A shuttered oil lantern."], {}],
  ["torch", "gear", ["Antorcha", "Torch"], 0.01, 1, ["Arde una hora.", "Burns for an hour."], {}],
  ["bedroll", "gear", ["Petate", "Bedroll"], 1, 7, ["Manta y lona para dormir al raso.", "Blanket and canvas for sleeping rough."], {}],
  ["backpack", "gear", ["Mochila", "Backpack"], 2, 5, ["Mochila de lona con correas.", "A canvas pack with straps."], {}],
  ["thievesTools", "gear", ["Herramientas de ladrón", "Thieves' tools"], 25, 1, ["Ganzúas, limas y un espejito.", "Picks, files and a small mirror."], { tool: true }],
  ["healerKit", "gear", ["Maletín de curandero", "Healer's kit"], 5, 3, ["Vendas, ungüentos y tablillas.", "Bandages, salves and splints."], { tool: true }],
  ["smithTools", "gear", ["Herramientas de herrero", "Smith's tools"], 20, 8, ["Martillos, tenazas y lima.", "Hammers, tongs and a file."], { tool: true }],
  ["alchemyKit", "gear", ["Equipo de alquimista", "Alchemist's supplies"], 50, 8, ["Alambique, morteros y frascos.", "Alembic, mortars and flasks."], { tool: true }],
  ["tent", "gear", ["Tienda de dos plazas", "Two-person tent"], 2, 20, ["Lona y estacas.", "Canvas and pegs."], {}],
  ["waterskin", "gear", ["Odre", "Waterskin"], 0.2, 5, ["Odre de cuero lleno de agua.", "A leather skin full of water."], {}],
  ["crowbar", "gear", ["Palanca", "Crowbar"], 2, 5, ["Para abrir lo que no quiere abrirse.", "For opening what doesn't want to open."], {}],
  // Materiales de fabricación (con categoría y esencias)
  ["ironOre", "material", ["Mena de hierro", "Iron ore"], 0.2, 2, ["Roca rojiza con vetas de hierro.", "Reddish rock veined with iron."], { tag: "metal", essences: ["earth", "earth"] }],
  ["copperOre", "material", ["Mena de cobre", "Copper ore"], 0.5, 2, ["Piedra verdosa que funde fácil.", "Greenish stone that smelts easily."], { tag: "metal", essences: ["earth", "fire"] }],
  ["pine", "material", ["Madera de pino", "Pine wood"], 0.1, 5, ["Tablones resinosos.", "Resinous planks."], { tag: "wood", essences: ["earth", "air"] }],
  ["hide", "material", ["Piel curtida", "Tanned hide"], 1, 3, ["Piel lista para trabajar.", "Hide ready for work."], { tag: "leather", essences: ["earth", "life"] }],
  ["cloth", "material", ["Rollo de tela", "Bolt of cloth"], 1, 3, ["Lino basto.", "Coarse linen."], { tag: "fabric" }],
  ["coal", "material", ["Carbón", "Charcoal"], 0.05, 2, ["Para la fragua.", "For the forge."], { tag: "stone", essences: ["fire", "shadow"] }],
  ["salt", "material", ["Sal", "Salt"], 0.05, 1, ["Conserva la carne y espanta lo maligno.", "Preserves meat and wards evil."], { tag: "stone", essences: ["earth", "water"] }],
  ["herbBundle", "material", ["Manojo de hierbas", "Bundle of herbs"], 0.5, 0.2, ["Hierbas secas del camino.", "Dried wayside herbs."], { tag: "plant", essences: ["life", "earth"] }],
  // Tesoros
  ["goldRing", "treasure", ["Anillo de oro", "Gold ring"], 25, 0, ["Liso, con una inscripción gastada.", "Plain, with a worn inscription."], {}],
  ["silverGoblet", "treasure", ["Copa de plata", "Silver goblet"], 25, 1, ["Labrada con racimos de uva.", "Chased with grape clusters."], {}],
  ["garnet", "treasure", ["Granate", "Garnet"], 100, 0, ["Gema roja oscura.", "A dark red gem."], { tag: "gem" }],
  ["pearl", "treasure", ["Perla", "Pearl"], 100, 0, ["Blanca y lustrosa.", "White and lustrous."], { tag: "gem", essences: ["water", "life"] }]
];

ITEMS.push(...ITEMS_EXTRA);

/** Objetos propios de cada sistema (además de los genéricos). */
const SYSTEM_EXTRAS = {
  dnd5e: [["potionGreater", "consumable", ["Poción de curación mayor", "Potion of greater healing"], 150, 0.5, ["Cura más que la normal.", "Heals more than the standard one."], { use: "potion", heal: "4d4+4", essences: ["water", "life"] }]],
  pf1: [["potionCLW", "consumable", ["Poción de curar heridas leves", "Potion of cure light wounds"], 50, 0.1, ["Cierra heridas leves.", "Closes light wounds."], { use: "potion", heal: "1d8+1", essences: ["water", "life"] }]],
  pf2e: [["elixirLesser", "consumable", ["Elixir de vida menor", "Lesser elixir of life"], 30, 0.1, ["Un trago que cierra heridas.", "A draught that closes wounds."], { use: "potion", heal: "3d6+6", level: 5, essences: ["water", "life"] }]],
  "marca-del-este": [["potionCure", "consumable", ["Poción de curar heridas", "Potion of cure wounds"], 50, 0.5, ["Cura heridas leves.", "Heals light wounds."], { use: "potion", heal: "1d8+1" }]],
  "vieja-escuela": [["remedio", "consumable", ["Remedio de curandera", "Wise woman's remedy"], 20, 0.5, ["Brebaje casero que alivia las heridas.", "A home brew that eases wounds."], { use: "potion", heal: "1d6" }]],
  hitos: [["botiquin", "consumable", ["Botiquín de campaña", "Field medkit"], 30, 1, ["Útil para estabilizar a un herido.", "Useful for stabilising the wounded."], { use: "trinket" }]]
};

/** Id de Foundry del sistema, cuando no coincide con la clave de la biblioteca. */
export const systemId = key => ({ "vieja-escuela": "vieja-escuela-ve" })[key] ?? key;
export const LIBRARY_SYSTEMS = ["dnd5e", "pf1", "pf2e", "marca-del-este", "vieja-escuela", "hitos"];

/** Definiciones de objeto para un sistema (genéricas + propias). */
export function itemDefs(system) {
  return [...ITEMS, ...(SYSTEM_EXTRAS[system] ?? [])].map(([key, kind, name, price, weight, desc, extra]) => ({ key, kind, name, price, weight, desc, extra: extra ?? {} }));
}

const DMG5 = { piercing: "piercing", slashing: "slashing", bludgeoning: "bludgeoning", fire: "fire", radiant: "radiant" };
/** Bono a la CA (sistema descendente de La Marca del Este). */
const MARCA_AC = { leather: 2, chainshirt: 4, scale: 4, plate: 6, shield: 1 };
/** Bono a la CA en Pathfinder 1e (escudo pesado de madera, placas completas). */
const PF1_AC = { leather: 2, chainshirt: 4, scale: 5, plate: 9, shield: 2 };
const ICONS = {
  weapon: "icons/svg/sword.svg", armor: "icons/svg/shield.svg", consumable: "icons/svg/pill.svg", gear: "icons/svg/item-bag.svg",
  material: "modules/adventure-forge/assets/icons/crafts/component.svg", treasure: "icons/svg/coins.svg"
};

/**
 * Datos de objeto para un sistema. system: id del sistema o "generic".
 * opts.types: tipos de objeto disponibles (para el perfil genérico); opts.paths: rutas de precio y cantidad.
 */
export function buildItem(def, system, lang = "es", { types = [], paths = {}, moduleId = "adventure-forge" } = {}) {
  const name = L(lang, def.name), desc = L(lang, def.desc), x = def.extra;
  const flags = { [moduleId]: { library: def.key, ...(x.tag ? { tag: x.tag } : {}), ...(x.essences ? { essences: x.essences } : {}), ...(x.meal ? { meal: L(lang, x.meal) } : {}), ...(def.kind === "material" ? { material: true, value: def.price } : {}) } };
  const html = `<p>${desc}</p>${x.heal ? `<p>${lang === "es" ? "Cura" : "Heals"} ${x.heal}.</p>` : ""}${x.dmg && def.kind !== "weapon" ? `<p>${x.dmg[0]} ${x.dmg[1]}.</p>` : ""}`;
  const qty = x.qty ? 1 : 1;
  const img = ICONS[def.kind];
  switch (system) {
    case "dnd5e": {
      const type = { weapon: "weapon", armor: "equipment", consumable: "consumable", gear: x.tool ? "tool" : "loot", material: "loot", treasure: "loot" }[def.kind];
      const sys = { description: { value: html }, quantity: qty, price: { value: def.price, denomination: "gp" }, weight: { value: def.weight, units: "lb" }, rarity: "common" };
      if (def.kind === "weapon") Object.assign(sys, { type: { value: `${x.cat === "martial" ? "martial" : "simple"}${x.melee ? "M" : "R"}` }, damage: { base: { number: Number(x.dmg[0].split("d")[0]), denomination: Number(x.dmg[0].split("d")[1]), types: [DMG5[x.dmg[1]]] } }, properties: x.props, range: x.range ? { value: x.range, long: x.range * 4, units: "ft" } : {} });
      if (def.kind === "armor") Object.assign(sys, { type: { value: x.cat }, armor: { value: x.base } });
      if (def.kind === "consumable") Object.assign(sys, { type: { value: x.use === "food" ? "food" : x.use === "ammo" ? "ammo" : x.use === "potion" ? "potion" : "trinket" }, uses: { max: "1", autoDestroy: true } });
      if (def.kind === "treasure" || def.kind === "material") sys.type = { value: def.kind === "treasure" ? (x.tag === "gem" ? "gem" : "art") : "material" };
      return { name, type, img, system: sys, flags };
    }
    case "pf2e": {
      const type = { weapon: "weapon", armor: x.cat === "shield" ? "shield" : "armor", consumable: x.use === "ammo" ? "ammo" : "consumable", gear: "equipment", material: "equipment", treasure: "treasure" }[def.kind];
      const bulk = def.weight >= 10 ? Math.round(def.weight / 10) : def.weight >= 1 ? 0.1 : 0;
      const sys = { description: { value: html }, quantity: qty, price: { value: { gp: def.price } }, bulk: { value: bulk }, level: { value: x.level ?? 0 } };
      if (def.kind === "weapon") Object.assign(sys, { category: x.cat, group: x.group, damage: { dice: 1, die: `d${x.dmg[0].split("d")[1]}`, damageType: x.dmg[1] }, range: x.range ?? null });
      if (def.kind === "armor" && x.cat !== "shield") Object.assign(sys, { category: x.cat, acBonus: x.ac });
      if (def.kind === "armor" && x.cat === "shield") Object.assign(sys, { acBonus: x.ac, hardness: 3, hp: { value: 20, max: 20 } });
      if (def.kind === "consumable" && type === "consumable") Object.assign(sys, { category: x.use === "potion" ? "potion" : x.use === "food" ? "other" : "other", uses: { value: 1, max: 1, autoDestroy: true } });
      return { name, type, img, system: sys, flags };
    }
    case "pf1": {
      // shortcut: armas sin acciones de ataque (el daño va en la descripción); el GM añade la acción si la quiere tirar desde la hoja
      const type = { weapon: "weapon", armor: "equipment", consumable: "consumable", gear: "loot", material: "loot", treasure: "loot" }[def.kind];
      const sys = { description: { value: x.dmg && def.kind === "weapon" ? `${html}<p>${x.dmg[0]} ${x.dmg[1]}.</p>` : html }, quantity: qty, price: def.price, weight: { value: def.weight } };
      if (def.kind === "weapon") Object.assign(sys, { subType: x.cat === "martial" ? "martial" : "simple", weaponSubtype: x.melee ? "1h" : "ranged" });
      if (def.kind === "armor") Object.assign(sys, { subType: x.cat === "shield" ? "shield" : "armor", equipmentSubtype: x.cat === "shield" ? "heavyShield" : `${x.cat === "heavy" ? "heavy" : x.cat === "medium" ? "medium" : "light"}Armor`, armor: { value: PF1_AC[def.key] ?? x.ac ?? 1 } });
      if (def.kind === "consumable") sys.subType = x.use === "potion" ? "potion" : "misc";
      if (type === "loot") sys.subType = def.kind === "treasure" ? (x.tag === "gem" ? "gem" : "tradeGoods") : def.kind === "material" ? "tradeGoods" : "gear";
      return { name, type, img, system: sys, flags };
    }
    case "marca-del-este": {
      const type = { weapon: "weapon", armor: "armor", consumable: "consumable", gear: "equipment", material: "equipment", treasure: "equipment" }[def.kind];
      const sys = { cost: def.price, quantity: qty, weight: def.weight, description: html };
      if (def.kind === "weapon") Object.assign(sys, { damage: x.dmg[0], ranged: !x.melee, thrown: (x.props ?? []).includes("thr") });
      if (def.kind === "armor") Object.assign(sys, { acBonus: x.bx ?? MARCA_AC[def.key] ?? 1, slot: x.cat === "shield" ? "shield" : "body" });
      if (def.kind === "consumable" && x.heal) Object.assign(sys, { formula: x.heal, heals: true });
      return { name, type, img, system: sys, flags: { ...flags, [moduleId]: { ...flags[moduleId], description: desc } } };
    }
    case "vieja-escuela": {
      const type = { weapon: "arma", armor: "armadura", consumable: "equipo", gear: "equipo", material: "equipo", treasure: "equipo" }[def.kind];
      const sys = { precio: `${def.price} mo`, bultos: def.weight };
      if (type === "equipo") sys.cantidad = qty;
      return { name, type, img, system: sys, flags: { ...flags, [moduleId]: { ...flags[moduleId], description: desc } } };
    }
    case "hitos": {
      const type = { weapon: "weapon", armor: "armor", consumable: "item", gear: "item", material: "item", treasure: "item" }[def.kind];
      return { name, type, img, system: { precioNum: def.price, price: `${def.price}`, quantity: qty }, flags: { ...flags, [moduleId]: { ...flags[moduleId], description: desc } } };
    }
    default: {
      const prefs = { weapon: ["weapon", "arma", "item", "gear", "equipment"], armor: ["armor", "armadura", "equipment", "item", "gear"], consumable: ["consumable", "item", "gear", "equipment", "loot"], gear: ["gear", "equipment", "item", "loot", "equipo"], material: ["loot", "material", "item", "gear", "equipment"], treasure: ["treasure", "loot", "item", "gear"] }[def.kind];
      const type = prefs.find(p => types.includes(p)) ?? types.find(t => t !== "base") ?? "base";
      const data = { name, type, img, system: {}, flags: { ...flags, [moduleId]: { ...flags[moduleId], description: desc } } };
      const set = (path, v) => { if (!path) return; const parts = path.split("."); let o = data; for (const p of parts.slice(0, -1)) o = o[p] ??= {}; o[parts.at(-1)] = v; };
      set(paths.price, def.price); set(paths.quantity, qty); set(paths.description, html);
      return data;
    }
  }
}

/** Tiendas de ejemplo: [clave, [nombre es/en], icono, [[objeto, existencias (-1 = sin límite)]], [tendero es/en], multiplicador, fondos] */
export const SHOPS = [
  ["smithy", ["La fragua del Yunque Roto", "The Broken Anvil Forge"], "presets/blacksmith.svg", [["dagger", 6], ["shortsword", 3], ["longsword", 2], ["handaxe", 4], ["spear", 6], ["mace", 3], ["warhammer", 1], ["leather", 3], ["chainshirt", 2], ["scale", 1], ["shield", 4], ["ironOre", 20], ["coal", 30], ["smithTools", 2]], ["Maese Brunilda Fuelle", "Master Brunhild Bellows"], 1, 600],
  ["general", ["Almacén de la plaza", "The Square Store"], "presets/supplies.svg", [["rope", -1], ["lantern", 4], ["torch", -1], ["bedroll", 6], ["backpack", 5], ["tent", 2], ["waterskin", 8], ["crowbar", 3], ["rations", -1], ["oil", 12], ["arrows", 10], ["bandages", 10], ["salt", 20], ["cloth", 6]], ["Tobías Cuentagranos", "Tobias Graincount"], 1, 400],
  ["alchemist", ["El matraz humeante", "The Smoking Flask"], "presets/apothecary.svg", [["healingPotion", 5], ["antidote", 3], ["alchemistFire", 3], ["holyWater", 2], ["herbBundle", 15], ["alchemyKit", 1], ["healerKit", 3]], ["Isolda Ceniza", "Isolde Ash"], 1.1, 900],
  ["jeweler", ["Joyas Brillo de Luna", "Moonshine Jewels"], "presets/bank.svg", [["goldRing", 3], ["silverGoblet", 2], ["garnet", 2], ["pearl", 2]], ["Ezequiel Lupa", "Ezekiel Loupe"], 1.2, 2000]
];

/** Cofres de ejemplo: [clave, [nombre], [[objeto, cantidad]], monedas] */
export const CONTAINERS = [
  ["banditChest", ["Cofre de los bandidos", "Bandit chest"], [["dagger", 2], ["goldRing", 1], ["rations", 4], ["rope", 1], ["arrows", 1]], 35],
  ["smugglerCache", ["Alijo del contrabandista", "Smuggler's cache"], [["salt", 10], ["cloth", 4], ["pearl", 1], ["alchemistFire", 2]], 80],
  ["deadAdventurer", ["Mochila de un aventurero muerto", "Dead adventurer's pack"], [["backpack", 1], ["torch", 3], ["healingPotion", 1], ["shortsword", 1], ["waterskin", 1]], 12]
];

/** Misiones de ejemplo: con objetivos que avanzan solos (objetos) y recompensas. */
export const QUESTS = [
  { key: "wolves", title: ["Lobos en la granja", "Wolves at the farm"], type: "bounty", desc: ["Los lobos atacan el rebaño de la granja de los Robledal. Paga el granjero.", "Wolves are attacking the Oakhurst farm's flock. The farmer pays."], objectives: [[["Ahuyentar o abatir a la manada", "Drive off or kill the pack"], "custom", "", 1], [["Traer pieles de lobo como prueba", "Bring wolf pelts as proof"], "item", ["piel", "pelt"], 3]], currency: 60, xp: 200 },
  { key: "herbs", title: ["Hierbas para la curandera", "Herbs for the healer"], type: "side", desc: ["La curandera necesita hierbas frescas antes de la luna llena.", "The healer needs fresh herbs before the full moon."], objectives: [[["Recolectar manojos de hierbas", "Gather bundles of herbs"], "item", ["hierbas", "herbs"], 5]], currency: 25, xp: 100 },
  { key: "letter", title: ["La carta sellada", "The sealed letter"], type: "side", desc: ["Un mercader pide llevar una carta al pueblo vecino sin abrirla.", "A merchant asks you to carry a letter to the next town unopened."], objectives: [[["Entregar la carta en mano", "Deliver the letter by hand"], "talk", "", 1], [["Volver con la respuesta", "Return with the reply"], "custom", "", 1]], currency: 40, xp: 150 }
];

/** Tablas aleatorias (texto): [clave, [nombre es/en], fórmula, [[peso, [texto es/en]]]] */
export const TABLES = [
  ["minorLoot", ["Botín menor", "Minor loot"], "1d8", [[2, ["1d6 monedas de cobre", "1d6 copper coins"]], [2, ["1d4 monedas de plata", "1d4 silver coins"]], [1, ["Una daga mellada", "A notched dagger"]], [1, ["Una antorcha y yesca", "A torch and tinder"]], [1, ["Un frasco de aceite", "A flask of oil"]], [1, ["Una gema pequeña (10 mo)", "A small gem (10 gp)"]]]],
  ["roadEvents", ["Sucesos del camino", "Road events"], "1d6", [[1, ["Un buhonero ofrece baratijas", "A pedlar offers trinkets"]], [1, ["Huellas frescas de un animal grande", "Fresh tracks of a large beast"]], [1, ["Una carreta volcada sin nadie", "An overturned cart, abandoned"]], [1, ["Peregrinos que piden escolta", "Pilgrims asking for escort"]], [1, ["Tormenta repentina", "A sudden storm"]], [1, ["Nada: el camino está tranquilo", "Nothing: the road is quiet"]]]],
  ["tavernMood", ["Ambiente de la taberna", "Tavern mood"], "1d6", [[1, ["Fiesta: alguien paga ronda", "Celebration: someone buys a round"]], [1, ["Tensión: dos bandos se miran mal", "Tension: two groups glare"]], [1, ["Silencio: llegó un forastero extraño", "Silence: a strange outsider arrived"]], [1, ["Música y baile", "Music and dancing"]], [1, ["Una apuesta acalorada", "A heated wager"]], [1, ["Medio vacía y aburrida", "Half empty and dull"]]]],
  ["weatherQuick", ["Tiempo del día", "Today's weather"], "1d6", [[2, ["Despejado", "Clear"]], [2, ["Nublado", "Overcast"]], [1, ["Lluvia", "Rain"]], [1, ["Niebla o viento fuerte", "Fog or strong wind"]]]]
];

/** Macros: [clave, [nombre es/en], icono, código] — usan la API del módulo. */
export const MACROS = [
  ["playerHub", ["Mi aventura", "My adventure"], "icons/svg/compass.svg", `game.modules.get("adventure-forge").api.phases.openPlayerHub();`],
  ["mail", ["Correo", "Mail"], "icons/svg/book.svg", `game.modules.get("adventure-forge").api.mail.open();`],
  ["workshop", ["Taller", "Workshop"], "icons/svg/anvil.svg", `game.modules.get("adventure-forge").api.workshop.open();`],
  ["hub", ["Panel de la Forja", "Forge hub"], "icons/svg/castle.svg", `game.modules.get("adventure-forge").api.openHub();`],
  ["npc", ["Generar PNJ", "Generate NPC"], "icons/svg/mystery-man.svg", `const api = game.modules.get("adventure-forge").api; api.generators.post(await api.generators.generate("npc"));`],
  ["day", ["Pasar un día", "Advance one day"], "icons/svg/sun.svg", `if (game.user.isGM) await game.time.advance(86400);`],
  ["seed", ["Semillas y compartir", "Seeds and sharing"], "icons/svg/oak.svg", `game.modules.get("adventure-forge").api.seeds.open();`],
  ["library", ["Biblioteca de la Forja", "Forge library"], "icons/svg/book.svg", `game.modules.get("adventure-forge").api.library.open();`]
];

SHOPS.push(...SHOPS_EXTRA);
CONTAINERS.push(...CONTAINERS_EXTRA);
QUESTS.push(...QUESTS_EXTRA);
TABLES.push(...TABLES_EXTRA);
MACROS.push(...MACROS_EXTRA);

export { L as pickLang };
