/**
 * Listas de los generadores aleatorios (español).
 * Formato de cada entrada: «texto», «peso|texto» o «texto => efectos».
 * Dentro de un texto, {clave} inserta una tirada de otra lista y {d:2d6} una tirada de dados.
 * El GM puede sustituir cualquier lista desde Panel → Generadores → Listas.
 */
export default {
  /* ---------- Nombres de persona ---------- */
  "name.start": ["Al", "Bel", "Cor", "Dar", "El", "Fen", "Gar", "Hal", "Is", "Jor", "Ka", "Lu", "Mar", "Nor", "Os", "Per", "Ro", "Sel", "Tor", "Ul", "Val", "Yr", "Zar", "Brun", "Cas", "Dre", "Ev", "Gwen", "Ilm", "Mer"],
  "name.mid": ["", "", "", "a", "e", "i", "o", "an", "en", "ar", "or", "il", "ad", "ur"],
  "name.endM": ["ric", "dor", "mund", "win", "bert", "gar", "o", "ion", "ac", "ald", "an", "us", "ec", "im", "ol"],
  "name.endF": ["a", "ia", "wen", "eth", "ina", "ra", "ela", "ys", "is", "ana", "ilde", "ea", "et", "aine", "ra"],
  "name.surname": ["de {place}", "Piedrafría", "Tresríos", "Mano Firme", "el Tuerto", "Ventisca", "Hojanegra", "Garra de Oso", "del Molino", "Cuervo", "Valleoscuro", "Brasaviva", "la Vieja", "Rompehielos", "Barbagris", "Hijodelfango", "Altozano", "Martillo", "Cardo", "Sinpatria"],

  /* ---------- Lugares ---------- */
  "place.a": ["Roca", "Vado", "Monte", "Puente", "Torre", "Fuente", "Valle", "Cerro", "Peña", "Hoya", "Prado", "Robledal", "Castro", "Soto", "Cañada", "Atalaya", "Pozo", "Llano", "Sierra", "Hondo"],
  "place.b": ["del Moro", "del Cuervo", "del Rey", "de Antaño", "de Ceniza", "del Hielo", "del Lobo", "de la Quiebra", "de Hierro", "del Abismo", "de Plata", "Gris", "de los Ahorcados", "de la Cima", "del Sauce", "de Ánimas", "del Oro", "del Fraile", "de los Perdidos", "de Sangre"],
  "place.one": ["Brumal", "Ostravia", "Calderia", "Vallenor", "Hierrogrís", "Murcanda", "Ventoria", "Sablón", "Duramar", "Nevadia", "Carbonera", "Espinar", "Orvalle", "Torrequemada", "Lindaris", "Grajal", "Aldoria", "Saltamar", "Cuervaria", "Peñamora"],
  place: ["3|{place.a} {place.b}", "2|{place.one}"],
  realm: ["3|Reino de {place.one}", "2|Marca de {place.one}", "Principado de {place.one}", "Ducado de {place.a} {place.b}", "Señorío de {place.one}", "Liga de {place.one}", "Condado de {place.one}", "Tierras de {place.one}"],

  /* ---------- PNJ ---------- */
  "npc.role": ["herrera", "posadero", "guardia de la puerta", "sacerdotisa", "mercader de especias", "cazador furtivo", "contrabandista", "escriba", "curandera", "mercenario retirado", "alcalde", "juglar", "cartógrafa", "carbonero", "noble arruinado", "monje errante", "minera", "pescador", "boticaria", "capitán de la guardia", "bandolero arrepentido", "vidente", "maestro de obras", "pastora"],
  "npc.look": ["una cicatriz que le cruza la ceja", "manos llenas de callos", "ropa cara pero remendada", "un ojo de cristal", "dientes de oro", "tatuajes rituales en el cuello", "el pelo blanco aunque es joven", "una cojera leve", "voz ronca", "olor a humo", "joyas baratas por todas partes", "una capa bordada con un escudo borrado", "manos temblorosas", "una sonrisa que no llega a los ojos"],
  "npc.trait": ["desconfiado", "charlatán", "generoso", "codicioso", "valiente hasta la temeridad", "cobarde", "devoto", "cínico", "honrado", "rencoroso", "curioso", "melancólico", "orgulloso", "supersticioso", "leal", "mentiroso compulsivo"],
  "npc.want": ["saldar una deuda", "vengar a un familiar", "salir del pueblo", "encontrar a su hermana desaparecida", "hacerse rico", "recuperar el honor de su casa", "proteger a su gente", "descubrir un secreto antiguo", "que le dejen en paz", "ganarse el favor del señor", "expiar un crimen", "conseguir una medicina rara"],
  "npc.secret": ["trabaja para una facción rival", "es un noble exiliado", "mató a alguien hace años", "sabe dónde hay una tumba sin saquear", "le chantajean", "es un cambiaformas", "debe mucho dinero a la persona equivocada", "esconde a un fugitivo", "no es quien dice ser", "vio algo que no debía en el bosque", "adora a un dios prohibido", "tiene un mapa robado"],
  "npc.quirk": ["habla de sí en tercera persona", "colecciona dientes", "nunca se sienta de espaldas a la puerta", "silba siempre la misma canción", "cuenta todo lo que ve", "regatea hasta por un saludo", "cita proverbios inventados", "se ríe en el peor momento", "lleva un amuleto que toca al mentir"],

  /* ---------- Asentamientos ---------- */
  "settlement.size": ["4|aldea", "3|pueblo", "2|villa", "1|ciudad"],
  "settlement.gov": ["un alcalde electo", "un señor feudal", "un consejo de ancianos", "un gremio de mercaderes", "un templo", "una señora de la guerra", "una familia de bandidos", "nadie: cada cual a lo suyo", "un regente en nombre de un niño", "un capitán mercenario"],
  "settlement.feature": ["un puente de piedra muy antiguo", "un molino que nunca se detiene", "una estatua sin cabeza en la plaza", "murallas de madera ennegrecidas", "un mercado semanal famoso", "un pozo que da agua tibia", "un árbol enorme en el centro", "casas excavadas en la roca", "una torre de vigía derruida", "un santuario lleno de ofrendas", "un puerto fluvial con barcazas"],
  "settlement.problem": ["los lobos bajan del monte", "la cosecha se ha podrido", "desaparecen niños por la noche", "dos familias están en guerra", "el recaudador llega en tres días", "una enfermedad se extiende", "los bandidos exigen tributo", "el pozo se ha secado", "los muertos no descansan en el cementerio", "un dragón ha sido visto en las cumbres", "el señor ha muerto sin heredero"],
  "settlement.goods": ["lana", "hierro", "vino", "sal", "madera", "pieles", "queso", "cerámica", "pescado seco", "plata", "miel", "caballos"],
  "inn.noun": ["El Grifo", "La Jarra", "El Ciervo", "La Lanza", "El Jabalí", "La Corona", "El Puñal", "La Rueda", "El Cuervo", "La Olla", "El Yunque", "La Herradura", "El Dragón", "La Vela"],
  "inn.of": ["de Plata", "del Herrero", "Errante", "Tuerto", "de Hierro", "del Viajero", "sin Cabeza", "de Bronce", "del Ahorcado", "de las Ánimas", "del Rey", "Borracho"],
  inn: ["{inn.noun} {inn.of}"],

  /* ---------- Ganchos de aventura ---------- */
  "hook.patron": ["un sacerdote anciano", "la hija del alcalde", "un mercader asustado", "una bruja del pantano", "el capitán de la guardia", "un fantasma", "un niño huérfano", "una noble con prisas", "un enano exiliado", "el gremio de ladrones", "un caballero herido", "una cofradía de cazadores"],
  "hook.task": ["recuperar", "escoltar", "destruir", "investigar", "rescatar", "robar", "entregar", "proteger", "encontrar", "sellar"],
  "hook.target": ["una reliquia sagrada", "una caravana de sal", "un nido de arañas gigantes", "la desaparición de unos leñadores", "a un prisionero", "un libro de conjuros", "un mensaje sellado", "un pozo maldito", "el cuerpo de un héroe", "la llave de una cripta", "un carro de grano", "una espada rota"],
  "hook.place": ["las ruinas de {place}", "el paso de {place}", "la torre abandonada de {place}", "las minas de {place}", "el bosque de {place}", "el monasterio de {place}", "una cueva junto al río", "el cementerio viejo", "la isla del lago", "el castillo en ruinas de {place}"],
  "hook.twist": ["el cliente miente", "otro grupo busca lo mismo", "el objetivo no quiere ser rescatado", "hay un traidor entre los aliados", "el lugar está maldito", "el objeto está vivo", "la recompensa es falsa", "la facción rival ya llegó", "todo es una trampa para el grupo", "nada es lo que parece: es un ritual"],
  "hook.reward": ["{d:4d10} monedas de oro", "un favor del señor", "una propiedad en ruinas", "un mapa del tesoro", "un arma antigua", "el perdón de sus crímenes", "un título menor", "información valiosa", "{d:2d6} caballos", "un lugar en el gremio"],
  hook: ["{hook.patron} pide {hook.task} {hook.target} en {hook.place}."],

  /* ---------- Rumores ---------- */
  rumor: ["Dicen que en {place} han visto luces en la torre vieja.", "Un buhonero jura que {npc.role} de {place} {npc.secret}.", "El camino a {place} ya no es seguro: hay {threat.word}.", "En las minas de {place} encontraron plata, y ahora nadie vuelve.", "Pagan bien por pieles en {place}.", "El señor de {place} busca espadas para una guerra.", "Hay un tesoro bajo el altar del santuario de {place}.", "Una caravana desapareció cerca de {place} sin dejar rastro.", "En {place} los muertos caminan cuando no hay luna."],
  "threat.word": ["bandidos", "lobos", "trasgos", "un ogro", "no muertos", "una manada de huargos", "desertores", "un culto"],

  /* ---------- Facciones ---------- */
  "faction.a": ["Hermandad", "Orden", "Compañía", "Liga", "Círculo", "Casa", "Cofradía", "Mano", "Guardia", "Llama"],
  "faction.b": ["del Alba", "de la Rosa Negra", "de Hierro", "del Cuervo Blanco", "de las Siete Llaves", "del Sol Velado", "de la Ceniza", "del Lobo", "de la Moneda", "Silente"],
  faction: ["{faction.a} {faction.b}"],
  "faction.goal": ["controlar el comercio de sal", "derrocar al rey", "despertar a un dios dormido", "proteger los caminos", "acumular reliquias", "vengar una masacre antigua", "fundar un reino propio", "erradicar la magia", "monopolizar las minas", "mantener el statu quo"],
  "faction.method": ["sobornos", "asesinatos", "comercio", "fe y sermones", "chantaje", "mercenarios", "espionaje", "caridad", "magia prohibida", "alianzas matrimoniales"],

  /* ---------- Lugares de interés (exploración) ---------- */
  "poi.kind": ["4|ruin", "3|cave", "2|tower", "3|shrine", "3|camp", "2|dungeon", "2|monolith", "2|grave", "3|village", "1|battlefield", "2|lair", "2|spring", "1|bridge", "2|mine", "1|oddity"],
  "poi.ruin": ["Ruinas de {place.one}", "La Villa Quemada", "Muros de {place.a} {place.b}", "El Fuerte Caído"],
  "poi.cave": ["Cueva del {poi.beast}", "La Boca Negra", "Gruta de {place.one}", "Sima Honda"],
  "poi.tower": ["Torre del Brujo", "Atalaya de {place.one}", "La Torre Hueca", "Faro sin Luz"],
  "poi.shrine": ["Santuario del Dios Olvidado", "Ermita de {place.one}", "Altar de Piedra", "Capilla de los Votos"],
  "poi.camp": ["Campamento de cazadores", "Refugio de pastores", "Campamento de bandidos", "Vivac abandonado"],
  "poi.dungeon": ["Cripta de {place.one}", "Las Catacumbas", "Bóveda del Rey Sin Nombre", "Laberinto de {place.one}"],
  "poi.monolith": ["Círculo de piedras", "El Menhir Cantor", "Obelisco Rúnico", "La Piedra del Juramento"],
  "poi.grave": ["Túmulo del Caudillo", "Cementerio de {place.one}", "Fosa Común", "Mausoleo Hundido"],
  "poi.village": ["Aldea de {place.one}", "Granjas de {place.a}", "Caserío {place.b}", "Poblado de leñadores"],
  "poi.battlefield": ["Campo de los Mil Huesos", "Llanura de la Derrota", "La Colina Roja"],
  "poi.lair": ["Cubil del {poi.beast}", "Nido en las Rocas", "Madriguera Profunda"],
  "poi.spring": ["Fuente Clara", "Manantial de {place.one}", "Pozas Termales", "Ojo de Agua"],
  "poi.bridge": ["Puente del Troll", "Puente Roto de {place.one}", "Vado de Piedra"],
  "poi.mine": ["Mina de {place.one}", "Pozos del Enano", "Cantera Abandonada"],
  "poi.oddity": ["Árbol de los Ahorcados", "Cráter Humeante", "Estatua que Llora", "Niebla Perpetua"],
  "poi.beast": ["Oso", "Huargo", "Basilisco", "Wyvern", "Ogro", "Troll", "Lobo Blanco", "Gusano"],
  "poi.detail": ["huellas recientes en el barro", "restos de una hoguera aún caliente", "símbolos pintados con sangre", "un silencio antinatural", "cuervos por todas partes", "una puerta sellada con plomo", "huesos ordenados en espiral", "un diario medio quemado", "un viejo que vigila y no habla", "agua que fluye hacia arriba"],
  "poi.danger": ["3|nada a la vista", "2|{threat.word}", "una trampa antigua", "un derrumbe inminente", "gases venenosos", "un guardián de piedra", "una maldición menor"],
  "poi.loot": ["3|nada de valor", "{d:3d6} monedas", "una gema tallada", "un arma bien conservada", "un pergamino", "provisiones para {d:1d6} días", "un mapa de la zona", "una reliquia menor"],

  /* ---------- Lugar de aventura (castillo, ruina, mazmorra) ---------- */
  "site.age": ["construido hace un siglo", "de la época del Imperio", "anterior a los humanos", "levantado hace una generación", "tan viejo que nadie lo recuerda"],
  "site.purpose": ["fortaleza fronteriza", "templo", "tumba real", "prisión", "mina", "laboratorio de un hechicero", "palacio de verano", "monasterio", "guarida de contrabandistas"],
  "site.condition": ["casi intacto", "medio derruido", "inundado", "invadido por la vegetación", "quemado", "reconstruido a medias por los nuevos ocupantes"],
  "site.inhabitants": ["trasgos que lo han convertido en su hogar", "un culto que realiza rituales", "los fantasmas de sus antiguos dueños", "bandidos y sus prisioneros", "una bestia solitaria", "nadie... por ahora", "una colonia de murciélagos gigantes", "desertores de un ejército"],
  "site.secret": ["un pasadizo que lleva a otra región", "un tesoro escondido tras una pared falsa", "el verdadero dueño aún vive en los sótanos", "una puerta a otro plano", "un pacto escrito en piedra", "el lugar se mueve de noche"],
  site: ["{site.purpose} {site.age}, {site.condition}. Ahora lo ocupan {site.inhabitants}. Secreto: {site.secret}."],

  /* ---------- Encuentros por terreno ---------- */
  "enc.common": ["un buhonero con una mula coja", "una patrulla del señor", "peregrinos camino de un santuario", "un jinete herido", "un grupo de aventureros rivales", "un carro volcado", "un niño perdido", "un ermitaño que ofrece consejo", "cuervos que siguen al grupo", "un cadáver con una carta"],
  "enc.plains": ["una manada de caballos salvajes", "bandidos a caballo", "una caravana de mercaderes", "un toro enfurecido", "pastores con su rebaño"],
  "enc.farmland": ["campesinos que piden ayuda", "un espantapájaros que se mueve", "recaudadores de impuestos", "una boda en la granja", "un perro rabioso"],
  "enc.forest": ["lobos", "un oso", "leñadores asustados", "duendes traviesos", "una araña gigante", "un druida desconfiado", "cazadores furtivos"],
  "enc.jungle": ["serpientes", "una tribu recelosa", "plantas carnívoras", "un jaguar", "ruinas cubiertas de lianas", "fiebre de los pantanos"],
  "enc.hills": ["trasgos de las colinas", "un gigante dormido", "un pastor con noticias", "un desprendimiento", "un águila gigante"],
  "enc.mountains": ["un desprendimiento de rocas", "un troll de las cuevas", "enanos exploradores", "una ventisca repentina", "un wyvern", "cabras monteses"],
  "enc.tundra": ["un oso blanco", "un mamut", "cazadores de focas", "huellas de algo enorme", "un lobo blanco solitario"],
  "enc.swamp": ["sanguijuelas gigantes", "fuegos fatuos", "un hombre lagarto", "una bruja en su cabaña", "arenas movedizas", "un cocodrilo"],
  "enc.desert": ["una tormenta de arena", "nómadas", "escorpiones gigantes", "un espejismo", "un oasis ocupado", "buitres sobre un cadáver"],
  "enc.volcano": ["elementales de fuego", "gases tóxicos", "un culto del fuego", "una salamandra", "un río de lava que corta el paso"],
  "enc.coast": ["piratas desembarcando", "un naufragio", "contrabandistas", "sirenas", "cangrejos gigantes", "un pescador con noticias"],
  "enc.lake": ["una barca a la deriva", "un monstruo del lago", "pescadores", "niebla espesa sobre el agua"],
  "enc.city": ["carteristas", "una procesión", "la guardia buscando a alguien", "un pregonero con un bando", "un duelo en la plaza", "un incendio"],
  "enc.ruins": ["esqueletos que se alzan", "saqueadores", "un fantasma", "una trampa", "ratas gigantes", "un tesoro mal escondido"],

  /* ---------- Sucesos de reino (por turno) ---------- */
  "event.realm": [
    "3|Cosecha abundante en todo el reino. => stab:+3, treasury:+10",
    "2|Un festival une a la población. => stab:+4, unrest:-1",
    "2|Llegan colonos buscando tierras. => pop:+5",
    "2|Un mercader rico se instala en la capital. => treasury:+15",
    "1|Se descubre una veta de mineral. => treasury:+20",
    "2|Peregrinos traen donativos al templo. => stab:+2, treasury:+5",
    "3|Bandidos asaltan los caminos. => threat:bandits, stab:-2",
    "2|Una plaga afecta al ganado. => treasury:-10, stab:-2",
    "2|Rumores de traición en la corte. => unrest:+2",
    "1|Una epidemia se extiende por los barrios pobres. => threat:plague, pop:-5",
    "2|Lluvias torrenciales arruinan caminos. => treasury:-5",
    "1|Un noble se rebela contra la corona. => threat:rebels, unrest:+3",
    "1|Monstruos bajan de las montañas. => threat:monsters",
    "2|Una sequía amenaza las cosechas. => stab:-3, treasury:-5",
    "2|El pueblo celebra a sus gobernantes. => unrest:-2",
    "1|Un incendio destruye parte de la capital. => stab:-4, treasury:-15",
    "1|Un embajador extranjero ofrece una alianza. => stab:+2, unrest:-1",
    "1|Un culto secreto gana adeptos. => threat:cult, unrest:+1"
  ],

  /* ---------- Nombres de tiendas ---------- */
  shop: ["{inn.noun} {inn.of}", "Bazar de {name}", "Almacén {place.b}", "Tienda de {name}", "Casa {name.surname}"],

  /* ---------- Dones oscuros (pactos con un precio) ---------- */
  "gift.giver": ["una voz en un pozo seco", "un mercader sin sombra", "la reina de los cuervos", "un dios olvidado bajo la colina", "una niña que no envejece", "el espejo de una cripta", "un árbol que sangra savia negra", "un caballero con la armadura vacía"],
  "gift.boon": ["tus heridas se cierran solas mientras duermes", "ves en la oscuridad más absoluta", "una vez al día, sabes si alguien miente", "tu arma nunca se rompe ni se pierde", "los animales te obedecen sin rechistar", "puedes hablar con los muertos durante un minuto", "tus pasos no dejan rastro", "el fuego no te quema", "recuerdas todo lo que lees", "una vez por semana, rehaces una tirada fallida", "las cerraduras ceden a tu tacto", "tu voz calma a cualquier multitud"],
  "gift.price": ["cada noche olvidas un recuerdo feliz", "los niños lloran al verte", "tu reflejo actúa con un instante de retraso", "la comida te sabe a ceniza", "una vez al mes debes cumplir una orden sin preguntar", "las plantas se marchitan a tu paso", "no puedes cruzar agua corriente sin permiso", "tu nombre verdadero queda en manos de quien te lo dio", "cada herida que curas se abre en un aliado", "los perros te atacan sin motivo", "envejeces un año por cada uso", "alguien que quieres sueña contigo cada noche y despierta gritando"],
  gift: ["{gift.giver} te ofrece esto: {gift.boon}. A cambio: {gift.price}."],

  /* ---------- Escenas sin combate por terreno ---------- */
  "scene.common": ["un viejo poste indicador señala un lugar que no aparece en ningún mapa", "dos viajeros discuten a gritos por una herencia y piden un juez", "un perro sigue al grupo durante horas y luego desaparece", "encontráis un campamento abandonado con la comida aún caliente", "un pregonero anuncia una recompensa por alguien que se parece a uno de vosotros", "una carreta con una rueda rota bloquea el camino; su dueño ofrece pagar", "un cuervo deja caer un anillo a vuestros pies", "un peregrino reparte pan y pide que recéis por su hija"],
  "scene.forest": ["un círculo de setas perfectamente redondo rodea una piedra con runas", "un ciervo blanco os observa y no huye", "un leñador cuenta que los árboles se mueven de noche", "una cabaña con la puerta abierta y una tetera hirviendo, sin nadie dentro", "un claro lleno de luciérnagas a plena luz del día", "huellas descalzas que suben por el tronco de un roble", "una flauta suena entre los árboles y siempre parece estar a la misma distancia"],
  "scene.jungle": ["una estatua cubierta de lianas con la mano extendida, como pidiendo algo", "monos que imitan cada gesto del grupo", "una flor enorme que se abre al oír una canción", "un río de agua tibia lleno de peces de colores", "un explorador desorientado jura que lleva diez años buscando la salida", "tambores lejanos que callan cuando os detenéis"],
  "scene.coast": ["una botella con un mapa varada en la arena", "una ballena muerta atrae a pescadores y aves", "un faro apagado con la puerta sellada desde fuera", "unos niños construyen un barco de juguete con madera de naufragio", "la marea baja deja al descubierto un camino de piedras hacia un islote", "una anciana remienda redes y conoce a vuestro padre"],
  "scene.plains": ["una caravana ofrece llevaros a cambio de vigilar de noche", "un espantapájaros vestido con ropa de noble", "una tormenta seca de rayos ilumina una torre lejana", "rebaños sin pastor caminan todos en la misma dirección", "un mojón marca la frontera de un reino que ya no existe"],
  "scene.hills": ["un pastor toca un cuerno y le responden desde otra colina", "una cueva pequeña con pinturas de animales que ya no existen", "un túmulo con flores frescas", "piedras apiladas que marcan un camino secreto"],
  "scene.mountains": ["un puente colgante de cuerda podrida es el único paso", "un ermitaño que ofrece té a cambio de una historia", "ecos que repiten frases que nadie ha dicho", "nieve rosada que huele a hierro", "un águila sobrevuela al grupo durante todo el día"],
  "scene.swamp": ["luces flotantes sobre el agua que forman palabras", "una barca hundida a medias con un cofre atado", "una mujer canta mientras lava ropa en el agua negra", "ranas que callan todas a la vez", "un camino de tablas que alguien mantiene sin que se le vea"],
  "scene.desert": ["un oasis que sólo aparece al atardecer", "una tormenta de arena descubre una cúpula de bronce", "nómadas ofrecen agua a cambio de noticias", "huesos enormes medio enterrados forman un arco", "un espejismo muestra una ciudad que se acerca"],
  "scene.tundra": ["un mamut congelado dentro de un bloque de hielo", "auroras que parecen señalar un rumbo", "una tienda de pieles con una hoguera y nadie alrededor", "lobos blancos que acompañan al grupo sin atacar"],
  "scene.ruins": ["una puerta intacta en un muro derruido", "un mosaico que cuenta una batalla que nadie recuerda", "un anciano barre el suelo de un templo sin techo", "una campana suena sola al anochecer"],

  /* ---------- Mazmorras ---------- */
  "dungeon.builder": ["nadie: es una cueva natural", "enanos", "un culto", "un hechicero", "un rey olvidado", "bandidos", "un dragón", "los primeros habitantes de la región", "un monasterio", "un ejército en retirada"],
  "dungeon.motive": ["por codicia", "por miedo", "por fe", "por venganza", "para esconder un tesoro", "para encerrar algo", "para sobrevivir", "por orgullo"],
  "dungeon.fate": ["una plaga acabó con todos", "se inundó", "sus dueños huyeron de algo que despertaron", "fue saqueada y olvidada", "un derrumbe la dejó sellada", "sus habitantes desaparecieron una noche", "la conquistaron sus enemigos"],
  "dungeon.room": ["3|pasillo", "2|cámara", "sala de guardia", "almacén", "capilla", "cripta", "pozo", "dormitorio", "taller", "biblioteca", "sala del trono", "prisión", "cocina", "galería natural", "puente sobre un abismo"],
  "dungeon.feature": ["3|nada especial", "suelo inundado", "estatuas rotas", "un mural borroso", "telarañas espesas", "una corriente de aire frío", "un altar manchado", "huesos esparcidos", "una puerta atrancada por dentro", "musgo luminoso", "un eco extraño", "una trampa oculta"],
  "dungeon.occupant": ["4|vacía", "2|ratas o alimañas", "{threat.word}", "un guardián antiguo", "un prisionero", "un espíritu inquieto", "un explorador perdido", "una bestia dormida"],
  "dungeon.loot": ["5|nada", "{d:2d10} monedas", "un arma oxidada pero útil", "una gema", "un pergamino", "un objeto ceremonial", "provisiones", "una llave"],

  /* ---------- Sucesos de fortaleza ---------- */
  "event.stronghold": ["Un viajero pide refugio por una noche; trae noticias extrañas.", "Los criados se quejan de un ruido en el sótano.", "Un comerciante ofrece mercancía a buen precio.", "Un mensajero trae una carta de un viejo enemigo.", "Se pierde parte de las provisiones: alguien roba.", "Una tormenta daña el tejado.", "Un artesano pide trabajo a cambio de alojamiento.", "Unos aldeanos piden protección contra una bestia.", "Un trabajador encuentra un pasadizo al cavar.", "Dos criados se pelean y uno amenaza con irse.", "Llega un emisario del señor de la región exigiendo tributo.", "Una enfermedad leve se extiende entre la guardia.", "Un niño de la aldea quiere entrar al servicio de la fortaleza.", "Unos bandidos vigilan la fortaleza desde el bosque."],

  /* ---------- Trampas ---------- */
  "trap.action": ["pisar", "abrir", "tocar", "levantar", "girar", "atravesar", "tirar de", "empujar", "mirar de cerca", "sentarse en"],
  "trap.object": ["una losa suelta", "la tapa de un cofre", "una puerta", "una palanca", "una estatua", "un cadáver", "un tapiz", "un altar", "una cuerda tensa", "un charco", "una joya expuesta", "un libro abierto", "una escalera", "un pomo"],
  "trap.effect": ["salen cuchillas de las paredes", "se abre un foso con estacas", "cae una lluvia de piedras", "una nube de gas adormece la sala", "unos dardos envenenados disparan desde las grietas", "el suelo se inclina hacia un pozo", "un tronco atado al techo barre el pasillo", "las puertas se cierran y la sala empieza a llenarse de agua", "una llamarada brota del suelo", "suena una campana que despierta a los guardianes", "unas manos de piedra agarran los tobillos", "el techo baja lentamente", "una runa estalla en un rayo", "el tesoro se hunde en el suelo y desaparece", "un péndulo con hoja oscila de lado a lado", "aparece una niebla que provoca visiones"],
  "trap.sign": ["el polvo no cubre esa zona", "hay arañazos en el suelo", "se oye un mecanismo al acercarse", "huesos viejos alrededor", "un agujero diminuto en la pared", "la piedra es de otro color", "huele a aceite", "una corriente de aire sin origen", "marcas de quemaduras en el techo", "una inscripción de advertencia medio borrada"],
  "trap.bypass": ["calzar la losa con una cuña", "cortar el cable con cuidado", "decir la contraseña grabada en la entrada", "pasar por el borde, pegado a la pared", "accionar una palanca escondida tras el tapiz", "poner un peso equivalente al retirar el objeto", "tapar los agujeros con cera", "esperar a que el péndulo se detenga y contar los tiempos"],
  "trap.severity": ["4|molesta", "4|peligrosa", "2|mortal"],

  /* ---------- Historias de armas ---------- */
  "hist.weapon": ["la espada", "el hacha", "la lanza", "la maza", "la daga", "el arco", "el martillo de guerra", "la alabarda", "el estoque", "la ballesta"],
  "hist.origin": ["la forjó un herrero ciego que trabajaba de oído", "salió del fondo de un lago helado", "la hizo un aprendiz como prueba y nunca volvió a forjar", "se fundió con el hierro de las cadenas de una prisión", "la templaron en la sangre de una bestia legendaria", "cayó del cielo una noche de estrellas fugaces", "la encontraron dentro del tronco de un árbol milenario", "es copia de un arma famosa que se perdió", "la forjaron enanos para pagar una deuda", "la talló un pueblo de las montañas en un solo bloque de piedra negra"],
  "hist.owner": ["una capitana de mercenarios que nunca perdió un duelo", "un rey destronado", "un cazador de monstruos", "una sacerdotisa guerrera", "un bandido famoso por su cortesía", "un cobarde que la llevó toda su vida sin desenvainarla", "un gremio que la usaba como símbolo", "un granjero que la usó como herramienta", "un caballero que juró no matar con ella", "una espía que la escondía en su bastón"],
  "hist.deed": ["mató a un tirano en su coronación", "defendió un puente sola durante una noche entera", "partió la puerta de una fortaleza sitiada", "se usó para cometer un crimen del que culparon a un inocente", "fue premio de un torneo amañado", "decidió una batalla al caer su portador", "sirvió para sellar un pacto entre dos clanes", "pasó por las manos de siete dueños en un solo año"],
  "hist.mark": ["un nombre grabado y tachado", "una muesca por cada enemigo", "una gema rajada en el pomo", "runas que nadie sabe leer", "el filo siempre está frío", "una mancha que no se va", "un emblema de una casa extinta", "una cinta de seda muy vieja atada a la empuñadura"],
  "hist.now": ["alguien la busca para vengarse", "dicen que trae mala suerte a quien la vende", "un coleccionista pagaría el triple por ella", "su antiguo dueño quiere recuperarla", "vibra cerca de cierta clase de criaturas", "la reclama una orden religiosa", "nadie recuerda ya su historia, salvo un viejo bardo"],

  /* ---------- Mercado negro ---------- */
  "bm.item": ["un frasco con una voz atrapada que responde una pregunta al día", "un mapa de un tesoro que cambia cada vez que se mira", "una llave que abre cualquier cerradura una sola vez", "dados que siempre sacan el mismo número", "un anillo que hace olvidar la cara de quien lo lleva", "una botella de vino de una cosecha que no existe", "un huevo que nadie sabe de qué criatura es", "la escritura de una posada con un sótano muy grande", "un salvoconducto firmado por un noble muerto", "una vela que solo ilumina lo invisible", "un amuleto que atrae a los cerdos", "veneno sin olor ni sabor", "una armadura ligera robada de un templo", "un libro prohibido con las páginas cosidas", "un pájaro que repite secretos", "una moneda que siempre vuelve a su dueño", "una lista de nombres de espías", "una gema que llora cuando miente alguien cerca"],
  "bm.catch": ["es robado y su dueño lo está buscando", "funciona, pero no como dice el vendedor", "está maldito", "es falso, aunque muy bueno", "la guardia lo considera prueba de un crimen", "atrae la atención de algo peligroso", "hay que devolverlo en una fecha concreta", "no tiene trampa, sorprendentemente"],
  "bm.seller": ["un mediano con muchos bolsillos", "una anciana que sabe demasiado", "un antiguo guardia", "un encapuchado que no da su nombre", "dos hermanos que se contradicen", "un mercader extranjero", "un niño que hace de intermediario", "un sacerdote expulsado"],
  "bm.place": ["la trastienda de una carnicería", "un barco amarrado que nunca zarpa", "las cloacas, junto a la tercera rejilla", "un cementerio a medianoche", "el sótano de una casa de baños", "una carreta que cambia de calle cada noche"],

  /* ---------- Escenas inquietantes ---------- */
  "scene.dread": ["Al despertar hay huellas descalzas alrededor del campamento; nada falta, pero las mochilas están abiertas.", "Decenas de cuervos observan al grupo en silencio desde las ramas.", "La hoguera apagada se enciende sola en plena noche y se apaga cuando alguien la mira.", "Un campamento de leñadores vacío, con la comida aún caliente en los platos.", "Una niña perdida toma de la mano a uno del grupo y no dice una palabra.", "Risas de niños alrededor del fuego a medida que se consume la leña.", "Los árboles parecen haberse movido durante la noche: el sendero ya no está.", "Un espantapájaros en mitad del bosque, sin ningún campo cerca.", "Alguien llama a un personaje por su nombre desde la espesura, con la voz de un ser querido.", "Las sombras del grupo no se mueven al mismo tiempo que ellos.", "Un pozo con una cuerda que baja hacia la oscuridad y tiembla de vez en cuando.", "Todos los pájaros callan a la vez.", "Cuerdas con muñecos de paja cuelgan de las ramas.", "Una casa en un claro con una mesa puesta para tantos comensales como personajes.", "La niebla trae el sonido de una procesión que nunca llega.", "Un ciervo observa al grupo con ojos humanos.", "Marcas de garras en los troncos, demasiado altas para cualquier animal conocido.", "Una tumba recién cavada con el nombre de uno de los personajes."],

  /* ---------- Compañeros ---------- */
  "companion.name": ["Ceniza", "Brizna", "Trueno", "Canela", "Sombra", "Bruma", "Rayo", "Pimienta", "Lucero", "Garra", "Nieve", "Hollín", "Tizón", "Avellana", "Duque", "Muesca"],
  "companion.quirk": ["roba objetos brillantes", "odia el agua", "gruñe a los clérigos", "se pone celoso de otros animales", "duerme encima de quien tenga guardia", "trae regalos muertos", "no soporta las tormentas", "se hace el muerto cuando le regañan", "persigue cualquier cosa que ruede", "aúlla con la música", "solo come de la mano de su dueño", "desconfía de los extraños con sombrero"],
  "companion.scar": ["una oreja mordida", "una cicatriz en el hocico", "cojea un poco cuando hace frío", "le falta la punta de la cola", "tiene un ojo de otro color", "una calva en el lomo con forma de estrella", "marcas de una trampa en una pata", "ninguna cicatriz: es sospechosamente perfecto"],

  /* ---------- Catástrofes (con efectos sobre el reino) ---------- */
  "catastrophe": ["3|Una riada arrasa los campos junto al río. => stab:-3, pop:-3", "2|Una sequía seca los pozos y agosta la cosecha. => treasury:-15, stab:-2", "2|Una plaga de langostas devora el grano. => treasury:-12", "2|Una epidemia se extiende por los barrios pobres. => pop:-6, threat:plague", "2|Un terremoto derrumba casas y murallas. => stab:-4, pop:-2", "2|Un incendio consume medio mercado. => treasury:-10, stab:-2", "2|Bandas de saqueadores bajan de las colinas. => threat:bandits", "1|Los muertos se levantan en el viejo cementerio. => threat:undead", "1|Un profeta falso arrastra a cientos tras de sí. => unrest:+2, threat:cult", "2|Una ventisca aísla las aldeas durante semanas. => stab:-2, pop:-1", "2|El agua de los pozos aparece envenenada. => pop:-3, unrest:+1", "1|Un dragón reclama las montañas cercanas. => threat:monsters, stab:-3", "2|Una plaga de ratas estropea los graneros. => treasury:-8", "1|Desapariciones en mitad de la noche aterran a la población. => unrest:+2", "2|Un huracán destroza la costa y los barcos. => treasury:-10, pop:-2", "1|Un meteoro cae y deja un cráter humeante. => stab:-2", "2|La plaga del tizón pudre las cosechas. => treasury:-12, pop:-2", "1|Una ola de locura afecta a quien bebe de la fuente. => unrest:+2, stab:-2", "1|Un ejército extranjero cruza la frontera. => threat:invasion"],

  /* ---------- Lesiones (nombre :: efecto => días) ---------- */
  "injury": ["3|Costilla rota :: dolor al respirar; penalización en esfuerzos físicos => days:21", "3|Esguince de tobillo :: movimiento reducido a la mitad => days:7", "2|Brazo roto :: no puede usar ese brazo => days:42", "3|Corte profundo :: pierde algo de vigor cada día si no lo curan => days:10", "2|Conmoción :: penalización en tiradas de mente y percepción => days:5", "2|Ojo amoratado :: penalización en tiradas de vista => days:4", "1|Ojo perdido :: penalización permanente en tiradas de vista a distancia => days:365", "2|Quemaduras :: penalización en tiradas sociales y de destreza => days:14", "2|Dedos aplastados :: penalización en tareas delicadas => days:14", "2|Pierna herida :: no puede correr ni cabalgar a galope => days:21", "2|Hombro dislocado :: penalización con armas a dos manos => days:7", "1|Cicatriz horrible :: marca permanente; ventaja al intimidar, penalización al seducir => days:365", "2|Fiebre de herida :: agotado hasta curarse => days:6", "2|Contusiones graves :: penalización en todo esfuerzo => days:3", "1|Pesadillas :: no descansa bien; penalización a la mañana siguiente => days:10"],

  /* ---------- Maldiciones de objetos ---------- */
  "curse.effect": ["quien lo lleva no puede mentir", "susurra el nombre de su dueño a los enemigos cercanos", "hace que los animales huyan del portador", "atrae la lluvia allá donde va", "el portador olvida un recuerdo cada noche", "los objetos de plata cercanos se ennegrecen", "el portador ve a un muerto que nadie más ve", "da hambre insaciable", "los espejos no reflejan al portador", "cualquier comida que toca sabe a ceniza", "el portador siente frío aunque haga calor", "las cerraduras se atascan en su presencia", "cada vez que se usa, una moneda del portador desaparece", "el portador habla en sueños y revela secretos", "le crece el pelo de forma desmesurada", "atrae a los cuervos", "falla justo cuando más falta hace", "el portador se vuelve celoso con quien lo toque", "las plantas se marchitan a su paso", "una voz exige un sacrificio cada luna llena", "no se puede soltar: vuelve a la mano del portador", "los niños lloran al ver al portador", "el portador se vuelve muy supersticioso", "su peso se duplica de noche"],
  "curse.trigger": ["al empuñarlo por primera vez", "al caer la noche", "con luna llena", "al derramar sangre con él", "al cruzar agua corriente", "al entrar en un templo", "al decir su nombre en voz alta", "al venderlo o regalarlo", "al dormir con él cerca", "siempre"],
  "curse.removal": ["devolverlo a la tumba de la que salió", "un ritual en un templo con una ofrenda generosa", "que alguien lo acepte de buen grado", "fundirlo en la forja donde nació", "cumplir la promesa de su primer dueño", "lavarlo en un manantial sagrado", "romper un pacto antiguo", "derrotar al espíritu que lo habita", "pronunciar su nombre verdadero", "no se puede quitar: solo destruirlo"],

  /* ---------- Tramas: situaciones dramáticas ---------- */
  "plot.who": ["un noble endeudado", "una sacerdotisa ambiciosa", "un mercader viudo", "una capitana de la guardia", "un hechicero exiliado", "una heredera huida", "un viejo soldado", "un gremio de ladrones", "una bruja del pantano", "un niño con un don", "el alcalde del pueblo", "un caballero sin señor"],
  "plot.object": ["un anillo de sello", "una carta comprometedora", "un mapa", "la escritura de unas tierras", "una reliquia", "un cofre cerrado", "un niño", "un secreto de familia", "un veneno", "una corona"],
  "plot": ["{plot.who} suplica ayuda contra {plot.who2}, que le persigue.", "{plot.who} quiere vengar a un familiar muerto a manos de {plot.who2}.", "{plot.who} ha cometido un crimen sin saberlo y {plot.who2} lo sabe.", "{plot.who} debe elegir entre su deber y salvar a {plot.who2}.", "{plot.who} y {plot.who2} desean lo mismo: {plot.object}.", "{plot.who} traicionó a {plot.who2} hace años y ahora vuelve a encontrarse con él.", "{plot.who} busca {plot.object}, perdido hace generaciones.", "{plot.who} se sacrifica por una causa y necesita que alguien termine su obra.", "{plot.who} está obsesionado con {plot.who2} hasta la locura.", "{plot.who} ha perdido {plot.object} y culpa injustamente a {plot.who2}.", "{plot.who} intenta recuperar lo que le arrebató {plot.who2}.", "{plot.who} es víctima de un enigma que {plot.who2} ha planteado.", "{plot.who} descubre que {plot.who2} es en realidad un pariente perdido.", "{plot.who} se rebela contra {plot.who2}, que gobierna con mano de hierro.", "{plot.who} quiere fugarse con {plot.who2}, pero sus familias se odian.", "{plot.who} ha hecho un pacto peligroso para conseguir {plot.object}.", "{plot.who} debe esconder {plot.object} de {plot.who2}.", "{plot.who} es acusado falsamente y solo {plot.who2} conoce la verdad.", "{plot.who} intenta una empresa audaz y necesita socios: {plot.object} es la clave.", "{plot.who} se arrepiente de un error y busca reparar el daño a {plot.who2}."],

  /* ---------- Mercaderes ---------- */
  "merchant.specialty": ["bebidas y refrescos", "animales", "libros y mapas", "flores y semillas", "comida y productos del campo", "muebles y decoración", "moda refinada", "joyas y gemas", "baratijas", "cuero", "artilugios mecánicos", "armaduras", "pociones y hierbas", "ídolos y bendiciones", "instrumentos musicales", "pergaminos y tomos", "tatuajes", "herramientas de ladrón", "herramientas", "carros y monturas", "armas", "brujería"],
  "merchant.quirk": ["regatea por deporte y se ofende si no lo haces", "solo acepta trueque", "cuenta cada moneda dos veces", "regala algo a quien le cae bien", "desconfía de los elfos y los magos", "cierra en cuanto oscurece", "tiene un loro que insulta a los clientes", "habla de su difunta esposa sin parar", "presume de clientes famosos", "lleva un registro de todo lo que vende y a quién"],
  "merchant.special": ["un objeto de otro plano que no sabe qué es", "un mapa con una isla que no aparece en ningún otro", "un huevo caliente que no se enfría", "una espada con muescas de mil batallas", "un frasco con luz embotellada", "un libro escrito en una lengua muerta", "una llave sin cerradura conocida", "una armadura de tamaño de niño, finamente hecha", "una caja de música que toca una canción olvidada", "semillas de un árbol extinto"],

  /* ---------- Rasgos de ciudades ---------- */
  "settlement.industry": ["agricultura", "pesca", "minería", "tala y carpintería", "cantería", "herrería y armas", "tejidos y sedas", "cuero y curtidos", "cerveza y vino", "alfarería", "orfebrería y joyas", "construcción naval", "comercio y banca", "templos y peregrinos", "alquimia y pociones", "escribas y bibliotecas", "caballos y ganado", "sal y especias", "posadas y viajeros", "mercenarios", "investigación arcana", "contrabando"],
  "settlement.traffic": ["calles sorprendentemente vacías", "poca gente por las calles", "tráfico normal", "multitudes en las calles principales", "un hormiguero de gente", "aglomeraciones que impiden pasar"],

  /* ---------- Escenas de ciudad y de camino ---------- */
  "scene.urban": ["Un pregonero anuncia una recompensa por un criminal que se parece mucho a uno de los personajes.", "Dos vendedores ambulantes se pelean por el mejor puesto de la plaza.", "Un carro de barriles se vuelca y la calle se llena de cerveza.", "Un niño ofrece guiar al grupo por la ciudad a cambio de una moneda.", "Una procesión religiosa corta la calle durante un buen rato.", "Alguien vacía un orinal desde una ventana justo al paso del grupo.", "Un perro callejero sigue al grupo con mucha insistencia.", "Un poeta recita versos sobre una hazaña del grupo, muy exagerados.", "Unos guardias registran a todos los extranjeros en la puerta.", "Un carterista intenta probar suerte con el personaje más distraído.", "Una boda sale del templo entre vítores y pétalos.", "Un mercader grita que le han robado y señala al grupo.", "Una vieja lee el futuro por una moneda y acierta algo inquietante.", "Un cartel anuncia una justa dentro de tres días.", "Unos estudiantes discuten a voces sobre filosofía en una taberna.", "Un edificio en obras deja caer un cubo de argamasa.", "Una tienda vende 'reliquias auténticas' de un santo local.", "El olor a pan recién hecho llena toda la calle.", "Un noble pasa en litera y ordena apartar a la plebe.", "Un juglar busca voluntarios para un truco con cuchillos."],
  "scene.road": ["Un pozo en una encrucijada; se oye chapotear dentro.", "Un buey se ha quedado cojo en mitad del camino y su dueño no sabe qué hacer.", "Un árbol caído bloquea el paso.", "Un mojón ha sido pintado con una calavera roja.", "Un perro sin dueño empieza a seguir al grupo.", "Un carro de boda adornado espera junto a la cuneta, sin nadie.", "Una cuadrilla de presos repara un puente bajo vigilancia.", "Un caminante pregunta por la posada más cercana y lleva el mapa al revés.", "Un molino abandonado cruje con el viento.", "Un rebaño de cabras ocupa todo el camino.", "Un caballo ensillado y sin jinete pasa al trote, sudoroso.", "Una carreta de feria con animales exóticos se cruza con el grupo.", "Un cartel tirado avisa: 'camino cerrado por obras' (mal escrito).", "Un aventurero cansado se cose una herida junto a una valla.", "Un menhir recién levantado en una encrucijada.", "Una cometa enganchada en las ramas de un árbol.", "Un huerto de manzanos invita a coger alguna fruta.", "Unos soldados de paso piden noticias del camino que deja el grupo.", "Restos de una hoguera aún caliente junto al camino.", "Más allá de la curva, la luz de una posada promete un buen descanso."],

  /* ---------- Tesoros ---------- */
  "hoard.gem": ["un ágata", "un granate", "un trozo de ámbar", "una amatista", "una perla", "un topacio", "una esmeralda", "un zafiro", "un rubí", "un ópalo de fuego", "un diamante pequeño", "una piedra lunar"],
  "hoard.art": ["un cáliz de plata con grabados", "un tapiz con una escena de caza", "una estatuilla de marfil", "un collar de oro y esmalte", "un espejo de mano con marco de plata", "un icono religioso dorado", "un juego de ajedrez de ébano y hueso", "una máscara ceremonial", "un anillo de sello de una casa noble", "un broche con forma de dragón", "un cuerno para beber con bocal de plata", "una caja de música", "unas botas de gala bordadas", "un mapa antiguo enmarcado", "una corona de latón dorado", "una daga ceremonial con joyas"],
  "hoard.item": ["un arma de buena calidad", "una armadura ligera bien conservada", "una poción sin etiqueta", "un pergamino sellado", "un amuleto que zumba suavemente", "un anillo frío al tacto", "una varita sin marcas", "una capa que nunca se moja", "un libro de recetas alquímicas", "un instrumento musical de factura élfica", "una llave de hierro antigua", "un frasco con un líquido que brilla"]

};
