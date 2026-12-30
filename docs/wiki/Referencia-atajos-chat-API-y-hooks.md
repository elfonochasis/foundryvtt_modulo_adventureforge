# Referencia: atajos, chat, API y hooks


## Comandos de chat
| Comando | Qué hace |
|---|---|
| `/af` | Abre el buscador rápido |
| `/af fecha` | Anuncia la fecha y la hora de juego |
| `/af recurso <nombre> <+n\|-n\|=n> [grupo\|mundo\|personaje\|facción]` | Ajusta un recurso. Ejemplos: `/af recurso Madera +5`, `/af recurso Maná =10 Elara` |
| `/af ayuda` | Lista de comandos |

## API
Disponible en `game.modules.get("adventure-forge").api`:
```js
const af = game.modules.get("adventure-forge").api;
af.openHub(); af.openQuestLog(); af.quickFind();
const tienda = await af.createFromPreset("shop", "blacksmith");
await af.placeToken(tienda);
await af.generateLoot({ tableUuid: "RollTable.xxxx", budget: 300, destination: "new" });
const q = await af.quests.create({ title: "Ratas en la bodega", status: "available" });
await af.quests.checkTriggers("custom", "hablar con el alcalde");
await af.awardAchievement(achievementId, actor.id);
af.adapter().getFunds(actor);
await af.simulation.resolve(30);              // simula 30 días entre sesiones
af.simulation.prompt();                        // diálogo «Resolver días»
await af.clocks.advance(clockId, 2);
af.networks.openFor(actor);
await af.buildings.build({ blueprintId, payerUuid: actor.uuid, ownerId: actor.id });
af.resources.add("Madera", "party", 10);      // también: un actor, "world" o { faction: id }
af.resources.get("Maná", actor);
af.calendar.open();                           // vista mensual
af.calendar.format();                         // «Vientodía, 14 de Siembra de 1023 d.F.»
af.calendar.now();                            // { year, month, day, weekday, hour, minute… }
const s = af.calendar.toSeconds({ year: 1492, month: 5, day: 1 });
af.realms.openMap({ territoryId });           // mapa del reino (también { armyId })
af.realms.stats(territoryId);                 // defensa, huecos, producción, modificadores…
af.realms.path(desdeId, hastaId);             // { path: [ids], cost }
await af.armies.recruit(armyId, unitTypeId, 100);
await af.armies.march(armyId, territoryId);   // { instant: true } para llegar ya
af.armies.contested();                        // batallas pendientes
af.battles.open({ armiesA: [id], armiesB: [id], territoryId });
// Motor puro, sin datos del mundo:
const r = af.battles.simulate([
  { name: "Rebeldes", units: [{ name: "Leva", category: "infantry", count: 300, attack: 1, defense: 1, health: 1 }], morale: 60 },
  { name: "Guardia", defender: true, units: [{ name: "Piqueros", category: "infantry", count: 120, attack: 2, defense: 3, health: 1, bonusVs: { cavalry: 100 } }] }
], { terrain: { defense: 25, mods: {} }, fort: 1 });
af.battles.odds(sides, opts, 500);            // { win: [%A, %B], draw, avgLosses }
af.realms.openMap({ realmId });               // entrar en un reino ({ cityId } abre una ciudad)
af.realms.influence();                        // { territorio: { values, dominant, strength, contested } }
af.armies.reachable(armyId, 7);               // { territorio: días }
await af.threats.spawn(territoryId, "bandits", { level: 2 });
af.cities.grid(territoryId);                  // { cols, rows, cells: [...] }
await af.cities.build(territoryId, blueprintId, "2,3");
af.tutorials.open("cities");
// Generadores y asistentes
const pnj = await af.generators.generate("npc");     // también: settlement, hook, site, poi, encounter, rumor, faction, inn, realmName, weather, realmEvent
await af.generators.post(pnj);                       // tarjeta al chat (GM)
await af.generators.create(pnj);                     // actor + diario
await af.generators.roll("hook");                    // tirada en una lista
const plan = await af.generators.planWorld({ cols: 16, rows: 10, seed: 42, realms: 3 });
await af.generators.applyWorld(plan, { replace: false });
af.wizards.open("world");                            // world, realm, settlement, npc, quest, shop
// Exploración y corte
await af.exploration.place(territoryId);
await af.exploration.travel(territoryId);           // devuelve el diario de viaje
await af.exploration.setWeather("rain");
await af.exploration.setExplored([territoryId], 0); // 0 sin explorar, 1 avistado, 2 explorado
await af.kingdom.setRole(realmId, "general", actor.id);
await af.kingdom.setUnrest(realmId, 5);
await af.examples.load("realms");             // y af.examples.remove()
// Oficios, despiece, proyectos, gremios y desgaste
af.workshop.open();                              // abre el Taller
await af.professions.loadPack();
await af.professions.gather(nodeId, actor);
await af.professions.addXP(actor, professionId, 5);
const plan = await af.harvest.plan(corpse, { death: "violent", appraised: true });
await af.harvest.harvest(corpse, actor, { death: "clean" });
await af.projects.start(recipeId, actor, materialId);
await af.projects.work(projectId, actor);
await af.guilds.missions(guildId, 3);
await af.durability.wear(1);
// Guerra, compañeros y mejoras
const siege = await af.sieges.start(territoryId, { material: "stone", attackerIds: [armyId] });
await af.sieges.engines(siege.id, "trebuchet", 2);
await af.sieges.advance(siege.id, 7);
await af.kingdom.setEdict(realmId, "taxation", 3);
const pet = await af.companions.add({ kind: "wolf", ownerId: actor.id });
await af.companions.command(pet.id, "track");
await af.upgrades.apply(item, actor, upgradeId);
await af.professions.loadAlchemy();
// Vasallaje, fiestas, reloj, taberna, lesiones y maldiciones
await af.kingdom.setLiege(vassalRealmId, liegeRealmId, 15);
await af.festivals.loadPack();
await af.clock.spend(1, "Registrar"); await af.clock.timer("Antorcha", 6);
await af.tavern.bones(actor, 10);
await af.injuries.add(actor, { name: "Costilla rota", effect: "…", days: 21 });
await af.curses.apply(item); await af.curses.reveal(item);
// v2.14: barcos, estancias, comidas, esquemas y lugar de trabajo
await af.ships.damage(shipId, 12); await af.ships.repair(shipId); const ship = await af.ships.active();
await af.rooms.loadPack(); await af.rooms.add(holdingId, roomId); const perks = await af.rooms.perks({ territoryId });
await af.meals.loadPack(); await af.meals.eat(actor, item);
const data = await af.schematics.item(recipe); await af.workplace.set("camp");
const { load, mod } = await af.depletion(territoryId);
// v2.15: familia, correo, semillas, compartir, momentos y tiempo
await af.families.generate(actor, { seed: 42, size: "large" }); await af.families.toNetwork(actor);
await af.mail.letter({ toActorId: actor.id, fromName: "La alcaldesa", subject: "Un encargo", body: "…", days: 2 });
const code = await af.seeds.encode({ seed: 1234, realms: 4 }); await af.seeds.generate(code, { replace: true });
const pkg = await af.share.build(["world", "crafts"], { name: "Mi campaña" }); await af.share.apply(pkg, { mode: "merge" });
await af.phases.set("town"); const ok = await af.phases.allowed("shops");
await af.time.drink(actor, { drink: "wine", serving: "jug" }); await af.herbs.loadPack();
const next = await af.forecast.run(7); await af.banner({ kind: "war", title: "Victoria", text: "…" }, "all");
af.mapImport.open({ kind: "region" }); const { clusters, grid } = await af.mapImport.analyze(imageData, 8, { cols: 40 });
const flee = await af.chase.chance({ fleeing: 4, pursuers: 10 }); await af.chase.roll({ fleeing: 4, pursuers: 10 });
const wind = await af.wind(shipId); // { roll, key, factor, lost, flood, sailing }
await af.events.fire(defId); await af.events.apply([{ type: "money", value: "2d6", target: "each" }], {}); af.events.open();
await af.living.pulse(); await af.living.setRealm(realmId, { control: "ai", personality: "mercantile" });
```

