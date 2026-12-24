/**
 * Paquetes por defecto de oficios, recolección, despiece, materiales, calidades y gremios.
 * Todo es contenido propio y genérico: valores pensados para cualquier sistema
 * (las CD van en escala d20 y se pueden ajustar con el ajuste «Escala de CD»).
 * Cada texto es [español, inglés].
 */
const L = (lang, pair) => (Array.isArray(pair) ? pair[lang === "es" ? 0 : 1] : pair);

/* ---------------- Oficios ---------------- */
const PROFESSIONS = [
  // clave, tipo, icono de catálogo, nombre, descripción, usos por día
  ["foraging", "gathering", "crafts/foraging", ["Forrajeo", "Foraging"], ["Hierbas, setas, raíces y bayas.", "Herbs, mushrooms, roots and berries."], 2],
  ["hunting", "gathering", "crafts/hunting", ["Caza", "Hunting"], ["Presas, pieles y carne.", "Game, hides and meat."], 2],
  ["fishing", "gathering", "crafts/fishing", ["Pesca", "Fishing"], ["Peces de río, lago y costa.", "River, lake and sea fish."], 2],
  ["mining", "gathering", "crafts/mining", ["Minería", "Mining"], ["Menas, piedra y gemas.", "Ore, stone and gems."], 1],
  ["woodcutting", "gathering", "crafts/woodcutting", ["Tala", "Woodcutting"], ["Maderas comunes y raras.", "Common and rare timber."], 1],
  ["alchemy", "production", "crafts/alchemy", ["Alquimia", "Alchemy"], ["Pociones, venenos y reactivos.", "Potions, poisons and reagents."], 1],
  ["cooking", "production", "crafts/cooking", ["Cocina", "Cooking"], ["Raciones, banquetes y conservas.", "Rations, feasts and preserves."], 2],
  ["smithing", "production", "crafts/smithing", ["Herrería", "Smithing"], ["Armas, armaduras, herramientas y lingotes.", "Weapons, armour, tools and ingots."], 1],
  ["leatherworking", "production", "crafts/leatherworking", ["Peletería", "Leatherworking"], ["Curtido, cuero y pieles trabajadas.", "Tanning, leather and worked hides."], 1],
  ["carpentry", "production", "crafts/carpentry", ["Carpintería", "Carpentry"], ["Arcos, astas, escudos y muebles.", "Bows, hafts, shields and furniture."], 1],
  ["jewelcrafting", "production", "crafts/jewelcrafting", ["Joyería", "Jewelcrafting"], ["Tallado de gemas, anillos y amuletos.", "Gem cutting, rings and amulets."], 1],
  ["tailoring", "production", "crafts/tailoring", ["Sastrería", "Tailoring"], ["Ropa, capas y bolsas.", "Clothes, cloaks and bags."], 1],
  ["enchanting", "production", "crafts/enchanting", ["Encantamiento", "Enchanting"], ["Imbuir objetos con esencias.", "Imbue items with essences."], 1]
];
export const PROF_TIERS = [
  { level: 1, xp: 0, title: ["Novato", "Novice"] },
  { level: 2, xp: 10, title: ["Aprendiz", "Apprentice"] },
  { level: 3, xp: 25, title: ["Oficial", "Journeyman"] },
  { level: 4, xp: 50, title: ["Maestro", "Master"] },
  { level: 5, xp: 100, title: ["Legendario", "Legendary"] }
];

/* ---------------- Fuentes de recolección ----------------
 * [oficio, nombre, terrenos (patrones), CD, cantidad, nivel, valor, raro (nombre) ] */
