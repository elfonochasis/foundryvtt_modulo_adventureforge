import { SHIPS as EXTRA_SHIPS } from "./catalog.js";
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
export const DECAY_HOURS = { soft: 24, blood: 24, organ: 72, essence: 12, venom: 8, hard: Infinity };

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

/**
 * Tablas de criaturas concretas (se usan antes que la del tipo si el nombre del actor contiene alguno de los nombres).
 * [clave, tipo, [es, en], nombres es, nombres en, componentes [cd, [es,en], valor, conservación, uso]]
 * uso: trophy (trofeo), practical (práctico), arcane (arcano).
 */
const NAMED_HARVEST = [
  ["wolf", "beast", ["Lobo", "Wolf"], "lobo,huargo", "wolf,warg", [[8, ["Carne", "Meat"], 1, "soft", "practical"], [10, ["Piel de lobo", "Wolf pelt"], 4, "soft", "practical"], [13, ["Colmillos", "Fangs"], 3, "hard", "trophy"], [17, ["Cola intacta", "Intact tail"], 6, "soft", "trophy"]]],
  ["bear", "beast", ["Oso", "Bear"], "oso", "bear", [[8, ["Grasa", "Fat"], 2, "soft", "practical"], [11, ["Piel grande", "Large pelt"], 8, "soft", "practical"], [14, ["Garras", "Claws"], 5, "hard", "trophy"], [18, ["Cabeza de oso", "Bear head"], 20, "hard", "trophy"]]],
  ["boar", "beast", ["Jabalí", "Boar"], "jabalí,jabali", "boar", [[8, ["Carne", "Meat"], 2, "soft", "practical"], [11, ["Cuero", "Hide"], 3, "soft", "practical"], [14, ["Colmillos curvos", "Curved tusks"], 6, "hard", "trophy"]]],
  ["stag", "beast", ["Ciervo", "Stag"], "ciervo,venado,alce", "stag,deer,elk", [[8, ["Carne", "Meat"], 2, "soft", "practical"], [10, ["Piel fina", "Fine hide"], 3, "soft", "practical"], [15, ["Cornamenta", "Antlers"], 10, "hard", "trophy"]]],
  ["spider", "beast", ["Araña gigante", "Giant spider"], "araña,arana", "spider", [[10, ["Seda", "Silk"], 5, "hard", "practical"], [14, ["Glándula de veneno", "Venom gland"], 15, "venom", "arcane"], [16, ["Quelíceros", "Chelicerae"], 8, "hard", "trophy"], [19, ["Ojos facetados", "Faceted eyes"], 12, "organ", "arcane"]]],
  ["serpent", "beast", ["Serpiente", "Serpent"], "serpiente,víbora,vibora,culebra", "snake,serpent,viper", [[9, ["Piel de serpiente", "Snakeskin"], 4, "soft", "practical"], [13, ["Colmillos huecos", "Hollow fangs"], 4, "hard", "trophy"], [15, ["Veneno", "Venom"], 12, "venom", "arcane"]]],
  ["crocodile", "beast", ["Cocodrilo", "Crocodile"], "cocodrilo,caimán,caiman", "crocodile,alligator", [[9, ["Carne", "Meat"], 2, "soft", "practical"], [13, ["Cuero escamoso", "Scaly leather"], 10, "soft", "practical"], [15, ["Dientes", "Teeth"], 3, "hard", "trophy"]]],
  ["eagle", "beast", ["Ave rapaz", "Bird of prey"], "águila,aguila,halcón,halcon,búho,buho", "eagle,hawk,owl,falcon", [[8, ["Plumas", "Feathers"], 2, "hard", "practical"], [12, ["Garras", "Talons"], 4, "hard", "trophy"], [16, ["Pluma perfecta", "Perfect feather"], 10, "hard", "arcane"]]],
  ["wyvern", "dragon", ["Guiverno", "Wyvern"], "guiverno,wyvern", "wyvern", [[11, ["Escamas", "Scales"], 15, "hard", "practical"], [15, ["Aguijón venenoso", "Venomous sting"], 40, "venom", "arcane"], [18, ["Membrana del ala", "Wing membrane"], 25, "soft", "practical"], [22, ["Cráneo", "Skull"], 50, "hard", "trophy"]]],
  ["troll", "giant", ["Trol", "Troll"], "trol,troll", "troll", [[10, ["Garras", "Claws"], 6, "hard", "trophy"], [15, ["Sangre regenerante", "Regenerating blood"], 45, "blood", "arcane"], [19, ["Corazón palpitante", "Beating heart"], 90, "organ", "arcane"]]],
  ["ghoul", "undead", ["Necrófago", "Ghoul"], "necrófago,necrofago,gul", "ghoul,ghast", [[10, ["Uñas paralizantes", "Paralysing nails"], 12, "venom", "arcane"], [14, ["Lengua", "Tongue"], 6, "soft", "arcane"]]],
  ["slime", "ooze", ["Limo ácido", "Acid slime"], "limo,gelatina", "ooze,slime,jelly", [[10, ["Residuo ácido", "Acidic residue"], 8, "blood", "practical"], [16, ["Núcleo gelatinoso", "Gelatinous core"], 30, "essence", "arcane"]]]
];
export function harvestPack(lang) {
  const useOf = keep => (keep === "essence" || keep === "venom" ? "arcane" : keep === "hard" ? "trophy" : "practical");
  return [
    ...Object.entries(HARVEST).map(([key, [name, parts]]) => ({
      creatureType: key, name: L(lang, name),
      entries: parts.map(([dc, n, value, keep]) => ({ dc, name: L(lang, n), value, keep, qty: "1", use: useOf(keep) }))
    })),
    ...NAMED_HARVEST.map(([key, type, name, es, en, parts]) => ({
      key, creatureType: type, name: L(lang, name), names: lang === "es" ? es : en,
      entries: parts.map(([dc, n, value, keep, use]) => ({ dc, name: L(lang, n), value, keep, qty: "1", use }))
    }))
  ];
}
export function materialsPack(lang) {
  return MATERIALS.map(([key, category, name, rarity, price, weight, dc, weapon, armor]) => ({
    key, category, name: L(lang, name), rarity, priceMult: price, weightMult: weight, dcMod: dc, weaponEffect: L(lang, weapon), armorEffect: L(lang, armor)
  }));
}
export const guildMissionNames = lang => GUILD_MISSIONS.map(p => L(lang, p));
export const qualityName = (q, lang) => L(lang, q.name);

