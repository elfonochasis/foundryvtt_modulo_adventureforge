/**
 * Catálogo ampliado (v2.17): unidades, terrenos, transportes, barcos, edificios, recursos, tiendas y asentamientos.
 * Datos puros, sin Foundry. Los nombres van en español e inglés: [es, en].
 * Las velocidades de los transportes y de los barcos siguen la idea de las tablas de movimiento de La Marca del Este
 * (hexágonos de un día por terreno, viento para los veleros), con valores propios.
 */

export const L = (lang, pair) => (Array.isArray(pair) ? (String(lang ?? "en").startsWith("es") ? pair[0] : pair[1]) : pair);

/* ---------------- Unidades militares ----------------
   [clave, categoría, ataque, defensa, vida, velocidad, bonificaciones, [es, en], icono] */
export const UNITS = [
  ["militia", "infantry", 1, 2, 1, 1, "", ["Milicia", "Militia"], "militia"],
  ["pikemen", "infantry", 2, 4, 1, 0.9, "cavalry:+150", ["Piqueros", "Pikemen"], "pikemen"],
  ["halberdiers", "infantry", 3, 3, 1, 0.9, "cavalry:+80, monster:+20", ["Alabarderos", "Halberdiers"], "halberdiers"],
  ["heavyInfantry", "infantry", 4, 5, 1, 0.8, "infantry:+15", ["Infantería pesada", "Heavy infantry"], "heavyInfantry"],
  ["axemen", "infantry", 4, 2, 1, 1, "infantry:+20", ["Hacheros", "Axemen"], "axemen"],
  ["berserkers", "infantry", 5, 1, 1, 1.1, "infantry:+30", ["Bersérkers", "Berserkers"], "berserkers"],
  ["marines", "infantry", 3, 2, 1, 1, "naval:+50", ["Infantería de marina", "Marines"], "marines"],
  ["templars", "infantry", 4, 4, 1, 0.9, "monster:+40", ["Templarios", "Templars"], "templars"],
  ["guards", "infantry", 3, 4, 1, 1, "siege:+20", ["Guardia", "Guards"], "guards"],
  ["mercenaries", "infantry", 3, 3, 1, 1, "", ["Mercenarios", "Mercenaries"], "mercenaries"],
  ["samurai", "infantry", 5, 3, 1, 1, "infantry:+20", ["Samuráis", "Samurai"], "samurai"],
  ["ninjas", "infantry", 4, 1, 1, 1.3, "ranged:+40, siege:+30", ["Ninjas", "Ninjas"], "ninjas"],
  ["pirates", "infantry", 3, 2, 1, 1.1, "naval:+40", ["Piratas", "Pirates"], "pirates"],
  ["dwarfWarriors", "infantry", 4, 5, 1, 0.8, "monster:+25", ["Guerreros enanos", "Dwarf warriors"], "dwarfWarriors"],
  ["elfWardens", "ranged", 4, 2, 1, 1.2, "monster:+15", ["Guardabosques elfos", "Elf wardens"], "elfWardens"],
  ["orcWarband", "infantry", 4, 2, 1, 1, "infantry:+10", ["Banda orca", "Orc warband"], "orcWarband"],
  ["goblinHorde", "infantry", 1, 1, 1, 1.2, "", ["Hordas goblin", "Goblin horde"], "goblinHorde"],
  ["longbowmen", "ranged", 4, 1, 1, 1, "infantry:+30, cavalry:+10", ["Arqueros de arco largo", "Longbowmen"], "longbowmen"],
  ["slingers", "ranged", 2, 1, 1, 1.1, "infantry:+10", ["Honderos", "Slingers"], "slingers"],
  ["javelineers", "ranged", 3, 2, 1, 1.1, "cavalry:+20", ["Jabalineros", "Javelineers"], "javelineers"],
  ["battleMages", "ranged", 6, 1, 1, 1, "monster:+30, siege:+20", ["Magos de batalla", "Battle mages"], "battleMages"],
  ["clerics", "ranged", 2, 3, 1, 1, "monster:+50", ["Clérigos", "Clerics"], "clerics"],
  ["scouts", "cavalry", 2, 1, 1, 1.8, "ranged:+30", ["Batidores", "Scouts"], "scouts"],
  ["heavyCavalry", "cavalry", 6, 5, 2, 1.1, "infantry:+40", ["Caballería pesada", "Heavy cavalry"], "heavyCavalry"],
  ["horseArchers", "cavalry", 4, 2, 2, 1.6, "infantry:+20", ["Arqueros a caballo", "Horse archers"], "horseArchers"],
  ["camelRiders", "cavalry", 3, 2, 2, 1.4, "cavalry:+40", ["Jinetes de camello", "Camel riders"], "camelRiders"],
  ["wolfRiders", "cavalry", 4, 2, 2, 1.6, "ranged:+30", ["Jinetes de lobo", "Wolf riders"], "wolfRiders"],
  ["chariots", "cavalry", 5, 3, 2, 1.4, "infantry:+30", ["Carros de guerra", "Chariots"], "chariots"],
  ["griffinRiders", "cavalry", 6, 3, 3, 2, "ranged:+40, siege:+30", ["Jinetes de grifo", "Griffin riders"], "griffin"],
  ["pegasusKnights", "cavalry", 5, 3, 3, 2, "ranged:+30", ["Caballeros pegaso", "Pegasus knights"], "pegasusKnights"],
  ["ram", "siege", 4, 3, 4, 0.5, "siege:+100", ["Ariete", "Battering ram"], "ram"],
  ["ballista", "siege", 5, 1, 2, 0.6, "monster:+60, cavalry:+20", ["Balista", "Ballista"], "ballista"],
  ["trebuchet", "siege", 9, 1, 4, 0.4, "siege:+80", ["Trebuchet", "Trebuchet"], "trebuchet"],
  ["siegeTower", "siege", 2, 5, 6, 0.4, "siege:+60", ["Torre de asedio", "Siege tower"], "siegeTower"],
  ["sappers", "siege", 2, 2, 1, 0.8, "siege:+70", ["Zapadores", "Sappers"], "sappers"],
  ["warship", "naval", 6, 5, 6, 1.2, "naval:+30", ["Buque de guerra", "Warship"], "warship"],
  ["longships", "naval", 4, 3, 4, 1.5, "naval:+20, infantry:+10", ["Drakkars", "Longships"], "longships"],
  ["galleys", "naval", 5, 4, 5, 1, "naval:+40", ["Galeras", "Galleys"], "galleys"],
  ["warElephants", "monster", 7, 5, 6, 0.9, "infantry:+40, cavalry:+30", ["Elefantes de guerra", "War elephants"], "elephant"],
  ["warDogs", "monster", 2, 1, 1, 1.5, "infantry:+10", ["Perros de guerra", "War dogs"], "warDogs"],
  ["trolls", "monster", 7, 4, 6, 1, "infantry:+25", ["Trols", "Trolls"], "trolls"],
  ["giants", "monster", 10, 6, 10, 1, "siege:+50, infantry:+30", ["Gigantes", "Giants"], "giants"],
  ["minotaurs", "monster", 7, 3, 5, 1, "infantry:+20", ["Minotauros", "Minotaurs"], "minotaurs"],
  ["centaurs", "cavalry", 5, 3, 3, 1.5, "infantry:+20", ["Centauros", "Centaurs"], "centaurs"],
  ["harpies", "monster", 3, 1, 2, 1.8, "ranged:+20", ["Arpías", "Harpies"], "harpies"],
  ["wyverns", "monster", 8, 4, 7, 1.8, "cavalry:+30", ["Guivernos", "Wyverns"], "wyverns"],
  ["golems", "monster", 6, 8, 8, 0.6, "siege:+40", ["Gólems", "Golems"], "golems"],
  ["treants", "monster", 6, 6, 8, 0.6, "siege:+60", ["Ents", "Treants"], "treants"],
  ["skeletons", "monster", 2, 2, 1, 1, "", ["Esqueletos", "Skeletons"], "skeletons"],
  ["zombies", "monster", 2, 1, 2, 0.7, "", ["Zombis", "Zombies"], "zombies"],
  ["ghosts", "monster", 4, 6, 1, 1.2, "infantry:+30", ["Espectros", "Ghosts"], "ghosts"],
  ["werewolves", "monster", 6, 3, 4, 1.4, "infantry:+25", ["Licántropos", "Werewolves"], "werewolves"],
  ["hydra", "monster", 9, 5, 10, 0.8, "infantry:+30", ["Hidra", "Hydra"], "hydra"],
  ["dragon", "monster", 14, 9, 16, 2, "infantry:+50, cavalry:+40", ["Dragón", "Dragon"], "dragon"],
  // v2.22
  ["hoplites", "infantry", 3, 5, 1, 0.9, "cavalry:+60", ["Hoplitas", "Hoplites"], "hoplites"],
  ["legionaries", "infantry", 4, 4, 1, 1, "infantry:+15", ["Legionarios", "Legionaries"], "legionaries"],
  ["vikings", "infantry", 5, 2, 1, 1.1, "infantry:+20", ["Vikingos", "Vikings"], "vikings"],
  ["assassins", "infantry", 6, 1, 1, 1.3, "ranged:+60", ["Asesinos", "Assassins"], "assassins"],
  ["rangers", "ranged", 4, 2, 1, 1.3, "monster:+20", ["Batidores del bosque", "Rangers"], "rangers"],
  ["musketeers", "ranged", 6, 2, 1, 0.9, "cavalry:+40", ["Mosqueteros", "Musketeers"], "musketeers"],
  ["cannons", "siege", 10, 1, 3, 0.5, "siege:+80, infantry:+20", ["Cañones", "Cannons"], "cannons"],
  ["bearRiders", "cavalry", 6, 5, 3, 1.1, "infantry:+30", ["Jinetes de oso", "Bear riders"], "bearRiders"],
  ["mammothRiders", "monster", 9, 7, 10, 0.8, "infantry:+40, siege:+30", ["Jinetes de mamut", "Mammoth riders"], "mammothRiders"],
  ["lizardmen", "infantry", 4, 3, 2, 1, "", ["Hombres lagarto", "Lizardmen"], "lizardmen"],
  ["gnolls", "infantry", 4, 2, 1, 1.2, "", ["Gnolls", "Gnolls"], "gnolls"],
  ["giantSpiders", "monster", 5, 3, 3, 1.2, "cavalry:+20", ["Arañas gigantes", "Giant spiders"], "giantSpiders"],
  ["necromancers", "ranged", 7, 1, 1, 0.9, "infantry:+20", ["Nigromantes", "Necromancers"], "necromancers"],
  ["vampires", "monster", 8, 5, 5, 1.4, "infantry:+30", ["Vampiros", "Vampires"], "vampires"],
  ["fireElementals", "monster", 9, 3, 6, 1.1, "infantry:+40, siege:+40", ["Elementales de fuego", "Fire elementals"], "fireElementals"],
  ["angels", "monster", 10, 8, 8, 1.8, "monster:+40", ["Ángeles", "Angels"], "angels"],
  ["demons", "monster", 11, 6, 9, 1.5, "infantry:+40", ["Demonios", "Demons"], "demons"],
  ["kraken", "naval", 12, 8, 14, 0.9, "naval:+80", ["Kraken", "Kraken"], "kraken"],
  ["seaSerpent", "naval", 9, 5, 10, 1.3, "naval:+50", ["Serpiente marina", "Sea serpent"], "seaSerpent"],
  ["druids", "ranged", 5, 3, 1, 1, "monster:+25", ["Druidas", "Druids"], "druids"]
];

