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
    effects: [E("letter", "Todos estamos bien, aunque te echamos de menos. Vuelve cuando puedas.|We're all well, though we miss you. Come home when you can.", { ref: "Tu familia|Your family" })] },
  /* ---------------- v2.22: más acontecimientos ---------------- */
  { key: "flood", scope: "world", icon: "fa-house-flood-water", weight: 2, chance: 60, cooldown: 90, cond: { seasons: [0, 2] }, name: ["Riada", "Flood"],
    text: ["El río se desborda y anega los campos y las casas bajas de {place}.", "The river bursts its banks and floods the fields and low houses of {place}."],
    effects: [E("population", "-2", { target: "place" }), E("stability", "-3", { target: "place" }), E("market", "-10", { ref: "food", target: "supply" })] },
  { key: "locusts", scope: "world", icon: "fa-bug", weight: 1, chance: 50, cooldown: 120, cond: { seasons: [1], terrains: "plains,farmland,steppe,savanna,desert" }, name: ["Plaga de langostas", "Locust swarm"],
    text: ["Una nube de langostas oscurece el cielo de {place} y devora las cosechas.", "A cloud of locusts darkens the sky over {place} and devours the crops."],
    effects: [E("market", "-20", { ref: "food", target: "supply" }), E("stability", "-4", { target: "place" })] },
  { key: "eclipse", scope: "world", icon: "fa-circle-half-stroke", weight: 1, chance: 40, cooldown: 365, name: ["Eclipse", "Eclipse"],
    text: ["El sol se apaga a mediodía. Los templos de {place} se llenan y los cultos salen a la luz.", "The sun goes dark at noon. The temples of {place} fill up and cults come out of hiding."],
    effects: [E("threat", "", { ref: "cult", target: "place" }), E("rumor", "El eclipse abrió una grieta entre los mundos.|The eclipse opened a rift between worlds.")] },
  { key: "newMine", scope: "world", icon: "fa-gem", weight: 2, chance: 60, cooldown: 120, cond: { terrains: "hills,mountains,badlands" }, name: ["Veta de hierro", "Iron seam"],
    text: ["Los mineros de {place} encuentran una veta de hierro excelente.", "The miners of {place} strike an excellent iron seam."],
    effects: [E("market", "15", { ref: "war", target: "supply" }), E("population", "2", { target: "place" })] },
  { key: "pirates", scope: "world", icon: "fa-skull-crossbones", weight: 2, chance: 50, cooldown: 90, cond: { terrains: "coast,sea,beach" }, name: ["Piratas en la costa", "Pirates on the coast"],
    text: ["Velas negras frente a {place}: los piratas asaltan a los pescadores.", "Black sails off {place}: pirates raid the fishermen."],
    effects: [E("threat", "", { ref: "bandits", target: "place" }), E("market", "-10", { ref: "luxury", target: "supply" }), E("quest", "Velas negras sobre {place}|Black sails over {place}")] },
  { key: "miracle", scope: "world", icon: "fa-hand-sparkles", weight: 1, chance: 50, cooldown: 180, cond: { location: "settlement" }, name: ["Un milagro", "A miracle"],
    text: ["Una estatua del templo de {place} llora y los enfermos que la tocan sanan.", "A temple statue in {place} weeps, and the sick who touch it are healed."],
    effects: [E("stability", "4", { target: "place" }), E("population", "2", { target: "place" }), E("rumor", "En {place} una estatua obra milagros.|In {place} a statue works miracles.")] },
  { key: "heir", scope: "realm", icon: "fa-baby", weight: 2, chance: 60, cooldown: 365, name: ["Nace un heredero", "An heir is born"],
    text: ["Repican las campanas de {place}: {realm} tiene un heredero.", "The bells of {place} ring: {realm} has an heir."],
    effects: [E("unrest", "-2", { target: "realm" }), E("stability", "3", { target: "place" })] },
  { key: "betrayal", scope: "realm", icon: "fa-masks-theater", weight: 1, chance: 40, cooldown: 240, name: ["Traición en la corte", "Treason at court"],
    text: ["Se descubre una conspiración contra el trono de {realm}. Hay arrestos en {place}.", "A plot against the throne of {realm} is uncovered. Arrests are made in {place}."],
    effects: [E("unrest", "3", { target: "realm" }), E("quest", "Los conspiradores de {realm}|The conspirators of {realm}")] },
  { key: "famine", scope: "realm", icon: "fa-bowl-rice", weight: 1, chance: 40, cooldown: 180, cond: { seasons: [3, 0] }, name: ["Hambruna", "Famine"],
    text: ["Los graneros de {realm} se vacían antes de tiempo. El hambre llega a {place}.", "The granaries of {realm} empty too soon. Hunger reaches {place}."],
    effects: [E("unrest", "3", { target: "realm" }), E("population", "-3", { target: "place" }), E("market", "25", { ref: "food" })] },
  { key: "reform", scope: "realm", icon: "fa-scale-balanced", weight: 1, chance: 50, cooldown: 240, name: ["Reforma de leyes", "Law reform"],
    text: ["{realm} promulga un nuevo código de leyes, aplaudido en {place}.", "{realm} enacts a new law code, applauded in {place}."],
    effects: [E("unrest", "-2", { target: "realm" }), E("stability", "2", { target: "place" })] },
  { key: "caravanHire", scope: "party", icon: "fa-horse-head", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Escolta de caravana", "Caravan guard"],
    text: ["Un mercader de {place} busca escoltas para su caravana. Paga bien, si llega entera.", "A merchant in {place} needs guards for his caravan. Good pay, if it arrives intact."],
    choices: [
      { label: ["Aceptar el trabajo", "Take the job"], check: "1d20", dc: 11, effects: [E("money", "3d6*5", { target: "each" }), E("xp", "40", { target: "each" })], fail: [E("damage", "1d6", { target: "each" }), E("money", "10", { target: "each" })] },
      { label: ["Rechazarlo", "Turn it down"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "ruins", scope: "party", icon: "fa-landmark", weight: 2, chance: 100, cooldown: 30, cond: { location: "wild" }, name: ["Ruinas antiguas", "Ancient ruins"],
    text: ["Entre la vegetación asoman columnas de un templo olvidado.", "Columns of a forgotten temple peek out of the undergrowth."],
    choices: [
      { label: ["Explorarlas", "Explore them"], check: "1d20", dc: 13, effects: [E("money", "4d10", { target: "one" }), E("xp", "60", { target: "each" })], fail: [E("injury", "Pierna torcida|Twisted leg", { target: "one", amount: 5 })] },
      { label: ["Anotar el lugar", "Mark the spot"], check: "", dc: 0, effects: [E("quest", "Las ruinas de {place}|The ruins of {place}")], fail: [] }
    ] },
  { key: "duel", scope: "party", icon: "fa-khanda", weight: 1, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Un reto", "A challenge"],
    text: ["Un espadachín borracho reta al más fuerte del grupo en la plaza de {place}.", "A drunken swordsman challenges the toughest of the party in {place}'s square."],
    choices: [
      { label: ["Aceptar el duelo", "Accept the duel"], check: "1d20", dc: 12, effects: [E("reputation", "5", { target: "one" }), E("xp", "30", { target: "one" })], fail: [E("damage", "1d8", { target: "one" }), E("reputation", "-3", { target: "one" })] },
      { label: ["Invitarle a una jarra", "Buy him a drink"], check: "", dc: 0, effects: [E("money", "-1", { target: "one" }), E("rumor", "El espadachín de {place} habla de un tesoro escondido.|The swordsman of {place} talks of hidden treasure.")], fail: [] }
    ] },
  { key: "sickVillage", scope: "party", icon: "fa-head-side-cough", weight: 1, chance: 100, cooldown: 45, name: ["Aldea enferma", "Sick village"],
    text: ["En {place} la gente tose sangre y nadie sabe por qué.", "In {place} people cough blood and nobody knows why."],
    choices: [
      { label: ["Ayudar a los enfermos", "Help the sick"], check: "1d20", dc: 12, effects: [E("xp", "50", { target: "each" }), E("stability", "3", { target: "place" })], fail: [E("injury", "Tos negra|Black cough", { target: "one", amount: 6 })] },
      { label: ["Rodear la aldea", "Go around"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "lostChild", scope: "party", icon: "fa-child", weight: 1, chance: 100, cooldown: 45, name: ["Un niño perdido", "A lost child"],
    text: ["Un niño llora en el camino: se ha separado de su familia.", "A child is crying by the road: they've lost their family."],
    choices: [
      { label: ["Buscar a su familia", "Find the family"], check: "1d20", dc: 10, effects: [E("xp", "30", { target: "each" }), E("reputation", "3", { target: "each" })], fail: [E("message", "Tardáis un día en encontrarlos, pero lo conseguís.|It takes a day, but you find them.")] },
      { label: ["Llevarlo al pueblo", "Take them to town"], check: "", dc: 0, effects: [E("xp", "15", { target: "each" })], fail: [] }
    ] },
  { key: "fairyRing", scope: "party", icon: "fa-wand-magic-sparkles", weight: 1, chance: 100, cooldown: 60, cond: { terrains: "forest,jungle,taiga" }, name: ["Corro de hadas", "Fairy ring"],
    text: ["Un círculo de setas brilla a la luz de la luna. Se oye música lejana.", "A ring of mushrooms glows in the moonlight. Distant music can be heard."],
    choices: [
      { label: ["Entrar en el corro", "Step into the ring"], check: "1d20", dc: 14, effects: [E("xp", "80", { target: "one" }), E("item", "Bellota de plata|Silver acorn", { target: "one", amount: 1 })], fail: [E("message", "Despertáis tres días después, sin recuerdos.|You wake three days later with no memory.")] },
      { label: ["Dejar una ofrenda", "Leave an offering"], check: "", dc: 0, effects: [E("money", "-2", { target: "one" }), E("rumor", "Las hadas del bosque de {place} favorecen a {party}.|The fey of {place}'s woods favour {party}.")], fail: [] }
    ] },
  { key: "brokenBridge", scope: "party", icon: "fa-bridge-water", weight: 2, chance: 100, cooldown: 20, cond: { location: "wild" }, name: ["Puente roto", "Broken bridge"],
    text: ["El puente está roto y el río baja crecido.", "The bridge is broken and the river runs high."],
    choices: [
      { label: ["Vadear", "Ford it"], check: "1d20", dc: 12, effects: [], fail: [E("money", "-1d10", { target: "one" }), E("injury", "Resfriado|Chill", { target: "one", amount: 3 })] },
      { label: ["Buscar otro paso", "Find another crossing"], check: "", dc: 0, effects: [E("message", "Perdéis medio día dando un rodeo.|You lose half a day on a detour.")], fail: [] }
    ] },
  { key: "pilgrims", scope: "party", icon: "fa-person-praying", weight: 2, chance: 100, cooldown: 30, name: ["Peregrinos", "Pilgrims"],
    text: ["Un grupo de peregrinos os pide compartir el fuego esta noche.", "A band of pilgrims asks to share your fire tonight."],
    effects: [E("rumor", "Los peregrinos hablan de un santo que obra milagros cerca de {place}.|The pilgrims speak of a saint working miracles near {place}.")],
    choices: [
      { label: ["Compartir la cena", "Share supper"], check: "", dc: 0, effects: [E("xp", "10", { target: "each" })], fail: [] },
      { label: ["Hacer guardia", "Keep watch"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "blackmail", scope: "character", icon: "fa-envelope", weight: 1, chance: 100, cooldown: 120, name: ["Chantaje", "Blackmail"],
    text: ["Alguien conoce un secreto del pasado de {actor} y quiere dinero por callar.", "Someone knows a secret from {actor}'s past and wants money to keep quiet."],
    effects: [E("letter", "Sé lo que hiciste. Deja cincuenta monedas bajo el puente viejo o todos lo sabrán.|I know what you did. Leave fifty coins under the old bridge or everyone will know.", { ref: "Un amigo|A friend" })],
    choices: [
      { label: ["Pagar", "Pay"], check: "", dc: 0, effects: [E("money", "-50", { target: "actor" })], fail: [] },
      { label: ["Buscar al chantajista", "Hunt the blackmailer"], check: "1d20", dc: 13, effects: [E("xp", "60", { target: "actor" })], fail: [E("reputation", "-8", { target: "actor" })] }
    ] },
  { key: "oldFriend", scope: "character", icon: "fa-handshake", weight: 2, chance: 100, cooldown: 90, name: ["Un viejo amigo", "An old friend"],
    text: ["{actor} se cruza con un viejo compañero de armas que le debe un favor.", "{actor} runs into an old comrade who owes them a favour."],
    effects: [E("money", "2d10", { target: "actor" }), E("rumor", "El amigo de {actor} cuenta lo que se dice en la corte.|{actor}'s friend shares court gossip.")] },
  { key: "illOmen", scope: "character", icon: "fa-crow", weight: 1, chance: 100, cooldown: 60, name: ["Mal presagio", "Ill omen"],
    text: ["Un cuervo se posa en el hombro de {actor} y una vieja grita que trae la muerte.", "A crow lands on {actor}'s shoulder and an old woman cries that it brings death."],
    effects: [E("message", "Nadie quiere sentarse cerca de {actor} esta noche.|Nobody wants to sit near {actor} tonight.")] },
  { key: "bounty", scope: "character", icon: "fa-file-contract", weight: 1, chance: 100, cooldown: 120, name: ["Precio por su cabeza", "Price on their head"],
    text: ["Un cartel con el rostro de {actor} cuelga en {place}. Alguien ofrece una recompensa.", "A poster with {actor}'s face hangs in {place}. Someone offers a reward."],
    effects: [E("quest", "¿Quién quiere la cabeza de {actor}?|Who wants {actor}'s head?"), E("reputation", "-3", { target: "actor" })] },
  { key: "book", scope: "character", icon: "fa-book", weight: 2, chance: 100, cooldown: 60, cond: { location: "settlement" }, name: ["Un libro raro", "A rare book"],
    text: ["En un puesto de {place}, {actor} encuentra un tratado que creía perdido.", "At a stall in {place}, {actor} finds a treatise they thought lost."],
    choices: [
      { label: ["Comprarlo (25)", "Buy it (25)"], check: "", dc: 0, effects: [E("money", "-25", { target: "actor" }), E("xp", "75", { target: "actor" }), E("item", "Tratado antiguo|Ancient treatise", { target: "actor", amount: 1 })], fail: [] },
      { label: ["Leerlo allí mismo", "Read it on the spot"], check: "1d20", dc: 14, effects: [E("xp", "40", { target: "actor" })], fail: [E("message", "El librero os echa del puesto.|The bookseller chases you off.")] }
    ] },
  { key: "wound", scope: "character", icon: "fa-bandage", weight: 1, chance: 100, cooldown: 45, name: ["Una vieja herida", "An old wound"],
    text: ["Una vieja herida de {actor} vuelve a dolerle con el cambio de tiempo.", "An old wound of {actor}'s aches again with the change of weather."],
    effects: [E("injury", "Herida reabierta|Reopened wound", { target: "actor", amount: 3 })] },
  { key: "gift", scope: "character", icon: "fa-gift", weight: 1, chance: 100, cooldown: 90, name: ["Un regalo", "A gift"],
    text: ["Alguien a quien {actor} ayudó le envía un regalo de agradecimiento.", "Someone {actor} once helped sends a thank-you gift."],
    effects: [E("letter", "Nunca olvidaré lo que hiciste por mí. Acepta este pequeño regalo.|I'll never forget what you did for me. Please accept this small gift.", { ref: "Un desconocido agradecido|A grateful stranger" }), E("money", "3d6", { target: "actor" })] },
  { key: "dream", scope: "character", icon: "fa-eye", weight: 1, chance: 100, cooldown: 90, name: ["Un sueño revelador", "A revealing dream"],
    text: ["{actor} sueña con un lugar concreto y despierta sabiendo cómo llegar.", "{actor} dreams of a specific place and wakes knowing the way there."],
    effects: [E("quest", "El lugar del sueño de {actor}|The place in {actor}'s dream"), E("xp", "20", { target: "actor" })] },
  /* ---------------- v2.23 ---------------- */
  { key: "meteor", scope: "world", icon: "fa-meteor", weight: 1, chance: 40, cooldown: 240, cond: { location: "wild" }, name: ["Caída de un meteorito", "Meteor strike"],
    text: ["Una bola de fuego cae del cielo cerca de {place}. El cráter aún humea.", "A fireball falls from the sky near {place}. The crater still smokes."],
    effects: [E("quest", "La piedra estelar de {place}|The star-stone of {place}"), E("rumor", "La piedra caída del cielo en {place} es de hierro estelar.|The stone fallen at {place} is made of star-iron.")] },
  { key: "wildfire", scope: "world", icon: "fa-fire-flame-curved", weight: 1, chance: 50, cooldown: 120, cond: { seasons: [1], terrains: "forest,taiga,savanna,steppe" }, name: ["Incendio forestal", "Wildfire"],
    text: ["El bosque de {place} arde durante días.", "The woods of {place} burn for days."],
    effects: [E("population", "-2", { target: "place" }), E("stability", "-3", { target: "place" }), E("weather", "", { ref: "heat" })] },
  { key: "fair", scope: "world", icon: "fa-store", weight: 2, chance: 70, cooldown: 60, cond: { location: "settlement" }, name: ["Gran feria", "Great fair"],
    text: ["Mercaderes de todo el mundo montan sus puestos en la feria de {place}.", "Merchants from all over set up stalls at the fair of {place}."],
    effects: [E("market", "15", { ref: "luxury", target: "supply" }), E("market", "10", { ref: "food", target: "supply" }), E("stability", "2", { target: "place" })] },
  { key: "undeadRise", scope: "world", icon: "fa-skull", weight: 1, chance: 40, cooldown: 150, cond: { maxStability: 60 }, name: ["Los muertos se levantan", "The dead rise"],
    text: ["Las tumbas de {place} aparecen vacías una mañana.", "The graves of {place} are found empty one morning."],
    effects: [E("threat", "", { ref: "undead", target: "place" }), E("stability", "-3", { target: "place" })] },
  { key: "migrationBirds", scope: "world", icon: "fa-dove", weight: 1, chance: 60, cooldown: 120, cond: { seasons: [0, 2] }, name: ["Augurio de las aves", "Omen of the birds"],
    text: ["Bandadas enormes cruzan {place} volando al revés de lo normal.", "Huge flocks cross {place}, flying the wrong way."],
    effects: [E("rumor", "Las aves huyen de algo que viene del norte.|The birds are fleeing something coming from the north.")] },
  { key: "coronation", scope: "realm", icon: "fa-crown", weight: 1, chance: 50, cooldown: 365, name: ["Coronación", "Coronation"],
    text: ["{realm} corona a su nuevo soberano en {place} con gran pompa.", "{realm} crowns its new sovereign in {place} with great pomp."],
    effects: [E("unrest", "-3", { target: "realm" }), E("market", "15", { ref: "luxury" }), E("quest", "La coronación de {realm}|The coronation of {realm}")] },
  { key: "borderSkirmish", scope: "realm", icon: "fa-shield-halved", weight: 2, chance: 50, cooldown: 90, name: ["Escaramuzas fronterizas", "Border skirmishes"],
    text: ["Patrullas de {realm} chocan con jinetes extranjeros cerca de {place}.", "Patrols of {realm} clash with foreign riders near {place}."],
    effects: [E("unrest", "1", { target: "realm" }), E("stability", "-2", { target: "place" }), E("market", "10", { ref: "war" })] },
  { key: "plagueQuarantine", scope: "realm", icon: "fa-house-medical", weight: 1, chance: 40, cooldown: 180, name: ["Cuarentena", "Quarantine"],
    text: ["{realm} cierra las puertas de {place} por miedo a la peste.", "{realm} shuts the gates of {place} for fear of plague."],
    effects: [E("stability", "-2", { target: "place" }), E("market", "-15", { ref: "luxury", target: "supply" }), E("market", "20", { ref: "medicine" })] },
  { key: "goldenAge", scope: "realm", icon: "fa-sun", weight: 1, chance: 40, cooldown: 365, cond: { minStability: 60 }, name: ["Edad dorada", "Golden age"],
    text: ["Artistas y sabios acuden a {realm}. {place} vive años de esplendor.", "Artists and scholars flock to {realm}. {place} enjoys years of splendour."],
    effects: [E("unrest", "-2", { target: "realm" }), E("stability", "3", { target: "place" }), E("population", "3", { target: "place" })] },
  { key: "hauntedInn", scope: "party", icon: "fa-ghost", weight: 1, chance: 100, cooldown: 45, cond: { location: "settlement" }, name: ["Posada encantada", "Haunted inn"],
    text: ["La posada de {place} es barata... porque nadie aguanta una noche entera.", "The inn at {place} is cheap... because nobody lasts a whole night."],
    choices: [
      { label: ["Pasar la noche", "Stay the night"], check: "1d20", dc: 13, effects: [E("xp", "40", { target: "each" }), E("money", "2d10", { target: "one" })], fail: [E("injury", "Terror nocturno|Night terror", { target: "one", amount: 3 })] },
      { label: ["Dormir al raso", "Sleep outside"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "riddleBridge", scope: "party", icon: "fa-circle-question", weight: 1, chance: 100, cooldown: 60, cond: { location: "wild" }, name: ["El guardián del puente", "The bridge keeper"],
    text: ["Un trol sobre un puente de piedra os cierra el paso: «Responded a mi acertijo».", "A troll on a stone bridge bars your way: “Answer my riddle”."],
    choices: [
      { label: ["Responder", "Answer"], check: "1d20", dc: 13, effects: [E("xp", "50", { target: "each" }), E("item", "Moneda del trol|Troll's coin", { target: "one", amount: 1 })], fail: [E("money", "-2d6", { target: "each" })] },
      { label: ["Pagar el peaje", "Pay the toll"], check: "", dc: 0, effects: [E("money", "-5", { target: "each" })], fail: [] },
      { label: ["Pelear", "Fight"], check: "1d20", dc: 15, effects: [E("xp", "80", { target: "each" })], fail: [E("damage", "2d6", { target: "one" })] }
    ] },
  { key: "deserter", scope: "party", icon: "fa-person-running", weight: 1, chance: 100, cooldown: 45, name: ["Un desertor", "A deserter"],
    text: ["Un soldado de {realm} os suplica que no lo delatéis.", "A soldier of {realm} begs you not to turn him in."],
    choices: [
      { label: ["Ayudarle a huir", "Help him escape"], check: "", dc: 0, effects: [E("rumor", "El desertor cuenta los planes de guerra de {realm}.|The deserter reveals {realm}'s war plans."), E("reputation", "-3", { target: "each" })], fail: [] },
      { label: ["Entregarlo", "Turn him in"], check: "", dc: 0, effects: [E("money", "10", { target: "one" }), E("reputation", "3", { target: "each" })], fail: [] }
    ] },
  { key: "mushrooms", scope: "party", icon: "fa-bowl-food", weight: 2, chance: 100, cooldown: 20, cond: { terrains: "forest,jungle,swamp,taiga" }, name: ["Setas del bosque", "Forest mushrooms"],
    text: ["Encontráis un claro lleno de setas apetitosas.", "You find a clearing full of tasty-looking mushrooms."],
    choices: [
      { label: ["Cocinarlas", "Cook them"], check: "1d20", dc: 11, effects: [E("message", "Una cena excelente.|An excellent supper.")], fail: [E("injury", "Indigestión|Food poisoning", { target: "each", amount: 1 })] },
      { label: ["Venderlas en el pueblo", "Sell them in town"], check: "", dc: 0, effects: [E("money", "1d10", { target: "one" })], fail: [] }
    ] },
  { key: "smugglers", scope: "party", icon: "fa-box", weight: 1, chance: 100, cooldown: 45, cond: { terrains: "coast,beach,swamp,hills" }, name: ["Contrabandistas", "Smugglers"],
    text: ["Sorprendéis a unos contrabandistas descargando cajas a la luz de una linterna.", "You catch smugglers unloading crates by lantern light."],
    choices: [
      { label: ["Exigir una parte", "Demand a cut"], check: "1d20", dc: 13, effects: [E("money", "3d10", { target: "one" })], fail: [E("damage", "1d6", { target: "one" })] },
      { label: ["Avisar a la guardia", "Alert the guard"], check: "", dc: 0, effects: [E("reputation", "4", { target: "each" }), E("money", "15", { target: "one" })], fail: [] },
      { label: ["No haber visto nada", "See nothing"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "hermit", scope: "party", icon: "fa-hat-wizard", weight: 1, chance: 100, cooldown: 60, cond: { location: "wild" }, name: ["El ermitaño", "The hermit"],
    text: ["Un ermitaño os ofrece sopa y una profecía a cambio de compañía.", "A hermit offers soup and a prophecy in exchange for company."],
    effects: [E("rumor", "El ermitaño predice que {party} cambiará el destino de {realm}.|The hermit foretells that {party} will change the fate of {realm}.")],
    choices: [
      { label: ["Escuchar la profecía", "Hear the prophecy"], check: "", dc: 0, effects: [E("xp", "25", { target: "each" })], fail: [] }
    ] },
  { key: "stampede", scope: "party", icon: "fa-horse", weight: 1, chance: 100, cooldown: 30, cond: { terrains: "plains,steppe,savanna,grassland" }, name: ["Estampida", "Stampede"],
    text: ["El suelo retumba: una manada desbocada se os echa encima.", "The ground rumbles: a stampeding herd bears down on you."],
    choices: [
      { label: ["Apartarse a tiempo", "Get clear"], check: "1d20", dc: 12, effects: [], fail: [E("damage", "1d8", { target: "one" })] }
    ] },
  { key: "tournamentInvite", scope: "party", icon: "fa-trophy", weight: 1, chance: 100, cooldown: 60, cond: { location: "settlement" }, name: ["Torneo local", "Local tournament"],
    text: ["{place} celebra un torneo con premio en metálico.", "{place} holds a tournament with a cash prize."],
    choices: [
      { label: ["Inscribirse (10)", "Enter (10)"], check: "1d20", dc: 15, effects: [E("money", "100", { target: "one" }), E("reputation", "6", { target: "one" })], fail: [E("money", "-10", { target: "one" }), E("damage", "1d4", { target: "one" })] },
      { label: ["Apostar", "Place bets"], check: "1d20", dc: 11, effects: [E("money", "2d10", { target: "one" })], fail: [E("money", "-2d10", { target: "one" })] },
      { label: ["Mirar", "Watch"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "apprentice", scope: "character", icon: "fa-user-plus", weight: 1, chance: 100, cooldown: 120, name: ["Un aprendiz", "An apprentice"],
    text: ["Un muchacho se empeña en convertirse en aprendiz de {actor}.", "A youngster insists on becoming {actor}'s apprentice."],
    choices: [
      { label: ["Aceptarlo", "Take them on"], check: "", dc: 0, effects: [E("money", "-5", { target: "actor" }), E("reputation", "3", { target: "actor" })], fail: [] },
      { label: ["Mandarlo a casa", "Send them home"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "letterLove", scope: "character", icon: "fa-envelope-open", weight: 1, chance: 100, cooldown: 120, name: ["Un viejo amor", "An old flame"],
    text: ["Un antiguo amor de {actor} le escribe después de muchos años.", "An old flame writes to {actor} after many years."],
    effects: [E("letter", "No he dejado de pensar en ti. Estoy en apuros y no sé a quién más acudir.|I've never stopped thinking of you. I'm in trouble and don't know who else to turn to.", { ref: "Alguien de tu pasado|Someone from your past" }), E("quest", "Un viejo amor en apuros|An old flame in trouble")] },
  { key: "duelChallenge", scope: "character", icon: "fa-hand-fist", weight: 1, chance: 100, cooldown: 90, name: ["Ofensa de honor", "Matter of honour"],
    text: ["Un noble se siente ofendido por {actor} y exige satisfacción.", "A noble feels insulted by {actor} and demands satisfaction."],
    choices: [
      { label: ["Batirse en duelo", "Fight the duel"], check: "1d20", dc: 13, effects: [E("reputation", "6", { target: "actor" }), E("xp", "40", { target: "actor" })], fail: [E("damage", "1d8", { target: "actor" }), E("reputation", "-4", { target: "actor" })] },
      { label: ["Pedir disculpas", "Apologise"], check: "", dc: 0, effects: [E("reputation", "-2", { target: "actor" })], fail: [] }
    ] },
  { key: "treasureMap", scope: "character", icon: "fa-map", weight: 1, chance: 100, cooldown: 120, name: ["Un mapa en el forro", "A map in the lining"],
    text: ["Al remendar su capa, {actor} encuentra un mapa cosido en el forro.", "While mending their cloak, {actor} finds a map sewn into the lining."],
    effects: [E("quest", "El mapa de la capa de {actor}|The map in {actor}'s cloak"), E("item", "Mapa cosido|Sewn map", { target: "actor", amount: 1 })] },
  { key: "sick", scope: "character", icon: "fa-bed", weight: 1, chance: 100, cooldown: 60, name: ["Agotamiento", "Exhaustion"],
    text: ["El viaje pasa factura a {actor}: necesita descansar.", "The road takes its toll on {actor}: they need rest."],
    effects: [E("injury", "Agotamiento|Exhaustion", { target: "actor", amount: 2 })] },
  { key: "prophecy", scope: "character", icon: "fa-star-and-crescent", weight: 1, chance: 100, cooldown: 180, name: ["Una profecía", "A prophecy"],
    text: ["Una adivina toma la mano de {actor} y palidece.", "A fortune-teller takes {actor}'s hand and turns pale."],
    effects: [E("rumor", "Dicen que {actor} está marcado por el destino.|They say {actor} is marked by fate."), E("xp", "30", { target: "actor" })] },
  { key: "patron", scope: "character", icon: "fa-user-tie", weight: 1, chance: 100, cooldown: 180, cond: { location: "settlement" }, name: ["Un mecenas", "A patron"],
    text: ["Un rico comerciante de {place} se ofrece a financiar a {actor} a cambio de favores.", "A wealthy merchant of {place} offers to fund {actor} in exchange for favours."],
    choices: [
      { label: ["Aceptar", "Accept"], check: "", dc: 0, effects: [E("money", "50", { target: "actor" }), E("quest", "Los favores del mecenas|The patron's favours")], fail: [] },
      { label: ["Rechazar", "Decline"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  // v2.33: frontera y West Marches, y peligros del viaje (Wilderness Survival Guide, Book of Random Tables)
  { key: "otherMarks", scope: "party", icon: "fa-signs-post", weight: 2, chance: 100, cooldown: 20, cond: { location: "wild" }, name: ["Marcas de otro grupo", "Another group's marks"],
    text: ["Alguien ha tallado flechas en los árboles de {place}: una ruta y, al final, una advertencia rayada a cuchillo.", "Someone has carved arrows into the trees of {place}: a route and, at the end, a warning scratched with a knife."],
    choices: [
      { label: ["Seguir la ruta", "Follow the route"], check: "1d20", dc: 12, effects: [E("quest", "Lo que encontraron los otros|What the others found"), E("xp", "30", { target: "each" })], fail: [E("damage", "1d6", { target: "one" }), E("message", "La advertencia era por algo.|The warning was there for a reason.")] },
      { label: ["Dejar vuestra propia marca", "Leave your own mark"], check: "", dc: 0, effects: [E("rumor", "En {place} hay marcas de dos grupos distintos; uno avisa de peligro.|In {place} there are marks from two different groups; one warns of danger.")], fail: [] }
    ] },
  { key: "cairnNote", scope: "party", icon: "fa-monument", weight: 2, chance: 100, cooldown: 25, cond: { location: "wild" }, name: ["Mensaje en un mojón", "Note in a cairn"],
    text: ["Bajo las piedras de un mojón hay un papel encerado: «No crucéis el río de noche. Lo que vive en él no duerme».", "Under the stones of a cairn lies a waxed note: “Don't cross the river at night. What lives in it doesn't sleep”."],
    effects: [E("rumor", "Una expedición dejó escrito que algo vive en el río y no duerme.|An expedition wrote that something lives in the river and never sleeps.")] },
  { key: "lostExpedition", scope: "world", icon: "fa-person-circle-question", weight: 1, chance: 60, cooldown: 60, name: ["Una expedición que no vuelve", "An expedition that never returned"],
    text: ["Hace diez días salió un grupo hacia las tierras salvajes y no ha vuelto. Sus familias juntan una recompensa.", "Ten days ago a group set out into the wilds and hasn't come back. Their families are pooling a reward."],
    effects: [E("quest", "Buscar a la expedición perdida|Find the lost expedition"), E("rumor", "La expedición perdida llevaba un mapa que no ha visto nadie más.|The lost expedition carried a map nobody else has seen.")] },
  { key: "guideOffer", scope: "party", icon: "fa-person-hiking", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Un guía se ofrece", "A guide offers"],
    text: ["Una antigua trampera de {place} conoce los pasos de la región y se ofrece de guía. No barata.", "A former trapper from {place} knows the region's passes and offers to guide you. Not cheaply."],
    choices: [
      { label: ["Contratarla (15)", "Hire her (15)"], check: "", dc: 0, effects: [E("money", "-15", { target: "one" }), E("rumor", "La trampera dice que el atajo del barranco ahorra dos días si no llueve.|The trapper says the ravine shortcut saves two days if it doesn't rain.")], fail: [] },
      { label: ["Pedirle sólo consejo", "Just ask for advice"], check: "1d20", dc: 13, effects: [E("rumor", "La trampera avisa: los lobos de la colina han perdido el miedo.|The trapper warns: the wolves on the hill have lost their fear.")], fail: [E("message", "Se encoge de hombros: «El consejo también se paga».|She shrugs: “Advice costs money too”.")] },
      { label: ["Ir por vuestra cuenta", "Go on your own"], check: "", dc: 0, effects: [], fail: [] }
    ] },
  { key: "mapSeller", scope: "party", icon: "fa-map", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Mapas de segunda mano", "Second-hand maps"],
    text: ["En el mercado de {place} un viejo vende mapas de expediciones pasadas. Unos parecen buenos; otros, inventados.", "In the market of {place} an old man sells maps from past expeditions. Some look good; others, made up."],
    choices: [
      { label: ["Comprar el mejor (25)", "Buy the best one (25)"], check: "1d20", dc: 11, effects: [E("money", "-25", { target: "one" }), E("quest", "La ruta del mapa viejo|The old map's route")], fail: [E("money", "-25", { target: "one" }), E("message", "El mapa resulta ser de otra región.|The map turns out to be of another region.")] },
      { label: ["Mirarlos sin comprar", "Browse without buying"], check: "1d20", dc: 14, effects: [E("rumor", "En un mapa viejo aparece una torre que ya nadie recuerda.|An old map shows a tower nobody remembers.")], fail: [] }
    ] },
  { key: "avalanche", scope: "party", icon: "fa-mountain", weight: 2, chance: 100, cooldown: 30, cond: { terrains: "mountains,tundra,taiga,glacier" }, name: ["Alud", "Avalanche"],
    text: ["Un crujido sordo arriba, en la ladera: la nieve empieza a moverse.", "A dull crack above, on the slope: the snow starts to move."],
    choices: [
      { label: ["Correr ladera abajo", "Run downhill"], check: "1d20", dc: 13, effects: [E("message", "Os salváis por poco.|You barely make it.")], fail: [E("damage", "2d6", { target: "each" }), E("injury", "Contusiones graves|Severe bruising", { target: "one", amount: 3 })] },
      { label: ["Refugiarse tras una roca", "Shelter behind a rock"], check: "1d20", dc: 10, effects: [E("message", "La nieve pasa por encima. Tardáis horas en salir.|The snow passes overhead. It takes hours to dig out.")], fail: [E("damage", "1d6", { target: "each" })] }
    ] },
  { key: "sinkMud", scope: "party", icon: "fa-water", weight: 2, chance: 100, cooldown: 20, cond: { terrains: "swamp,marsh,jungle,coast" }, name: ["Fango traicionero", "Treacherous mud"],
    text: ["El suelo cede de golpe y alguien se hunde hasta la cintura en el fango.", "The ground gives way and someone sinks waist-deep in the mud."],
    choices: [
      { label: ["Tender una cuerda", "Throw a rope"], check: "1d20", dc: 9, effects: [E("message", "Sacáis a vuestro compañero, cubierto de barro.|You haul your companion out, covered in mud.")], fail: [E("damage", "1d4", { target: "one" }), E("message", "Sale, pero el fango se queda con algo de su equipo: el director decide qué.|They get out, but the mud keeps some of their gear: the GM decides what.")] },
      { label: ["Que salga solo", "Let them climb out"], check: "1d20", dc: 14, effects: [E("xp", "20", { target: "one" })], fail: [E("damage", "1d4", { target: "one" })] }
    ] },
  { key: "wreckage", scope: "party", icon: "fa-ship", weight: 1, chance: 100, cooldown: 40, cond: { location: "water" }, name: ["Restos de un naufragio", "Wreckage"],
    text: ["Flotan tablones, un barril y un cofre atado a un cabo. El escudo de la vela rota es de una casa de comerciantes.", "Planks, a barrel and a chest tied to a rope float by. The crest on the torn sail belongs to a merchant house."],
    effects: [E("money", "3d10", { target: "one" }), E("rumor", "Un barco de comerciantes se hundió sin tormenta. Alguien sabe por qué.|A merchant ship sank without a storm. Someone knows why.")] },
  { key: "frontierFort", scope: "world", icon: "fa-chess-rook", weight: 1, chance: 60, cooldown: 90, name: ["Un fortín en la frontera", "A frontier fort"],
    text: ["Un señor de la región manda levantar un fortín en el borde de las tierras salvajes. Necesita brazos y escoltas.", "A local lord orders a fort raised at the edge of the wilds. He needs labour and escorts."],
    effects: [E("stability", "1", { target: "realm" }), E("quest", "Escoltar los carros del fortín|Escort the fort's wagons")] },
  { key: "boastingRival", scope: "party", icon: "fa-beer-mug-empty", weight: 2, chance: 100, cooldown: 30, cond: { location: "settlement" }, name: ["Un grupo rival presume", "A rival group brags"],
    text: ["En la taberna de {place}, otro grupo de aventureros presume de haber llegado más lejos que nadie. Enseñan un trofeo.", "In the tavern of {place}, another adventuring band boasts they've gone further than anyone. They show off a trophy."],
    choices: [
      { label: ["Invitarles y escuchar", "Buy them a round and listen"], check: "", dc: 0, effects: [E("money", "-5", { target: "one" }), E("rumor", "El grupo rival encontró un paso bajo la montaña, pero no se atrevió a cruzarlo.|The rival band found a pass under the mountain, but didn't dare cross it.")], fail: [] },
      { label: ["Apostar a que llegáis antes", "Bet you'll get there first"], check: "", dc: 0, effects: [E("quest", "La apuesta con el grupo rival|The bet with the rival band"), E("reputation", "1", { target: "each" })], fail: [] }
    ] },
  { key: "foragedFeast", scope: "party", icon: "fa-drumstick-bite", weight: 2, chance: 100, cooldown: 20, cond: { location: "wild" }, name: ["Buena caza", "Good hunting"],
    text: ["Un ciervo despistado, setas comestibles y un arroyo limpio: esta noche se cena bien.", "A careless deer, edible mushrooms and a clear stream: tonight you eat well."],
    effects: [E("message", "Todos descansan bien esta noche.|Everyone rests well tonight.")] },
  { key: "stormShelter", scope: "party", icon: "fa-cloud-bolt", weight: 2, chance: 100, cooldown: 20, cond: { location: "wild" }, name: ["Refugio en la tormenta", "Shelter from the storm"],
    text: ["Una tormenta os obliga a refugiaros en una cueva. Al fondo, alguien ha dejado provisiones y un diario.", "A storm drives you into a cave. At the back, someone has left supplies and a diary."],
    choices: [
      { label: ["Leer el diario", "Read the diary"], check: "", dc: 0, effects: [E("rumor", "El diario de la cueva habla de una puerta de piedra que sólo se abre con lluvia.|The cave diary speaks of a stone door that only opens in the rain.")], fail: [] },
      { label: ["Llevarse las provisiones", "Take the supplies"], check: "", dc: 0, effects: [E("message", "Alguien volverá a por ellas y no las encontrará.|Someone will come back for them and find nothing.")], fail: [] }
    ] }
];