/**
 * Mejoras de equipo que hace un maestro artesano. [clave, categoría, se aplica a, rango máximo, [es,en], [efecto es,en]]
 * El efecto se describe por rango; el GM lo traduce a las reglas de su sistema.
 */
export const UPGRADE_CATEGORIES = ["physical", "elemental", "utility"];
const UPGRADES = [
  ["edge", "physical", "weapon", 3, ["Filo templado", "Tempered edge"], ["+1 al daño por rango.", "+1 damage per rank."]],
  ["balance", "physical", "weapon", 3, ["Equilibrado", "Balanced"], ["+1 al ataque por rango.", "+1 to attack per rank."]],
  ["heft", "physical", "weapon", 2, ["Contrapeso", "Counterweight"], ["Los críticos hacen un dado de daño más por rango.", "Critical hits deal one extra damage die per rank."]],
  ["runeFire", "elemental", "weapon", 3, ["Runa de fuego", "Fire rune"], ["+1d4 de daño de fuego por rango.", "+1d4 fire damage per rank."]],
  ["runeFrost", "elemental", "weapon", 3, ["Runa de escarcha", "Frost rune"], ["+1d4 de daño de frío por rango.", "+1d4 cold damage per rank."]],
  ["runeStorm", "elemental", "weapon", 3, ["Runa de tormenta", "Storm rune"], ["+1d4 de daño eléctrico por rango.", "+1d4 lightning damage per rank."]],
  ["vsSlash", "physical", "armor", 3, ["Malla anticorte", "Cut-proof mail"], ["+1 a la defensa contra armas cortantes por rango.", "+1 defence against slashing weapons per rank."]],
  ["vsPierce", "physical", "armor", 3, ["Placas superpuestas", "Overlapping plates"], ["+1 a la defensa contra armas perforantes por rango.", "+1 defence against piercing weapons per rank."]],
  ["vsBlunt", "physical", "armor", 3, ["Acolchado grueso", "Thick padding"], ["+1 a la defensa contra armas contundentes por rango.", "+1 defence against bludgeoning weapons per rank."]],
  ["wardFire", "elemental", "armor", 3, ["Forro ignífugo", "Fireproof lining"], ["Reduce el daño de fuego en 2 por rango.", "Reduces fire damage by 2 per rank."]],
  ["wardCold", "elemental", "armor", 3, ["Forro de pieles", "Fur lining"], ["Reduce el daño de frío en 2 por rango.", "Reduces cold damage by 2 per rank."]],
  ["lighten", "utility", "armor", 2, ["Aligerado", "Lightened"], ["Pesa un 25 % menos por rango; con 2 rangos no estorba al sigilo.", "Weighs 25% less per rank; at rank 2 it does not hinder stealth."]],
  ["grip", "utility", "weapon", 1, ["Empuñadura segura", "Sure grip"], ["No se puede desarmar al portador.", "The wielder cannot be disarmed."]],
  ["sheen", "utility", "any", 1, ["Acabado de gala", "Ceremonial finish"], ["Ventaja en las tiradas sociales con nobles y militares.", "Advantage on social rolls with nobles and soldiers."]],
  ["shieldBoss", "physical", "shield", 2, ["Umbo reforzado", "Reinforced boss"], ["+1 a la defensa por rango mientras se lleva el escudo.", "+1 defence per rank while the shield is carried."]],
  ["shieldSpikes", "physical", "shield", 1, ["Púas", "Spikes"], ["El escudo sirve de arma ligera.", "The shield works as a light weapon."]]
];
export function upgradesPack(lang) {
  return UPGRADES.map(([key, category, appliesTo, maxRank, name, effect]) => ({ key, category, appliesTo, maxRank, name: L(lang, name), effect: L(lang, effect) }));
}