/* ---------------- Terrenos nuevos ----------------
   [clave, color, dibujo, velocidad, coste de marcha, defensa, huecos, combate, % perderse, mod. huida] */
export const TERRAINS = [
  ["sea", "#2f6fa8", "lake", 0.25, 6, 0, 0, "naval:+50, cavalry:-70", 30, 0],
  ["reef", "#5aa6b8", "coast", 0.25, 6, 10, 0, "naval:-30", 20, 0],
  ["beach", "#e3cf8e", "desert", 1, 1, 0, 1, "", 10, 5],
  ["glacier", "#eef4f8", "tundra", 0.4, 3, 10, 0, "cavalry:-50, infantry:-20", 50, 20],
  ["steppe", "#c9c57a", "plains", 1, 1, 0, 2, "cavalry:+25", 20, 0],
  ["taiga", "#3e6a52", "forest", 0.6, 1.8, 15, 1, "cavalry:-30, ranged:-15", 35, 15],
  ["savanna", "#c6b45a", "plains", 1, 1, 0, 2, "cavalry:+15", 20, 0],
  ["oasis", "#5aa86a", "farmland", 1, 1, 5, 2, "", 0, 0],
  ["plateau", "#b39a6a", "hills", 0.8, 1.4, 20, 2, "ranged:+10", 20, 5],
  ["badlands", "#a8744a", "hills", 0.7, 1.8, 25, 1, "cavalry:-20, ranged:+10", 40, 10]
];
/** Probabilidad de perderse (%) y modificador de huida para los terrenos de siempre (idea de la tabla de la Marca). */
export const TERRAIN_LOST = { plains: [15, 0], farmland: [5, 0], forest: [30, 15], jungle: [50, 25], hills: [20, 5], mountains: [25, 10], tundra: [35, 10],
  swamp: [50, 20], desert: [50, 5], volcano: [30, 10], coast: [10, 0], lake: [20, 0], city: [0, 0], ruins: [15, 10] };

