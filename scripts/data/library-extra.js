/**
 * Biblioteca ampliada (v2.18): más objetos, tiendas, cofres, misiones, tablas y macros.
 * Mismo formato que library.js. Textos y cifras propios.
 */

/** [clave, tipo, [es, en], precio, peso, [descripción es, en], extra] */
export const ITEMS_EXTRA = [
  // Armas
  ["greatsword", "weapon", ["Mandoble", "Greatsword"], 50, 6, ["Espada enorme a dos manos.", "A huge two-handed sword."], { dmg: ["2d6", "slashing"], cat: "martial", melee: true, props: ["hvy", "two"], group: "sword" }],
  ["greataxe", "weapon", ["Gran hacha", "Greataxe"], 30, 7, ["Hoja ancha que parte escudos.", "A broad blade that splits shields."], { dmg: ["1d12", "slashing"], cat: "martial", melee: true, props: ["hvy", "two"], group: "axe" }],
  ["battleaxe", "weapon", ["Hacha de batalla", "Battleaxe"], 10, 4, ["Hacha de guerra de una mano.", "A one-handed war axe."], { dmg: ["1d8", "slashing"], cat: "martial", melee: true, props: ["ver"], group: "axe" }],
  ["rapier", "weapon", ["Estoque", "Rapier"], 25, 2, ["Hoja fina para estocadas precisas.", "A slender blade for precise thrusts."], { dmg: ["1d8", "piercing"], cat: "martial", melee: true, props: ["fin"], group: "sword" }],
  ["scimitar", "weapon", ["Cimitarra", "Scimitar"], 25, 3, ["Hoja curva y ligera.", "A light curved blade."], { dmg: ["1d6", "slashing"], cat: "martial", melee: true, props: ["fin", "lgt"], group: "sword" }],
  ["flail", "weapon", ["Mangual", "Flail"], 10, 2, ["Bola de hierro con cadena.", "An iron ball on a chain."], { dmg: ["1d8", "bludgeoning"], cat: "martial", melee: true, props: [], group: "flail" }],
  ["morningstar", "weapon", ["Lucero del alba", "Morningstar"], 15, 4, ["Maza con púas.", "A spiked mace."], { dmg: ["1d8", "piercing"], cat: "martial", melee: true, props: [], group: "club" }],
  ["halberd", "weapon", ["Alabarda", "Halberd"], 20, 6, ["Hacha y pica en un asta larga.", "Axe and spike on a long haft."], { dmg: ["1d10", "slashing"], cat: "martial", melee: true, props: ["hvy", "rch", "two"], group: "polearm" }],
  ["pike", "weapon", ["Pica", "Pike"], 5, 18, ["Asta muy larga contra la caballería.", "A very long shaft against cavalry."], { dmg: ["1d10", "piercing"], cat: "martial", melee: true, props: ["hvy", "rch", "two"], group: "polearm" }],
  ["club", "weapon", ["Garrote", "Club"], 0.1, 2, ["Un palo nudoso.", "A knotty stick."], { dmg: ["1d4", "bludgeoning"], cat: "simple", melee: true, props: ["lgt"], group: "club" }],
  ["javelin", "weapon", ["Jabalina", "Javelin"], 0.5, 2, ["Lanza corta para arrojar.", "A short spear for throwing."], { dmg: ["1d6", "piercing"], cat: "simple", melee: true, props: ["thr"], group: "spear", range: 30 }],
  ["sling", "weapon", ["Honda", "Sling"], 0.1, 0, ["Tira de cuero y piedras.", "A leather strap and stones."], { dmg: ["1d4", "bludgeoning"], cat: "simple", melee: false, props: ["amm"], group: "sling", range: 30 }],
  ["longbow", "weapon", ["Arco largo", "Longbow"], 50, 2, ["Arco de tejo de gran alcance.", "A long-ranged yew bow."], { dmg: ["1d8", "piercing"], cat: "martial", melee: false, props: ["amm", "hvy", "two"], group: "bow", range: 150 }],
  ["heavyCrossbow", "weapon", ["Ballesta pesada", "Heavy crossbow"], 50, 18, ["Lenta de cargar, atraviesa armaduras.", "Slow to load, pierces armour."], { dmg: ["1d10", "piercing"], cat: "martial", melee: false, props: ["amm", "hvy", "lod", "two"], group: "bow", range: 100 }],
  ["whip", "weapon", ["Látigo", "Whip"], 2, 3, ["Cuero trenzado.", "Braided leather."], { dmg: ["1d4", "slashing"], cat: "martial", melee: true, props: ["fin", "rch"], group: "flail" }],
  ["trident", "weapon", ["Tridente", "Trident"], 5, 4, ["Arpón de tres puntas.", "A three-pronged spear."], { dmg: ["1d6", "piercing"], cat: "martial", melee: true, props: ["thr", "ver"], group: "spear" }],
  // Armaduras
  ["padded", "armor", ["Armadura acolchada", "Padded armour"], 5, 8, ["Capas de tela cosidas.", "Quilted layers of cloth."], { ac: 1, base: 11, cat: "light", bx: 1 }],
  ["studded", "armor", ["Cuero tachonado", "Studded leather"], 45, 13, ["Cuero con remaches de metal.", "Leather with metal rivets."], { ac: 2, base: 12, cat: "light", bx: 3 }],
  ["hideArmor", "armor", ["Armadura de pieles", "Hide armour"], 10, 12, ["Pieles gruesas sin curtir.", "Thick untanned hides."], { ac: 3, base: 12, cat: "medium", bx: 2 }],
  ["breastplate", "armor", ["Coraza", "Breastplate"], 400, 20, ["Peto de acero ajustado.", "A fitted steel breastplate."], { ac: 4, base: 14, cat: "medium", bx: 5 }],
  ["chainmail", "armor", ["Cota de mallas", "Chain mail"], 75, 55, ["Anillos de acero entrelazados.", "Interlocking steel rings."], { ac: 5, base: 16, cat: "heavy", bx: 5 }],
  ["splint", "armor", ["Armadura de bandas", "Splint armour"], 200, 60, ["Tiras de metal sobre cuero.", "Metal strips over leather."], { ac: 6, base: 17, cat: "heavy", bx: 6 }],
  ["towerShield", "armor", ["Escudo de torre", "Tower shield"], 30, 15, ["Escudo alto como un hombre.", "A shield as tall as a man."], { ac: 3, base: 2, cat: "shield", bx: 2 }],
  ["helmet", "armor", ["Yelmo", "Helmet"], 10, 3, ["Casco de acero con nasal.", "A steel helm with a nasal."], { ac: 0, base: 0, cat: "light", bx: 0 }],
  // Consumibles
  ["potionClimbing", "consumable", ["Poción de trepar", "Potion of climbing"], 75, 0.5, ["Las manos se pegan a la piedra durante una hora.", "Hands cling to stone for an hour."], { use: "potion", essences: ["earth", "air"] }],
  ["potionFire", "consumable", ["Poción de resistencia al fuego", "Potion of fire resistance"], 150, 0.5, ["El calor no quema durante una hora.", "Heat doesn't burn for an hour."], { use: "potion", essences: ["fire", "water"] }],
  ["potionInvis", "consumable", ["Poción de invisibilidad", "Potion of invisibility"], 400, 0.5, ["Desapareces hasta que atacas.", "You vanish until you attack."], { use: "potion", essences: ["shadow", "air"] }],
  ["smokeBomb", "consumable", ["Bomba de humo", "Smoke bomb"], 10, 0.5, ["Nube espesa que tapa la vista.", "A thick cloud that blocks sight."], { use: "trinket", essences: ["air", "shadow"] }],
  ["poisonBasic", "consumable", ["Veneno básico", "Basic poison"], 100, 0, ["Unta una hoja: daño extra.", "Coat a blade: extra damage."], { use: "trinket", dmg: ["1d4", "poison"], essences: ["shadow", "water"] }],
  ["caltrops", "consumable", ["Abrojos", "Caltrops"], 1, 2, ["Puñado de púas para frenar.", "A handful of spikes to slow pursuers."], { use: "trinket" }],
  ["boltsCase", "consumable", ["Virotes (20)", "Crossbow bolts (20)"], 1, 1.5, ["Estuche con veinte virotes.", "A case of twenty bolts."], { use: "ammo", qty: 20 }],
  ["slingStones", "consumable", ["Balas de honda (20)", "Sling bullets (20)"], 0.04, 1.5, ["Plomo redondo.", "Round lead shot."], { use: "ammo", qty: 20 }],
  ["ale", "consumable", ["Jarra de cerveza", "Tankard of ale"], 0.04, 1, ["Espumosa y templada.", "Foamy and lukewarm."], { use: "food" }],
  ["wine", "consumable", ["Botella de vino", "Bottle of wine"], 1, 1.5, ["Tinto de la región.", "A local red."], { use: "food", essences: ["water", "life"] }],
  ["feast", "consumable", ["Banquete para seis", "Feast for six"], 10, 10, ["Asados, pan, queso y dulces.", "Roasts, bread, cheese and sweets."], { use: "food" }],
  ["herbalRemedy", "consumable", ["Remedio de hierbas", "Herbal remedy"], 3, 0.2, ["Infusión que alivia fiebres.", "A tea that eases fevers."], { use: "potion", heal: "1d4", essences: ["life", "earth"] }],
  ["scrollLight", "consumable", ["Pergamino de luz", "Scroll of light"], 25, 0, ["Un conjuro sencillo, listo para leer.", "A simple spell, ready to read."], { use: "trinket" }],
  // Equipo
  ["grapplingHook", "gear", ["Garfio de escalada", "Grappling hook"], 2, 4, ["Tres púas de hierro.", "Three iron prongs."], {}],
  ["climbingKit", "gear", ["Equipo de escalada", "Climber's kit"], 25, 12, ["Clavos, arnés y martillo.", "Pitons, harness and hammer."], { tool: true }],
  ["spyglass", "gear", ["Catalejo", "Spyglass"], 1000, 1, ["Acerca lo lejano.", "Brings the distant near."], {}],
  ["compass", "gear", ["Brújula", "Compass"], 25, 0, ["Aguja que señala el norte.", "A needle that points north."], {}],
  ["mapCase", "gear", ["Portamapas", "Map case"], 1, 1, ["Tubo de cuero para mapas.", "A leather tube for maps."], {}],
  ["blanket", "gear", ["Manta de lana", "Wool blanket"], 0.5, 3, ["Gruesa y algo áspera.", "Thick and a little scratchy."], {}],
  ["mirror", "gear", ["Espejo de acero", "Steel mirror"], 5, 0.5, ["Pulido como el agua.", "Polished like water."], {}],
  ["chain", "gear", ["Cadena (3 m)", "Chain (10 ft)"], 5, 10, ["Eslabones de hierro.", "Iron links."], {}],
  ["manacles", "gear", ["Grilletes", "Manacles"], 2, 6, ["Con llave.", "With a key."], {}],
  ["shovel", "gear", ["Pala", "Shovel"], 2, 5, ["Para cavar tumbas o tesoros.", "For digging graves or treasure."], {}],
  ["pickaxe", "gear", ["Pico", "Pickaxe"], 2, 10, ["Herramienta de minero.", "A miner's tool."], { tool: true }],
  ["fishingTackle", "gear", ["Aparejos de pesca", "Fishing tackle"], 1, 4, ["Caña, sedal y anzuelos.", "Rod, line and hooks."], { tool: true }],
  ["huntingTrap", "gear", ["Cepo", "Hunting trap"], 5, 25, ["Mandíbulas de hierro.", "Iron jaws."], {}],
  ["herbalismKit", "gear", ["Útiles de herbolario", "Herbalism kit"], 5, 3, ["Tijeras, bolsitas y guantes.", "Shears, pouches and gloves."], { tool: true }],
  ["carpenterTools", "gear", ["Herramientas de carpintero", "Carpenter's tools"], 8, 6, ["Sierra, gubias y martillo.", "Saw, chisels and hammer."], { tool: true }],
  ["leatherTools", "gear", ["Herramientas de curtidor", "Leatherworker's tools"], 5, 5, ["Leznas, cuchillas y hilo.", "Awls, knives and thread."], { tool: true }],
  ["cookingKit", "gear", ["Utensilios de cocina", "Cook's utensils"], 1, 8, ["Olla, sartén y cucharones.", "Pot, pan and ladles."], { tool: true }],
  ["disguiseKit", "gear", ["Útiles de disfraz", "Disguise kit"], 25, 3, ["Pelucas, tintes y maquillaje.", "Wigs, dyes and makeup."], { tool: true }],
  ["lute", "gear", ["Laúd", "Lute"], 35, 2, ["Instrumento de cuerda.", "A string instrument."], { tool: true }],
  ["holySymbol", "gear", ["Símbolo sagrado", "Holy symbol"], 5, 1, ["Amuleto de plata con el emblema del dios.", "A silver amulet with the god's emblem."], {}],
  ["spellbook", "gear", ["Libro de conjuros", "Spellbook"], 50, 3, ["Páginas en blanco de vitela.", "Blank vellum pages."], {}],
  ["sealingWax", "gear", ["Lacre y sello", "Sealing wax and seal"], 0.5, 0, ["Para cartas que nadie debe abrir.", "For letters no one should open."], {}],
  ["saddle", "gear", ["Silla de montar", "Riding saddle"], 10, 25, ["Cuero con estribos.", "Leather with stirrups."], {}],
  ["cart", "gear", ["Carro de mano", "Handcart"], 15, 100, ["Dos ruedas y varas.", "Two wheels and shafts."], {}],
  // Materiales
  ["silverIngot", "material", ["Lingote de plata", "Silver ingot"], 25, 1, ["Plata pura fundida.", "Pure cast silver."], { tag: "metal", essences: ["water", "life"] }],
  ["steelIngot", "material", ["Lingote de acero", "Steel ingot"], 5, 2, ["Acero templado.", "Tempered steel."], { tag: "metal", essences: ["earth", "fire"] }],
  ["mithrilOre", "material", ["Mena de mithril", "Mithril ore"], 300, 1, ["Brilla como la luna.", "It shines like the moon."], { tag: "metal", essences: ["air", "earth"] }],
  ["oak", "material", ["Madera de roble", "Oak wood"], 0.5, 6, ["Dura y pesada.", "Hard and heavy."], { tag: "wood", essences: ["earth", "life"] }],
  ["yew", "material", ["Madera de tejo", "Yew wood"], 2, 3, ["La mejor para arcos.", "The best for bows."], { tag: "wood", essences: ["life", "shadow"] }],
  ["silk", "material", ["Seda", "Silk"], 10, 1, ["Tela fina y brillante.", "Fine shiny fabric."], { tag: "fabric", essences: ["air", "life"] }],
  ["wool", "material", ["Lana", "Wool"], 0.5, 2, ["Vellón lavado.", "Washed fleece."], { tag: "fabric" }],
  ["bone", "material", ["Hueso", "Bone"], 0.1, 1, ["Hueso limpio de animal.", "Clean animal bone."], { tag: "bone", essences: ["shadow", "earth"] }],
  ["scales", "material", ["Escamas", "Scales"], 5, 1, ["Duras como placas.", "Hard as plates."], { tag: "leather", essences: ["water", "earth"] }],
  ["feathers", "material", ["Plumas", "Feathers"], 0.1, 0, ["Para flechas y plumas de escribir.", "For arrows and quills."], { tag: "plant", essences: ["air", "air"] }],
  ["glass", "material", ["Vidrio", "Glass"], 1, 2, ["Láminas de vidrio verdoso.", "Sheets of greenish glass."], { tag: "stone", essences: ["fire", "air"] }],
  ["marble", "material", ["Mármol", "Marble"], 3, 20, ["Bloque blanco veteado.", "A veined white block."], { tag: "stone", essences: ["earth", "earth"] }],
  ["moonflower", "material", ["Flor de luna", "Moonflower"], 15, 0, ["Sólo abre de noche.", "It only opens at night."], { tag: "plant", essences: ["shadow", "life"] }],
  ["fireSalt", "material", ["Sal de fuego", "Fire salt"], 20, 0.5, ["Cristales que queman la lengua.", "Crystals that burn the tongue."], { tag: "stone", essences: ["fire", "fire"] }],
  ["dragonScale", "material", ["Escama de dragón", "Dragon scale"], 500, 1, ["Caliente al tacto.", "Warm to the touch."], { tag: "leather", essences: ["fire", "earth"] }],
  // Tesoros
  ["amethyst", "treasure", ["Amatista", "Amethyst"], 100, 0, ["Violeta y transparente.", "Violet and clear."], { tag: "gem" }],
  ["emerald", "treasure", ["Esmeralda", "Emerald"], 1000, 0, ["Verde profundo.", "Deep green."], { tag: "gem", essences: ["life", "earth"] }],
  ["ruby", "treasure", ["Rubí", "Ruby"], 1000, 0, ["Rojo como la sangre.", "Blood red."], { tag: "gem", essences: ["fire", "life"] }],
  ["sapphire", "treasure", ["Zafiro", "Sapphire"], 1000, 0, ["Azul como el mar.", "Blue as the sea."], { tag: "gem", essences: ["water", "air"] }],
  ["goldCrown", "treasure", ["Corona de oro", "Gold crown"], 750, 2, ["Con engastes vacíos.", "With empty settings."], {}],
  ["ivoryStatuette", "treasure", ["Estatuilla de marfil", "Ivory statuette"], 250, 1, ["Una diosa antigua.", "An ancient goddess."], {}],
  ["silverMirror", "treasure", ["Espejo de plata", "Silver mirror"], 150, 1, ["Marco labrado con hojas.", "A frame carved with leaves."], {}],
  ["tapestry", "treasure", ["Tapiz bordado", "Embroidered tapestry"], 250, 10, ["Escena de caza.", "A hunting scene."], {}],
  ["goldBar", "treasure", ["Lingote de oro", "Gold bar"], 50, 1, ["Con el sello de la ceca.", "Stamped with the mint's seal."], {}],
  ["ancientCoin", "treasure", ["Moneda antigua", "Ancient coin"], 10, 0, ["De un imperio olvidado.", "From a forgotten empire."], {}]
];