## Hooks públicos
Los hooks `pre…` se pueden cancelar devolviendo `false`, y su `ctx` se puede modificar.

| Hook | Contexto |
|---|---|
| `adventure-forge.preBuy` / `buy` | `{ shop, actor, user, lines, offered, gross, credit, total }` |
| `adventure-forge.preSell` / `sell` | `{ shop, actor, item, qty, unit, total }` |
| `adventure-forge.haggle` | `{ shop, actor, success, mod }` |
| `adventure-forge.calculatePrice` | `{ shop, entry, actor, selling, base, multipliers[] }`: añade `{ id, value }` |
| `adventure-forge.preOpenContainer` / `openContainer` | `{ container, actor, user }` |
| `adventure-forge.preTake` / `take` | `{ container, actor, entries, all }` |
| `adventure-forge.trapTriggered` | `{ container \| region, actor }` |
| `adventure-forge.questStatusChanged` | `{ quest, from, to }` |
| `adventure-forge.questCompleted` · `objectiveCompleted` | `{ quest, objective? }` |
| `adventure-forge.preCraft` / `craft` | `{ recipe, actor, success }` |
| `adventure-forge.preResources` / `resources` | `{ changes, reason }` |
| `adventure-forge.resourcesChanged` · `calendarChanged` | — |
| `adventure-forge.downtime` · `travel` · `tradeCompleted` · `lootGenerated` · `rumorRevealed` · `achievementAwarded` | — |
| `adventure-forge.battle` | `{ result, territoryId, conquer }` al aplicar una batalla |
| `adventure-forge.realmsTick` | `{ periods }` tras cada periodo de territorios |
| `adventure-forge.threatsTick` | `{ threats }` tras el crecimiento de las amenazas |
| `adventure-forge.partyTravel` | `{ log, totalDays, at }` al terminar un viaje del grupo |
| `adventure-forge.preGather` / `gather` | `{ node, actor, total, success }` y después `ok`, `qty`, `rare` |
| `adventure-forge.preHarvest` / `harvest` | `{ corpse, actor, plan, total, success }` y después `got` |
| `adventure-forge.preProjectStart` / `projectStart` · `projectWork` | `{ recipe, actor, material }` · `{ project, actor, delta }` |
| `adventure-forge.projectDone` | `{ project, actor, item, quality, material }` |
| `adventure-forge.professionLevel` | `{ actor, profession, level }` |
| `adventure-forge.guildMission` | `{ guild, mission, text }` |
| `adventure-forge.companionTrained` | `{ companion, owner, success, learned }` |
| `adventure-forge.itemUpgraded` | `{ actor, item, upgrade, cost }` |
| `adventure-forge.festival` | `{ event, effects }` al empezar una fiesta |
| `adventure-forge.injury` | `{ actor, injury }` |
| `adventure-forge.tavern` | `{ actor, delta, bet }` |
| `adventure-forge.ready` | la API |

Ejemplo: descuento para los enanos en una herrería.
```js
Hooks.on("adventure-forge.calculatePrice", ctx => {
  if (!ctx.selling && ctx.shopData.tags.includes("metal") && ctx.actor?.system?.details?.race === "Enano")
    ctx.multipliers.push({ id: "enanos", value: 0.9 });
});
```

---


---
[Inicio de la wiki](Home.md)