const NODES = [
  ["foraging", ["Hoja de plata", "Silverleaf"], "forest,plains,farmland,hills", 10, "1d4", 1, 1, ["Flor de luna", "Moonbloom"]],
  ["foraging", ["Raíz amarga", "Bitterroot"], "forest,swamp,hills", 12, "1d4", 1, 2, null],
  ["foraging", ["Seta de sombra", "Shadecap"], "forest,swamp,jungle", 14, "1d3", 2, 4, ["Seta espectral", "Ghostcap"]],
  ["foraging", ["Musgo de turbera", "Bog moss"], "swamp,lake", 11, "1d6", 1, 1, null],
  ["foraging", ["Cardo de nieve", "Snow thistle"], "tundra,mountains", 15, "1d3", 3, 6, null],
  ["foraging", ["Flor de fuego", "Fireblossom"], "desert,volcano", 16, "1d2", 3, 8, ["Brasa viva", "Living ember"]],
  ["foraging", ["Liana sangrante", "Bleeding vine"], "jungle", 13, "1d4", 2, 3, null],
  ["foraging", ["Alga salobre", "Brine kelp"], "coast", 10, "1d6", 1, 1, ["Perla negra", "Black pearl"]],
  ["hunting", ["Conejo", "Rabbit"], "plains,farmland,forest,hills", 10, "1d3", 1, 1, null],
  ["hunting", ["Ciervo", "Deer"], "forest,hills,plains", 13, "1", 2, 5, ["Ciervo blanco", "White stag"]],
  ["hunting", ["Jabalí", "Boar"], "forest,jungle,hills", 14, "1", 2, 6, null],
  ["hunting", ["Cabra montés", "Mountain goat"], "mountains,hills", 15, "1", 3, 6, null],
  ["hunting", ["Zorro ártico", "Arctic fox"], "tundra", 15, "1", 3, 8, null],
  ["hunting", ["Ave zancuda", "Wading bird"], "swamp,lake,coast", 11, "1d2", 1, 2, null],
  ["fishing", ["Trucha", "Trout"], "lake,forest,hills,mountains", 10, "1d3", 1, 1, ["Trucha dorada", "Golden trout"]],
  ["fishing", ["Lucio", "Pike"], "lake,swamp", 13, "1d2", 2, 3, null],
  ["fishing", ["Bacalao", "Cod"], "coast", 11, "1d4", 1, 2, null],
  ["fishing", ["Anguila de fango", "Mud eel"], "swamp", 14, "1d2", 2, 4, null],
  ["fishing", ["Pez espada", "Swordfish"], "coast", 17, "1", 4, 15, null],
  ["mining", ["Mena de cobre", "Copper ore"], "hills,mountains", 11, "1d4", 1, 1, ["Malaquita", "Malachite"]],
  ["mining", ["Mena de hierro", "Iron ore"], "hills,mountains,ruins", 13, "1d4", 2, 2, ["Granate", "Garnet"]],
  ["mining", ["Mena de plata", "Silver ore"], "mountains", 16, "1d3", 3, 6, ["Zafiro", "Sapphire"]],
  ["mining", ["Mena de oro", "Gold ore"], "mountains,desert", 18, "1d2", 4, 12, ["Rubí", "Ruby"]],
  ["mining", ["Piedra de cantera", "Quarry stone"], "hills,mountains,plains", 10, "1d6", 1, 1, null],
  ["mining", ["Obsidiana", "Obsidian"], "volcano", 15, "1d3", 3, 5, ["Corazón de magma", "Magma heart"]],
  ["mining", ["Cristal de hielo", "Ice crystal"], "tundra", 17, "1d2", 4, 10, null],
  ["woodcutting", ["Pino", "Pine"], "forest,mountains,tundra", 10, "1d4", 1, 1, null],
  ["woodcutting", ["Roble", "Oak"], "forest,hills,plains", 12, "1d3", 2, 2, ["Roble milenario", "Elder oak"]],
  ["woodcutting", ["Tejo", "Yew"], "forest,hills", 14, "1d2", 3, 4, null],
  ["woodcutting", ["Ébano", "Ebony"], "jungle", 17, "1d2", 4, 10, ["Madera de sangre", "Bloodwood"]],
  ["woodcutting", ["Mangle", "Mangrove"], "swamp,coast", 12, "1d3", 2, 2, null]
];