/** Tiendas: [clave, [nombre], icono, [[objeto, existencias]], [tendero], multiplicador, fondos] */
export const SHOPS_EXTRA = [
  ["armorer", ["Corazas del Bastión", "Bastion Armours"], "presets/armorer.svg", [["padded", 4], ["leather", 4], ["studded", 3], ["hideArmor", 3], ["chainshirt", 2], ["breastplate", 1], ["chainmail", 2], ["splint", 1], ["plate", 1], ["shield", 6], ["towerShield", 2], ["helmet", 5]], ["Gertrudis Remache", "Gertrude Rivet"], 1.05, 1500],
  ["bowyer", ["Flecha Certera", "True Arrow"], "presets/bowyer.svg", [["shortbow", 3], ["longbow", 2], ["crossbow", 2], ["heavyCrossbow", 1], ["sling", 4], ["arrows", -1], ["boltsCase", -1], ["slingStones", -1], ["yew", 6], ["feathers", 30], ["javelin", 8]], ["Rodrigo Pluma", "Roderick Fletch"], 1, 500],
  ["weaponsmith", ["Armería del Puente", "Bridge Armoury"], "presets/blacksmith.svg", [["greatsword", 1], ["greataxe", 2], ["battleaxe", 3], ["rapier", 2], ["scimitar", 2], ["flail", 2], ["morningstar", 2], ["halberd", 2], ["pike", 2], ["club", 6], ["whip", 2], ["trident", 1]], ["Bruno Filo", "Bruno Edge"], 1, 1200],
  ["outfitter", ["Avíos del Viajero", "Traveller's Outfitter"], "presets/generalStore.svg", [["grapplingHook", 3], ["climbingKit", 2], ["compass", 2], ["mapCase", 4], ["blanket", 8], ["mirror", 3], ["chain", 3], ["manacles", 2], ["shovel", 4], ["pickaxe", 3], ["fishingTackle", 4], ["huntingTrap", 2], ["saddle", 2], ["cart", 1], ["rations", -1], ["waterskin", -1]], ["Celia Caminante", "Celia Wayfarer"], 1, 700],
  ["tavernShop", ["El Jabalí Dorado", "The Golden Boar"], "presets/tavern.svg", [["ale", -1], ["wine", 20], ["feast", 3], ["rations", 20]], ["Mateo Barril", "Matthew Barrel"], 1, 250],
  ["magicShop", ["El Ojo de Azogue", "The Quicksilver Eye"], "presets/magicShop.svg", [["potionClimbing", 2], ["potionFire", 2], ["potionInvis", 1], ["scrollLight", 5], ["spellbook", 2], ["moonflower", 3], ["fireSalt", 3], ["healingPotion", 4], ["holySymbol", 3]], ["Maga Selene Bruma", "Magister Selene Mist"], 1.4, 3000],
  ["craftsman", ["Taller de los Gremios", "Guild Workshop"], "presets/carpenter.svg", [["carpenterTools", 3], ["leatherTools", 3], ["cookingKit", 3], ["herbalismKit", 3], ["disguiseKit", 1], ["lute", 2], ["sealingWax", 10], ["oak", 10], ["steelIngot", 10], ["silverIngot", 4], ["glass", 6], ["wool", 15], ["silk", 4], ["bone", 20], ["marble", 2]], ["Ana Escuadra", "Anna Square"], 1, 900],
  ["fenceShop", ["La Rata Sonriente", "The Grinning Rat"], "presets/fence.svg", [["poisonBasic", 3], ["smokeBomb", 4], ["caltrops", 6], ["thievesTools", 2], ["disguiseKit", 2], ["ancientCoin", 6], ["silverMirror", 1], ["manacles", 2]], ["«Tuerto» Valdés", "One-eye Vance"], 1.3, 800],
  ["exotic", ["Caravana de las Mil Sedas", "Caravan of a Thousand Silks"], "presets/caravan.svg", [["silk", 10], ["amethyst", 2], ["emerald", 1], ["ruby", 1], ["sapphire", 1], ["ivoryStatuette", 1], ["tapestry", 1], ["spyglass", 1], ["mithrilOre", 1], ["dragonScale", 1]], ["Zahir el Viajero", "Zahir the Wanderer"], 1.25, 5000]
];