/* ---------------- Transportes por tierra ----------------
   Hexágonos de un día (Hp) por terreno: [caminos, llanura, colinas, montaña, bosque, desierto, pantano, selva].
   El de un humano a pie es la referencia del ritmo normal. */
export const TRANSPORT_GROUPS = ["road", "plains", "hills", "mountains", "forest", "desert", "swamp", "jungle"];
export const TRANSPORTS = [
  ["foot", ["A pie", "On foot"], [1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], "fa-person-walking"],
  ["footElf", ["A pie (elfo)", "On foot (elf)"], [2, 1, 1, 1, 1, 1, 1, 0.5], "fa-person-walking"],
  ["footShort", ["A pie (enano o mediano)", "On foot (dwarf or halfling)"], [1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], "fa-person-walking"],
  ["donkey", ["Burro", "Donkey"], [2, 1, 1, 1, 1, 1, 1, 0.5], "fa-horse"],
  ["mule", ["Mula", "Mule"], [2, 1.5, 1, 1, 1, 1, 0.5, 0.5], "fa-horse"],
  ["ridingHorse", ["Caballo de monta", "Riding horse"], [4, 3, 2, 1, 2, 2, 1, 1], "fa-horse-head"],
  ["warhorse", ["Caballo de guerra", "Warhorse"], [2, 1, 1, 1, 1, 1, 1, 0.5], "fa-horse-head"],
  ["draftHorse", ["Caballo de tiro", "Draft horse"], [1, 1, 1, 0.5, 1, 1, 0.5, 0.5], "fa-horse"],
  ["camel", ["Camello", "Camel"], [2, 1.5, 1, 0.5, 0.5, 2, 0.5, 0.5], "fa-horse"],
  ["elephant", ["Elefante", "Elephant"], [1.5, 1, 1, 0.5, 1, 1, 0.5, 1], "fa-horse"],
  ["cart", ["Carro", "Cart"], [1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], "fa-cart-flatbed"],
  ["wagon", ["Carreta", "Wagon"], [1, 0.75, 0.5, 0.25, 0.5, 0.5, 0.25, 0.25], "fa-truck-ramp-box"],
  ["coach", ["Diligencia", "Coach"], [1, 1, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], "fa-van-shuttle"],
  ["dogSled", ["Trineo de perros", "Dog sled"], [2, 2, 1, 0.5, 1, 0.5, 0.5, 0.25], "fa-sleigh"],
  ["litter", ["Palanquín", "Litter"], [0.75, 0.75, 0.5, 0.25, 0.5, 0.5, 0.25, 0.25], "fa-couch"],
  // v2.23
  ["pony", ["Poni", "Pony"], [1.5, 1.2, 1, 0.8, 0.8, 0.8, 0.6, 0.5], "fa-horse"],
  ["oxcart", ["Carro de bueyes", "Ox cart"], [0.8, 0.6, 0.4, 0.2, 0.3, 0.4, 0.2, 0.2], "fa-cow"],
  ["griffin", ["Grifo", "Griffin"], [3, 3, 3, 3, 3, 3, 3, 3], "fa-feather"],
  ["giantEagle", ["Águila gigante", "Giant eagle"], [3.5, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5], "fa-dove"],
  ["skis", ["Esquís", "Skis"], [1, 1, 0.8, 0.6, 0.6, 0.3, 0.3, 0.3], "fa-person-skiing"],
  ["caravan", ["Caravana mercante", "Merchant caravan"], [0.9, 0.7, 0.5, 0.3, 0.4, 0.6, 0.3, 0.3], "fa-truck-ramp-box"]
];
/** Grupo de velocidad de cada estilo de terreno. */
export const TERRAIN_GROUP = { plains: "plains", farmland: "road", city: "road", ruins: "plains", hills: "hills", mountains: "mountains", volcano: "mountains",
  forest: "forest", tundra: "desert", desert: "desert", swamp: "swamp", jungle: "jungle", coast: "plains", lake: "swamp" };

/* ---------------- Barcos nuevos ----------------
   [clave, [es, en], coste, velocidad (×), tripulación, carga, vida, umbral, mejoras, Hp/día a vela, Hp/día a remo] */
