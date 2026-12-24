/**
 * Acontecimientos de ejemplo (v2.21). Todo se puede editar en el editor de acontecimientos.
 * Campos: key, scope (world | realm | party | character), icon, weight, chance (%), cooldown (días), cond, name [es, en],
 * text [es, en], effects, choices [{ label [es, en], check, dc, effects, fail }].
 * Efecto: { type, target, value, ref, amount }. Marcadores del texto: {actor} {place} {realm} {party}.
 */
const E = (type, value = "", extra = {}) => ({ type, value: String(value), target: "", ref: "", amount: 0, ...extra });

export const LIFE_EVENTS = [
  /* ---------------- Mundo ---------------- */
  { key: "comet", scope: "world", icon: "fa-meteor", weight: 1, chance: 60, cooldown: 120, name: ["Un cometa en el cielo", "A comet in the sky"],
    text: ["Un cometa de cola verde cruza el cielo durante varias noches. Los augures discuten su significado.", "A green-tailed comet crosses the sky for several nights. Augurs argue over its meaning."],
    effects: [E("rumor", "El cometa anuncia la caída de un rey, dicen los augures.|The comet foretells a king's fall, say the augurs."), E("market", "10", { ref: "luxury" })] },
  { key: "goodHarvest", scope: "world", icon: "fa-wheat-awn", weight: 3, chance: 80, cooldown: 60, cond: { seasons: [1, 2] }, name: ["Cosecha abundante", "Bountiful harvest"],
    text: ["Los graneros de {place} rebosan: la cosecha ha sido excelente.", "The granaries of {place} overflow: the harvest has been excellent."],
    effects: [E("market", "15", { ref: "food", target: "supply" }), E("stability", "3", { target: "place" })] },
  { key: "badHarvest", scope: "world", icon: "fa-seedling", weight: 3, chance: 70, cooldown: 60, cond: { seasons: [1, 2] }, name: ["Malas cosechas", "Poor harvest"],
    text: ["La plaga del trigo y el granizo arruinan los campos de {place}. El pan sube de precio.", "Blight and hail ruin the fields of {place}. Bread prices rise."],
    effects: [E("market", "-15", { ref: "food", target: "supply" }), E("stability", "-4", { target: "place" })] },
  { key: "drought", scope: "world", icon: "fa-sun", weight: 2, chance: 60, cooldown: 90, cond: { seasons: [1] }, name: ["Sequía", "Drought"],
    text: ["No llueve desde hace semanas. Los pozos de {place} se secan.", "It hasn't rained for weeks. The wells of {place} run dry."],
    effects: [E("market", "-10", { ref: "food", target: "supply" }), E("stability", "-3", { target: "place" }), E("population", "-2", { target: "place" })] },
  { key: "harshWinter", scope: "world", icon: "fa-snowflake", weight: 2, chance: 70, cooldown: 90, cond: { seasons: [3] }, name: ["Invierno cruel", "Cruel winter"],
    text: ["Una ola de frío cubre {place} de nieve. Los caminos quedan cortados.", "A cold snap buries {place} in snow. The roads are cut off."],
    effects: [E("weather", "", { ref: "snow" }), E("stability", "-2", { target: "place" }), E("population", "-1", { target: "place" })] },
  { key: "earthquake", scope: "world", icon: "fa-house-crack", weight: 1, chance: 40, cooldown: 180, name: ["Terremoto", "Earthquake"],
    text: ["La tierra tiembla en {place}. Hay casas derrumbadas y heridos.", "The earth shakes in {place}. Houses collapse and many are hurt."],
    effects: [E("population", "-5", { target: "place" }), E("stability", "-6", { target: "place" }), E("quest", "Reconstruir {place}|Rebuild {place}")] },
  { key: "plagueOutbreak", scope: "world", icon: "fa-virus", weight: 1, chance: 40, cooldown: 120, name: ["Brote de peste", "Plague outbreak"],
    text: ["Una fiebre negra se extiende por {place}. Los curanderos no dan abasto.", "A black fever spreads through {place}. Healers can't keep up."],
    effects: [E("threat", "", { ref: "plague", target: "place" }), E("market", "25", { ref: "medicine" })] },
  { key: "pilgrimage", scope: "world", icon: "fa-person-praying", weight: 2, chance: 70, cooldown: 60, cond: { location: "settlement" }, name: ["Gran peregrinación", "Great pilgrimage"],
    text: ["Miles de peregrinos llegan a {place} para venerar una reliquia.", "Thousands of pilgrims reach {place} to venerate a relic."],
    effects: [E("stability", "3", { target: "place" }), E("market", "10", { ref: "luxury" }), E("rumor", "Dicen que la reliquia de {place} cura a los enfermos.|They say the relic of {place} heals the sick.")] },
  { key: "tradeBoom", scope: "world", icon: "fa-coins", weight: 2, chance: 70, cooldown: 45, name: ["Auge comercial", "Trade boom"],
    text: ["Una nueva ruta abre los mercados de {place} a mercaderes de lejos.", "A new route opens the markets of {place} to faraway traders."],
    effects: [E("market", "20", { ref: "luxury", target: "supply" }), E("stability", "2", { target: "place" })] },
  { key: "dragon", scope: "world", icon: "fa-dragon", weight: 1, chance: 35, cooldown: 180, cond: { terrains: "mountains,hills,volcano" }, name: ["Sombra de dragón", "Dragon's shadow"],
    text: ["Pastores de {place} juran haber visto una sombra alada enorme sobre las cumbres.", "Shepherds in {place} swear they saw a huge winged shadow over the peaks."],
    effects: [E("threat", "", { ref: "monsters", target: "place" }), E("rumor", "Un dragón ha despertado cerca de {place}.|A dragon has woken near {place}.")] },
  { key: "banditKing", scope: "world", icon: "fa-crown", weight: 1, chance: 50, cooldown: 120, cond: { maxStability: 50 }, name: ["El rey de los bandidos", "The bandit king"],
    text: ["Un caudillo une a las bandas de {place} bajo su estandarte.", "A warlord unites the gangs of {place} under one banner."],
    effects: [E("threat", "", { ref: "bandits", target: "place", amount: 2 }), E("quest", "Cabeza del rey bandido|The bandit king's head")] },
  { key: "magicAccident", scope: "world", icon: "fa-wand-sparkles", weight: 1, chance: 40, cooldown: 150, name: ["Accidente arcano", "Arcane mishap"],
    text: ["Una torre de magos estalla en luz violeta cerca de {place}. Algo ha salido de allí.", "A mage tower bursts into violet light near {place}. Something came out of it."],
    effects: [E("threat", "", { ref: "custom", target: "place" }), E("rumor", "En las ruinas de la torre de {place} quedan tesoros arcanos.|Arcane treasures remain in the ruined tower of {place}.")] },
  { key: "refugees", scope: "world", icon: "fa-people-line", weight: 2, chance: 60, cooldown: 60, cond: { location: "settlement" }, name: ["Refugiados", "Refugees"],
    text: ["Una columna de refugiados llega a {place} huyendo de la guerra.", "A column of refugees reaches {place}, fleeing war."],
    effects: [E("population", "5", { target: "place" }), E("stability", "-2", { target: "place" })] },
  { key: "cityFire", scope: "world", icon: "fa-fire", weight: 1, chance: 50, cooldown: 120, cond: { location: "settlement" }, name: ["Incendio", "Great fire"],
    text: ["Un incendio arrasa un barrio de {place}.", "A fire razes a district of {place}."],
    effects: [E("population", "-2", { target: "place" }), E("stability", "-4", { target: "place" })] },
  { key: "goldRush", scope: "world", icon: "fa-gem", weight: 1, chance: 50, cooldown: 150, cond: { terrains: "hills,mountains" }, name: ["Fiebre del oro", "Gold rush"],
    text: ["Se ha encontrado oro en {place}. Llegan buscadores de todas partes.", "Gold has been found in {place}. Prospectors pour in."],
    effects: [E("population", "4", { target: "place" }), E("stability", "-1", { target: "place" }), E("rumor", "Hay pepitas de oro en los arroyos de {place}.|There are gold nuggets in the streams of {place}.")] },
  { key: "strike", scope: "world", icon: "fa-hand", weight: 1, chance: 50, cooldown: 90, name: ["Huelga de gremios", "Guild strike"],
    text: ["Los gremios de {place} cierran sus talleres en protesta por los impuestos.", "The guilds of {place} shut their workshops to protest taxes."],
    effects: [E("market", "-15", { ref: "luxury", target: "supply" }), E("stability", "-2", { target: "place" })] },

  /* ---------------- Reinos ---------------- */
  { key: "royalWedding", scope: "realm", icon: "fa-ring", weight: 2, chance: 60, cooldown: 180, name: ["Boda real", "Royal wedding"],
    text: ["{realm} celebra una boda real en {place}. Hay fiestas en todo el reino.", "{realm} celebrates a royal wedding in {place}. The whole realm feasts."],
    effects: [E("unrest", "-2", { target: "realm" }), E("stability", "3", { target: "place" }), E("market", "10", { ref: "luxury" })] },
  { key: "assassination", scope: "realm", icon: "fa-skull", weight: 1, chance: 35, cooldown: 240, name: ["Magnicidio", "Assassination"],
    text: ["Un consejero de {realm} aparece muerto en {place}. Corren acusaciones.", "A councillor of {realm} is found dead in {place}. Accusations fly."],
    effects: [E("unrest", "4", { target: "realm" }), E("quest", "¿Quién mató al consejero?|Who killed the councillor?")] },
  { key: "succession", scope: "realm", icon: "fa-chess-king", weight: 1, chance: 30, cooldown: 365, name: ["Crisis sucesoria", "Succession crisis"],
    text: ["El heredero de {realm} es disputado por dos facciones nobles.", "Two noble factions dispute the heir of {realm}."],
    effects: [E("unrest", "3", { target: "realm" }), E("stability", "-3", { target: "place" }), E("quest", "Crisis sucesoria en {realm}|Succession crisis in {realm}")] },
  { key: "tournament", scope: "realm", icon: "fa-horse", weight: 2, chance: 60, cooldown: 120, name: ["Gran torneo", "Grand tournament"],
    text: ["{realm} convoca un torneo en {place}. Caballeros de todo el mundo acuden.", "{realm} calls a tournament in {place}. Knights come from everywhere."],
    effects: [E("stability", "2", { target: "place" }), E("quest", "Torneo de {place}|Tournament of {place}")] },
  { key: "taxRevolt", scope: "realm", icon: "fa-scale-unbalanced", weight: 1, chance: 50, cooldown: 120, name: ["Protesta por los impuestos", "Tax protest"],
    text: ["Los campesinos de {realm} se niegan a pagar el diezmo.", "The peasants of {realm} refuse to pay the tithe."],
    effects: [E("unrest", "2", { target: "realm" }), E("stability", "-3", { target: "place" })] },
  { key: "envoy", scope: "realm", icon: "fa-scroll", weight: 2, chance: 60, cooldown: 90, name: ["Embajada extranjera", "Foreign envoy"],
    text: ["Una embajada de tierras lejanas llega a la corte de {realm} con regalos exóticos.", "An embassy from distant lands reaches the court of {realm} bearing exotic gifts."],
    effects: [E("unrest", "-1", { target: "realm" }), E("market", "10", { ref: "luxury", target: "supply" })] },

  /* ---------------- Grupo ---------------- */
  { key: "merchant", scope: "party", icon: "fa-cart-flatbed", weight: 3, chance: 100, cooldown: 14, name: ["Buhonero ambulante", "Travelling pedlar"],
    text: ["Un buhonero con un carro chirriante os ofrece «un mapa auténtico de un tesoro».", "A pedlar with a creaking cart offers you “a genuine treasure map”."],
    choices: [
      { label: ["Comprar el mapa (20)", "Buy the map (20)"], check: "", dc: 0, effects: [E("money", "-20", { target: "one" }), E("quest", "El mapa del buhonero|The pedlar's map")], fail: [] },
      { label: ["Regatear", "Haggle"], check: "1d20", dc: 12, effects: [E("money", "-8", { target: "one" }), E("quest", "El mapa del buhonero|The pedlar's map")], fail: [E("message", "El buhonero se ofende y se marcha.|The pedlar takes offence and leaves.")] },
      { label: ["Seguir camino", "Move on"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "ambush", scope: "party", icon: "fa-user-ninja", weight: 3, chance: 100, cooldown: 10, cond: { location: "wild" }, name: ["Emboscada", "Ambush"],
    text: ["Unos bandidos os cortan el paso en {place}: «La bolsa o la vida».", "Bandits block your way in {place}: “Your money or your life”."],
    choices: [
      { label: ["Luchar", "Fight"], check: "1d20", dc: 12, effects: [E("money", "2d6*5", { target: "each" }), E("xp", "50", { target: "each" })], fail: [E("damage", "1d6", { target: "each" })] },
      { label: ["Pagar", "Pay"], check: "", dc: 0, effects: [E("money", "-10", { target: "each" })], fail: [] },
      { label: ["Huir", "Flee"], check: "1d20", dc: 10, effects: [E("message", "Escapáis entre la maleza.|You escape through the brush.")], fail: [E("money", "-1d10", { target: "each" }), E("damage", "1d4", { target: "one" })] }
    ] },
  { key: "lostTraveller", scope: "party", icon: "fa-person-walking-luggage", weight: 2, chance: 100, cooldown: 20, name: ["Viajero perdido", "Lost traveller"],
    text: ["Un anciano perdido os pide que lo acompañéis hasta el pueblo más cercano.", "A lost old man asks you to walk him to the nearest village."],
    choices: [
      { label: ["Ayudarle", "Help him"], check: "", dc: 0, effects: [E("xp", "25", { target: "each" }), E("rumor", "El anciano os cuenta un secreto sobre {place}.|The old man tells you a secret about {place}.")], fail: [] },
      { label: ["Indicarle el camino", "Point the way"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "abandonedCamp", scope: "party", icon: "fa-campground", weight: 2, chance: 100, cooldown: 14, cond: { location: "wild" }, name: ["Campamento abandonado", "Abandoned camp"],
    text: ["Encontráis un campamento abandonado a toda prisa. Las brasas aún humean.", "You find a hastily abandoned camp. The embers still smoke."],
    effects: [E("money", "1d20", { target: "one" }), E("rumor", "Alguien huía de algo terrible cerca de {place}.|Someone was fleeing something terrible near {place}.")] },
  { key: "festival", scope: "party", icon: "fa-masks-theater", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Fiesta local", "Local festival"],
    text: ["{place} está en fiestas: música, vino y concursos.", "{place} is celebrating: music, wine and contests."],
    choices: [
      { label: ["Unirse a la fiesta", "Join in"], check: "", dc: 0, effects: [E("money", "-5", { target: "each" }), E("xp", "15", { target: "each" })], fail: [] },
      { label: ["Concurso de fuerza", "Strength contest"], check: "1d20", dc: 14, effects: [E("money", "30", { target: "one" }), E("reputation", "5", { target: "one" })], fail: [E("message", "Quedáis en ridículo, pero os invitan a una ronda.|You make fools of yourselves, but get a round on the house.")] },
      { label: ["Pasar de largo", "Pass by"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "wanted", scope: "party", icon: "fa-file-lines", weight: 2, chance: 100, cooldown: 25, cond: { location: "settlement" }, name: ["Cartel de se busca", "Wanted poster"],
    text: ["En la plaza de {place} hay un cartel nuevo: se busca a un ladrón de reliquias.", "A new poster in {place}'s square: a relic thief is wanted."],
    effects: [E("quest", "Se busca en {place}|Wanted in {place}")] },
  { key: "shrine", scope: "party", icon: "fa-place-of-worship", weight: 2, chance: 100, cooldown: 30, cond: { location: "wild" }, name: ["Santuario olvidado", "Forgotten shrine"],
    text: ["Entre la maleza aparece un pequeño santuario con ofrendas antiguas.", "A small shrine with ancient offerings appears among the brush."],
    choices: [
      { label: ["Rezar", "Pray"], check: "1d20", dc: 11, effects: [E("xp", "50", { target: "each" })], fail: [E("injury", "Maldición menor|Minor curse", { target: "one", amount: 7 })] },
      { label: ["Llevarse las ofrendas", "Take the offerings"], check: "", dc: 0, effects: [E("money", "3d10", { target: "one" }), E("injury", "Mal de ojo|Evil eye", { target: "one", amount: 10 })], fail: [] },
      { label: ["Dejarlo estar", "Leave it"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "wolves", scope: "party", icon: "fa-paw", weight: 2, chance: 100, cooldown: 14, cond: { terrains: "forest,taiga,tundra,hills,mountains" }, name: ["Manada de lobos", "Wolf pack"],
    text: ["Aullidos en la noche: una manada de lobos rodea el campamento.", "Howls in the night: a wolf pack circles the camp."],
    choices: [
      { label: ["Hacerles frente", "Stand your ground"], check: "1d20", dc: 12, effects: [E("xp", "40", { target: "each" })], fail: [E("damage", "1d6", { target: "one" })] },
      { label: ["Avivar el fuego", "Stoke the fire"], check: "1d20", dc: 9, effects: [E("message", "Los lobos se alejan.|The wolves slink away.")], fail: [E("damage", "1d4", { target: "one" })] }
    ] },
  { key: "taxCollector", scope: "party", icon: "fa-sack-dollar", weight: 2, chance: 100, cooldown: 30, cond: { inRealm: true }, name: ["Recaudador", "Tax collector"],
    text: ["Un recaudador de {realm} exige el portazgo por cruzar sus tierras.", "A tax collector of {realm} demands a toll for crossing its lands."],
    choices: [
      { label: ["Pagar", "Pay"], check: "", dc: 0, effects: [E("money", "-1d6", { target: "each" })], fail: [] },
      { label: ["Sobornarlo", "Bribe him"], check: "1d20", dc: 13, effects: [E("money", "-2", { target: "one" })], fail: [E("money", "-2d6", { target: "each" }), E("reputation", "-5", { target: "each" })] }
    ] },
  { key: "storm", scope: "party", icon: "fa-cloud-bolt", weight: 2, chance: 100, cooldown: 14, cond: { location: "wild" }, name: ["Tormenta en el camino", "Storm on the road"],
    text: ["Una tormenta os sorprende en {place}. Hay que buscar refugio.", "A storm catches you in {place}. You must find shelter."],
    effects: [E("weather", "", { ref: "storm" })],
    choices: [
      { label: ["Buscar una cueva", "Look for a cave"], check: "1d20", dc: 11, effects: [E("message", "Encontráis una cueva seca.|You find a dry cave.")], fail: [E("injury", "Resfriado|Chill", { target: "one", amount: 4 })] },
      { label: ["Seguir bajo la lluvia", "Push on"], check: "", dc: 0, effects: [E("injury", "Resfriado|Chill", { target: "one", amount: 3 })], fail: [] }
    ] },
  { key: "bard", scope: "party", icon: "fa-guitar", weight: 2, chance: 100, cooldown: 20, cond: { location: "settlement" }, name: ["Juglar en la posada", "Minstrel at the inn"],
    text: ["Un juglar canta en la posada de {place} una balada sobre... ¡vosotros!", "A minstrel at {place}'s inn sings a ballad about... you!"],
    effects: [E("reputation", "3", { target: "each" }), E("rumor", "Se cantan baladas sobre las hazañas de {party}.|Ballads are sung about the deeds of {party}.")] },
  { key: "courtInvite", scope: "party", icon: "fa-chess-queen", weight: 1, chance: 100, cooldown: 60, cond: { location: "settlement", inRealm: true }, name: ["Invitación de la corte", "Court invitation"],
    text: ["Un heraldo os entrega una invitación sellada: la corte de {realm} quiere conoceros.", "A herald hands you a sealed invitation: the court of {realm} wishes to meet you."],
    effects: [E("quest", "Invitación de la corte de {realm}|Invitation from the court of {realm}")] },

  /* ---------------- Personaje ---------------- */
  { key: "oldDebt", scope: "character", icon: "fa-file-invoice-dollar", weight: 2, chance: 100, cooldown: 60, name: ["Una deuda olvidada", "A forgotten debt"],
    text: ["Un prestamista reconoce a {actor} y le recuerda una vieja deuda.", "A moneylender recognises {actor} and reminds them of an old debt."],
    choices: [
      { label: ["Pagar", "Pay"], check: "", dc: 0, effects: [E("money", "-2d10", { target: "actor" })], fail: [] },
      { label: ["Negarlo todo", "Deny everything"], check: "1d20", dc: 13, effects: [], fail: [E("money", "-3d10", { target: "actor" }), E("reputation", "-5", { target: "actor" })] }
    ] },
  { key: "inheritance", scope: "character", icon: "fa-envelope-open-text", weight: 1, chance: 100, cooldown: 180, name: ["Herencia", "Inheritance"],
    text: ["Un pariente lejano de {actor} ha muerto y le deja algo en su testamento.", "A distant relative of {actor} has died and left them something."],
    effects: [E("letter", "Un pariente lejano ha fallecido y te deja parte de su herencia.|A distant relative has died and left you part of their estate.", { ref: "Notario de la familia|Family notary" }), E("money", "3d10*5", { target: "actor" })] },
  { key: "admirer", scope: "character", icon: "fa-heart", weight: 1, chance: 100, cooldown: 90, name: ["Admirador secreto", "Secret admirer"],
    text: ["{actor} recibe una carta perfumada sin firma.", "{actor} receives an unsigned perfumed letter."],
    effects: [E("letter", "Desde que te vi en la plaza no puedo dejar de pensar en ti. Pronto sabrás quién soy.|Since I saw you in the square I can't stop thinking of you. Soon you'll know who I am.", { ref: "Alguien que te admira|Someone who admires you" })] },
  { key: "rival", scope: "character", icon: "fa-user-secret", weight: 1, chance: 100, cooldown: 120, name: ["Un rival", "A rival"],
    text: ["Alguien va contando por ahí que es mejor que {actor} en todo.", "Someone is telling everyone they're better than {actor} at everything."],
    effects: [E("rumor", "Un rival de {actor} lo reta en público.|A rival of {actor} challenges them in public."), E("letter", "Nos veremos pronto, y entonces quedará claro quién es el mejor.|We'll meet soon, and then it'll be clear who's best.", { ref: "Tu rival|Your rival" })] },
  { key: "fever", scope: "character", icon: "fa-temperature-high", weight: 2, chance: 100, cooldown: 45, name: ["Fiebres", "Fever"],
    text: ["{actor} se despierta sudando y con escalofríos.", "{actor} wakes up sweating and shivering."],
    choices: [
      { label: ["Resistir", "Tough it out"], check: "1d20", dc: 12, effects: [E("message", "Se le pasa en un día.|It passes in a day.")], fail: [E("injury", "Fiebre|Fever", { target: "actor", amount: 5 })] },
      { label: ["Pagar a un curandero", "Pay a healer"], check: "", dc: 0, effects: [E("money", "-10", { target: "actor" })], fail: [] }
    ] },
  { key: "luckyFind", scope: "character", icon: "fa-clover", weight: 2, chance: 100, cooldown: 30, name: ["Golpe de suerte", "Stroke of luck"],
    text: ["{actor} encuentra una bolsa olvidada en el suelo.", "{actor} finds a forgotten purse on the ground."],
    effects: [E("money", "2d6", { target: "actor" })] },
  { key: "nightmares", scope: "character", icon: "fa-moon", weight: 1, chance: 100, cooldown: 60, name: ["Pesadillas", "Nightmares"],
    text: ["{actor} sueña noche tras noche con una puerta negra que se abre.", "Night after night {actor} dreams of a black door opening."],
    effects: [E("injury", "Agotamiento|Exhaustion", { target: "actor", amount: 2 }), E("rumor", "Otros también sueñan con la puerta negra.|Others dream of the black door too.")] },
  { key: "gambling", scope: "character", icon: "fa-dice", weight: 2, chance: 100, cooldown: 20, cond: { location: "settlement" }, name: ["Partida de dados", "Game of dice"],
    text: ["En una taberna de {place} invitan a {actor} a una partida con apuestas altas.", "In a tavern in {place}, {actor} is invited to a high-stakes game."],
    choices: [
      { label: ["Apostar fuerte", "Bet big"], check: "1d20", dc: 12, effects: [E("money", "3d10", { target: "actor" })], fail: [E("money", "-3d10", { target: "actor" })] },
      { label: ["Mirar", "Just watch"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "mentor", scope: "character", icon: "fa-user-graduate", weight: 1, chance: 100, cooldown: 120, name: ["Un maestro", "A mentor"],
    text: ["Un veterano se ofrece a entrenar a {actor} a cambio de una suma.", "A veteran offers to train {actor} for a fee."],
    choices: [
      { label: ["Aceptar (50)", "Accept (50)"], check: "", dc: 0, effects: [E("money", "-50", { target: "actor" }), E("xp", "150", { target: "actor" })], fail: [] },
      { label: ["Rechazar", "Decline"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "pickpocket", scope: "character", icon: "fa-hand-holding", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Carterista", "Pickpocket"],
    text: ["Alguien choca con {actor} en el mercado de {place}.", "Someone bumps into {actor} in {place}'s market."],
    choices: [
      { label: ["Comprobar la bolsa", "Check your purse"], check: "1d20", dc: 13, effects: [E("message", "{actor} atrapa la mano del ladrón.|{actor} catches the thief's hand."), E("xp", "20", { target: "actor" })], fail: [E("money", "-1d20", { target: "actor" })] }
    ] },
  { key: "reputationUp", scope: "character", icon: "fa-star", weight: 1, chance: 100, cooldown: 60, name: ["Buena fama", "Good name"],
    text: ["La gente empieza a hablar bien de {actor}.", "People start speaking well of {actor}."],
    effects: [E("reputation", "5", { target: "actor" })] },
  { key: "familyNews", scope: "character", icon: "fa-people-roof", weight: 1, chance: 100, cooldown: 90, name: ["Noticias de casa", "News from home"],
    text: ["{actor} recibe noticias de su familia.", "{actor} gets news from home."],
    effects: [E("letter", "Todos estamos bien, aunque te echamos de menos. Vuelve cuando puedas.|We're all well, though we miss you. Come home when you can.", { ref: "Tu familia|Your family" })] }
];