/* ---------------- Despiece por tipo de criatura ----------------
 * Cada componente: [CD base, nombre, valor base, etiqueta de conservación]
 * soft (piel/tejido blando), blood, organ, hard (hueso, garra, escama), essence (mágico) */
const HARVEST = {
  aberration: [["Aberración", "Aberration"], [[10, ["Ojo gelatinoso", "Jelly eye"], 4, "organ"], [14, ["Tentáculo intacto", "Intact tentacle"], 8, "soft"], [18, ["Glándula de pensamiento", "Thought gland"], 25, "organ"], [22, ["Esencia de lo extraño", "Essence of the strange"], 60, "essence"]]],
  beast: [["Bestia", "Beast"], [[8, ["Carne", "Meat"], 1, "soft"], [10, ["Piel", "Hide"], 3, "soft"], [12, ["Colmillos o garras", "Fangs or claws"], 4, "hard"], [15, ["Tendones", "Sinew"], 5, "soft"], [18, ["Trofeo", "Trophy"], 12, "hard"]]],
  celestial: [["Celestial", "Celestial"], [[12, ["Pluma luminosa", "Luminous feather"], 15, "hard"], [16, ["Sangre dorada", "Golden blood"], 30, "blood"], [20, ["Halo cristalizado", "Crystallised halo"], 80, "essence"]]],
  construct: [["Constructo", "Construct"], [[8, ["Chatarra útil", "Useful scrap"], 2, "hard"], [12, ["Engranajes finos", "Fine gears"], 8, "hard"], [16, ["Placa rúnica", "Runic plate"], 20, "hard"], [20, ["Núcleo animador", "Animating core"], 60, "essence"]]],
  dragon: [["Dragón", "Dragon"], [[10, ["Escamas", "Scales"], 20, "hard"], [14, ["Dientes", "Teeth"], 25, "hard"], [16, ["Sangre de dragón", "Dragon blood"], 40, "blood"], [20, ["Glándula elemental", "Elemental gland"], 80, "organ"], [24, ["Corazón de dragón", "Dragon heart"], 200, "organ"]]],
  elemental: [["Elemental", "Elemental"], [[12, ["Residuo elemental", "Elemental residue"], 6, "hard"], [16, ["Chispa contenida", "Contained spark"], 20, "essence"], [20, ["Núcleo elemental", "Elemental core"], 60, "essence"]]],
  fey: [["Feérico", "Fey"], [[10, ["Polvo de ala", "Wing dust"], 6, "soft"], [14, ["Cabello trenzado", "Braided hair"], 10, "hard"], [18, ["Lágrima feérica", "Fey tear"], 30, "essence"]]],
  fiend: [["Infernal", "Fiend"], [[10, ["Cuerno", "Horn"], 8, "hard"], [14, ["Sangre ácida", "Acid blood"], 15, "blood"], [18, ["Piel ignífuga", "Fireproof hide"], 30, "soft"], [22, ["Brasa del alma", "Soul ember"], 70, "essence"]]],
  giant: [["Gigante", "Giant"], [[8, ["Hueso enorme", "Huge bone"], 4, "hard"], [12, ["Uña o diente", "Nail or tooth"], 6, "hard"], [16, ["Cabello trenzable", "Braidable hair"], 10, "hard"], [20, ["Corazón de gigante", "Giant heart"], 50, "organ"]]],
  humanoid: [["Humanoide", "Humanoid"], [[8, ["Baratija personal", "Personal trinket"], 1, "hard"], [12, ["Mechón de pelo", "Lock of hair"], 1, "hard"], [16, ["Sangre fresca", "Fresh blood"], 2, "blood"]]],
  monstrosity: [["Monstruosidad", "Monstrosity"], [[10, ["Piel gruesa", "Thick hide"], 6, "soft"], [12, ["Garra o pico", "Claw or beak"], 8, "hard"], [16, ["Glándula venenosa", "Venom gland"], 20, "organ"], [20, ["Ojo de cazador", "Hunter's eye"], 35, "organ"]]],
  ooze: [["Cieno", "Ooze"], [[10, ["Residuo viscoso", "Viscous residue"], 4, "soft"], [15, ["Ácido concentrado", "Concentrated acid"], 15, "blood"], [20, ["Núcleo de cieno", "Ooze nucleus"], 40, "essence"]]],
  plant: [["Planta", "Plant"], [[8, ["Fibras", "Fibres"], 1, "soft"], [12, ["Savia", "Sap"], 4, "blood"], [16, ["Semilla viva", "Living seed"], 20, "essence"]]],
  undead: [["Muerto viviente", "Undead"], [[8, ["Huesos", "Bones"], 1, "hard"], [12, ["Polvo sepulcral", "Grave dust"], 6, "hard"], [16, ["Ectoplasma", "Ectoplasm"], 15, "essence"], [20, ["Fragmento de alma", "Soul shard"], 50, "essence"]]]
};
/** Palabras que identifican el tipo de criatura en cualquier sistema (es/en, singular/plural). */
export const CREATURE_KEYWORDS = {
  aberration: ["aberration", "aberración", "aberracion", "aberrant"], beast: ["beast", "animal", "bestia"], celestial: ["celestial"],
  construct: ["construct", "constructo"], dragon: ["dragon", "dragón"], elemental: ["elemental"], fey: ["fey", "feérico", "feerico", "fae", "hada"],
  fiend: ["fiend", "demon", "devil", "infernal", "demonio", "diablo"], giant: ["giant", "gigante"], humanoid: ["humanoid", "humanoide", "human", "humano"],
  monstrosity: ["monstrosity", "monstruosidad", "monster", "monstruo"], ooze: ["ooze", "cieno"], plant: ["plant", "planta", "fungus", "hongo"],
  undead: ["undead", "muerto viviente", "no muerto", "skeleton", "zombie"]
};
/** Horas tras la muerte a partir de las que se pierde cada tipo de componente. */
export const DECAY_HOURS = { soft: 24, blood: 24, organ: 72, essence: 12, hard: Infinity };