export const SHIPS = [
  ["raft", ["Balsa", "Raft"], 20, 0.4, 2, 1, 20, 0, 0, 0, 1],
  ["canoe", ["Canoa", "Canoe"], 50, 0.6, 2, 1, 15, 0, 0, 0, 2],
  ["lifeboat", ["Bote salvavidas", "Lifeboat"], 60, 0.4, 4, 1, 25, 1, 0, 0, 1],
  ["riverBoat", ["Bote de río", "River boat"], 400, 0.7, 4, 10, 60, 3, 0, 0, 2],
  ["sailBoat", ["Bote de vela", "Sailing boat"], 600, 1.25, 4, 5, 60, 3, 1, 5, 1],
  ["keelboat", ["Barcaza", "Keelboat"], 3000, 0.8, 8, 30, 120, 6, 1, 3, 2],
  ["cog", ["Coca", "Cog"], 6000, 1.1, 20, 100, 220, 10, 2, 4, 0],
  ["smallSailer", ["Velero pequeño", "Small sailing ship"], 7000, 1.5, 15, 40, 180, 8, 2, 6, 0],
  ["merchantShip", ["Velero mercante", "Merchant sailing ship"], 14000, 1.25, 30, 300, 350, 12, 3, 5, 0],
  ["largeSailer", ["Velero grande", "Large sailing ship"], 22000, 1.25, 60, 250, 450, 15, 4, 5, 0],
  ["longship", ["Drakkar", "Longship"], 10000, 1.5, 60, 50, 200, 10, 2, 6, 3],
  ["smallGalley", ["Galera pequeña", "Small galley"], 15000, 1.5, 80, 60, 250, 12, 3, 6, 3],
  ["warGalley", ["Galera de guerra", "War galley"], 30000, 1.25, 200, 80, 500, 18, 5, 5, 2],
  ["largeGalley", ["Galera grande", "Large galley"], 30000, 1.25, 180, 150, 500, 15, 4, 5, 3],
  ["carrack", ["Carraca", "Carrack"], 35000, 1.2, 120, 400, 700, 20, 6, 5, 0],
  ["dromon", ["Dromón", "Dromon"], 25000, 1.3, 150, 70, 400, 16, 4, 5, 3],
  ["junk", ["Junco", "Junk"], 18000, 1.3, 40, 250, 400, 14, 4, 5, 0],
  // v2.23
  ["fishingBoat", ["Barca de pesca", "Fishing boat"], 300, 0.7, 3, 3, 40, 2, 1, 2, 1],
  ["barge", ["Gabarra", "Barge"], 500, 0.4, 4, 40, 80, 4, 1, 0, 1],
  ["xebec", ["Jabeque", "Xebec"], 9000, 1.5, 40, 60, 220, 10, 3, 6, 3],
  ["hulk", ["Urca", "Hulk"], 14000, 0.8, 30, 700, 600, 14, 3, 3, 0],
  ["trireme", ["Trirreme", "Trireme"], 15000, 1.3, 170, 20, 300, 10, 3, 3, 4],
  ["pirateSloop", ["Balandra pirata", "Pirate sloop"], 6000, 1.6, 30, 40, 160, 8, 3, 6, 0],
  ["iceRunner", ["Velero de hielo", "Ice runner"], 2500, 1.5, 6, 10, 60, 4, 2, 6, 0]
];
/** Viento (2d6) para veleros: [% perder el rumbo, % de inundarse, Hp/día de un barco de 5 Hp] según la tabla de la Marca. */
export const WIND = [
  null, null,
  ["normal", 5, 0, 5], ["normal", 5, 0, 5], ["normal", 5, 0, 5], ["calm", 5, 0, 2], ["light", 10, 0, 2], ["breeze", 10, 0, 3],
  ["gentle", 15, 0, 3], ["moderate", 20, 0, 7], ["fresh", 35, 0, 8], ["gale", 40, 10, 10], ["hurricane", 50, 15, 15]
];

/* ---------------- Edificios ----------------
   [clave, [es, en], icono, categoría, coste, días, ingresos, mantenimiento, efectos, adyacencia, terrenos, ventaja para el grupo [es, en]] */