/**
 * Recetas de alquimia: pociones y venenos con ingredientes de las fuentes de recolección.
 * [clave, [es,en], ingredientes [[[es,en], cantidad]], cd, nivel, valor, modo, tipo de veneno, [efecto es,en]]
 * Tipos de veneno: contact (contacto), ingested (ingerido), inhaled (inhalado), injury (herida).
 */
const ALCHEMY = [
  ["tonic", ["Tónico curativo", "Healing tonic"], [[["Hoja de plata", "Silverleaf"], 2]], 10, 1, 25, "simple", "", ["Cura una herida leve.", "Heals a light wound."]],
  ["tonic2", ["Tónico curativo mayor", "Greater healing tonic"], [[["Hoja de plata", "Silverleaf"], 3], [["Raíz amarga", "Bitterroot"], 1]], 14, 2, 75, "simple", "", ["Cura una herida seria.", "Heals a serious wound."]],
  ["elixir", ["Elixir reparador", "Restoring elixir"], [[["Flor de luna", "Moonbloom"], 1], [["Hoja de plata", "Silverleaf"], 2]], 18, 3, 200, "project", "", ["Cura una herida grave y quita el cansancio.", "Heals a grave wound and removes fatigue."]],
  ["antidote", ["Antídoto", "Antidote"], [[["Raíz amarga", "Bitterroot"], 2], [["Musgo de turbera", "Bog moss"], 1]], 12, 1, 30, "simple", "", ["Neutraliza un veneno corriente.", "Neutralises a common poison."]],
  ["frostSalve", ["Ungüento de escarcha", "Frost salve"], [[["Cardo de nieve", "Snow thistle"], 1], [["Musgo de turbera", "Bog moss"], 1]], 14, 2, 50, "simple", "", ["Protege del frío durante un día.", "Protects from cold for a day."]],
  ["liquidFire", ["Fuego líquido", "Liquid fire"], [[["Flor de fuego", "Fireblossom"], 1], [["Musgo de turbera", "Bog moss"], 1]], 13, 2, 50, "simple", "", ["Se lanza y arde unos instantes.", "Thrown, it burns for a few moments."]],
  ["nightOil", ["Aceite de visión nocturna", "Night-sight oil"], [[["Seta de sombra", "Shadecap"], 2]], 14, 2, 60, "simple", "", ["Permite ver en la penumbra durante una hora.", "Lets you see in dim light for an hour."]],
  ["gillDraught", ["Brebaje de branquias", "Gill draught"], [[["Alga salobre", "Brine kelp"], 3]], 14, 2, 90, "simple", "", ["Permite respirar bajo el agua durante una hora.", "Lets you breathe underwater for an hour."]],
  ["vigor", ["Bálsamo de vigor", "Vigour balm"], [[["Hoja de plata", "Silverleaf"], 1], [["Cardo de nieve", "Snow thistle"], 1]], 15, 3, 80, "simple", "", ["Una marcha larga sin cansancio.", "A long march without fatigue."]],
  ["sap", ["Savia ponzoñosa", "Venomous sap"], [[["Liana sangrante", "Bleeding vine"], 2]], 13, 2, 100, "simple", "contact", ["Quien la toque queda envenenado.", "Whoever touches it is poisoned."]],
  ["sleepDust", ["Polvo de sueño", "Sleep dust"], [[["Seta de sombra", "Shadecap"], 1], [["Raíz amarga", "Bitterroot"], 1]], 14, 2, 120, "simple", "ingested", ["Mezclado con comida, adormece a quien lo tome.", "Mixed into food, it puts the eater to sleep."]],
  ["bogSmoke", ["Humo de turbera", "Bog smoke"], [[["Musgo de turbera", "Bog moss"], 3], [["Seta espectral", "Ghostcap"], 1]], 17, 4, 250, "project", "inhaled", ["Una nube que aturde a quien la respire.", "A cloud that dazes whoever breathes it."]],
  ["shadeBile", ["Hiel de sombra", "Shade bile"], [[["Seta de sombra", "Shadecap"], 2], [["Liana sangrante", "Bleeding vine"], 1]], 15, 3, 150, "simple", "injury", ["Untada en un arma, causa daño continuo.", "Smeared on a weapon, it causes lingering harm."]],
  ["sparkPowder", ["Pólvora de chispas", "Spark powder"], [[["Brasa viva", "Living ember"], 1], [["Obsidiana", "Obsidian"], 1]], 18, 4, 300, "project", "", ["Estalla al golpear: abre puertas y derriba muros pequeños.", "Bursts on impact: blows doors and small walls."]]
];
export function alchemyPack(lang) {
  return ALCHEMY.map(([key, name, ingredients, dc, level, value, mode, poison, effect]) => ({
    key, name: L(lang, name), dc, minLevel: level, value, mode, poison, effect: L(lang, effect),
    ingredients: ingredients.map(([n, qty]) => ({ name: L(lang, n), qty }))
  }));
}