/* ---------------- Materiales especiales ----------------
 * [clave, categoría, nombre, rareza 1-5, ×precio, ×peso, ±CD, efecto en armas, efecto en armaduras] */
const MATERIALS = [
  ["coldiron", "metal", ["Hierro frío", "Cold iron"], 2, 2, 1, 1, ["Hiere a feéricos y demonios como si fueran vulnerables.", "Wounds fey and demons as if they were vulnerable."], ["Ventaja o bonificador contra conjuros de criaturas feéricas.", "Advantage or a bonus against spells from fey creatures."]],
  ["silvered", "metal", ["Plata bañada", "Silvered"], 2, 1.5, 1, 0, ["Atraviesa las defensas de licántropos y espectros.", "Bypasses the defences of lycanthropes and spectres."], ["Protege contra el drenaje de los no muertos.", "Protects against undead drain."]],
  ["skysteel", "metal", ["Acero celeste", "Skysteel"], 3, 4, 0.5, 2, ["Ligera y equilibrada: la mitad de peso y más fácil de manejar.", "Light and balanced: half the weight and easier to wield."], ["Pesa la mitad y no estorba el movimiento.", "Weighs half and does not hinder movement."]],
  ["deepiron", "metal", ["Hierro abisal", "Deepiron"], 4, 8, 1.2, 3, ["Rompe objetos y estructuras con facilidad.", "Breaks objects and structures with ease."], ["Los golpes críticos contra el portador cuentan como normales.", "Critical hits against the wearer count as normal hits."]],
  ["sunbronze", "metal", ["Bronce solar", "Sunbronze"], 3, 4, 1, 2, ["Arde con luz tenue a voluntad y daña más a los no muertos.", "Glows with dim light at will and harms undead more."], ["Resistencia al frío y a la oscuridad mágica.", "Resistance to cold and magical darkness."]],
  ["selfmend", "metal", ["Oricalco vivo", "Living orichalcum"], 4, 6, 1, 3, ["Se repara solo tras un descanso largo.", "Repairs itself after a long rest."], ["Se repara solo tras un descanso largo.", "Repairs itself after a long rest."]],
  ["ironwood", "wood", ["Madera de hierro", "Ironwood"], 2, 2, 1, 1, ["Tan dura como el acero pero no metálica.", "As hard as steel but not metal."], ["Escudos y armaduras de madera tan resistentes como el metal.", "Wooden shields and armour as tough as metal."]],
  ["shadowwood", "wood", ["Madera umbría", "Shadowwood"], 3, 3, 0.5, 1, ["Silenciosa: mejora el sigilo de quien la usa.", "Silent: improves its wielder's stealth."], ["Ligera y silenciosa.", "Light and silent."]],
  ["livingwood", "wood", ["Madera viva", "Livingwood"], 4, 5, 1, 2, ["Echa brotes; los druidas la aceptan como foco.", "Sprouts leaves; druids accept it as a focus."], ["Cura una pequeña cantidad al portador cada amanecer.", "Heals the wearer a little each dawn."]],
  ["drakehide", "leather", ["Piel de drakón", "Drakehide"], 3, 4, 1, 2, ["Empuñaduras que nunca resbalan.", "Grips that never slip."], ["Resistencia a un tipo de daño elemental.", "Resistance to one elemental damage type."]],
  ["shadeleather", "leather", ["Cuero sombrío", "Shadeleather"], 2, 2, 0.8, 1, ["—", "—"], ["Bonificador a sigilo en la oscuridad.", "Bonus to stealth in darkness."]],
  ["spidersilk", "cloth", ["Seda de araña gigante", "Giant spider silk"], 3, 3, 0.5, 1, ["Cuerdas de arco que no se rompen.", "Bowstrings that never snap."], ["Ropa que protege como armadura ligera.", "Clothing that protects like light armour."]],
  ["frostglass", "crystal", ["Cristal de escarcha", "Frostglass"], 3, 4, 0.8, 2, ["Añade daño de frío; frágil ante golpes contundentes.", "Adds cold damage; brittle against blunt blows."], ["Resistencia al fuego.", "Resistance to fire."]],
  ["bloodglass", "crystal", ["Vidrio de sangre", "Bloodglass"], 4, 6, 0.8, 3, ["Cura al portador una parte del daño causado.", "Heals the wielder part of the damage dealt."], ["—", "—"]],
  ["dragonbone", "bone", ["Hueso de dragón", "Dragonbone"], 5, 10, 0.8, 4, ["Inspira miedo: los enemigos débiles dudan antes de atacar.", "Inspires fear: weak foes hesitate to attack."], ["Inmunidad al miedo y resistencia al aliento de dragón.", "Immunity to fear and resistance to dragon breath."]],
  ["chitin", "bone", ["Quitina", "Chitin"], 2, 1.5, 0.7, 1, ["Puntas de flecha que perforan.", "Piercing arrowheads."], ["Ligera y dura, aunque se agrieta con el frío.", "Light and hard, though it cracks in the cold."]],
  ["starmetal", "metal", ["Metal estelar", "Starmetal"], 5, 15, 1, 4, ["Hiere a criaturas incorpóreas y de otros planos.", "Harms incorporeal and extraplanar creatures."], ["Protege contra el viaje planar no deseado y las posesiones.", "Protects against unwanted planar travel and possession."]],
  ["ghoststeel", "metal", ["Acero espectral", "Ghoststeel"], 4, 7, 0.9, 3, ["Corta a los espíritus como si fueran carne.", "Cuts spirits as if they were flesh."], ["El portador ve lo invisible a corta distancia.", "The wearer sees the invisible at short range."]]
];
export const MATERIAL_CATEGORIES = ["metal", "wood", "leather", "cloth", "crystal", "bone", "stone", "essence"];