/** Cofres: [clave, [nombre], [[objeto, cantidad]], monedas] */
export const CONTAINERS_EXTRA = [
  ["dragonHoard", ["Tesoro del dragón", "Dragon's hoard"], [["goldCrown", 1], ["ruby", 2], ["emerald", 1], ["goldBar", 6], ["ancientCoin", 20], ["dragonScale", 2], ["greatsword", 1]], 2500],
  ["cultistAltar", ["Altar del culto", "Cult altar"], [["poisonBasic", 2], ["moonflower", 2], ["holySymbol", 1], ["scrollLight", 1], ["silverMirror", 1]], 60],
  ["shipwreck", ["Arcón del naufragio", "Shipwreck chest"], [["pearl", 3], ["spyglass", 1], ["compass", 1], ["wine", 4], ["rope", 1]], 140],
  ["armoury", ["Armería del castillo", "Castle armoury"], [["longsword", 4], ["halberd", 3], ["chainmail", 2], ["shield", 4], ["heavyCrossbow", 2], ["boltsCase", 4]], 0],
  ["wizardStudy", ["Estudio del mago", "Wizard's study"], [["spellbook", 1], ["potionInvis", 1], ["fireSalt", 2], ["glass", 3], ["scrollLight", 2]], 45],
  ["goblinStash", ["Escondrijo goblin", "Goblin stash"], [["club", 3], ["sling", 2], ["slingStones", 2], ["ancientCoin", 3], ["bone", 6]], 9]
];