export const BUILDINGS = [
  ["hut", ["Choza", "Hut"], "hut", "infrastructure", 20, 3, 0, 0, { effGrowth: 0.1 }, "", "", ["Refugio para pasar la noche.", "Shelter for the night."]],
  ["house", ["Casa", "House"], "house", "infrastructure", 80, 10, 1, 0, { effGrowth: 0.2 }, "", "", ""],
  ["farm", ["Granja", "Farm"], "farm", "food", 120, 14, 4, 1, { effGrowth: 0.3 }, "food:+10, water:+15", "plains,farmland,steppe,savanna", ["Comida y alojamiento en las granjas.", "Food and lodging at the farms."]],
  ["largeFarm", ["Gran hacienda", "Estate farm"], "largeFarm", "food", 300, 28, 9, 2, { effGrowth: 0.5 }, "food:+10", "plains,farmland", ""],
  ["pasture", ["Pastos y rebaños", "Pasture"], "pasture", "food", 100, 10, 3, 1, { effGrowth: 0.2 }, "food:+5", "plains,steppe,hills,savanna", ""],
  ["orchard", ["Huerto y frutales", "Orchard"], "orchard", "food", 150, 30, 4, 1, { effGrowth: 0.2 }, "food:+10, water:+10", "plains,farmland,hills", ""],
  ["vineyard", ["Viñedo", "Vineyard"], "vineyard", "food", 220, 60, 6, 1, { effStability: 1 }, "food:+5", "hills,plains", ["Vino de la casa gratis.", "Free house wine."]],
  ["apiary", ["Colmenar", "Apiary"], "apiary", "food", 60, 14, 2, 0, {}, "food:+5", "", ""],
  ["fishery", ["Pesquería", "Fishery"], "fishery", "food", 150, 14, 5, 1, { effGrowth: 0.2 }, "water:+25", "coast,lake,beach", ""],
  ["mill", ["Molino", "Mill"], "mill", "food", 140, 14, 3, 1, {}, "food:+20, water:+10", "", ""],
  ["watermill", ["Molino de agua", "Watermill"], "watermill", "food", 180, 20, 4, 1, {}, "water:+20, food:+10", "", ""],
  ["granary", ["Granero", "Granary"], "granary", "food", 160, 14, 0, 1, { effStability: 1 }, "food:+15", "", ""],
  ["lumberCamp", ["Campamento maderero", "Lumber camp"], "lumberCamp", "economy", 90, 7, 4, 1, {}, "", "forest,taiga,jungle", ""],
  ["sawmill", ["Aserradero", "Sawmill"], "sawmill", "economy", 200, 14, 6, 1, {}, "water:+10", "forest,taiga", ""],
  ["quarry", ["Cantera", "Quarry"], "quarry", "economy", 180, 14, 5, 1, {}, "", "hills,mountains,plateau,badlands", ""],
  ["mine", ["Mina", "Mine"], "mine", "economy", 300, 30, 9, 2, {}, "", "hills,mountains", ""],
  ["goldMine", ["Mina de oro", "Gold mine"], "goldMine", "economy", 700, 60, 22, 4, { effInfluence: 2 }, "", "mountains,hills", ""],
  ["saltworks", ["Salinas", "Saltworks"], "saltworks", "economy", 160, 20, 5, 1, {}, "water:+15", "coast,beach,desert", ""],
  ["smelter", ["Fundición", "Smelter"], "smelter", "economy", 350, 30, 8, 2, {}, "economy:+10", "", ""],
  ["blacksmith", ["Herrería", "Smithy"], "blacksmith", "economy", 160, 14, 4, 1, { effDefense: 1 }, "economy:+5", "", ["Reparación de armas a mitad de precio.", "Half-price weapon repairs."]],
  ["tannery", ["Curtiduría", "Tannery"], "tannery", "economy", 120, 14, 3, 1, { effStability: -1 }, "water:+10", "", ""],
  ["weaver", ["Telares", "Weavers"], "weaver", "economy", 140, 14, 4, 1, {}, "economy:+5", "", ""],
  ["jeweler", ["Joyería", "Jeweller"], "jeweler", "economy", 400, 21, 10, 2, { effInfluence: 2 }, "economy:+10", "", ""],
  ["brewery", ["Cervecería", "Brewery"], "brewery", "economy", 180, 14, 5, 1, { effStability: 1 }, "food:+10", "", ""],
  ["market", ["Mercado", "Market"], "market", "economy", 200, 14, 8, 1, { effStability: 1 }, "economy:+10, road:+5, plaza:+15", "", ["10 % de descuento en la ciudad.", "10% discount in town."]],
  ["bazaar", ["Gran bazar", "Grand bazaar"], "bazaar", "economy", 600, 30, 18, 3, { effInfluence: 5 }, "economy:+10, plaza:+15", "", ""],
  ["tradingPost", ["Puesto comercial", "Trading post"], "tradingPost", "economy", 150, 10, 5, 1, {}, "road:+10", "", ""],
  ["caravanserai", ["Caravasar", "Caravanserai"], "caravanserai", "economy", 300, 21, 7, 2, { effGrowth: 0.2 }, "road:+15", "desert,steppe,oasis,savanna", ["Alojamiento seguro en los caminos.", "Safe lodging on the roads."]],
  ["bank", ["Casa de cambio", "Counting house"], "bank", "economy", 800, 30, 20, 3, { effInfluence: 3 }, "economy:+10", "", ""],
  ["harbour", ["Puerto", "Harbour"], "harbour", "economy", 500, 30, 12, 2, { effGrowth: 0.3 }, "water:+25, economy:+5", "coast,city,beach", ["Pasajes en barco a mitad de precio.", "Half-price ship passage."]],
  ["shipyard", ["Astillero", "Shipyard"], "shipyard", "military", 900, 45, 6, 3, { effDefense: 2 }, "water:+20", "coast,city", ["Barcos un 10 % más baratos.", "Ships 10% cheaper."]],
  ["lighthouse", ["Faro", "Lighthouse"], "lighthouse", "infrastructure", 250, 21, 0, 1, { effInfluence: 2 }, "water:+10", "coast,beach,reef", ""],
  ["bridge", ["Puente", "Bridge"], "bridge", "infrastructure", 300, 30, 2, 1, { effGrowth: 0.1 }, "road:+10, water:+10", "", ""],
  ["aqueduct", ["Acueducto", "Aqueduct"], "aqueduct", "infrastructure", 900, 60, 0, 2, { effGrowth: 0.6, effStability: 1 }, "water:+20", "", ""],
  ["fountain", ["Fuente", "Fountain"], "fountain", "culture", 120, 10, 0, 0, { effStability: 1 }, "plaza:+20", "", ""],
  ["bathhouse", ["Termas", "Bathhouse"], "bathhouse", "culture", 400, 30, 3, 2, { effStability: 2 }, "water:+15, plaza:+10", "", ["Descanso: recuperas el doble.", "Rest: you recover twice as much."]],
  ["tavern", ["Taberna", "Tavern"], "tavern", "culture", 150, 10, 4, 1, { effStability: 1, effInfluence: 1 }, "plaza:+10", "", ["Rumores gratis cada semana.", "Free rumours every week."]],
  ["theatre", ["Teatro", "Theatre"], "theatre", "culture", 500, 30, 3, 2, { effStability: 2, effInfluence: 6 }, "culture:+10, plaza:+10", "", ""],
  ["arena", ["Arena", "Arena"], "arena", "culture", 900, 60, 8, 3, { effStability: 3, effInfluence: 5 }, "culture:+10", "", ["Torneos con premios.", "Tournaments with prizes."]],
  ["shrine", ["Santuario", "Shrine"], "shrine", "religion", 80, 7, 0, 0, { effStability: 1 }, "religion:+5", "", ""],
  ["temple", ["Templo", "Temple"], "temple", "religion", 450, 30, 0, 2, { effStability: 3, effInfluence: 6 }, "plaza:+10", "", ["Curación a mitad de precio.", "Half-price healing."]],
  ["monastery", ["Monasterio", "Monastery"], "monastery", "religion", 600, 45, 2, 2, { effStability: 2, effInfluence: 4 }, "religion:+10", "", ["Copias de libros y consejo sabio.", "Book copies and wise counsel."]],
  ["graveyard", ["Cementerio", "Graveyard"], "graveyard", "religion", 60, 7, 0, 0, {}, "religion:+5", "", ""],
  ["hospital", ["Hospital", "Hospital"], "hospital", "religion", 500, 30, 0, 3, { effGrowth: 0.4, effStability: 1 }, "religion:+10", "", ["Curar heridas graves es gratis.", "Free treatment of serious wounds."]],
  ["library", ["Biblioteca", "Library"], "library", "science", 400, 30, 0, 2, { effInfluence: 4, effGrowth: 0.2 }, "religion:+10, science:+10", "", ["Ventaja al investigar sobre la región.", "Advantage on research about the region."]],
  ["academy", ["Academia", "Academy"], "academy", "science", 800, 45, 0, 3, { effInfluence: 6, effGrowth: 0.3 }, "science:+15", "", ["Entrenamiento a mitad de precio.", "Half-price training."]],
  ["mageTower", ["Torre de hechicería", "Wizard tower"], "mageTower", "science", 1500, 60, 0, 4, { effDefense: 5, effInfluence: 8 }, "science:+20", "", ["Identificar objetos mágicos gratis.", "Free identification of magic items."]],
  ["observatory", ["Observatorio", "Observatory"], "observatory", "science", 700, 45, 0, 2, { effInfluence: 3 }, "science:+15", "mountains,hills,plateau", ""],
  ["alchemist", ["Laboratorio alquímico", "Alchemy lab"], "alchemist", "science", 400, 21, 6, 2, {}, "science:+10", "", ["Pociones un 10 % más baratas.", "Potions 10% cheaper."]],
  ["guild", ["Casa gremial", "Guildhall"], "guild", "economy", 500, 30, 10, 2, { effInfluence: 4 }, "economy:+10", "", ""],
  ["embassy", ["Embajada", "Embassy"], "embassy", "culture", 600, 30, 0, 2, { effInfluence: 8 }, "plaza:+10", "", ""],
  ["courthouse", ["Audiencia", "Courthouse"], "courthouse", "culture", 500, 30, 0, 2, { effStability: 3 }, "plaza:+10", "", ""],
  ["prison", ["Prisión", "Prison"], "prison", "defense", 400, 30, 0, 2, { effStability: 2, effDefense: 2 }, "", "", ""],
  ["palisade", ["Empalizada", "Palisade"], "palisade", "defense", 80, 7, 0, 0, { effDefense: 4 }, "", "", ""],
  ["walls", ["Murallas", "Walls"], "walls", "defense", 700, 60, 0, 2, { effDefense: 15, effStability: 1 }, "", "", ""],
  ["gate", ["Puerta fortificada", "Gatehouse"], "gate", "defense", 300, 30, 1, 1, { effDefense: 6 }, "road:+10", "", ""],
  ["watchtower", ["Torre de vigía", "Watchtower"], "watchtower", "defense", 120, 14, 0, 1, { effDefense: 6, effInfluence: 2 }, "", "", ""],
  ["tower", ["Torre", "Tower"], "tower", "defense", 250, 21, 0, 1, { effDefense: 8 }, "", "", ""],
  ["keep", ["Fortaleza", "Keep"], "keep", "defense", 1200, 60, 0, 4, { effDefense: 20, effStability: 2, effInfluence: 4 }, "", "", ""],
  ["fortress", ["Ciudadela", "Citadel"], "fortress", "defense", 3000, 120, 0, 8, { effDefense: 35, effStability: 3, effInfluence: 8 }, "", "", ""],
  ["barracks", ["Cuartel", "Barracks"], "barracks", "military", 350, 21, 0, 2, { effDefense: 5 }, "", "", ["Escoltas a sueldo.", "Hired escorts."]],
  ["stable", ["Establos", "Stables"], "stable", "military", 200, 14, 2, 1, {}, "food:+5", "", ["Monturas un 10 % más baratas.", "Mounts 10% cheaper."]],
  ["archeryRange", ["Campo de tiro", "Archery range"], "archeryRange", "military", 150, 10, 0, 1, { effDefense: 2 }, "", "", ""],
  ["camp", ["Campamento", "Camp"], "camp", "military", 40, 2, 0, 0, {}, "", "", ""],
  ["portal", ["Portal arcano", "Arcane portal"], "portal", "science", 5000, 120, 0, 10, { effInfluence: 15 }, "science:+20", "", ["Viaje instantáneo a otro portal.", "Instant travel to another portal."]],
  ["obelisk", ["Obelisco", "Obelisk"], "obelisk", "culture", 300, 30, 0, 0, { effInfluence: 4 }, "plaza:+15", "", ""],
  ["pavilion", ["Pabellón de caza", "Hunting lodge"], "pavilion", "culture", 200, 14, 1, 1, { effInfluence: 2 }, "", "forest,taiga,hills", ""],
  // v2.22
  ["warehouse", ["Almacén", "Warehouse"], "warehouse", "economy", 180, 14, 2, 1, {}, "trade:+10", "", ["Guardar mercancía sin coste.", "Store goods for free."]],
  ["bakery", ["Panadería", "Bakery"], "bakery", "food", 90, 7, 2, 0, { effGrowth: 0.1 }, "food:+15", "", ""],
  ["butchery", ["Carnicería", "Butchery"], "butchery", "food", 90, 7, 2, 0, {}, "food:+10", "", ""],
  ["greenhouse", ["Invernadero", "Greenhouse"], "greenhouse", "food", 400, 30, 4, 1, { effGrowth: 0.2 }, "", "tundra,taiga,mountains", ["Hierbas frescas todo el año.", "Fresh herbs all year round."]],
  ["herbGarden", ["Huerto de hierbas", "Herb garden"], "herbGarden", "food", 70, 10, 2, 0, {}, "science:+10", "", ["Hierbas medicinales más baratas.", "Cheaper medicinal herbs."]],
  ["well", ["Pozo", "Well"], "well", "infrastructure", 40, 5, 0, 0, { effGrowth: 0.1 }, "", "", ""],
  ["manor", ["Casa solariega", "Manor"], "manor", "infrastructure", 600, 45, 3, 2, { effStability: 1, effInfluence: 2 }, "", "", ["Alojamiento noble para el grupo.", "Noble lodging for the party."]],
  ["school", ["Escuela", "School"], "school", "science", 350, 30, 0, 2, { effGrowth: 0.2 }, "science:+15", "", ""],
  ["mint", ["Ceca", "Mint"], "mint", "economy", 900, 60, 12, 3, { effInfluence: 2 }, "economy:+15", "", ""],
  ["mausoleum", ["Mausoleo", "Mausoleum"], "mausoleum", "culture", 500, 40, 0, 1, { effStability: 2, effInfluence: 3 }, "culture:+10", "", ""],
  ["thievesGuild", ["Gremio de ladrones", "Thieves' guild"], "thievesGuild", "trade", 300, 21, 6, 1, { effStability: -1 }, "", "", ["Información y contactos en los bajos fondos.", "Underworld information and contacts."]],
  ["mercenaryGuild", ["Gremio de mercenarios", "Mercenary guild"], "mercenaryGuild", "military", 450, 30, 2, 2, { effDefense: 4 }, "military:+10", "", ["Mercenarios a sueldo para el grupo.", "Hired swords for the party."]],
  ["kennels", ["Perreras", "Kennels"], "kennels", "military", 120, 10, 1, 1, {}, "", "", ["Perros de guerra y rastreadores.", "War dogs and trackers."]],
  ["falconry", ["Halconera", "Falconry"], "falconry", "culture", 220, 20, 1, 1, { effInfluence: 1 }, "culture:+10", "", ""],
  ["clocktower", ["Torre del reloj", "Clock tower"], "clocktower", "science", 700, 50, 0, 2, { effStability: 1, effInfluence: 3 }, "plaza:+10", "", ""],
  ["foundry", ["Fundición", "Foundry"], "foundry", "economy", 650, 40, 8, 3, {}, "economy:+15", "hills,mountains", ""],
  ["throneHall", ["Salón del trono", "Throne hall"], "throneHall", "culture", 2500, 90, 0, 6, { effStability: 4, effInfluence: 10 }, "defense:+15", "", ""],
  ["beacon", ["Almenara", "Beacon"], "beacon", "defense", 80, 7, 0, 0, { effDefense: 3 }, "defense:+10", "hills,mountains,coast", ["Aviso temprano de ataques.", "Early warning of attacks."]]
];