/* ---------------- Calidades de un objeto fabricado ---------------- */
export const QUALITIES = [
  { key: "poor", inspirations: -1, price: 0.5, durability: -1, name: ["tosco", "crude"] },
  { key: "normal", inspirations: 0, price: 1, durability: 0, name: ["", ""] },
  { key: "fine", inspirations: 1, price: 2, durability: 1, name: ["fino", "fine"] },
  { key: "masterwork", inspirations: 2, price: 4, durability: 2, name: ["obra maestra", "masterwork"] },
  { key: "legendary", inspirations: 3, price: 10, durability: 4, name: ["legendario", "legendary"] }
];

/* ---------------- Gremios ---------------- */
export const GUILD_DIFFICULTIES = {
  trivial: { xp: 1, fail: 5, treasure: 100, days: 2 },
  easy: { xp: 4, fail: 30, treasure: 85, days: 4 },
  normal: { xp: 8, fail: 45, treasure: 85, days: 7 },
  hard: { xp: 14, fail: 55, treasure: 90, days: 10 },
  deadly: { xp: 20, fail: 65, treasure: 95, days: 14 }
};
export const GUILD_LEVELS = [0, 15, 35, 70, 120, 200, 320, 500, 750, 1100];
const GUILD_MISSIONS = [
  ["Escoltar a un mercader hasta la ciudad", "Escort a merchant to the city"], ["Limpiar de ratas el sótano del gremio", "Clear rats from the guild cellar"],
  ["Recuperar un anillo robado", "Recover a stolen ring"], ["Cazar a una bestia que ataca el ganado", "Hunt a beast attacking livestock"],
  ["Investigar luces en la torre vieja", "Investigate lights in the old tower"], ["Entregar un mensaje sellado", "Deliver a sealed message"],
  ["Proteger una boda noble", "Guard a noble wedding"], ["Explorar una cueva recién descubierta", "Explore a newly found cave"],
  ["Rescatar a un leñador perdido", "Rescue a lost woodcutter"], ["Expulsar a unos bandidos del camino", "Drive bandits off the road"],
  ["Cartografiar el paso de montaña", "Map the mountain pass"], ["Desenmascarar a un falsificador", "Unmask a forger"],
  ["Acabar con un nido de arañas", "Destroy a spider nest"], ["Custodiar una reliquia en un templo", "Guard a relic in a temple"],
  ["Negociar con una tribu de la frontera", "Negotiate with a border tribe"], ["Recuperar el diario de un explorador", "Recover an explorer's journal"]
];

