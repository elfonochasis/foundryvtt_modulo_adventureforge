// Qué capturas hace tools/capturas/capturar.mjs para el README.
// El mundo se prepara como lo haría un GM: personajes de D&D 5e, la Biblioteca de la Forja y los ejemplos de cada función.
// Las capturas son del tema Heroes (el de por defecto). tema-claro y los tema-heroes-* se dejan como están.
const R = rel => import(new URL(`../../scripts/${rel}`, import.meta.url));

const PERSONAJES = [
  { name: "Aria Vientoveloz", img: "icons/svg/mystery-man.svg", nivel: 5, oro: 182, armas: ["Espada larga", "Arco corto"] },
  { name: "Borin Martillo de Piedra", img: "icons/svg/mystery-man.svg", nivel: 5, oro: 96, armas: ["Hacha de batalla", "Escudo"] },
  { name: "Elara", img: "icons/svg/mystery-man.svg", nivel: 4, oro: 64, armas: ["Bastón", "Daga"] }
];

export default {
  carpeta: "docs/screenshots",
  formato: "webp",
  // Adventure Forge funciona en cualquier sistema; para las capturas, D&D 5e (el adaptador más completo).
  antes() {
    game.system = { id: "dnd5e", title: "Dungeons & Dragons Fifth Edition", version: "5.0.0", documentTypes: {}, flags: {} };
    foundry.utils.mergeObject(game.i18n.translations, { DND5E: { CurrencyAbbrGP: "po", CurrencyAbbrSP: "pp", CurrencyAbbrCP: "pc", CurrencyAbbrPP: "ppt", CurrencyAbbrEP: "pe" } });
    CONFIG.DND5E = { skills: { prc: { label: "Percepción" }, ste: { label: "Sigilo" }, sur: { label: "Supervivencia" }, med: { label: "Medicina" } }, abilities: { str: { label: "Fuerza" }, dex: { label: "Destreza" }, con: { label: "Constitución" }, int: { label: "Inteligencia" }, wis: { label: "Sabiduría" }, cha: { label: "Carisma" } } };
  },
  async capturas(s) {
    const { crear, pintarApp } = s;
    const grupo = [];
    for (const p of PERSONAJES) {
      grupo.push(await crear("Actor", {
        name: p.name, img: p.img, type: "character", ownership: { default: 0, jugador: 3 },
        system: { currency: { gp: p.oro, sp: 0, cp: 0 }, details: { level: p.nivel, xp: { value: 6500 } }, attributes: { hp: { value: 38, max: 44 } } },
        items: p.armas.map(n => ({ name: n, type: n === "Escudo" ? "equipment" : "weapon", img: "icons/svg/sword.svg", system: { equipped: true, quantity: 1, price: { value: 15, denomination: "gp" }, weight: { value: 3 } } }))
      }));
    }
    const { importLibrary } = await R("features/library.js");
    try { await importLibrary(); } catch (e) { s.avisos.push(`biblioteca: ${e.message}`); }
    const { loadExample, EXAMPLES } = await R("features/examples.js");
    for (const id of Object.keys(EXAMPLES)) { try { await loadExample(id); } catch (e) { s.avisos.push(`ejemplo ${id}: ${e.message}`); } }

    // Lo que los ejemplos no traen: compañeros, gremio, barco, asedio, familia, cartas y un ogro caído para el despiece.
    const { getList, saveList } = await R("core/store.js");
    const intenta = async (que, fn) => { try { await fn(); } catch (e) { s.avisos.push(`${que}: ${e.message}`); } };
    await intenta("compañeros", async () => { const { addCompanion } = await R("features/companions.js"); await addCompanion({ name: "Ceniza", kind: "wolf", ownerId: grupo[0].id, xp: 140, bond: 3 }); await addCompanion({ name: "Bruma", kind: "owl", ownerId: grupo[2].id, xp: 20 }); });
    await intenta("gremio", async () => { const { newGuild } = await R("features/guilds.js"); await saveList("guilds", [newGuild({ name: "Compañía del Alba", xp: 260, members: grupo.map(a => ({ id: a.id, actorId: a.id, name: a.name })) })]); });
    await intenta("barco", async () => { const { newShip } = await R("features/ships.js"); await saveList("ships", [newShip("sloop", { name: "Balandro", ownerId: grupo[0].id })]); });
    await intenta("familia", async () => { const { generateFamily } = await R("features/families.js"); await generateFamily(grupo[0], { seed: 1234 }); });
    const ogro = await crear("Actor", { name: "Ogro de las colinas", type: "npc", img: "icons/svg/skull.svg", system: { attributes: { hp: { value: 0, max: 59 } }, details: { type: { value: "giant" }, cr: 2 }, traits: { size: "lg" } } });
    globalThis.canvas = { ready: false, tokens: { placeables: [{ actor: ogro, name: ogro.name, document: { texture: { src: ogro.img }, uuid: ogro.uuid } }], controlled: [] }, scene: null };

    // Una ventana ya abierta (las que se abren con su método open) se mide y se saca del documento.
    const extraer = async (app, { ancho, alto } = {}) => {
      app = await app;
      if (!app?.element) return "";
      const w = ancho ?? app.position?.width ?? app.options.position?.width, h = alto ?? app.position?.height ?? app.options.position?.height;
      if (typeof w === "number") app.element.style.width = `${w}px`;
      if (typeof h === "number") app.element.style.height = `${h}px`;
      const html = app.element.outerHTML; app.element.remove(); return html;
    };
    const ventana = async (Clase, campos = {}, op = {}) => { const app = new Clase(op.opciones ?? {}); Object.assign(app, campos); return pintarApp(app, op); };

    const { ForgeHub } = await R("apps/hub.js");
    const hub = (tab, op) => ventana(ForgeHub, { _tab: tab }, op);
    const { Workshop } = await R("apps/workshop.js");
    const taller = (tab, op) => ventana(Workshop, { _tab: tab, _actorId: grupo[0].id }, op);
    const { RealmMap } = await R("apps/realm-map.js");
    const mapa = async (op = {}, campos = {}) => { const app = await RealmMap.open(op); Object.assign(app, campos); if (Object.keys(campos).length) await app.render(); return extraer(app); };
    const territorios = getList("territories"), reinos = getList("realms"), ejercitos = getList("armies"), amenazas = getList("threats");
    const ciudad = territorios.find(x => reinos.some(r => r.capitalId === x.id)) ?? territorios.find(x => getList("holdings").some(h => h.territoryId === x.id)) ?? territorios[0];

    const lista = [];
    const foto = async (nombre, fn, css = "") => { try { const html = await fn(); if (html) lista.push({ nombre, html, css }); else s.avisos.push(`${nombre}: vacía`); } catch (e) { s.avisos.push(`${nombre}: ${e.message}`); } };

    // Panel del GM
    for (const [nombre, tab] of [["panel-inicio-amenazas", "overview"], ["panel-relojes", "clocks"], ["panel-mercados", "market"], ["panel-recursos", "resources"],
      ["recetas", "recipes"], ["panel-construccion", "buildings"], ["holding-rooms", "buildings"], ["estates-mines", "buildings"], ["panel-ejercitos", "armies"], ["armies-veterancy", "armies"],
      ["panel-exploracion", "exploration"], ["explore-clock", "exploration"], ["chase", "exploration"], ["transportes", "travel"], ["crafts-hub-prof", "professions"], ["crafts-hub-guilds", "guilds"],
      ["crafts-hub-dur", "durability"], ["companions-hub", "companions"], ["ships", "ships"], ["living", "living"],
      ["west-marches", "marches"], ["panel-reinos", "realms"]]) await foto(nombre, () => hub(tab));

    const { generate } = await R("features/generators.js");
    const conGenerador = async (kind, extra = {}, op = {}) => { const result = await generate(kind, extra); return ventana(ForgeHub, { _tab: "create", _gen: { kind, result, history: [result], terrain: "", season: 0, listKey: "npc.role", ...extra } }, op); };
    await foto("panel-crear", () => conGenerador("npc"));
    await foto("crafts-hub-dungeon", () => conGenerador("dungeon"));
    await foto("dungeon-rehacer", () => conGenerador("dungeon", { dsize: "small" }, { alto: 1500 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("gen-asentamiento", () => conGenerador("settlement", {}, { alto: 1180 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("gen-preparar-sesion", () => conGenerador("sessionPrep", {}, { alto: 1000 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("contratados", async () => {
      await game.settings.set("adventure-forge", "feature.ledger", true);
      const { newHireling } = await R("features/ledger.js");
      await saveList("hirelings", [{ ...newHireling("guide"), name: "Bram Zarzal", loyalty: 8, notes: "Conoce todos los vados del Arroyo Negro. Quiere volver antes del invierno." }, { ...newHireling("torchbearer"), name: "Tess Molinar", loyalty: 6, notes: "Canta sin parar mientras camina." }, { ...newHireling("guard"), name: "Ida la Roja", loyalty: 9 }]);
      return hub("hirelings", { alto: 900 });
    });
    await foto("gen-encuentro", () => conGenerador("encounter", { terrain: "forest" }, { alto: 900 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("gen-gente", () => conGenerador("commoner", {}, { alto: 900 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("gen-posada", () => conGenerador("inn", {}, { alto: 1000 }), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("gen-encuentro-ciudad", () => conGenerador("townEncounter"), ".af-wiz-launchers, .af-wiz-launchers + .af-section-title, .af-hub-head + .af-section-title { display: none !important; }");
    await foto("system-integration", () => hub("data"));

    await intenta("asedio", async () => { const { addSiege } = await R("features/sieges.js"); const fuerte = territorios.find(x => Number(x.fort ?? x.fortification) > 0) ?? ciudad; await addSiege(fuerte.id, { attackerIds: ejercitos.slice(0, 2).map(a => a.id) }); });
    await foto("war-sieges", () => hub("sieges"));

    // Taller
    for (const [nombre, tab] of [["crafts-ws-prof", "professions"], ["workshop-meals", "professions"], ["crafts-ws-proj", "projects"], ["workshop-schematics", "projects"], 
      ["workshop-alchemy", "alchemy"], ["upgrades-workshop", "equipment"], ["workshop-injuries-curses", "equipment"], ["companions-workshop", "companions"]]) await foto(nombre, () => taller(tab));
    await foto("crafts-ws-harvest", () => ventana(Workshop, { _tab: "harvest", _actorId: grupo[0].id, _corpse: ogro.uuid }));

    // Mapa del reino
    await foto("mapa-mundo", () => mapa({ fit: true }));
    await foto("mapa-influencia", () => mapa({}, { _show: { labels: true, armies: true, buildings: true, grid: true, decor: true, influence: true, threats: true, fog: true, pois: true, party: true } }));
    if (amenazas[0]) await foto("mapa-amenaza", () => mapa({ threatId: amenazas[0].id }));
    if (ejercitos[0]) await foto("mapa-reino-alcance", () => mapa({ armyId: ejercitos[0].id, realmId: ejercitos[0].realmId }));
    if (reinos[0]) await foto("mapa-corte", () => mapa({ realmId: reinos[0].id }));
    if (territorios[0]) await foto("mapa-exploracion", () => mapa({ territoryId: (territorios.find(x => x.pois?.length) ?? territorios[0]).id }));
    if (ciudad) { await foto("ciudad", () => mapa({ cityId: ciudad.id })); await foto("ciudad-casillas", () => mapa({ cityId: ciudad.id }, { _mode: "cell" })); }

    // Ventanas sueltas
    const { QuickFind } = await R("apps/quick-find.js");
    await foto("buscador-rapido", () => ventana(QuickFind, { _query: "dra" }));
    const { Tutorials } = await R("apps/tutorials.js");
    await foto("tutoriales", () => ventana(Tutorials, { _topic: "cities" }));
    const { Wizard } = await R("apps/wizard.js");
    await foto("setup", async () => extraer(Wizard.open("setup")));
    await foto("asistente-mundo", async () => { const app = await Wizard.open("world"); app._step = 2; await app.render(); await new Promise(r => setTimeout(r, 1500)); return extraer(app); });
    await foto("asistente-reino", async () => extraer(Wizard.open("realm")));
    const { QuestLog } = await R("apps/diary.js");
    const { getQuests } = await R("features/quests.js");
    const mision = getQuests()[0];
    await foto("diario-misiones", () => ventana(QuestLog, { _tab: "quests", _selected: mision?.id ?? null }));
    await foto("diario-recursos", () => ventana(QuestLog, { _tab: "resources" }));
    if (mision) { const { QuestEditor } = await R("apps/quest-editor.js"); await foto("editor-mision", () => ventana(QuestEditor, { _tab: "rewards" }, { opciones: { questId: mision.id } })); }
    const { CalendarView } = await R("apps/calendar-view.js");
    await foto("calendario", () => ventana(CalendarView));
    const { CalendarManager } = await R("apps/calendar-manager.js");
    await foto("gestor-calendarios", () => ventana(CalendarManager));
    const { BattleSim } = await R("apps/battle-sim.js");
    const accion = async (app, nombre, datos = {}) => { const f = app.options.actions?.[nombre]; const el = document.createElement("button"); Object.assign(el.dataset, datos); app.element?.append(el); try { await (f?.handler ?? f)?.call(app, new Event("click"), el); } catch (e) { s.avisos.push(`acción ${nombre}: ${e.message}`); } el.remove(); };
    const batalla = async (alto) => {
      const dos = ejercitos.filter(a => a.realmId).slice(0, 4);
      const app = await BattleSim.open({ armiesA: dos.filter(a => a.realmId === dos[0]?.realmId).map(a => a.id), armiesB: dos.filter(a => a.realmId !== dos[0]?.realmId).map(a => a.id) });
      await accion(app, "simulate"); await app.render();
      if (!app._result) s.avisos.push("simulador: sin resultado");
      return extraer(app, { alto });
    };
    await foto("simulador-batallas", () => batalla(1240));
    await foto("war-stratagems", () => batalla());
    const { ForgeConfig } = await R("apps/config.js");
    await foto("config-options", () => ventana(ForgeConfig));
    await foto("phase-matrix", () => ventana(ForgeConfig));
    const { Tavern } = await R("apps/tavern.js");
    await foto("tavern-crowns", () => ventana(Tavern, { _game: "crowns", _actorId: grupo[0].id }));
    await foto("tavern-drink", () => ventana(Tavern, { _game: "drink", _actorId: grupo[0].id }));
    const { PlayerHub } = await R("apps/player-hub.js");
    await foto("player-hub", () => ventana(PlayerHub, { _actorId: grupo[0].id }));
    await foto("influence", () => ventana(PlayerHub, { _actorId: grupo[0].id }));
    await foto("west-marches-player", () => ventana(PlayerHub, { _actorId: grupo[0].id }));
    const { Mailbox } = await R("apps/mailbox.js");
    await intenta("cartas", async () => { const { sendSystemLetter } = await R("features/mail.js"); await sendSystemLetter({ toActorId: grupo[1].id, fromName: grupo[0].name, fromKind: "pc", fromId: grupo[0].id, subject: "Hola", body: "Te mando un regalo para el camino.", days: 0 }); });
    await foto("mail-inbox", () => ventana(Mailbox, { _tab: "inbox", _actorId: grupo[1].id, _open: getList("mail")[0]?.id ?? null }));
    await foto("mail-compose", () => ventana(Mailbox, { _tab: "compose", _actorId: grupo[0].id }));
    await foto("family", () => ventana(Mailbox, { _tab: "family", _actorId: grupo[0].id }));
    const { ShareWindow } = await R("apps/share.js");
    await foto("world-seed", async () => { const { previewSeed, encodeSeed } = await R("features/seeds.js"); const code = encodeSeed({}); return ventana(ShareWindow, { _tab: "seed", _seedCode: code, _preview: await previewSeed(code) }); });
    await foto("share-export", () => ventana(ShareWindow, { _tab: "export" }));
    const { TurnReport } = await R("apps/turn-report.js");
    await intenta("informe", async () => { const { resolveBetweenSessions } = await R("features/time.js"); await resolveBetweenSessions(7); });
    await foto("turn-report", () => ventana(TurnReport, { _mode: "report" }));
    await foto("prevision", async () => { const app = await TurnReport.open(); await accion(app, "forecastMode"); await accion(app, "runForecast", { days: "7" }); await app.render(); return extraer(app); });
    const { LibraryWindow } = await R("apps/library.js");
    await foto("library", () => ventana(LibraryWindow));
    const { EventEditor } = await R("apps/event-editor.js");
    await foto("events-editor", async () => { const app = await EventEditor.open(); await accion(app, "loadPack"); await app.render(); const p = app.element.querySelector("[data-action=select]"); if (p) { await accion(app, "select", { ...p.dataset }); await app.render(); } return extraer(app); });
    const { getNetworks } = await R("features/networks.js");
    const red = getNetworks()[0];
    if (red) { const { NetworkEditor } = await R("apps/network-editor.js"); await foto("red-influencia", () => ventana(NetworkEditor, {}, { opciones: { networkId: red.id } })); }
    // Hojas de tiendas y contenedores
    const { ForgeActorSheet } = await R("apps/forge-sheet.js");
    const forja = k => game.actors.filter(a => a.getFlag("adventure-forge", "kind") === k || a.flags?.["adventure-forge"]?.kind === k);
    const tienda = forja("shop")[0], cofres = forja("container");
    if (tienda) {
      await foto("tienda-jugador", () => ventana(ForgeActorSheet, { _preview: true, _actorId: grupo[0].id }, { opciones: { document: tienda } }));
      await foto("tienda-gm", () => ventana(ForgeActorSheet, { _gmTab: "inventory" }, { opciones: { document: tienda } }));
    }
    if (cofres.length) await foto("contenedores", async () => (await Promise.all(cofres.slice(0, 2).map(c => ventana(ForgeActorSheet, { _preview: true, _actorId: grupo[0].id }, { opciones: { document: c } })))).join(""));
    // Mazmorras generadas y su diario
    const D = await R("features/dungeon.js");
    { // Piezas a tinta: en Foundry se cargan por HTTP; aquí, del disco
      const fs = await import("node:fs");
      const dir = new URL("../../assets/dungeon/", import.meta.url);
      D.setDungeonArt(Object.fromEntries(D.ART_KINDS.filter(k => fs.existsSync(new URL(`${k}.webp`, dir))).map(k => [k, `data:image/webp;base64,${fs.readFileSync(new URL(`${k}.webp`, dir)).toString("base64")}`])));
    }
    const azar = n => () => ((n = (n * 16807) % 2147483647) / 2147483647);
    // Una mazmorra de cada arquitectura, con su terreno (v2.42)
    const DG = [["crypt", "swamp"], ["temple", "jungle"], ["fortress", "hills"], ["mine", "mountains"], ["sewer", "city"], ["tower", "ruins"]];
    await foto("dungeons", async () => `<div style="display:grid;grid-template-columns:repeat(3,auto);gap:12px;align-items:start;font:600 15px Signika,sans-serif;color:#2b2a33">${DG.map(([th, te], i) => { const d = D.dungeonPlan(azar(60 + i), { theme: th, terrain: te, size: "large" }); return `<div style="background:#efe6cf;padding:8px;border-radius:4px">${game.i18n.localize(`AF.Dungeon.ThemeName.${th}`)} · ${game.i18n.localize(`AF.Realm.TerrainName.${te}`)}<br>${D.dungeonSVG(d, { cell: 12 })}</div>`; }).join("")}</div>`);
    await foto("interiores", async () => `<div style="display:grid;grid-template-columns:repeat(2,auto);gap:12px;align-items:start;font:600 15px Signika,sans-serif;color:#2b2a33">${[["tavern", 11], ["manor", 12], ["prison", 13]].flatMap(([th, s]) => { const d = D.dungeonPlan(azar(s), { theme: th, size: "average", levels: 2 }); return D.allLevels(d).map(l => `<div style="background:#efe6cf;padding:8px;border-radius:4px">${game.i18n.localize(`AF.Dungeon.ThemeName.${th}`)} · ${game.i18n.format("AF.Dungeon.LevelN", { n: l.level })}<br>${D.dungeonSVG(l, { cell: 15 })}</div>`); }).join("")}</div>`);
    await foto("mundo-rios", async () => { const G = await R("features/generators.js"); const p = await G.planWorld({ seed: 104, cols: 24, rows: 16, rivers: 6, towns: 2, realms: 3 }); return `<div style="background:#efe6cf;padding:10px;width:900px">${G.planPreviewSVG(p, { size: 18 }).replace("<svg", '<svg width="880"')}</div>`; });
    await foto("dungeon-traps", async () => `<div class="application journal-sheet" style="width:620px"><header class="window-header"><i class="window-icon fa-solid fa-book-open"></i><h1 class="window-title">Cripta de Espinar</h1><button type="button" class="header-control icon fa-solid fa-xmark"></button></header><section class="window-content" style="background:#f4ecd8;color:#222">${D.overviewHTML(D.dungeonPlan(azar(7), { theme: "crypt" }), "Cripta de Espinar")}</section></div>`);
    await foto("festival", () => conGenerador("festival"));

    // Barra flotante y avisos
    const suelto = ".af-banners, #af-calendar-widget { position: static !important; transform: none !important; } .af-banners { width: 30rem; }";
    await foto("barra-flotante", async () => { const { renderCalendarWidget } = await R("apps/calendar-widget.js"); renderCalendarWidget(); const el = document.getElementById("af-calendar-widget"); const html = el?.outerHTML ?? ""; el?.remove(); return html; }, suelto);
    await foto("avisos", async () => {
      const { showBanner } = await R("core/banner.js");
      const els = [["festival", "Empieza la Fiesta de Valion", "Tres días de música, torneos y mercado en la capital."], ["building", "Obra terminada", "Las murallas de Robleda están listas (nivel 1)."], ["war", "Victoria en el Vado Real", "La Hueste de Valdor rompe las líneas de la Legión de Hierro."]].reverse().map(([kind, title, text]) => showBanner({ kind, title, text, duration: 0 }));
      const caja = els[0]?.parentElement; for (const e of els) e?.classList.add("shown"); const html = caja?.outerHTML ?? ""; caja?.remove(); return html;
    }, suelto);

    // Mapa: detalle en pixel art, estilos de ciudad, vista del jugador con niebla y mapas del mundo
    await foto("mapa-pintado", async () => { const app = await RealmMap.open({ fit: true }); const v = app._view; if (v) { app._view = { x: v.x + v.w * 0.1, y: v.y + v.h * 0.12, w: v.w * 0.42, h: v.h * 0.42 }; await app.render(); } return extraer(app); });
    s.ajuste("adventure-forge.mapStyle", "pixel");
    await foto("mapa-pixel", async () => { const app = await RealmMap.open({ fit: true }); const v = app._view; if (v) { app._view = { x: v.x + v.w * 0.1, y: v.y + v.h * 0.12, w: v.w * 0.42, h: v.h * 0.42 }; await app.render(); } return extraer(app); });
    s.ajuste("adventure-forge.mapStyle", "painted");
    if (ciudad) for (const [nombre, estilo] of [["ciudad-cuadricula", "grid"], ["ciudad-distritos", "civ"], ["ciudad-ranuras", "totalwar"], ["ciudad-panoramica", "heroes"]]) {
      s.ajuste("adventure-forge.cityStyle", estilo);
      await foto(nombre, () => mapa({ cityId: ciudad.id }));
    }
    s.ajuste("adventure-forge.cityStyle", "grid");
    await foto("mapa-niebla-jugador", async () => {
      // El grupo ha recorrido el oeste: una franja explorada, su borde avistado y el resto en niebla.
      const ex = await R("features/exploration.js");
      s.ajuste("adventure-forge.fogOfWar", true);
      await ex.fogAll(0);
      const lista2 = getList("territories"); const orden = [...lista2].sort((a, b) => a.q - b.q || a.r - b.r);
      await ex.setExplored(orden.slice(0, Math.floor(orden.length * 0.35)).map(x => x.id), 2);
      await ex.setExplored(orden.slice(Math.floor(orden.length * 0.35), Math.floor(orden.length * 0.45)).map(x => x.id), 1);
      game.user.isGM = false;
      try { return await mapa({ fit: true }); } finally { game.user.isGM = true; await ex.fogAll(2); s.ajuste("adventure-forge.fogOfWar", false); }
    });
    const { loadWorldMap } = await R("features/worldmaps.js");
    for (const [nombre, id] of [["mapa-marca", "marca"], ["mapa-costa-espada", "faerun"]]) await foto(nombre, async () => { await loadWorldMap(id, { replace: true }); return mapa({ fit: true }); });
    return lista;
  }
};