/* ---------------- v2.14: categorías, fundición, cocina, estancias y barcos ---------------- */

/** Categoría de material de lo que se recolecta o se despieza (para recetas por categoría). */
export const MATERIAL_TAGS = ["metal", "wood", "stone", "leather", "bone", "fabric", "plant", "meat", "fish", "gem", "essence"];
export const PROFESSION_TAG = { mining: "metal", woodcutting: "wood", foraging: "plant", hunting: "meat", fishing: "fish" };
export const KEEP_TAG = { soft: "leather", blood: "essence", organ: "essence", hard: "bone", essence: "essence", venom: "essence" };

/** Fundición y forja: de la mena al lingote y del lingote a piezas sencillas. [clave, [es,en], ingredientes, cd, nivel, valor, modo, categoría resultado] */
const SMITHING = [
  ["copperBar", ["Lingote de cobre", "Copper ingot"], [[["Mena de cobre", "Copper ore"], 2]], 9, 1, 2, "simple", "metal"],
  ["ironBar", ["Lingote de hierro", "Iron ingot"], [[["Mena de hierro", "Iron ore"], 2]], 11, 1, 3, "simple", "metal"],
  ["silverBar", ["Lingote de plata", "Silver ingot"], [[["Mena de plata", "Silver ore"], 2]], 14, 3, 12, "simple", "metal"],
  ["goldBar", ["Lingote de oro", "Gold ingot"], [[["Mena de oro", "Gold ore"], 2]], 16, 4, 25, "simple", "metal"],
  ["steelBar", ["Lingote de acero", "Steel ingot"], [[["Lingote de hierro", "Iron ingot"], 2], [["@wood|Pino", "@wood|Pine"], 1]], 14, 2, 8, "simple", "metal"],
  ["nails", ["Clavos y remaches", "Nails and rivets"], [[["Lingote de hierro", "Iron ingot"], 1]], 8, 1, 1, "simple", "metal"],
  ["blade", ["Hoja forjada", "Forged blade"], [[["Lingote de acero", "Steel ingot"], 2]], 15, 2, 15, "project", "metal"],
  ["plates", ["Placas de armadura", "Armour plates"], [[["Lingote de acero", "Steel ingot"], 4], [["Clavos y remaches", "Nails and rivets"], 1]], 16, 3, 40, "project", "metal"]
];
/** Cocina: comidas que dan un efecto hasta el día siguiente. [clave, [es,en], ingredientes, cd, nivel, valor, [efecto es,en]] */
const COOKING = [
  ["stew", ["Guiso de caza", "Hunter's stew"], [[["@meat|Conejo", "@meat|Rabbit"], 1], [["Raíz amarga", "Bitterroot"], 1]], 10, 1, 1, ["Recupera un poco de vigor al comer.", "Restores a little vigour when eaten."]],
  ["roast", ["Asado de venado", "Venison roast"], [[["Ciervo", "Deer"], 1]], 12, 2, 3, ["Vigor extra hasta el próximo descanso largo.", "Extra vigour until the next long rest."]],
  ["fishPlate", ["Trucha a las brasas", "Grilled trout"], [[["Trucha", "Trout"], 2]], 10, 1, 1, ["Ventaja en una tirada de aguante hoy.", "Advantage on one endurance roll today."]],
  ["broth", ["Caldo de pescado", "Fish broth"], [[["Bacalao", "Cod"], 1], [["Alga salobre", "Brine kelp"], 1]], 11, 1, 1, ["Resiste el frío durante el día.", "Resists cold for the day."]],
  ["feast", ["Banquete de jabalí", "Boar feast"], [[["Jabalí", "Boar"], 1], [["Hoja de plata", "Silverleaf"], 2]], 15, 3, 8, ["Todo el grupo gana vigor extra; la moral sube.", "The whole party gains extra vigour; morale rises."]],
  ["trailBread", ["Pan de marcha", "Trail bread"], [[["Raíz amarga", "Bitterroot"], 1]], 8, 1, 0.5, ["Cuenta como una ración de viaje.", "Counts as a travel ration."]]
];
function packOf(list, lang, extra) {
  return list.map(([key, name, ing, dc, level, value, mode, x]) => ({
    key, name: L(lang, name), dc, minLevel: level, value, mode: typeof mode === "string" ? mode : "simple",
    ingredients: ing.map(([n, qty]) => ({ name: L(lang, n), qty })), ...extra(x ?? mode, lang)
  }));
}
export const smithingPack = lang => packOf(SMITHING, lang, tag => ({ tag }));
export const cookingPack = lang => COOKING.map(([key, name, ing, dc, level, value, effect]) => ({ key, name: L(lang, name), dc, minLevel: level, value, mode: "simple", effect: L(lang, effect), ingredients: ing.map(([n, qty]) => ({ name: L(lang, n), qty })) }));