/** Misiones: con objetivos y recompensas. */
export const QUESTS_EXTRA = [
  { key: "mine", title: ["La mina silenciosa", "The silent mine"], type: "main", desc: ["Los mineros dejaron de salir hace tres días. El capataz paga por saber qué pasó.", "The miners stopped coming out three days ago. The foreman pays to know why."], objectives: [[["Entrar en la mina", "Enter the mine"], "region", ["mina", "mine"], 1], [["Encontrar a los mineros", "Find the miners"], "custom", "", 1], [["Derrotar a lo que acecha abajo", "Defeat what lurks below"], "kill", "", 1]], currency: 150, xp: 400 },
  { key: "caravan", title: ["Escolta de caravana", "Caravan escort"], type: "side", desc: ["Una caravana de especias necesita escolta hasta la siguiente ciudad.", "A spice caravan needs an escort to the next city."], objectives: [[["Llegar con la caravana", "Arrive with the caravan"], "region", "", 1], [["Que no se pierda ningún carro", "Lose no wagons"], "custom", "", 1]], currency: 120, xp: 250 },
  { key: "relic", title: ["La reliquia robada", "The stolen relic"], type: "main", desc: ["Alguien robó el símbolo sagrado del templo durante la vigilia.", "Someone stole the temple's holy symbol during the vigil."], objectives: [[["Interrogar a los acólitos", "Question the acolytes"], "talk", "", 3], [["Recuperar el símbolo sagrado", "Recover the holy symbol"], "item", ["símbolo sagrado", "holy symbol"], 1]], currency: 200, xp: 350 },
  { key: "bounty", title: ["Se busca: el Tuerto", "Wanted: One-eye"], type: "bounty", desc: ["Recompensa por el jefe de los salteadores del camino real.", "A reward for the leader of the king's road highwaymen."], objectives: [[["Encontrar su guarida", "Find the hideout"], "region", "", 1], [["Capturarlo o abatirlo", "Capture or defeat him"], "kill", ["el Tuerto", "One-eye"], 1]], currency: 300, xp: 300 },
  { key: "feast", title: ["Ingredientes para el banquete", "Ingredients for the feast"], type: "side", desc: ["El cocinero del señor necesita lo mejor para la boda.", "The lord's cook needs the best for the wedding."], objectives: [[["Conseguir botellas de vino", "Get bottles of wine"], "item", ["vino", "wine"], 6], [["Cazar un ciervo", "Hunt a deer"], "kill", ["ciervo", "deer"], 1]], currency: 60, xp: 120 },
  { key: "map", title: ["El mapa a medias", "Half a map"], type: "side", desc: ["Una anciana tiene media hoja de un mapa del tesoro y busca quien encuentre la otra.", "An old woman has half a treasure map and seeks someone to find the other half."], objectives: [[["Encontrar la otra mitad", "Find the other half"], "custom", "", 1], [["Desenterrar el tesoro", "Dig up the treasure"], "custom", "", 1]], currency: 0, xp: 300 },
  { key: "plague", title: ["La fiebre del valle", "The valley fever"], type: "main", desc: ["Una fiebre se extiende por las aldeas. La curandera cree que viene del agua.", "A fever is spreading through the villages. The healer thinks it comes from the water."], objectives: [[["Llevar remedios de hierbas", "Bring herbal remedies"], "item", ["remedio", "remedy"], 10], [["Encontrar el origen", "Find the source"], "custom", "", 1]], currency: 180, xp: 450 }
];

