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
  "event.stronghold": ["A traveller asks for shelter for the night; they bring strange news.", "The servants complain about a noise in the cellar.", "A merchant offers goods at a good price.", "A messenger brings a letter from an old enemy.", "Some supplies go missing: someone is stealing.", "A storm damages the roof.", "A craftsperson asks for work in exchange for lodging.", "Villagers ask for protection against a beast.", "A worker finds a passage while digging.", "Two servants fight and one threatens to leave.", "An envoy of the regional lord demands tribute.", "A mild illness spreads among the guard.", "A village child wants to enter the stronghold's service.", "Bandits watch the stronghold from the woods."],

  /* ---------- Traps ---------- */
  "trap.action": ["step on", "open", "touch", "lift", "turn", "walk through", "pull", "push", "look closely at", "sit on"],
  "trap.object": ["a loose flagstone", "a chest lid", "a door", "a lever", "a statue", "a corpse", "a tapestry", "an altar", "a taut rope", "a puddle", "an exposed jewel", "an open book", "a staircase", "a doorknob"],
  "trap.effect": ["blades spring from the walls", "a spiked pit opens", "stones rain from above", "a cloud of gas puts the room to sleep", "poisoned darts fire from the cracks", "the floor tilts toward a shaft", "a log tied to the ceiling sweeps the corridor", "the doors slam and the room starts filling with water", "flames burst from the floor", "a bell rings and wakes the guardians", "stone hands grab the ankles", "the ceiling slowly lowers", "a rune bursts into lightning", "the treasure sinks into the floor and vanishes", "a bladed pendulum swings side to side", "a mist rises and brings visions"],
  "trap.sign": ["dust does not cover that spot", "there are scratches on the floor", "a mechanism clicks when you approach", "old bones lie around", "a tiny hole in the wall", "the stone is a different colour", "it smells of oil", "a draught with no source", "scorch marks on the ceiling", "a half-erased warning inscription"],
  "trap.bypass": ["wedge the flagstone", "cut the wire carefully", "speak the password carved at the entrance", "edge along the wall", "pull a lever hidden behind the tapestry", "leave an equal weight when taking the object", "plug the holes with wax", "wait for the pendulum and count the beats"],
  "trap.severity": ["4|nuisance", "4|dangerous", "2|deadly"],

  /* ---------- Weapon histories ---------- */
  "hist.weapon": ["the sword", "the axe", "the spear", "the mace", "the dagger", "the bow", "the warhammer", "the halberd", "the rapier", "the crossbow"],
  "hist.origin": ["a blind smith forged it by ear", "it came from the bottom of a frozen lake", "an apprentice made it as a test and never forged again", "it was melted from the chains of a prison", "it was quenched in the blood of a legendary beast", "it fell from the sky on a night of shooting stars", "it was found inside the trunk of an ancient tree", "it is a copy of a famous weapon now lost", "dwarves forged it to settle a debt", "a mountain people carved it from a single block of black stone"],
  "hist.owner": ["a mercenary captain who never lost a duel", "a deposed king", "a monster hunter", "a warrior priestess", "a bandit famous for his courtesy", "a coward who carried it all his life without drawing it", "a guild that used it as its symbol", "a farmer who used it as a tool", "a knight who swore never to kill with it", "a spy who hid it in her walking stick"],
  "hist.deed": ["killed a tyrant at his coronation", "held a bridge alone through a whole night", "split the gate of a besieged fortress", "was used in a crime an innocent was blamed for", "was the prize of a rigged tournament", "decided a battle when its bearer fell", "sealed a pact between two clans", "passed through seven owners in a single year"],
  "hist.mark": ["a name engraved and scratched out", "a notch for every foe", "a cracked gem in the pommel", "runes nobody can read", "the edge is always cold", "a stain that never goes", "the crest of an extinct house", "a very old silk ribbon tied to the grip"],
  "hist.now": ["someone seeks it for revenge", "they say it brings bad luck to whoever sells it", "a collector would pay triple for it", "its former owner wants it back", "it hums near a certain kind of creature", "a religious order claims it", "nobody remembers its story, except an old bard"],

  /* ---------- Black market ---------- */
  "bm.item": ["a flask with a trapped voice that answers one question a day", "a treasure map that changes every time you look", "a key that opens any lock once", "dice that always roll the same number", "a ring that makes people forget the wearer's face", "a bottle from a vintage that never existed", "an egg nobody can identify", "the deed to an inn with a very large cellar", "a safe-conduct signed by a dead noble", "a candle that only lights the invisible", "an amulet that attracts pigs", "odourless, tasteless poison", "light armour stolen from a temple", "a forbidden book with its pages sewn shut", "a bird that repeats secrets", "a coin that always returns to its owner", "a list of spies' names", "a gem that weeps when someone nearby lies"],
  "bm.catch": ["it is stolen and its owner is looking for it", "it works, but not as the seller says", "it is cursed", "it is fake, though very good", "the watch considers it evidence of a crime", "it draws the attention of something dangerous", "it must be returned by a certain date", "there is no catch, surprisingly"],
  "bm.seller": ["a halfling with many pockets", "an old woman who knows too much", "a former guard", "a hooded figure who gives no name", "two siblings who contradict each other", "a foreign merchant", "a child acting as go-between", "an expelled priest"],
  "bm.place": ["the back room of a butcher's", "a moored ship that never sails", "the sewers, by the third grate", "a graveyard at midnight", "the cellar of a bathhouse", "a cart that changes street every night"],

  /* ---------- Unsettling scenes ---------- */
  "scene.dread": ["On waking there are bare footprints all around the camp; nothing is missing, but the packs are open.", "Dozens of crows watch the party in silence from the branches.", "The dead campfire relights itself at night and goes out when someone looks at it.", "An empty woodcutters' camp, with food still warm on the plates.", "A lost girl takes one of the party by the hand and says not a word.", "Children's laughter circles the fire as the wood burns down.", "The trees seem to have moved overnight: the path is gone.", "A scarecrow in the middle of the forest, with no field nearby.", "Someone calls a character by name from the thicket, with the voice of a loved one.", "The party's shadows do not move in time with them.", "A well with a rope going down into the dark that trembles now and then.", "All the birds fall silent at once.", "Strings of straw dolls hang from the branches.", "A house in a clearing with a table set for as many as there are characters.", "The fog carries the sound of a procession that never arrives.", "A stag watches the party with human eyes.", "Claw marks on the trunks, too high for any known animal.", "A freshly dug grave bearing the name of one of the characters."],

  /* ---------- Companions ---------- */
  "companion.name": ["Ash", "Wisp", "Thunder", "Cinnamon", "Shadow", "Mist", "Bolt", "Pepper", "Star", "Claw", "Snow", "Soot", "Ember", "Hazel", "Duke", "Notch"],
  "companion.quirk": ["steals shiny things", "hates water", "growls at priests", "gets jealous of other animals", "sleeps on whoever is on watch", "brings dead gifts", "cannot stand storms", "plays dead when scolded", "chases anything that rolls", "howls along with music", "only eats from its owner's hand", "distrusts strangers in hats"],
  "companion.scar": ["a bitten ear", "a scar on the muzzle", "limps a little in the cold", "the tip of its tail is missing", "one eye of a different colour", "a star-shaped bald patch on its back", "trap marks on one leg", "no scars at all: suspiciously perfect"],

  /* ---------- Catastrophes (with kingdom effects) ---------- */
  "catastrophe": ["3|A flood sweeps the fields by the river. => stab:-3, pop:-3", "2|A drought dries the wells and withers the harvest. => treasury:-15, stab:-2", "2|A plague of locusts devours the grain. => treasury:-12", "2|An epidemic spreads through the poor quarters. => pop:-6, threat:plague", "2|An earthquake brings down houses and walls. => stab:-4, pop:-2", "2|A fire consumes half the market. => treasury:-10, stab:-2", "2|Raiding bands come down from the hills. => threat:bandits", "1|The dead rise in the old graveyard. => threat:undead", "1|A false prophet leads hundreds astray. => unrest:+2, threat:cult", "2|A blizzard cuts off the villages for weeks. => stab:-2, pop:-1", "2|The well water turns out to be poisoned. => pop:-3, unrest:+1", "1|A dragon claims the nearby mountains. => threat:monsters, stab:-3", "2|A swarm of rats spoils the granaries. => treasury:-8", "1|Disappearances in the dead of night terrify the people. => unrest:+2", "2|A hurricane wrecks the coast and the ships. => treasury:-10, pop:-2", "1|A meteor falls and leaves a smoking crater. => stab:-2", "2|Blight rots the crops. => treasury:-12, pop:-2", "1|A wave of madness strikes whoever drinks from the fountain. => unrest:+2, stab:-2", "1|A foreign army crosses the border. => threat:invasion"],

  /* ---------- Injuries (name :: effect => days) ---------- */
  "injury": ["3|Broken rib :: painful breathing; penalty on physical exertion => days:21", "3|Sprained ankle :: movement halved => days:7", "2|Broken arm :: cannot use that arm => days:42", "3|Deep cut :: loses some vigour each day unless treated => days:10", "2|Concussion :: penalty on mind and perception rolls => days:5", "2|Black eye :: penalty on sight rolls => days:4", "1|Lost eye :: permanent penalty on long-range sight rolls => days:365", "2|Burns :: penalty on social and dexterity rolls => days:14", "2|Crushed fingers :: penalty on delicate tasks => days:14", "2|Wounded leg :: cannot run or gallop => days:21", "2|Dislocated shoulder :: penalty with two-handed weapons => days:7", "1|Horrible scar :: permanent mark; advantage to intimidate, penalty to charm => days:365", "2|Wound fever :: exhausted until healed => days:6", "2|Heavy bruising :: penalty on every exertion => days:3", "1|Nightmares :: poor rest; penalty the next morning => days:10"],

  /* ---------- Item curses ---------- */
  "curse.effect": ["the bearer cannot lie", "it whispers its owner's name to nearby enemies", "animals flee from the bearer", "it draws rain wherever it goes", "the bearer forgets a memory every night", "nearby silver turns black", "the bearer sees a dead person nobody else sees", "it causes insatiable hunger", "mirrors do not reflect the bearer", "any food it touches tastes of ash", "the bearer feels cold even in the heat", "locks jam in its presence", "each time it is used, one of the bearer's coins vanishes", "the bearer talks in their sleep and reveals secrets", "the bearer's hair grows wildly", "it attracts crows", "it fails exactly when it is needed most", "the bearer grows jealous of anyone who touches it", "plants wither in its path", "a voice demands a sacrifice every full moon", "it cannot be dropped: it returns to the bearer's hand", "children cry on seeing the bearer", "the bearer becomes deeply superstitious", "its weight doubles at night"],
  "curse.trigger": ["when first wielded", "at nightfall", "under a full moon", "when it sheds blood", "when crossing running water", "on entering a temple", "when its name is spoken aloud", "when sold or given away", "when sleeping near it", "always"],
  "curse.removal": ["return it to the tomb it came from", "a ritual in a temple with a generous offering", "someone accepting it willingly", "melting it in the forge where it was made", "keeping its first owner's promise", "washing it in a sacred spring", "breaking an ancient pact", "defeating the spirit that dwells in it", "speaking its true name", "it cannot be lifted: only destroyed"],

  /* ---------- Plots: dramatic situations ---------- */
  "plot.who": ["an indebted noble", "an ambitious priestess", "a widowed merchant", "a captain of the watch", "an exiled sorcerer", "a runaway heiress", "an old soldier", "a thieves' guild", "a swamp witch", "a gifted child", "the village mayor", "a knight without a lord"],
  "plot.object": ["a signet ring", "a compromising letter", "a map", "the deed to some lands", "a relic", "a locked chest", "a child", "a family secret", "a poison", "a crown"],
  "plot": ["{plot.who} begs for help against {plot.who2}, who is hunting them.", "{plot.who} wants to avenge a relative killed by {plot.who2}.", "{plot.who} committed a crime unknowingly and {plot.who2} knows it.", "{plot.who} must choose between duty and saving {plot.who2}.", "{plot.who} and {plot.who2} want the same thing: {plot.object}.", "{plot.who} betrayed {plot.who2} years ago and now meets them again.", "{plot.who} seeks {plot.object}, lost for generations.", "{plot.who} sacrifices themselves for a cause and needs someone to finish their work.", "{plot.who} is obsessed with {plot.who2} to the point of madness.", "{plot.who} has lost {plot.object} and wrongly blames {plot.who2}.", "{plot.who} tries to recover what {plot.who2} took from them.", "{plot.who} is caught in a riddle set by {plot.who2}.", "{plot.who} discovers that {plot.who2} is a long-lost relative.", "{plot.who} rebels against {plot.who2}, who rules with an iron fist.", "{plot.who} wants to elope with {plot.who2}, but their families hate each other.", "{plot.who} made a dangerous pact to get {plot.object}.", "{plot.who} must hide {plot.object} from {plot.who2}.", "{plot.who} is falsely accused and only {plot.who2} knows the truth.", "{plot.who} attempts a daring venture and needs partners: {plot.object} is the key.", "{plot.who} regrets a mistake and seeks to make amends to {plot.who2}."],

  /* ---------- Merchants ---------- */
  "merchant.specialty": ["drinks and refreshments", "animals", "books and maps", "flowers and seeds", "food and farm produce", "furniture and decor", "fine fashion", "jewellery and gems", "knick-knacks", "leather", "mechanical contraptions", "armour", "potions and herbs", "idols and blessings", "musical instruments", "scrolls and tomes", "tattoos", "thieves' tools", "tools", "carts and mounts", "weapons", "witchcraft"],
  "merchant.quirk": ["haggles for sport and is offended if you don't", "only accepts barter", "counts every coin twice", "gives a gift to anyone they like", "distrusts elves and wizards", "closes as soon as it gets dark", "has a parrot that insults customers", "talks endlessly about their late wife", "boasts of famous customers", "keeps a ledger of everything sold and to whom"],
  "merchant.special": ["an otherworldly object they cannot identify", "a map showing an island found on no other", "a warm egg that never cools", "a sword notched by a thousand battles", "a jar of bottled light", "a book in a dead language", "a key with no known lock", "a finely made child-sized armour", "a music box that plays a forgotten song", "seeds of an extinct tree"],

  /* ---------- City features ---------- */
  "settlement.industry": ["farming", "fishing", "mining", "logging and carpentry", "stonework", "smithing and weapons", "textiles and silks", "leather and tanning", "beer and wine", "pottery", "goldsmithing and jewellery", "shipbuilding", "trade and banking", "temples and pilgrims", "alchemy and potions", "scribes and libraries", "horses and cattle", "salt and spices", "inns and travellers", "mercenaries", "arcane research", "smuggling"],
  "settlement.traffic": ["surprisingly empty streets", "few people about", "regular traffic", "crowds on the main streets", "bustling like an anthill", "crowds too thick to pass"],

  /* ---------- City and road scenes ---------- */
  "scene.urban": ["A crier announces a reward for a criminal who looks a lot like one of the characters.", "Two street vendors fight over the best spot in the square.", "A cart of barrels overturns and the street fills with beer.", "A child offers to guide the party around the city for a coin.", "A religious procession blocks the street for quite a while.", "Someone empties a chamber pot from a window just as the party passes.", "A stray dog follows the party very insistently.", "A poet recites verses about one of the party's deeds, wildly exaggerated.", "Guards search every foreigner at the gate.", "A pickpocket tries their luck with the most distracted character.", "A wedding leaves the temple amid cheers and petals.", "A merchant shouts that he's been robbed and points at the party.", "An old woman reads fortunes for a coin and gets something unsettlingly right.", "A poster announces a joust in three days.", "Students argue loudly about philosophy in a tavern.", "A building under construction drops a bucket of mortar.", "A shop sells 'authentic relics' of a local saint.", "The smell of fresh bread fills the whole street.", "A noble passes in a litter and orders the rabble aside.", "A juggler looks for volunteers for a knife trick."],
  "scene.road": ["A well at a crossroads; something splashes inside.", "An ox has gone lame in the middle of the road and its owner is at a loss.", "A fallen tree blocks the way.", "A milestone has been painted with a red skull.", "A stray dog starts following the party.", "A decorated wedding cart waits by the ditch, with nobody around.", "A chain gang repairs a bridge under guard.", "A walker asks for the nearest inn while holding the map upside down.", "An abandoned windmill creaks in the wind.", "A herd of goats fills the whole road.", "A saddled, riderless horse trots past, lathered in sweat.", "A circus wagon full of exotic animals passes the party.", "A fallen sign warns: 'road closd for werks'.", "A weary adventurer stitches a wound by a fence.", "A freshly raised standing stone at a crossroads.", "A kite stuck in the branches of a tree.", "An apple orchard tempts the party to pick some fruit.", "Passing soldiers ask for news of the road the party left.", "The remains of a still-warm campfire by the road.", "Beyond the bend, the light of an inn promises a good rest."],

  /* ---------- Treasure ---------- */
  "hoard.gem": ["an agate", "a garnet", "a piece of amber", "an amethyst", "a pearl", "a topaz", "an emerald", "a sapphire", "a ruby", "a fire opal", "a small diamond", "a moonstone"],
  "hoard.art": ["an engraved silver chalice", "a tapestry with a hunting scene", "an ivory statuette", "a gold and enamel necklace", "a silver-framed hand mirror", "a gilded religious icon", "an ebony and bone chess set", "a ceremonial mask", "a noble house's signet ring", "a dragon-shaped brooch", "a silver-rimmed drinking horn", "a music box", "embroidered dress boots", "a framed antique map", "a gilded brass crown", "a jewelled ceremonial dagger"],
  "hoard.item": ["a quality weapon", "well-kept light armour", "an unlabelled potion", "a sealed scroll", "an amulet that hums softly", "a ring cold to the touch", "an unmarked wand", "a cloak that never gets wet", "a book of alchemical recipes", "an elven-made musical instrument", "an old iron key", "a flask of glowing liquid"],
  "bounty.t1": ["dire wolf => part:fang", "giant boar => part:tusk", "cave spider => part:silk gland", "giant rat => part:tail", "huge bat => part:wing", "venomous snake => part:venom gland", "giant centipede => part:mandible", "goblin => part:ear"],
  "bounty.t2": ["owlbear => part:feather", "rock lizard => part:scale", "young griffon => part:feather", "giant crocodile => part:hide", "ogre => part:tooth", "basilisk => part:eye", "harpy => part:talon", "giant scorpion => part:stinger"],
  "bounty.t3": ["manticore => part:spike", "troll => part:heart", "chimera => part:horn", "wyvern => part:stinger", "sand worm => part:tooth", "hydra => part:head", "gorgon => part:plate", "naga => part:scale"],
  "bounty.t4": ["young dragon => part:scale", "behir => part:fang", "purple worm => part:stinger", "roc => part:feather", "iron golem => part:core", "elder vampire => part:fang", "frost giant => part:heart", "young kraken => part:tentacle"],
  "bounty.patron": ["the alchemists' guild", "a renowned smith", "the village healer", "an eccentric collector", "the lord's master of the hunt", "a tower wizard", "the tanners' brotherhood", "a curio dealer", "the temple, for a rite", "a court tailor"],
  "bounty.why": ["for a potion that allows no substitute", "to forge a commissioned weapon", "for a study years in the making", "for a ceremony at the end of the moon", "because the last batch arrived rotten", "to cure an important patient", "for a trophy to hang in a hall", "for a dye that only comes from there"],
  "bounty.condition": ["whole and uncut", "fresh: within three days", "from an adult", "with no trace of fire", "packed in salt", "from a male; the female won't do", "the more the better: paid per piece", "with proof of where it was hunted"],
  "castle.type": ["a lone keep", "a motte and palisade", "a concentric fortress", "a crag castle on a cliff", "a fortified palace", "a border fort", "a castle on a lake island", "a walled monastery", "a fort cut into the mountain", "a ruined citadel, reoccupied"],
  "castle.defense": ["a moat of stagnant water", "a creaking drawbridge", "a double portcullis", "flanking towers", "machicolations over the gate", "a huge barbican", "walls of black basalt", "its own well in the yard", "escape tunnels", "a well-paid garrison"],
  "castle.ruler": ["an old lord without an heir", "a shrewd widowed chatelaine", "a newly dubbed knight", "a mercenary captain who stayed", "a warrior bishop", "two brothers who hate each other", "a regent for a child", "a nervous usurper", "a knightly order", "no one: the lord vanished months ago"],
  "castle.state": ["spotless and well stocked", "cracked and unrepaired", "under works: a tower is growing", "half empty after a plague", "recently besieged: the scars show", "full of refugees", "with an unpaid garrison", "celebrating a wedding"],
  "castle.secret": ["a dungeon on no plan", "the treasury has been empty for years", "the lord pays tribute to a monster", "a tunnel leads to the forest", "the chapel hides a stolen relic", "a noble prisoner believed dead", "the well is half poisoned", "the chatelaine plots with the enemy"],
  "monster.form": ["wolf", "serpent", "spider", "bird of prey", "bear", "abyssal fish", "giant insect", "great cat", "lizard", "ape", "bull", "eel", "toad", "bat", "worm", "stag", "boar", "crab", "moth", "jellyfish"],
  "monster.trait": ["with twisted horns", "eyeless", "with translucent skin", "covered in spines", "with membranous wings", "that glows in the dark", "with several heads", "with a stone shell", "with tentacles in its mouth", "dripping acid", "wrapped in mist", "with iron feathers"],
  "monster.ability": ["turns invisible when still", "mimics human voices", "climbs any surface", "spits venom at range", "regenerates unless burned", "stuns with a shriek", "burrows and strikes from below", "spreads fear with its gaze", "splits in two when hit hard", "drinks the light around it", "lures prey with a sweet scent", "moves through shadow"],
  "monster.attack": ["a bite that won't let go", "a knockdown claw", "a sweeping tail", "a paralysing sting", "a brutal charge", "a crushing hug", "a grabbing tongue", "sticky webbing", "icy breath", "pecks at the eyes"],
  "monster.weakness": ["fears fire", "can't bear sunlight", "silver burns it", "weakens away from water", "calms with music", "won't cross running water", "a soft spot under the jaw", "salt stops it", "obeys whoever knows its name", "distracted by food"],
  "monster.motive": ["guards its eggs", "starving after a long winter", "fleeing something worse", "summoned and abandoned", "hunting someone in particular", "its lair was destroyed", "sick and furious", "drawn by an object the party carries"],
  "artifact.object": ["an iron crown", "a hand mirror", "a broken spear", "a bone ring", "a silver chalice", "a chained tome", "a dented helm", "an ivory flute", "a crystal orb", "a cloak of black feathers", "a staff of roots", "an obsidian dagger"],
  "artifact.power": ["lets you speak with the dead once a day", "leaves no tracks for its bearer", "sees through illusions", "stops one arrow per fight", "summons a small storm", "heals a grave wound at dawn", "understands any spoken language", "opens any lock with a touch", "makes animals obey simple orders", "reflects a spell back at its caster", "shows the shortest way home", "makes water drinkable"],
  "artifact.drawback": ["its bearer can't sleep more than four hours", "draws the undead", "demands blood every full moon", "the bearer forgets a memory each use", "whispers in dreams, asking to return to its owner", "makes food taste of ash", "can't be put down for a day after use", "ages the bearer a little each use", "beasts turn hostile", "its glow gives the bearer away in the dark", "changes the bearer's eye colour", "breeds distrust in all who see it"],
  "artifact.origin": ["forged by a king who cursed it as he died", "found in a sorceress's tomb", "a fey gift, with conditions", "made to slay one particular dragon", "relic of a forgotten cult", "work of an apprentice who surpassed the master", "fell from the sky on a moonless night", "stolen from a temple that still seeks it"],
  "settlement.fame": ["the best ale in the shire", "a miracle that draws pilgrims", "the autumn horse fair", "a local jousting champion", "a cheese sold as far as the capital", "surviving a legendary siege", "its glassmakers", "a library larger than you'd expect", "the hot springs", "a hanged man who returns every year", "its tapestries", "a famous duel in the square"],
  "settlement.institution": ["a bathhouse", "a fencing school", "a hospice run by nuns", "a merchants' guild", "a guard barracks", "a pawnshop", "an observatory", "a prison", "a mint", "a temple with an oracle", "an academy of minor magic", "a tolerated thieves' guild"]
};