/**
 * Estancias de una fortaleza o edificio: ocupan puntos de estancia, cuestan dinero y días,
 * pueden dar ingresos por periodo, piden personal y desbloquean ventajas en otras partes del módulo.
 * perk: workshop:<oficio> (taller de maestro), venue:<local> (taberna), travel:<x> (viajes), storage, library, healing, training, docks
 */
const ROOMS = [
  ["lab", 1, 2500, 15, 0, 0, "workshop:alchemy", ["Laboratorio", "Laboratory"], ["Taller de maestro para la alquimia.", "Master workshop for alchemy."]],
  ["smithy", 1, 2500, 15, 20, 1, "workshop:smithing", ["Herrería", "Smithy"], ["Taller de maestro para la herrería; algo de ingreso.", "Master workshop for smithing; some income."]],
  ["kitchen", 1, 2500, 15, 0, 1, "workshop:cooking", ["Cocinas", "Kitchens"], ["Taller de maestro para la cocina.", "Master workshop for cooking."]],
  ["tannery", 1, 2500, 15, 10, 1, "workshop:leatherworking", ["Curtiduría", "Tannery"], ["Taller de maestro para la peletería.", "Master workshop for leatherworking."]],
  ["carpentry", 1, 2500, 15, 10, 1, "workshop:carpentry", ["Carpintería", "Carpentry"], ["Taller de maestro para la carpintería.", "Master workshop for carpentry."]],
  ["study", 1, 2500, 15, 0, 0, "workshop:enchanting", ["Estudio arcano", "Arcane study"], ["Taller de maestro para el encantamiento.", "Master workshop for enchanting."]],
  ["tavern", 1, 2500, 15, 25, 2, "venue:fine", ["Taberna", "Tavern"], ["Ingresos y un local elegante para actuar y jugar.", "Income and a fine venue to perform and gamble."]],
  ["stables", 1, 2500, 15, 20, 1, "travel:speed", ["Establos", "Stables"], ["Monturas frescas: los viajes del grupo son algo más rápidos.", "Fresh mounts: party journeys are a bit faster."]],
  ["library", 1, 2500, 15, 0, 1, "library", ["Biblioteca", "Library"], ["Aprender esquemas y rumores cuesta menos.", "Learning schematics and rumours costs less."]],
  ["infirmary", 1, 2500, 15, 0, 1, "healing", ["Enfermería", "Infirmary"], ["Las lesiones se curan el doble de rápido.", "Injuries heal twice as fast."]],
  ["barracks", 2, 5000, 30, 0, 3, "training", ["Cuarteles", "Barracks"], ["Los reclutas empiezan instruidos.", "Recruits start trained."]],
  ["vault", 1, 2500, 15, 0, 0, "storage", ["Cámara acorazada", "Vault"], ["Un lugar seguro para guardar tesoros.", "A safe place for treasure."]],
  ["market", 1, 2500, 15, 30, 1, "market", ["Puestos de mercado", "Market stalls"], ["Ingresos por alquiler de puestos.", "Income from renting stalls."]],
  ["docks", 2, 10000, 30, 40, 3, "docks", ["Muelles", "Docks"], ["Ingresos portuarios; los barcos se reparan aquí.", "Harbour income; ships are repaired here."]],
  ["chapel", 1, 2500, 15, 10, 1, "chapel", ["Capilla", "Chapel"], ["Algo de ingreso en ofrendas.", "Some income in offerings."]]
];
export const roomsPack = lang => ROOMS.map(([key, points, cost, days, income, staff, perk, name, desc]) => ({ key, points, cost, days, income, staff, perk, name: L(lang, name), description: L(lang, desc) }));