/** Tablas: [clave, [nombre], fórmula, [[peso, [texto]]]] */
export const TABLES_EXTRA = [
  ["dungeonRoom", ["Contenido de la sala", "Room contents"], "1d10", [[3, ["Vacía, con polvo y huesos viejos", "Empty, dust and old bones"]], [2, ["Monstruo errante", "Wandering monster"]], [1, ["Trampa escondida", "Hidden trap"]], [1, ["Tesoro pequeño", "Small treasure"]], [1, ["Monstruo con tesoro", "Monster with treasure"]], [1, ["Algo extraño: estatua, pozo, inscripción", "Something odd: statue, well, inscription"]], [1, ["Un prisionero o un perdido", "A prisoner or a lost soul"]]]],
  ["npcMood", ["Actitud del PNJ", "NPC attitude"], "2d6", [[1, ["Hostil", "Hostile"]], [2, ["Desconfiado", "Suspicious"]], [4, ["Indiferente", "Indifferent"]], [3, ["Amable", "Friendly"]], [1, ["Entusiasta", "Eager"]]]],
  ["wildernessEncounter", ["Encuentro en la naturaleza", "Wilderness encounter"], "1d8", [[2, ["Animales salvajes", "Wild animals"]], [1, ["Bandidos", "Bandits"]], [1, ["Cazadores o leñadores", "Hunters or woodcutters"]], [1, ["Monstruo", "Monster"]], [1, ["Ruina o lugar extraño", "Ruin or odd place"]], [1, ["Mal tiempo repentino", "Sudden bad weather"]], [1, ["Viajeros", "Travellers"]]]],
  ["cityEvent", ["Suceso en la ciudad", "City event"], "1d8", [[1, ["Un carterista intenta robar", "A pickpocket tries their luck"]], [1, ["Pregón del heraldo", "The herald's proclamation"]], [1, ["Pelea en la calle", "A street brawl"]], [1, ["Procesión religiosa", "A religious procession"]], [1, ["Incendio en un barrio", "A fire in a district"]], [1, ["Mercado especial", "A special market"]], [1, ["Ejecución en la plaza", "An execution in the square"]], [1, ["Noble con séquito", "A noble with retinue"]]]],
  ["treasureMinor", ["Tesoro de bolsillo", "Pocket treasure"], "1d10", [[3, ["2d10 monedas de plata", "2d10 silver coins"]], [2, ["1d6 monedas de oro", "1d6 gold coins"]], [1, ["Una amatista", "An amethyst"]], [1, ["Moneda antigua", "An ancient coin"]], [1, ["Anillo de oro", "A gold ring"]], [1, ["Pergamino de luz", "A scroll of light"]], [1, ["Mapa a medias", "Half a map"]]]],
  ["shipEvent", ["Suceso en el mar", "Event at sea"], "1d8", [[2, ["Mar en calma, buen viento", "Calm seas, good wind"]], [1, ["Tormenta", "Storm"]], [1, ["Velas piratas en el horizonte", "Pirate sails on the horizon"]], [1, ["Naufragio flotando", "Floating wreckage"]], [1, ["Bancos de niebla", "Fog banks"]], [1, ["Criatura marina", "Sea creature"]], [1, ["Isla sin cartografiar", "An uncharted island"]]]],
  ["courtIntrigue", ["Intriga en la corte", "Court intrigue"], "1d6", [[1, ["Un consejero conspira", "A counsellor is plotting"]], [1, ["Boda concertada", "An arranged marriage"]], [1, ["Embajada extranjera", "A foreign embassy"]], [1, ["Escándalo de un noble", "A noble's scandal"]], [1, ["Deudas de la corona", "The crown's debts"]], [1, ["Heredero desaparecido", "A missing heir"]]]],
  ["weatherSeason", ["Tiempo por estación (otoño)", "Weather by season (autumn)"], "1d6", [[2, ["Lluvia fina", "Light rain"]], [1, ["Niebla al amanecer", "Morning fog"]], [1, ["Viento fuerte", "Strong wind"]], [1, ["Día claro y frío", "Clear, cold day"]], [1, ["Tormenta", "Storm"]]]]
];

