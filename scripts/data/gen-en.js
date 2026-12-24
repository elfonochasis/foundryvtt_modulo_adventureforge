/**
 * Random generator lists (English).
 * Entry format: "text", "weight|text" or "text => effects".
 * Inside a text, {key} inserts a roll on another list and {d:2d6} a dice roll.
 * The GM can replace any list from Hub → Generators → Lists.
 */
export default {
  /* ---------- Person names ---------- */
  "name.start": ["Al", "Bel", "Cor", "Dar", "El", "Fen", "Gar", "Hal", "Is", "Jor", "Ka", "Lu", "Mar", "Nor", "Os", "Per", "Ro", "Sel", "Tor", "Ul", "Val", "Yr", "Zar", "Brun", "Cas", "Dre", "Ev", "Gwen", "Ilm", "Mer"],
  "name.mid": ["", "", "", "a", "e", "i", "o", "an", "en", "ar", "or", "il", "ad", "ur"],
  "name.endM": ["ric", "dor", "mund", "win", "bert", "gar", "o", "ion", "ac", "ald", "an", "us", "ec", "im", "ol"],
  "name.endF": ["a", "ia", "wen", "eth", "ina", "ra", "ela", "ys", "is", "ana", "ilde", "ea", "et", "aine", "ra"],
  "name.surname": ["of {place}", "Coldstone", "Threerivers", "Steadyhand", "One-Eye", "Blizzard", "Blackleaf", "Bearclaw", "Miller", "Raven", "Darkvale", "Emberlive", "the Elder", "Icebreaker", "Greybeard", "Mudborn", "Highmoor", "Hammer", "Thistle", "Homeless"],

  /* ---------- Places ---------- */
  "place.a": ["Black", "Raven", "King's", "Old", "Ash", "Frost", "Wolf", "Broken", "Iron", "Deep", "Silver", "Grey", "Hanged", "High", "Willow", "Ghost", "Gold", "Friar's", "Lost", "Red"],
  "place.b": ["rock", "ford", "mount", "bridge", "tower", "well", "vale", "hill", "crag", "hollow", "meadow", "oak", "fort", "grove", "glen", "watch", "pit", "field", "ridge", "dale"],
  "place.one": ["Brumal", "Ostravia", "Calderia", "Vallenor", "Ironmere", "Murcanda", "Ventoria", "Sablon", "Duramar", "Nevadia", "Coalhurst", "Thornwick", "Orvale", "Burnholt", "Lindaris", "Rookham", "Aldoria", "Saltmarsh", "Corvaria", "Moorcrag"],
  place: ["3|{place.a}{place.b}", "2|{place.one}"],
  realm: ["3|Kingdom of {place.one}", "2|March of {place.one}", "Principality of {place.one}", "Duchy of {place.a}{place.b}", "Lordship of {place.one}", "League of {place.one}", "County of {place.one}", "Lands of {place.one}"],

  /* ---------- NPCs ---------- */
  "npc.role": ["blacksmith", "innkeeper", "gate guard", "priestess", "spice merchant", "poacher", "smuggler", "scribe", "healer", "retired mercenary", "mayor", "minstrel", "cartographer", "charcoal burner", "ruined noble", "wandering monk", "miner", "fisher", "apothecary", "guard captain", "reformed bandit", "seer", "master builder", "shepherd"],
  "npc.look": ["a scar across one brow", "calloused hands", "expensive but patched clothes", "a glass eye", "gold teeth", "ritual neck tattoos", "white hair despite being young", "a slight limp", "a hoarse voice", "the smell of smoke", "cheap jewellery everywhere", "a cloak with a scratched-out crest", "shaking hands", "a smile that never reaches the eyes"],
  "npc.trait": ["suspicious", "chatty", "generous", "greedy", "reckless", "cowardly", "devout", "cynical", "honest", "spiteful", "curious", "melancholic", "proud", "superstitious", "loyal", "a compulsive liar"],
  "npc.want": ["to pay off a debt", "to avenge a relative", "to leave town", "to find a missing sister", "to get rich", "to restore the family's honour", "to protect their people", "to uncover an ancient secret", "to be left alone", "to win the lord's favour", "to atone for a crime", "to get a rare medicine"],
  "npc.secret": ["works for a rival faction", "is an exiled noble", "killed someone years ago", "knows of an unlooted tomb", "is being blackmailed", "is a shapeshifter", "owes money to the wrong people", "hides a fugitive", "is not who they claim to be", "saw something in the woods", "worships a forbidden god", "has a stolen map"],
  "npc.quirk": ["speaks in the third person", "collects teeth", "never sits with their back to the door", "always whistles the same tune", "counts everything", "haggles over a greeting", "quotes made-up proverbs", "laughs at the worst moment", "touches an amulet when lying"],

  /* ---------- Settlements ---------- */
  "settlement.size": ["4|hamlet", "3|village", "2|town", "1|city"],
  "settlement.gov": ["an elected mayor", "a feudal lord", "a council of elders", "a merchant guild", "a temple", "a warlord", "a bandit family", "nobody: everyone for themselves", "a regent for a child", "a mercenary captain"],
  "settlement.feature": ["a very old stone bridge", "a mill that never stops", "a headless statue in the square", "blackened wooden walls", "a famous weekly market", "a well of warm water", "a huge tree in the centre", "houses carved into rock", "a ruined watchtower", "a shrine full of offerings", "a river port with barges"],
  "settlement.problem": ["wolves come down from the hills", "the harvest rotted", "children vanish at night", "two families are feuding", "the tax collector arrives in three days", "a disease is spreading", "bandits demand tribute", "the well ran dry", "the dead do not rest in the graveyard", "a dragon was seen on the peaks", "the lord died without an heir"],
  "settlement.goods": ["wool", "iron", "wine", "salt", "timber", "furs", "cheese", "pottery", "dried fish", "silver", "honey", "horses"],
  "inn.noun": ["The Griffin", "The Jug", "The Stag", "The Lance", "The Boar", "The Crown", "The Dagger", "The Wheel", "The Raven", "The Pot", "The Anvil", "The Horseshoe", "The Dragon", "The Candle"],
  "inn.of": ["of Silver", "and Smith", "Errant", "One-Eyed", "of Iron", "and Traveller", "Headless", "of Bronze", "and Hanged Man", "of Souls", "and King", "Drunk"],
  inn: ["{inn.noun} {inn.of}"],

  /* ---------- Adventure hooks ---------- */
  "hook.patron": ["an old priest", "the mayor's daughter", "a frightened merchant", "a swamp witch", "the guard captain", "a ghost", "an orphan", "a noble in a hurry", "an exiled dwarf", "the thieves' guild", "a wounded knight", "a hunters' lodge"],
  "hook.task": ["recover", "escort", "destroy", "investigate", "rescue", "steal", "deliver", "protect", "find", "seal"],
  "hook.target": ["a holy relic", "a salt caravan", "a nest of giant spiders", "the disappearance of some woodcutters", "a prisoner", "a spellbook", "a sealed message", "a cursed well", "a hero's body", "the key to a crypt", "a grain wagon", "a broken sword"],
  "hook.place": ["the ruins of {place}", "the pass of {place}", "the abandoned tower of {place}", "the mines of {place}", "the woods of {place}", "the monastery of {place}", "a cave by the river", "the old graveyard", "the island in the lake", "the ruined castle of {place}"],
  "hook.twist": ["the client lies", "another group seeks the same", "the target does not want rescuing", "there is a traitor among allies", "the place is cursed", "the object is alive", "the reward is fake", "the rival faction got there first", "it is all a trap for the party", "nothing is what it seems: it is a ritual"],
  "hook.reward": ["{d:4d10} gold coins", "a favour from the lord", "a ruined property", "a treasure map", "an ancient weapon", "a pardon for their crimes", "a minor title", "valuable information", "{d:2d6} horses", "a place in the guild"],
  hook: ["{hook.patron} asks the party to {hook.task} {hook.target} at {hook.place}."],

  /* ---------- Rumours ---------- */
  rumor: ["They say lights were seen in the old tower of {place}.", "A pedlar swears the {npc.role} of {place} {npc.secret}.", "The road to {place} is no longer safe: there are {threat.word}.", "They found silver in the mines of {place}, and now nobody comes back.", "Furs fetch a good price in {place}.", "The lord of {place} is hiring swords for a war.", "There is treasure under the altar of the shrine of {place}.", "A caravan vanished near {place} without a trace.", "In {place} the dead walk on moonless nights."],
  "threat.word": ["bandits", "wolves", "goblins", "an ogre", "undead", "a pack of wargs", "deserters", "a cult"],

  /* ---------- Factions ---------- */
  "faction.a": ["Brotherhood", "Order", "Company", "League", "Circle", "House", "Guild", "Hand", "Guard", "Flame"],
  "faction.b": ["of Dawn", "of the Black Rose", "of Iron", "of the White Raven", "of the Seven Keys", "of the Veiled Sun", "of Ash", "of the Wolf", "of the Coin", "of Silence"],
  faction: ["{faction.a} {faction.b}"],
  "faction.goal": ["control the salt trade", "overthrow the king", "wake a sleeping god", "protect the roads", "hoard relics", "avenge an old massacre", "found their own realm", "eradicate magic", "monopolise the mines", "keep the status quo"],
  "faction.method": ["bribery", "assassination", "trade", "faith and sermons", "blackmail", "mercenaries", "espionage", "charity", "forbidden magic", "marriage alliances"],

  /* ---------- Points of interest (exploration) ---------- */
  "poi.kind": ["4|ruin", "3|cave", "2|tower", "3|shrine", "3|camp", "2|dungeon", "2|monolith", "2|grave", "3|village", "1|battlefield", "2|lair", "2|spring", "1|bridge", "2|mine", "1|oddity"],
  "poi.ruin": ["Ruins of {place.one}", "The Burnt Manor", "Walls of {place.a}{place.b}", "The Fallen Fort"],
  "poi.cave": ["{poi.beast} Cave", "The Black Mouth", "Grotto of {place.one}", "Deep Chasm"],
  "poi.tower": ["The Warlock's Tower", "Watch of {place.one}", "The Hollow Tower", "Lightless Beacon"],
  "poi.shrine": ["Shrine of the Forgotten God", "Hermitage of {place.one}", "Stone Altar", "Chapel of Vows"],
  "poi.camp": ["Hunters' camp", "Shepherds' shelter", "Bandit camp", "Abandoned bivouac"],
  "poi.dungeon": ["Crypt of {place.one}", "The Catacombs", "Vault of the Nameless King", "Labyrinth of {place.one}"],
  "poi.monolith": ["Stone circle", "The Singing Menhir", "Runic Obelisk", "The Oath Stone"],
  "poi.grave": ["Warlord's Barrow", "Graveyard of {place.one}", "Mass Grave", "Sunken Mausoleum"],
  "poi.village": ["Hamlet of {place.one}", "{place.a} Farms", "{place.a}{place.b} Steading", "Woodcutters' village"],
  "poi.battlefield": ["Field of a Thousand Bones", "Plain of Defeat", "The Red Hill"],
  "poi.lair": ["{poi.beast} Den", "Nest in the Rocks", "Deep Burrow"],
  "poi.spring": ["Clearwater Spring", "Spring of {place.one}", "Hot Pools", "Eye of Water"],
  "poi.bridge": ["Troll Bridge", "Broken Bridge of {place.one}", "Stone Ford"],
  "poi.mine": ["Mine of {place.one}", "Dwarf Shafts", "Abandoned Quarry"],
  "poi.oddity": ["Hanging Tree", "Smoking Crater", "Weeping Statue", "Endless Fog"],
  "poi.beast": ["Bear", "Warg", "Basilisk", "Wyvern", "Ogre", "Troll", "White Wolf", "Worm"],
  "poi.detail": ["fresh tracks in the mud", "a campfire still warm", "symbols painted in blood", "an unnatural silence", "crows everywhere", "a door sealed with lead", "bones arranged in a spiral", "a half-burnt diary", "an old man watching who won't speak", "water flowing upwards"],
  "poi.danger": ["3|nothing in sight", "2|{threat.word}", "an ancient trap", "an imminent collapse", "poisonous gas", "a stone guardian", "a minor curse"],
  "poi.loot": ["3|nothing of value", "{d:3d6} coins", "a cut gem", "a well-kept weapon", "a scroll", "supplies for {d:1d6} days", "a map of the area", "a minor relic"],

  /* ---------- Adventure site ---------- */
  "site.age": ["built a century ago", "from the days of the Empire", "older than humankind", "raised a generation ago", "so old nobody remembers"],
  "site.purpose": ["A border fortress", "A temple", "A royal tomb", "A prison", "A mine", "A sorcerer's laboratory", "A summer palace", "A monastery", "A smugglers' hideout"],
  "site.condition": ["almost intact", "half collapsed", "flooded", "overgrown", "burnt", "half rebuilt by its new occupants"],
  "site.inhabitants": ["goblins who made it their home", "a cult performing rituals", "the ghosts of its former owners", "bandits and their prisoners", "a lone beast", "nobody... for now", "a colony of giant bats", "army deserters"],
  "site.secret": ["a passage to another region", "treasure behind a false wall", "the true owner still lives in the cellars", "a door to another plane", "a pact carved in stone", "the place moves at night"],
  site: ["{site.purpose} {site.age}, {site.condition}. Now home to {site.inhabitants}. Secret: {site.secret}."],

  /* ---------- Encounters by terrain ---------- */
  "enc.common": ["a pedlar with a lame mule", "the lord's patrol", "pilgrims heading to a shrine", "a wounded rider", "a rival adventuring party", "an overturned cart", "a lost child", "a hermit offering advice", "crows following the party", "a corpse with a letter"],
  "enc.plains": ["a herd of wild horses", "mounted bandits", "a merchant caravan", "an angry bull", "shepherds and their flock"],
  "enc.farmland": ["farmers asking for help", "a scarecrow that moves", "tax collectors", "a wedding at the farm", "a rabid dog"],
  "enc.forest": ["wolves", "a bear", "frightened woodcutters", "mischievous sprites", "a giant spider", "a wary druid", "poachers"],
  "enc.jungle": ["snakes", "a wary tribe", "carnivorous plants", "a jaguar", "vine-covered ruins", "swamp fever"],
  "enc.hills": ["hill goblins", "a sleeping giant", "a shepherd with news", "a landslide", "a giant eagle"],
  "enc.mountains": ["a rockslide", "a cave troll", "dwarf scouts", "a sudden blizzard", "a wyvern", "mountain goats"],
  "enc.tundra": ["a polar bear", "a mammoth", "seal hunters", "tracks of something huge", "a lone white wolf"],
  "enc.swamp": ["giant leeches", "will-o'-wisps", "a lizardfolk", "a witch in her hut", "quicksand", "a crocodile"],
  "enc.desert": ["a sandstorm", "nomads", "giant scorpions", "a mirage", "an occupied oasis", "vultures over a corpse"],
  "enc.volcano": ["fire elementals", "toxic fumes", "a fire cult", "a salamander", "a lava river blocking the way"],
  "enc.coast": ["pirates landing", "a shipwreck", "smugglers", "sirens", "giant crabs", "a fisher with news"],
  "enc.lake": ["a drifting boat", "a lake monster", "fishers", "thick fog on the water"],
  "enc.city": ["pickpockets", "a procession", "the watch looking for someone", "a crier with a proclamation", "a duel in the square", "a fire"],
  "enc.ruins": ["rising skeletons", "looters", "a ghost", "a trap", "giant rats", "badly hidden treasure"],

  /* ---------- Realm events (per turn) ---------- */
  "event.realm": [
    "3|A bountiful harvest across the realm. => stab:+3, treasury:+10",
    "2|A festival brings people together. => stab:+4, unrest:-1",
    "2|Settlers arrive looking for land. => pop:+5",
    "2|A rich merchant settles in the capital. => treasury:+15",
    "1|A vein of ore is discovered. => treasury:+20",
    "2|Pilgrims bring donations to the temple. => stab:+2, treasury:+5",
    "3|Bandits raid the roads. => threat:bandits, stab:-2",
    "2|A plague strikes the livestock. => treasury:-10, stab:-2",
    "2|Rumours of treason at court. => unrest:+2",
    "1|An epidemic spreads through the poor quarters. => threat:plague, pop:-5",
    "2|Torrential rain ruins the roads. => treasury:-5",
    "1|A noble rebels against the crown. => threat:rebels, unrest:+3",
    "1|Monsters come down from the mountains. => threat:monsters",
    "2|A drought threatens the crops. => stab:-3, treasury:-5",
    "2|The people cheer their rulers. => unrest:-2",
    "1|A fire destroys part of the capital. => stab:-4, treasury:-15",
    "1|A foreign envoy offers an alliance. => stab:+2, unrest:-1",
    "1|A secret cult gains followers. => threat:cult, unrest:+1"
  ],

  /* ---------- Shop names ---------- */
  shop: ["{inn.noun} {inn.of}", "{name}'s Bazaar", "{place.a} Store", "{name}'s Shop", "House {name.surname}"],

  /* ---------- Dark gifts (pacts with a price) ---------- */
  "gift.giver": ["a voice in a dry well", "a merchant with no shadow", "the queen of crows", "a forgotten god beneath the hill", "a girl who never ages", "the mirror in a crypt", "a tree that bleeds black sap", "a knight with empty armour"],
  "gift.boon": ["your wounds close while you sleep", "you see in total darkness", "once a day, you know whether someone is lying", "your weapon never breaks or gets lost", "animals obey you without question", "you can speak with the dead for one minute", "your steps leave no trail", "fire does not burn you", "you remember everything you read", "once a week, you reroll a failed roll", "locks give way to your touch", "your voice calms any crowd"],
  "gift.price": ["each night you forget a happy memory", "children cry when they see you", "your reflection lags a moment behind", "food tastes of ash", "once a month you must follow an order without asking", "plants wither as you pass", "you cannot cross running water without permission", "your true name belongs to whoever gave you this", "every wound you heal opens on an ally", "dogs attack you for no reason", "you age a year with each use", "someone you love dreams of you every night and wakes screaming"],
  gift: ["{gift.giver} offers you this: {gift.boon}. In exchange: {gift.price}."],

  /* ---------- Non-combat scenes by terrain ---------- */
  "scene.common": ["an old signpost points to a place on no map", "two travellers argue about an inheritance and want a judge", "a dog follows the party for hours, then vanishes", "you find an abandoned camp with the food still warm", "a crier announces a bounty on someone who looks like one of you", "a cart with a broken wheel blocks the road; its owner offers to pay", "a raven drops a ring at your feet", "a pilgrim shares bread and asks you to pray for his daughter"],
  "scene.forest": ["a perfect ring of mushrooms surrounds a runestone", "a white stag watches you and does not flee", "a woodcutter says the trees move at night", "a hut with an open door and a boiling kettle, nobody inside", "a clearing full of fireflies in broad daylight", "bare footprints climbing up an oak trunk", "a flute plays among the trees, always at the same distance"],
  "scene.jungle": ["a vine-covered statue with an outstretched hand, as if asking for something", "monkeys mimic every gesture of the party", "a huge flower opens when it hears a song", "a warm river full of colourful fish", "a lost explorer swears he has sought the way out for ten years", "distant drums that fall silent when you stop"],
  "scene.coast": ["a bottle with a map washed up on the sand", "a dead whale draws fishers and birds", "an unlit lighthouse with its door sealed from outside", "children build a toy ship from wreck timber", "low tide reveals a stone path to an islet", "an old woman mending nets knew your father"],
  "scene.plains": ["a caravan offers a ride in exchange for night watch", "a scarecrow dressed in noble clothes", "a dry lightning storm lights up a distant tower", "shepherdless flocks all walking the same way", "a boundary stone marks a realm that no longer exists"],
  "scene.hills": ["a shepherd blows a horn and another hill answers", "a small cave painted with animals that no longer exist", "a barrow with fresh flowers", "stacked stones marking a secret path"],
  "scene.mountains": ["a rotten rope bridge is the only way across", "a hermit offers tea in exchange for a story", "echoes repeat words nobody said", "pink snow that smells of iron", "an eagle circles the party all day"],
  "scene.swamp": ["floating lights over the water that spell words", "a half-sunk boat with a chest tied to it", "a woman sings while washing clothes in black water", "frogs that all fall silent at once", "a plank path that someone maintains unseen"],
  "scene.desert": ["an oasis that only appears at dusk", "a sandstorm uncovers a bronze dome", "nomads offer water in exchange for news", "huge half-buried bones forming an arch", "a mirage shows a city that comes closer"],
  "scene.tundra": ["a mammoth frozen inside a block of ice", "auroras that seem to point a direction", "a hide tent with a fire and nobody around", "white wolves that walk with the party without attacking"],
  "scene.ruins": ["an intact door in a collapsed wall", "a mosaic of a battle no one remembers", "an old man sweeps the floor of a roofless temple", "a bell rings by itself at nightfall"],

  /* ---------- Dungeons ---------- */
  "dungeon.builder": ["no one: it is a natural cave", "dwarves", "a cult", "a sorcerer", "a forgotten king", "bandits", "a dragon", "the region's first people", "a monastery", "a retreating army"],
  "dungeon.motive": ["out of greed", "out of fear", "out of faith", "for revenge", "to hide a treasure", "to imprison something", "to survive", "out of pride"],
  "dungeon.fate": ["a plague killed everyone", "it flooded", "its owners fled from something they woke", "it was looted and forgotten", "a collapse sealed it", "its inhabitants vanished one night", "its enemies conquered it"],
  "dungeon.room": ["3|corridor", "2|chamber", "guard room", "storeroom", "chapel", "crypt", "well", "dormitory", "workshop", "library", "throne room", "prison", "kitchen", "natural gallery", "bridge over a chasm"],
  "dungeon.feature": ["3|nothing special", "flooded floor", "broken statues", "a faded mural", "thick cobwebs", "a cold draught", "a stained altar", "scattered bones", "a door barred from inside", "glowing moss", "a strange echo", "a hidden trap"],
  "dungeon.occupant": ["4|empty", "2|rats or vermin", "{threat.word}", "an ancient guardian", "a prisoner", "a restless spirit", "a lost explorer", "a sleeping beast"],
  "dungeon.loot": ["5|nothing", "{d:2d10} coins", "a rusty but usable weapon", "a gem", "a scroll", "a ceremonial object", "supplies", "a key"],

  /* ---------- Stronghold events ---------- */
  "event.stronghold": ["A traveller asks for shelter for the night; they bring strange news.", "The servants complain about a noise in the cellar.", "A merchant offers goods at a good price.", "A messenger brings a letter from an old enemy.", "Some supplies go missing: someone is stealing.", "A storm damages the roof.", "A craftsperson asks for work in exchange for lodging.", "Villagers ask for protection against a beast.", "A worker finds a passage while digging.", "Two servants fight and one threatens to leave.", "An envoy of the regional lord demands tribute.", "A mild illness spreads among the guard.", "A village child wants to enter the stronghold's service.", "Bandits watch the stronghold from the woods."]
};