/** Barcos: [clave, [es,en], coste, velocidad (× en agua), tripulación, carga, puntos, umbral, mejoras] */
const SHIPS = [
  ["boat", ["Barca", "Rowboat"], 50, 1.1, 2, 1, 1, 2, 0],
  ["sloop", ["Balandro", "Sloop"], 10000, 1.6, 20, 50, 200, 10, 1],
  ["caravel", ["Carabela", "Caravel"], 8000, 1.3, 25, 50, 250, 10, 2],
  ["schooner", ["Goleta", "Schooner"], 12500, 1.7, 30, 50, 200, 10, 1],
  ["brig", ["Bergantín", "Brig"], 15000, 1.5, 125, 200, 300, 15, 3],
  ["frigate", ["Fragata", "Frigate"], 20000, 1.8, 225, 100, 300, 15, 4],
  ["galleon", ["Galeón", "Galleon"], 45000, 1.2, 400, 500, 900, 25, 8]
];
// v2.17: barcos de remo y vela con su velocidad en hexágonos de un día (vela / remo)
SHIPS.push(...EXTRA_SHIPS);
export const SHIP_TYPES = Object.fromEntries(SHIPS.map(([key, name, cost, speed, crew, cargo, hp, threshold, upgrades, sail = 0, oars = 0]) => [key, { name, cost, speed, crew, cargo, hp, threshold, upgrades, sail, oars }]));
export const shipName = (key, lang) => L(lang, SHIP_TYPES[key]?.name ?? ["Barco", "Ship"]);
/** Mejoras de barco: [clave, puntos, coste, efecto] */
export const SHIP_UPGRADES = {
  cargo: { points: 1, cost: 1500, cargo: 0.5 },
  sails: { points: 1, cost: 2000, speed: 0.15 },
  hull: { points: 1, cost: 2500, hp: 0.25, threshold: 3 },
  guns: { points: 1, cost: 3000, guns: 1 },
  cabins: { points: 1, cost: 1500, passengers: 10 },
  ram: { points: 1, cost: 2000, ram: 1 },
  glass: { points: 1, cost: 3500 },
  ward: { points: 2, cost: 6000, threshold: 5 }
};