/* ---------------- Constructores ---------------- */

export function professionsPack(lang) {
  return PROFESSIONS.map(([key, kind, img, name, desc, uses]) => ({
    key, kind, img: `modules/adventure-forge/assets/icons/${img}.svg`, name: L(lang, name), description: L(lang, desc), usesPerDay: uses,
    check: "", tools: "", tiers: PROF_TIERS.map(x => ({ level: x.level, xp: x.xp, title: L(lang, x.title) }))
  }));
}
export function nodesPack(lang) {
  return NODES.map(([prof, name, terrains, dc, qty, level, value, rare]) => ({
    professionKey: prof, name: L(lang, name), terrains, dc, qty, level, value, rare: rare ? L(lang, rare) : "", rareChance: rare ? 5 : 0
  }));
}
export function harvestPack(lang) {
  return Object.entries(HARVEST).map(([key, [name, parts]]) => ({
    creatureType: key, name: L(lang, name),
    entries: parts.map(([dc, n, value, keep]) => ({ dc, name: L(lang, n), value, keep, qty: "1" }))
  }));
}
export function materialsPack(lang) {
  return MATERIALS.map(([key, category, name, rarity, price, weight, dc, weapon, armor]) => ({
    key, category, name: L(lang, name), rarity, priceMult: price, weightMult: weight, dcMod: dc, weaponEffect: L(lang, weapon), armorEffect: L(lang, armor)
  }));
}
export const guildMissionNames = lang => GUILD_MISSIONS.map(p => L(lang, p));
export const qualityName = (q, lang) => L(lang, q.name);