/* ---------------- Recursos ----------------
   Paquetes nuevos: [clave, ámbito, icono, [es, en], extra] */
export const RESOURCE_PACKS = {
  trade: [
    ["salt", "world", "salt", ["Sal", "Salt"], { initial: 10, color: "#d8d8d8" }],
    ["spices", "world", "spices", ["Especias", "Spices"], { initial: 0, color: "#b5462c" }],
    ["wine", "world", "wine", ["Vino", "Wine"], { initial: 5, color: "#7a1f3a" }],
    ["cloth", "world", "cloth", ["Paño", "Cloth"], { initial: 5, color: "#6a5aa0" }],
    ["wool", "world", "wool", ["Lana", "Wool"], { initial: 5, color: "#d8d0b8" }],
    ["horses", "world", "horses", ["Caballos", "Horses"], { initial: 2, color: "#8a5a2c" }],
    ["furs", "world", "furs", ["Pieles", "Furs"], { initial: 0, color: "#6a4a2a" }],
    ["fish", "world", "fish", ["Pescado", "Fish"], { initial: 5, regenAmount: "-1", regenEvery: 7, color: "#3a7ab5" }],
    ["honey", "world", "honey", ["Miel", "Honey"], { initial: 0, color: "#d8a020" }],
    ["timber", "world", "timber", ["Madera noble", "Fine timber"], { initial: 0, color: "#8b5a2b" }],
    ["olive", "world", "olive", ["Aceite", "Olive oil"], { initial: 0, color: "#a8a040" }],
    ["beer", "world", "beer", ["Cerveza", "Beer"], { initial: 0, color: "#d0a040" }]
  ],
  luxury: [
    ["silk", "world", "silk", ["Seda", "Silk"], { initial: 0, color: "#c85a8a" }],
    ["ivory", "world", "ivory", ["Marfil", "Ivory"], { initial: 0, color: "#e8dcc0" }],
    ["pearls", "world", "pearls", ["Perlas", "Pearls"], { initial: 0, color: "#c8d8e0" }],
    ["incense", "world", "incense", ["Incienso", "Incense"], { initial: 0, color: "#8a6a9a" }],
    ["dyes", "world", "dyes", ["Tintes", "Dyes"], { initial: 0, color: "#3a5ac8" }],
    ["gems", "world", "gems", ["Gemas", "Gems"], { initial: 0, color: "#1a8a8a" }],
    ["amber", "world", "amber", ["Ámbar", "Amber"], { initial: 0, color: "#e09a2a" }],
    ["porcelain", "world", "porcelain", ["Porcelana", "Porcelain"], { initial: 0, color: "#e8eef4" }]
  ],
  strategic: [
    ["iron", "world", "iron", ["Hierro", "Iron"], { initial: 10, color: "#4a5868" }],
    ["coal", "world", "coal", ["Carbón", "Coal"], { initial: 5, color: "#3a3a3a" }],
    ["mithril", "world", "mithril", ["Mithril", "Mithril"], { initial: 0, color: "#a0c0e0" }],
    ["arrows", "world", "arrows", ["Flechas", "Arrows"], { initial: 50, color: "#8a6a3a" }],
    ["weapons", "world", "weapons", ["Armas", "Weapons"], { initial: 10, color: "#6a6a7a" }],
    ["tools", "world", "tools", ["Herramientas", "Tools"], { initial: 10, color: "#7a5a3a" }],
    ["recruits", "faction", "recruits", ["Reclutas", "Recruits"], { initial: 50, color: "#5a6a8a" }],
    ["saltpeter", "world", "saltpeter", ["Salitre", "Saltpeter"], { initial: 0, color: "#cfcfbf" }],
    ["warhorses", "world", "warhorses", ["Caballos de guerra", "Warhorses"], { initial: 0, color: "#7a5230" }]
  ],
  culture: [
    ["faith", "faction", "faith", ["Fe", "Faith"], { initial: 0, color: "#d8b040" }],
    ["knowledge", "faction", "knowledge", ["Saber", "Knowledge"], { initial: 0, color: "#3a6ab0" }],
    ["prestige", "faction", "prestige", ["Prestigio", "Prestige"], { initial: 0, color: "#a0662a" }],
    ["arcana", "faction", "arcana", ["Esencia arcana", "Arcane essence"], { initial: 0, color: "#6a3aa0" }],
    ["medicine", "party", "medicine", ["Medicinas", "Medicine"], { initial: 5, color: "#3a9a5a" }],
    ["glory", "world", "glory", ["Gloria", "Glory"], { initial: 0, color: "#d4a017" }],
    ["secrets", "world", "secrets", ["Secretos", "Secrets"], { initial: 0, color: "#5a4a6a" }]
  ]
};