/**
 * Hierbas medicinales para el oficio de forrajeo: [nombre es/en, terrenos, CD, cantidad, nivel, valor, uso es/en].
 * Lo recolectado lleva la categoría «planta» y se estropea con los días si está activa la caducidad.
 */
const HERBS = [
  [["Árnica", "Arnica"], "mountains,hills", 12, "1d3", 1, 3, ["Cataplasma para golpes y moratones.", "Poultice for bruises and knocks."], "life,earth"],
  [["Manzanilla", "Chamomile"], "plains,farmland", 9, "1d6", 1, 1, ["Infusión que calma los nervios y el estómago.", "Tea that settles nerves and stomach."], "life,water"],
  [["Milenrama", "Yarrow"], "plains,hills,farmland", 10, "1d4", 1, 2, ["Corta las hemorragias de los cortes.", "Staunches bleeding from cuts."], "life,air"],
  [["Valeriana", "Valerian"], "forest,swamp", 12, "1d3", 1, 3, ["Ayuda a dormir; en exceso, atonta.", "Helps sleep; too much dulls the mind."], "shadow,water"],
  [["Corteza de sauce", "Willow bark"], "lake,swamp,coast", 10, "1d4", 1, 2, ["Baja la fiebre y alivia el dolor.", "Lowers fever and eases pain."], "water,life"],
  [["Tomillo", "Thyme"], "hills,mountains", 9, "1d6", 1, 1, ["Jarabe para la tos y el pecho cargado.", "Syrup for coughs and chest colds."], "air,earth"],
  [["Consuelda", "Comfrey"], "forest,lake", 13, "1d3", 2, 4, ["Ayuda a soldar huesos y esguinces.", "Helps mend bones and sprains."], "earth,earth"],
  [["Belladona", "Belladonna"], "forest,ruins", 15, "1d2", 2, 6, ["Veneno en dosis pequeñas; los alquimistas la pagan bien.", "Poisonous in small doses; alchemists pay well."], "shadow,shadow"],
  [["Mandrágora", "Mandrake"], "swamp,ruins", 16, "1", 3, 12, ["Raíz sedante y muy cotizada para pociones.", "A sedative root prized for potions."], "earth,shadow"],
  [["Hierba de san Juan", "St John's wort"], "forest,plains", 11, "1d4", 1, 2, ["Levanta el ánimo y cura quemaduras leves.", "Lifts the spirits and soothes minor burns."], "fire,life"],
  [["Ortiga", "Nettle"], "farmland,forest,plains", 8, "2d4", 1, 0.5, ["Caldo que da fuerzas a los convalecientes.", "A broth that strengthens the convalescent."], "earth,life"],
  [["Liquen de roca", "Rock lichen"], "mountains,tundra", 14, "1d3", 2, 5, ["Antiséptico para heridas en el frío.", "Antiseptic for wounds in the cold."], "earth,air"]
];
export const herbsPack = lang => HERBS.map(([name, terrains, dc, qty, level, value, use, essences]) => ({ professionKey: "foraging", name: L(lang, name), terrains, dc, qty, level, value, notes: L(lang, use), tag: "plant", rare: "", rareChance: 0, essences: String(essences ?? "").split(",").filter(Boolean) }));