/** Macros: [clave, [nombre], icono, código] */
export const MACROS_EXTRA = [
  ["forecast", ["Previsión de la semana", "Week forecast"], "icons/svg/eye.svg", `const api = game.modules.get("adventure-forge").api; const f = await api.forecast.run(7); api.turnReport.open();`],
  ["realmMap", ["Mapa del reino", "Realm map"], "icons/svg/village.svg", `game.modules.get("adventure-forge").api.realms.openMap();`],
  ["quickFind", ["Buscador rápido", "Quick find"], "icons/svg/search.svg", `game.modules.get("adventure-forge").api.quickFind();`],
  ["calendar", ["Calendario", "Calendar"], "icons/svg/clockwork.svg", `game.modules.get("adventure-forge").api.calendar.open();`],
  ["tavern", ["Taberna", "Tavern"], "icons/svg/tankard.svg", `game.modules.get("adventure-forge").api.tavern.open();`],
  ["week", ["Pasar una semana", "Advance one week"], "icons/svg/hourglass.svg", `if (game.user.isGM) await game.time.advance(7 * 86400);`],
  ["turnReport", ["Informe del turno", "Turn report"], "icons/svg/book.svg", `game.modules.get("adventure-forge").api.turnReport.open();`],
  ["rumor", ["Rumor al azar", "Random rumour"], "icons/svg/sound.svg", `const api = game.modules.get("adventure-forge").api; api.generators.post(await api.generators.generate("rumor"));`]
];