/* ---------------- Tiendas ----------------
   [clave, icono, etiquetas, multiplicador, % de compra, servicios [[es, en], precio]] */
export const SHOPS = [
  ["generalStore", "generalStore", "general, equipo", 1, 0.5, []],
  ["armorer", "armorer", "armaduras, escudos", 1.1, 0.4, [[["Ajustar armadura", "Fit armour"], 5]]],
  ["bowyer", "bowyer", "arcos, flechas", 1, 0.4, [[["Encordar un arco", "String a bow"], 1]]],
  ["jeweler", "jeweler", "joyas, gemas", 1.2, 0.6, [[["Tasar una gema", "Appraise a gem"], 5]]],
  ["magicShop", "magicShop", "magia, pergaminos", 1.5, 0.5, [[["Identificar un objeto", "Identify an item"], 25]]],
  ["stable", "stable", "monturas, arreos", 1, 0.5, [[["Establo (por noche)", "Stabling (per night)"], 0.5], [["Herrar un caballo", "Shoe a horse"], 1]]],
  ["shipwright", "shipwright", "barcos, velas", 1, 0.5, [[["Reparar un casco", "Repair a hull"], 50], [["Pasaje en barco (por día)", "Ship passage (per day)"], 1]]],
  ["tailor", "tailor", "ropa, telas", 1, 0.4, [[["Remendar ropa", "Mend clothes"], 0.2]]],
  ["scribe", "scribe", "libros, papel, mapas", 1, 0.4, [[["Escribir una carta", "Write a letter"], 0.5], [["Copiar un pergamino", "Copy a scroll"], 10]]],
  ["herbalist", "herbalist", "hierbas, remedios", 1, 0.5, [[["Remedio casero", "Home remedy"], 1]]],
  ["mapmaker", "mapmaker", "mapas, brújulas", 1.1, 0.5, [[["Mapa de la región", "Regional map"], 15]]],
  ["moneychanger", "moneychanger", "cambio, préstamos", 1, 0.9, [[["Cambiar moneda (2 %)", "Change coin (2%)"], 0.1]]],
  ["butcher", "butcher", "carne, raciones", 0.9, 0.5, [[["Raciones para una semana", "A week's rations"], 3]]],
  ["baker", "baker", "pan, comida", 0.9, 0.5, []],
  ["leatherworker", "leatherworker", "cuero, mochilas", 1, 0.4, []],
  ["carpenter", "carpenter", "madera, carros", 1, 0.4, [[["Reparar un carro", "Repair a cart"], 5]]],
  ["alchemist", "alchemist", "alquimia, venenos", 1.2, 0.5, [[["Analizar una sustancia", "Analyse a substance"], 10]]],
  ["fletcher", "fletcher", "flechas, virotes", 1, 0.4, []],
  ["bookshop", "bookshop", "libros, tinta", 1.1, 0.5, []],
  ["caravan", "caravan", "exótico, especias", 1.3, 0.6, [[["Viajar con la caravana (por día)", "Travel with the caravan (per day)"], 0.5]]],
  ["fence", "fence", "robado, contrabando", 0.8, 0.3, [[["Colocar mercancía robada", "Fence stolen goods"], 0]]],
  ["inn", "inn", "posada", 1, 0.5, [[["Habitación privada", "Private room"], 2], [["Cena caliente", "Hot supper"], 0.5], [["Baño", "Bath"], 0.2]]],
  // v2.22
  ["physician", "apothecary", "medicinas, ungüentos", 1.1, 0.5, [[["Curar heridas leves", "Treat light wounds"], 5], [["Antídoto", "Antidote"], 10]]],
  ["smugglers", "blackMarket", "contrabando, venenos, raro", 1.6, 0.3, [[["Documentos falsos", "Forged papers"], 25]]],
  ["templeShop", "temple", "reliquias, agua bendita", 1.2, 0.4, [[["Bendición", "Blessing"], 5], [["Retirar una maldición", "Remove a curse"], 100]]],
  ["barber", "npc", "barbería, cirugía", 1, 0.4, [[["Afeitado", "Shave"], 0.1], [["Sacar una muela", "Pull a tooth"], 1], [["Coser una herida", "Stitch a wound"], 2]]],
  ["gamblingDen", "tavern", "juego, apuestas", 1, 0.3, [[["Mesa de dados (entrada)", "Dice table (entry)"], 1]]],
  ["menagerie", "stable", "animales, mascotas", 1.3, 0.5, [[["Domar una montura", "Break a mount"], 20]]],
  ["siegeWorks", "carpenter", "máquinas de asedio, cuerdas", 1.2, 0.4, [[["Reparar una máquina", "Repair an engine"], 40]]],
  ["guildhall", "bank", "contratos, encargos", 1, 0.5, [[["Registrar un contrato", "Register a contract"], 2], [["Contratar un mensajero", "Hire a courier"], 1]]]
];

/* ---------------- Asentamientos (características de territorio) ----------------
   [clave, [es, en], icono FA, color, defensa, huecos, estabilidad, crecimiento] */
export const SETTLEMENTS = [
  ["capital", ["Capital", "Capital"], "fa-crown", "#d4a017", 20, 4, 3, 0.5],
  ["city", ["Ciudad", "City"], "fa-city", "#c8a080", 12, 3, 1, 0.4],
  ["town", ["Villa", "Town"], "fa-house-chimney", "#b5762c", 5, 2, 0, 0.3],
  ["village", ["Aldea", "Village"], "fa-house", "#9a7a4a", 0, 1, 0, 0.2],
  ["port", ["Puerto", "Port"], "fa-anchor", "#3a7ab5", 5, 2, 0, 0.3],
  ["fort", ["Fortaleza", "Fortress"], "fa-chess-rook", "#6a6a7a", 25, 1, 1, 0],
  ["temple", ["Templo", "Temple"], "fa-place-of-worship", "#d8b040", 5, 1, 2, 0.1],
  ["monastery", ["Monasterio", "Monastery"], "fa-book-bible", "#8a6a3a", 10, 1, 2, 0],
  ["ruin", ["Ruinas", "Ruins"], "fa-landmark", "#9a8f7e", 5, 0, -1, 0],
  ["mine", ["Minas", "Mines"], "fa-gem", "#7a6a5a", 0, 1, 0, 0.1],
  ["tower", ["Torre", "Tower"], "fa-chess-rook", "#5a5a8a", 10, 0, 0, 0],
  ["oasis", ["Oasis", "Oasis"], "fa-droplet", "#3a9a8a", 0, 1, 1, 0.2],
  ["volcano", ["Volcán", "Volcano"], "fa-volcano", "#8a3a2a", 0, 0, -2, 0],
  ["landmark", ["Lugar notable", "Landmark"], "fa-location-dot", "#a05a8a", 0, 0, 0, 0],
  // v2.23
  ["hamlet", ["Caserío", "Hamlet"], "fa-house", "#9c7a4e", 0, 1, 0, 0.2],
  ["castle", ["Castillo", "Castle"], "fa-chess-rook", "#8a8a9a", 25, 2, 2, 0.1],
  ["academy", ["Academia", "Academy"], "fa-graduation-cap", "#5b7fb5", 4, 2, 1, 0.2],
  ["market", ["Villa de mercado", "Market town"], "fa-scale-balanced", "#c89b3c", 6, 3, 1, 0.4],
  ["camp", ["Campamento", "Camp"], "fa-campground", "#8b6b3e", 3, 1, -1, 0.1],
  ["shrine", ["Santuario", "Shrine"], "fa-place-of-worship", "#b59ad4", 2, 1, 2, 0.1],
  ["outpost", ["Puesto fronterizo", "Outpost"], "fa-flag", "#a05a3c", 10, 1, 1, 0.1],
  ["lighthouse", ["Faro", "Lighthouse"], "fa-tower-observation", "#d8c26a", 4, 1, 0, 0.1]
];
/** Población, desarrollo y fortificación típicos de cada tipo de asentamiento. */
export const SETTLEMENT_STATS = {
  capital: [24000, 5, 3], city: [9000, 4, 2], town: [2500, 3, 1], village: [700, 1, 0], port: [5000, 3, 1], fort: [800, 2, 3], temple: [600, 2, 1],
  monastery: [300, 2, 1], ruin: [0, 0, 1], mine: [900, 2, 0], tower: [100, 1, 2], oasis: [500, 1, 0], volcano: [0, 0, 0], landmark: [200, 1, 0],
  hamlet: [150, 1, 0], castle: [1200, 3, 3], academy: [800, 2, 1], market: [3500, 3, 1], camp: [200, 1, 1], shrine: [100, 1, 0], outpost: [150, 1, 2], lighthouse: [60, 1, 1]
};
