/**
 * Mapa del reino, al estilo de un juego 4X, con tres escalas:
 *  - Mundo: todos los territorios, reinos (nombre grande, clic para entrar), influencia, amenazas y ejércitos.
 *  - Reino: encuadra el reino elegido, atenúa el resto y muestra su resumen (tesoro, producción, ejércitos…).
 *  - Ciudad: la cuadrícula de un territorio con sus edificios; se construye arrastrando planos desde la paleta.
 * El GM edita (pintar terreno/reino/casillas, mover ejércitos y edificios); los jugadores sólo ven lo visible.
 */
import { t, tpl, escapeHTML, promptForm, confirm, setting, formatGameDate, worldTime } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import {
  getTerritories, getRealms, getTraits, newTerritory, territoryView, realmsView, hexToPixel, pixelToHex, hexCorners, hexKey,
  HEX_DIRS, territoryIndex, terrainOf, patternOf, influenceMap, territoryStats, findPath, parseMods
} from "../features/realms.js";
import { armiesView, orderMarch, haltArmy, contested, newArmy, reachable, getArmies, armySpeed } from "../features/armies.js";
import { threatsView, spawnThreat, THREAT_KINDS } from "../features/threats.js";
import { cityGrid, adjacencyBonus, requirementsFor, BUILDING_CATEGORIES, CELL_TYPES, moveHolding, paintCell, resizeCity } from "../features/cities.js";
import { costFor, clientBuild, clientUpgrade, clientDemolish } from "../features/buildings.js";
import { getDefs, getValue, formatValue, checkCosts, describeEntries } from "../features/resources.js";
import { adapter } from "../adapters/index.js";
import { MAP_DEFS, hexDecor, shade, cellArt } from "./map-art.js";
import { exploreState, fogOn, playerSees, getParty, planTrip, travelParty, placeParty, explorationView, addPoi, patchPoi, rollEncounterAt, setRole, saveParty } from "../features/exploration.js";
import { courtView, setCourtRole, setUnrest, applyRealmEvent, setEdict, vassalView, setLiege } from "../features/kingdom.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const SIZE = 48;
const CELL = 44;
const NS = "http://www.w3.org/2000/svg";
const MAP_MODES = { select: "fa-arrow-pointer", paint: "fa-paintbrush", realm: "fa-flag", fog: "fa-cloud", erase: "fa-eraser" };
const CITY_MODES = { select: "fa-arrow-pointer", cell: "fa-road" };
const REACH_DAYS = 7;
/** Niebla: nubes suaves en mosaico (se ve igual en cualquier zoom). */
const FOG_DEFS = `<pattern id="af-fog" width="60" height="52" patternUnits="userSpaceOnUse"><rect width="60" height="52" fill="#d9dde2"/><g fill="#f3f5f7" opacity=".9"><circle cx="12" cy="16" r="11"/><circle cx="26" cy="12" r="12"/><circle cx="40" cy="18" r="10"/><circle cx="50" cy="40" r="12"/><circle cx="34" cy="42" r="10"/><circle cx="8" cy="44" r="9"/></g><g fill="none" stroke="#b9c0c8" stroke-width="1.2" opacity=".8"><path d="M4 26 q8 -6 16 0 t16 0"/><path d="M30 30 q8 -6 16 0 t14 0"/></g></pattern>`;
const n0 = v => Number(v) || 0;

/** «culture:+10, plaza:+10» → «Cultura +10 %, Plaza +10 %» (categorías y casillas traducidas; nombres de plano tal cual). */
function adjacencyLabel(text) {
  const mods = parseMods(text);
  return Object.entries(mods).map(([k, v]) => {
    const key = BUILDING_CATEGORIES[k] ? `City.Cat.${k}` : CELL_TYPES[k] ? `City.Cell.${k}` : null;
    const name = key ? t(key) : k.charAt(0).toUpperCase() + k.slice(1);
    return `${name} ${v > 0 ? "+" : ""}${v} %`;
  }).join(", ");
}

export class RealmMap extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["territories", "realms", "armies", "terrains", "territoryTraits", "holdings", "unitTypes", "blueprints", "threats", "resources", "collections"];

  static DEFAULT_OPTIONS = {
    id: "af-realm-map",
    classes: ["adventure-forge", "af-realm-map"],
    position: { width: 1180, height: 760 },
    window: { title: "AF.Realm.MapTitle", icon: "fa-solid fa-map", resizable: true },
    actions: {
      setMode: RealmMap.#setMode,
      toggle: RealmMap.#toggle,
      fit: RealmMap.#fit,
      clearSel: RealmMap.#clearSel,
      deleteTer: RealmMap.#deleteTer,
      buildHere: RealmMap.#buildHere,
      newArmyHere: RealmMap.#newArmyHere,
      selectArmy: RealmMap.#selectArmy,
      selectTer: RealmMap.#selectTer,
      selectThreat: RealmMap.#selectThreat,
      haltArmy: RealmMap.#halt,
      battleHere: RealmMap.#battleHere,
      openArmies: RealmMap.#openArmies,
      goWorld: RealmMap.#goWorld,
      goRealm: RealmMap.#goRealm,
      goCity: RealmMap.#goCity,
      setBrush: RealmMap.#setBrush,
      buildBp: RealmMap.#buildBp,
      levelUp: RealmMap.#levelUp,
      transform: RealmMap.#transform,
      demolish: RealmMap.#demolish,
      threatHere: RealmMap.#threatHere,
      threatLevel: RealmMap.#threatLevel,
      threatDelete: RealmMap.#threatDelete,
      openTutorial: async () => { const { Tutorials } = await import("./tutorials.js"); Tutorials.open("realmMap"); },
      openHubTab: RealmMap.#openHubTab,
      nextTurn: RealmMap.#nextTurn,
      selectParty: function () { this._sel = { type: "party" }; this.render(); },
      partyHere: async function () { await placeParty(this._sel?.id); this.render(); },
      travelHere: RealmMap.#travelHere,
      poiAdd: async function () { await addPoi(this._sel?.id); },
      poiToggle: async function (event, target) { const li = target.closest("[data-poi]"); await patchPoi(this._sel?.id, li.dataset.poi, { discovered: li.dataset.discovered !== "true" }); },
      poiDelete: async function (event, target) { await patchPoi(this._sel?.id, target.closest("[data-poi]").dataset.poi, null); },
      encounterHere: async function () { await rollEncounterAt(this._sel?.id); },
      setFogBrush: function (event, target) { this._brushFog = Number(target.dataset.state); this._mode = "fog"; this.render(); },
      partyPace: async (event, target) => saveParty({ pace: target.dataset.pace }),
      realmEvent: RealmMap.#realmEvent,
      openWizard: async (event, target) => { const { Wizard } = await import("./wizard.js"); Wizard.open(target.dataset.wizard); },
      addTerrainPack: async () => { const { addTerrainPack } = await import("../features/realms.js"); const n = await addTerrainPack(); ui.notifications.info(n ? t("Realm.PackAdded", { n }) : t("Resource.PackNothing")); }
    }
  };

  static PARTS = { main: { template: tpl("realm-map"), scrollable: [".af-rm-side"] } };

  static open(options = {}) {
    const app = foundry.applications.instances.get("af-realm-map") ?? new RealmMap();
    if (options.territoryId) app._sel = { type: "ter", id: options.territoryId };
    if (options.armyId) app._sel = { type: "army", id: options.armyId };
    if (options.threatId) app._sel = { type: "threat", id: options.threatId };
    if (options.realmId) app.#enterRealm(options.realmId);
    if (options.cityId) app.#enterCity(options.cityId);
    if (options.party) app._sel = { type: "party" };
    if (options.fit) app._view = null;
    return app.render({ force: true });
  }

  _scale = "world";
  _realmId = null;
  _cityId = null;
  _mode = "select";
  _brushTerrain = "";
  _brushRealm = "";
  _cellBrush = "road";
  _sel = null;
  _citySel = null;
  _show = { labels: true, armies: true, buildings: true, grid: true, decor: true, influence: false, threats: true, fog: true, pois: true, party: true };
  _brushFog = 2;
  _view = null;
  _cityView = null;

  get #editable() { return game.user.isGM; }

  /* ---------------- Navegación ---------------- */

  #enterRealm(realmId) {
    this._scale = "realm"; this._realmId = realmId; this._cityId = null; this._citySel = null;
    if (this._mode === "cell") this._mode = "select";
    this._view = this.#boundsView(getTerritories().filter(x => x.realmId === realmId));
  }
  #enterCity(terId) {
    const ter = getTerritories().find(x => x.id === terId);
    if (!ter) return;
    if (ter.realmId) this._realmId = ter.realmId;
    this._scale = "city"; this._cityId = terId; this._citySel = null; this._cityView = null;
    if (!(this._mode in CITY_MODES)) this._mode = "select";
  }
  #boundsView(list) {
    if (!list.length) return null;
    const pts = list.map(x => hexToPixel(x.q, x.r, SIZE));
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), pad = SIZE * 1.6;
    return { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 };
  }

  /* ---------------- Contexto ---------------- */

  async _prepareContext() {
    const isGM = this.#editable;
    const terrains = getList("terrains");
    const realms = realmsView().filter(r => isGM || r.visible);
    if (!this._brushTerrain && terrains[0]) this._brushTerrain = terrains[0].id;
    // La ciudad o el reino pueden haber desaparecido
    const city = this._scale === "city" ? getTerritories().find(x => x.id === this._cityId && (isGM || x.visible)) : null;
    if (this._scale === "city" && !city) { this._scale = this._realmId ? "realm" : "world"; this._mode = "select"; }
    const realm = this._realmId ? realms.find(r => r.id === this._realmId) : null;
    if (this._scale === "realm" && !realm) this._scale = "world";
    const scale = this._scale;
    const modes = scale === "city" ? CITY_MODES : MAP_MODES;
    const ctx = {
      isGM, mode: this._mode, show: this._show, scale, isCity: scale === "city",
      modes: Object.entries(modes).map(([id, icon]) => ({ id, icon, label: t(`Realm.Mode.${id}`), active: id === this._mode })),
      terrains: terrains.map(x => ({ id: x.id, name: x.name, color: x.color ?? "#7a9a5a", selected: x.id === this._brushTerrain })),
      realmsBrush: [{ id: "", name: t("Realm.NoRealm"), color: "transparent", selected: !this._brushRealm }, ...realms.map(r => ({ id: r.id, name: r.name, color: r.color, selected: r.id === this._brushRealm }))],
      cellBrushes: [{ id: "", label: t("City.Cell.clear") }, ...Object.keys(CELL_TYPES).map(k => ({ id: k, label: t(`City.Cell.${k}`) }))].map(b => ({ ...b, selected: b.id === this._cellBrush })),
      realms, hasTerrains: terrains.length > 0, empty: !getTerritories().length,
      hint: t(`Realm.ModeHint.${scale === "city" ? `city_${this._mode}` : this._mode}`),
      crumbs: [{ action: "goWorld", icon: "fa-earth-europe", label: t("Realm.World"), active: scale === "world" }],
      date: (() => { try { return formatGameDate(worldTime()); } catch { return ""; } })(),
      turnDays: Math.max(1, Number(setting("realmPeriodDays")) || 7),
      weather: explorationView(), fogOn: fogOn(),
      fogBrushes: [0, 1, 2].map(s => ({ state: s, label: t(`Explore.State.${s}`), active: s === this._brushFog })),
      showFogToggle: isGM && fogOn()
    };
    if (realm && scale !== "world") ctx.crumbs.push({ action: "goRealm", icon: "fa-chess-rook", label: realm.name, color: realm.color, active: scale === "realm", id: realm.id });
    if (city) ctx.crumbs.push({ action: "goCity", icon: "fa-city", label: city.name, active: true, id: city.id });

    if (scale === "city") { ctx.city = this.#cityContext(city); return ctx; }

    // Panel lateral del mapa
    if (this._sel?.type === "ter") {
      const ter = getTerritories().find(x => x.id === this._sel.id);
      if (ter && (isGM || playerSees(ter))) {
        const v = territoryView(ter);
        const armies = armiesView().filter(a => a.territoryId === ter.id && (isGM || a.visible));
        const infl = influenceMap().get(ter.id);
        ctx.ter = {
          ...v, armies,
          threatsList: threatsView({ isGM }).filter(x => x.territoryId === ter.id),
          contested: contested().some(c => c.territoryId === ter.id),
          influenceText: infl?.dominant ? `${realms.find(r => r.id === infl.dominant)?.name ?? "?"} · ${infl.strength}${infl.contested ? ` (${t("Realm.Contested")})` : ""}` : "",
          terrainOptions: terrains.map(x => ({ value: x.id, label: x.name, selected: x.id === ter.terrainId })),
          realmOptions: [{ value: "", label: "—" }, ...getRealms().map(r => ({ value: r.id, label: r.name, selected: r.id === ter.realmId }))],
          traitOptions: getTraits().map(x => ({ id: x.id, name: x.name, icon: x.icon, color: x.color, checked: (ter.traitIds ?? []).includes(x.id), description: x.description })),
          stabilityClass: ter.stability < 25 ? "af-bad" : ter.stability > 70 ? "af-good" : "",
          canBuild: isGM && enabled("buildings") && v.slotsFree > 0, canArmy: isGM && enabled("armies"),
          effectsText: effectsText(v.effects),
          explore: (() => {
            const st = exploreState(ter);
            const party = getParty();
            const trip = party.territoryId && party.territoryId !== ter.id ? planTrip(ter.id) : null;
            return {
              state: st, stateLabel: t(`Explore.State.${st}`), fog: fogOn(),
              pois: (ter.pois ?? []).filter(x => isGM || (x.discovered && st === 2)).map(x => ({ ...x, img: `modules/adventure-forge/assets/icons/pois/${x.kind}.svg`, kindLabel: t(`Poi.Kind.${x.kind}`) })),
              partyHere: party.territoryId === ter.id, tripDays: trip?.days ?? null, tripSteps: trip?.steps.length ?? 0
            };
          })()
        };
        if (!isGM && ctx.ter.explore.state < 2) { ctx.ter.threatsList = []; ctx.ter.armies = []; }
      } else this._sel = null;
    } else if (this._sel?.type === "army") {
      const a = armiesView().find(x => x.id === this._sel.id);
      if (a && (isGM || a.visible)) ctx.army = a;
      else this._sel = null;
    } else if (this._sel?.type === "party") {
      const ex = explorationView();
      const actors = game.actors.filter(a => !a.getFlag("adventure-forge", "kind"));
      ctx.party = { ...ex, roles: ex.roles.map(r => ({ ...r, options: [{ value: "", label: "—" }, ...actors.map(a => ({ value: a.id, label: a.name, selected: a.id === r.actorId }))] })) };
    } else if (this._sel?.type === "threat") {
      const th = threatsView({ isGM }).find(x => x.id === this._sel.id);
      if (th) ctx.threat = { ...th, canFight: armiesView().some(a => a.territoryId === th.territoryId && a.size > 0) };
      else this._sel = null;
    }
    const noSel = !ctx.ter && !ctx.army && !ctx.threat && !ctx.party;
    if (noSel && scale === "realm" && realm) ctx.realmPanel = this.#realmContext(realm);
    if (noSel && scale === "world") {
      const terMap = new Map(getTerritories().map(x => [x.id, x]));
      ctx.threatsAll = threatsView({ isGM }).filter(th => isGM || !fogOn() || exploreState(terMap.get(th.territoryId)) === 2).slice(0, 8);
    }
    if (!isGM && fogOn()) {
      const known = new Set(getTerritories().filter(x => playerSees(x)).map(x => x.realmId).filter(Boolean));
      ctx.realms = ctx.realms.filter(r => known.has(r.id));
    }
    return ctx;
  }

  /** Resumen del reino: tesoro, producción estimada, territorios, ejércitos y amenazas. */
  #realmContext(realm) {
    const isGM = this.#editable;
    const holdings = getList("holdings");
    const ters = getTerritories().filter(x => x.realmId === realm.id && (isGM || x.visible));
    const yields = [];
    let defense = 0, slotsUsed = 0, slotsTotal = 0, influence = 0;
    for (const ter of ters) {
      const st = territoryStats(ter, holdings);
      for (const y of st.yields) { const a = Number(y.amount); if (Number.isFinite(a)) yields.push({ ...y, amount: Math.round(a * st.yieldMult * 10) / 10 }); }
      defense += st.defense; slotsUsed += st.slotsUsed; slotsTotal += st.slotsTotal; influence += st.influence;
    }
    // Suma por recurso
    const agg = new Map();
    for (const y of yields) agg.set(y.resourceId, { ...y, amount: Math.round(((agg.get(y.resourceId)?.amount ?? 0) + y.amount) * 10) / 10 });
    const defs = enabled("resources") ? getDefs().filter(d => d.scope === "faction") : [];
    const threats = threatsView({ isGM }).filter(x => ters.some(y => y.id === x.territoryId));
    return {
      ...realm,
      treasury: realm.factionId ? defs.map(d => ({ name: d.name, img: d.img, color: d.color, text: formatValue(d, getValue(d, `faction:${realm.factionId}`)) })) : [],
      incomeText: enabled("resources") ? describeEntries([...agg.values()]) : "",
      territoriesList: ters.map(x => { const v = territoryView(x, { holdings }); return { id: v.id, name: v.name, terrainIcon: v.terrainIcon, terrainColor: v.terrainColor, stability: v.stability, slotsUsed: v.slotsUsed, slotsTotal: v.slotsTotal, capital: v.capital, threats: v.threats.length }; }),
      armies: armiesView().filter(a => a.realmId === realm.id && (isGM || a.visible)),
      threats, slotsUsed, slotsTotal, influence, avgDefense: ters.length ? Math.round(defense / ters.length) : 0,
      vassal: vassalView(getRealms().find(r => r.id === realm.id) ?? realm),
      court: (() => {
        const c = courtView(getRealms().find(r => r.id === realm.id) ?? realm);
        const actors = game.actors.filter(a => !a.getFlag("adventure-forge", "kind"));
        c.roles = c.roles.map(r => ({ ...r, options: [{ value: "", label: t("Kingdom.Vacant") }, ...actors.map(a => ({ value: a.id, label: a.name, selected: a.id === r.actorId }))] }));
        c.log = c.log.map(e => ({ ...e, date: (() => { try { return formatGameDate(e.at); } catch { return ""; } })() }));
        return c;
      })(),
      pillars: (() => {
        const cats = {};
        for (const h of holdings) if (ters.some(x => x.id === h.territoryId) && h.status === "active") { const bp = getList("blueprints").find(b => b.id === h.blueprintId); const k = bp?.category || "economy"; cats[k] = (cats[k] ?? 0) + Math.max(1, n0(h.level)); }
        const avgStab = ters.length ? ters.reduce((a, x) => a + n0(x.stability), 0) / ters.length : 0;
        const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
        return [
          { key: "economy", icon: "fa-coins", value: clamp(((cats.economy ?? 0) + (cats.food ?? 0) + (cats.infrastructure ?? 0)) * 12) },
          { key: "loyalty", icon: "fa-heart", value: clamp(avgStab) },
          { key: "defense", icon: "fa-shield-halved", value: clamp(ters.length ? defense / ters.length : 0) },
          { key: "culture", icon: "fa-masks-theater", value: clamp(((cats.culture ?? 0) + (cats.religion ?? 0) + (cats.science ?? 0)) * 15) }
        ].map(x => ({ ...x, label: t(`Kingdom.Pillar.${x.key}`), low: x.value < 25 }));
      })()
    };
  }

  /** Datos de la vista de ciudad: cuadrícula, paleta de planos y edificio seleccionado. */
  #cityContext(ter) {
    const isGM = this.#editable;
    const holdings = getList("holdings");
    const blueprints = getList("blueprints");
    const stats = territoryStats(ter, holdings);
    const grid = cityGrid(ter, { holdings, stats });
    const realm = stats.realm;
    const tctx = realm ? { factionId: realm.factionId || undefined, actor: realm.rulerId ? game.actors.get(realm.rulerId) : null } : null;
    const A = adapter();
    const costText = (bp, lvl = 1) => {
      const c = costFor(bp, lvl);
      return [c.money ? A.formatMoney(c.money) : "", enabled("resources") ? describeEntries(bp.resourceCosts, lvl) : ""].filter(Boolean).join(" + ") || t("City.Free");
    };
    const afford = (bp, lvl = 1) => {
      const c = costFor(bp, lvl);
      return !tctx || !c.custom.length || checkCosts(c.custom, tctx, c.mult).ok;
    };
    const cat = k => ({ key: k || "economy", ...BUILDING_CATEGORIES[k || "economy"] ?? BUILDING_CATEGORIES.economy, label: t(`City.Cat.${k || "economy"}`) });
    const palette = blueprints.filter(b => isGM || b.playerBuildable).map(bp => {
      const req = requirementsFor(bp, ter, holdings);
      return {
        id: bp.id, name: bp.name, img: bp.img, cat: cat(bp.category), costText: costText(bp), days: costFor(bp, 1).days,
        ok: req.ok, fails: req.fails.join(" · "), afford: afford(bp), effectsText: effectsFromBp(bp, 1),
        produceText: enabled("resources") ? describeEntries(bp.resourceProduce) : "", partyBenefit: bp.partyBenefit, adjacency: adjacencyLabel(bp.adjacency),
        upgradeName: blueprints.find(b => b.id === bp.upgradeTo)?.name ?? ""
      };
    }).sort((a, b) => a.cat.key.localeCompare(b.cat.key) || a.name.localeCompare(b.name));
    // Edificio seleccionado
    let sel = null;
    const h = this._citySel ? holdings.find(x => x.id === this._citySel && x.territoryId === ter.id) : null;
    if (h) {
      const bp = blueprints.find(b => b.id === h.blueprintId) ?? {};
      const lvl = Math.max(1, n0(h.level));
      const adj = adjacencyBonus(h, grid, { holdings, blueprints });
      const next = blueprints.find(b => b.id === bp.upgradeTo);
      const total = costFor(bp, h.upgrading ? lvl + 1 : lvl).days || 1;
      sel = {
        id: h.id, name: h.name, img: bp.img, cat: cat(bp.category), level: lvl, maxLevel: n0(bp.maxLevel) || 1, status: h.status,
        statusLabel: t(`Building.Status.${h.status}`), building: h.status === "building", remaining: h.remaining,
        progress: h.status === "building" ? Math.round(100 * (1 - n0(h.remaining) / total)) : 100,
        effectsText: effectsFromBp(bp, lvl), adjPct: adj.pct, adjFrom: adj.from,
        produceText: enabled("resources") ? describeEntries(bp.resourceProduce, lvl * (1 + adj.pct / 100)) : "",
        upkeepText: [bp.upkeep ? A.formatMoney(n0(bp.upkeep) * lvl) : "", enabled("resources") ? describeEntries(bp.resourceUpkeep, lvl) : ""].filter(Boolean).join(" + "),
        partyBenefit: bp.partyBenefit, description: bp.description,
        canLevel: isGM && h.status !== "building" && lvl < (n0(bp.maxLevel) || 1), levelCost: costText(bp, lvl + 1), levelAfford: afford(bp, lvl + 1),
        next: next && isGM && h.status !== "building" ? { name: next.name, cost: costText(next), afford: afford(next), fails: requirementsFor(next, ter, holdings.filter(x => x.id !== h.id)).fails.join(" · ") } : null,
        chain: upgradeChain(bp, blueprints)
      };
    }
    // Beneficios para el grupo de los edificios activos
    const benefits = holdings.filter(x => x.territoryId === ter.id && x.status === "active").map(x => {
      const bp = blueprints.find(b => b.id === x.blueprintId);
      return bp?.partyBenefit ? { name: x.name, text: bp.partyBenefit, color: cat(bp.category).color } : null;
    }).filter(Boolean);
    const v = territoryView(ter, { holdings });
    return {
      ...v, realmColor: realm?.color ?? "", grid: { cols: grid.cols, rows: grid.rows }, palette, sel, benefits,
      effectsText: effectsText(stats.effects), treasury: realm?.factionId && enabled("resources")
        ? getDefs().filter(d => d.scope === "faction").map(d => ({ name: d.name, img: d.img, text: formatValue(d, getValue(d, `faction:${realm.factionId}`)) })) : [],
      layoutCols: ter.layout?.cols ?? "", layoutRows: ter.layout?.rows ?? ""
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const svg = this.element.querySelector(".af-rm-svg");
    if (svg) this.#draw(svg);
    this.element.querySelector("[data-brush-terrain]")?.addEventListener("change", ev => { this._brushTerrain = ev.target.value; });
    this.element.querySelector("[data-brush-realm]")?.addEventListener("change", ev => { this._brushRealm = ev.target.value; });
    for (const el of this.element.querySelectorAll("[data-ter-field]")) el.addEventListener("change", ev => this.#patchTer(ev.currentTarget));
    for (const el of this.element.querySelectorAll("[data-city-size]")) el.addEventListener("change", () => this.#resizeCity());
    for (const el of this.element.querySelectorAll("[data-court-role]")) el.addEventListener("change", ev => setCourtRole(this._realmId, ev.currentTarget.dataset.courtRole, ev.currentTarget.value));
    for (const el of this.element.querySelectorAll("[data-travel-role]")) el.addEventListener("change", ev => setRole(ev.currentTarget.dataset.travelRole, ev.currentTarget.value));
    this.element.querySelector("[data-party-transport]")?.addEventListener("change", ev => saveParty({ transport: ev.currentTarget.value }));
    this.element.querySelector("[data-unrest]")?.addEventListener("change", ev => setUnrest(this._realmId, ev.currentTarget.value));
    this.element.querySelector("[data-liege]")?.addEventListener("change", ev => setLiege(this._realmId, ev.currentTarget.value).catch(e => ui.notifications.warn(e.message)));
    this.element.querySelector("[data-tribute]")?.addEventListener("change", ev => { const r = getRealms().find(x => x.id === this._realmId); setLiege(this._realmId, r?.liegeId ?? "", ev.currentTarget.value); });
    for (const el of this.element.querySelectorAll("[data-edict]")) el.addEventListener("change", ev => setEdict(this._realmId, ev.currentTarget.dataset.edict, ev.currentTarget.value));
    this.element.querySelector("[data-explore-state]")?.addEventListener("change", async ev => { const { setExplored } = await import("../features/exploration.js"); await setExplored([this._sel?.id], Number(ev.currentTarget.value)); });
    // Paleta: arrastrar un plano a una casilla
    for (const el of this.element.querySelectorAll("[data-bp-drag]")) {
      el.addEventListener("dragstart", ev => { ev.dataTransfer.setData("text/plain", JSON.stringify({ afBlueprint: el.dataset.bpDrag })); ev.dataTransfer.effectAllowed = "copy"; });
    }
    // Esc sube un nivel
    if (!this._escBound) {
      this._escBound = true;
      this.element.addEventListener("keydown", ev => {
        if (ev.key !== "Escape" || ev.target.matches("input, textarea, select")) return;
        ev.stopPropagation();
        if (this._scale === "city") this._scale = this._realmId ? "realm" : "world";
        else if (this._scale === "realm") { this._scale = "world"; this._view = null; }
        else return;
        this.render();
      });
    }
  }

  async #patchTer(el) {
    const list = getTerritories();
    const id = this._scale === "city" ? this._cityId : this._sel?.id;
    const ter = list.find(x => x.id === id);
    if (!ter) return;
    const f = el.dataset.terField;
    if (f === "trait") {
      const set = new Set(ter.traitIds ?? []);
      el.checked ? set.add(el.value) : set.delete(el.value);
      ter.traitIds = [...set];
    } else if (el.type === "checkbox") ter[f] = el.checked;
    else if (el.dataset.type === "number") ter[f] = el.value === "" ? (f === "slots" ? "" : 0) : Number(el.value);
    else ter[f] = el.value;
    await saveList("territories", list);
  }

  async #resizeCity() {
    const [c, r] = [...this.element.querySelectorAll("[data-city-size]")].map(x => x.value);
    await resizeCity(this._cityId, c, r);
    this._cityView = null;
  }

  /* ---------------- Dibujo ---------------- */

  #el(tag, attrs = {}, parent = null) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
    parent?.append(e);
    return e;
  }

  #setView(svg, v) { svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`); }

  #draw(svg) {
    svg.replaceChildren();
    const defs = this.#el("defs", {}, svg);
    defs.innerHTML = MAP_DEFS + FOG_DEFS;
    if (this._scale === "city") this.#drawCity(svg, defs);
    else this.#drawWorld(svg, defs);
    this.#bind(svg);
  }

  #drawWorld(svg, defs) {
    const isGM = this.#editable;
    const terrains = new Map(getList("terrains").map(x => [x.id, x]));
    const realms = new Map(getRealms().map(r => [r.id, r]));
    const list = getTerritories().filter(x => isGM || x.visible);
    const { byKey } = territoryIndex(list);
    const holdings = getList("holdings");
    const capitals = new Set(getRealms().map(r => r.capitalId).filter(Boolean));
    const focus = this._scale === "realm" ? this._realmId : null;
    const root = this.#el("g", { class: "af-rm-root" }, svg);

    const qs = list.map(x => x.q), rs = list.map(x => x.r);
    const minQ = Math.min(0, ...qs) - 2, maxQ = Math.max(9, ...qs) + 2, minR = Math.min(0, ...rs) - 2, maxR = Math.max(6, ...rs) + 2;
    if (!this._view) this._view = this.#boundsView(list) ?? this.#boundsView([{ q: 0, r: 0 }, { q: 9, r: 6 }, { q: -3, r: 6 }]);
    this.#setView(svg, this._view);

    if (isGM && this._show.grid && this._scale === "world") {
      const g = this.#el("g", { class: "af-rm-grid" }, root);
      for (let r = minR; r <= maxR; r++) for (let q = minQ - Math.ceil(r / 2); q <= maxQ - Math.floor(r / 2); q++) {
        if (byKey.has(hexKey(q, r))) continue;
        const p = hexToPixel(q, r, SIZE);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 1), class: "af-rm-ghost", "data-q": q, "data-r": r }, g);
      }
    }

    // Terreno con relieve y decoración
    const gTer = this.#el("g", { class: "af-rm-ters" }, root);
    const gTop = this.#el("g", { class: "af-rm-top" }, root);
    const fog = fogOn();
    const stOf = ter => (fog ? exploreState(ter) : 2);
    // Para los jugadores, lo no explorado se ve como niebla y lo avistado sin detalles
    const hiddenDetail = new Set(!isGM && fog ? list.filter(x => stOf(x) < 2).map(x => x.id) : []);
    for (const ter of list) {
      const p = hexToPixel(ter.q, ter.r, SIZE);
      const st = stOf(ter);
      if (!isGM && st === 0) {
        const fg = this.#el("g", { class: "af-rm-fogtile" }, gTer);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 0.5), class: "af-rm-fogbase" }, fg);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 0.5), fill: "url(#af-fog)" }, fg);
        continue;
      }
      const terrain = terrains.get(ter.terrainId);
      const realm = realms.get(ter.realmId);
      const dim = focus && ter.realmId !== focus;
      const g = this.#el("g", { class: `af-rm-ter ${this._sel?.type === "ter" && this._sel.id === ter.id ? "selected" : ""} ${ter.visible ? "" : "is-hidden"} ${dim ? "af-rm-dim" : ""}`, "data-ter": ter.id }, gTer);
      const color = terrain?.color ?? "#6a6a6a";
      this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 0.5), fill: color, class: "af-rm-hex" }, g);
      this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 0.5), fill: "url(#af-shade)", class: "af-rm-relief" }, g);
      if (this._show.decor) {
        const deco = this.#el("g", { class: "af-rm-decor" }, g);
        deco.innerHTML = hexDecor(patternOf(terrain), p.x, p.y, SIZE, ter.q, ter.r);
      }
      if (realm) this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 4), fill: realm.color, stroke: realm.color, class: "af-rm-realmfill" }, g);
      if (st < 2 && (!isGM || this._show.fog)) this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 0.5), fill: "url(#af-fog)", class: `af-rm-fog s${st} ${isGM ? "gm" : ""}` }, g);
      // Capa superior (iconos y nombres): por encima de las fronteras
      const top = this.#el("g", { class: `af-rm-ter-top ${dim ? "af-rm-dim" : ""}`, "data-ter": ter.id }, gTop);
      if (Number(ter.stability) <= 20) this.#el("circle", { cx: p.x + SIZE * 0.5, cy: p.y - SIZE * 0.45, r: 7, class: "af-rm-unrest" }, top);
      if (capitals.has(ter.id)) this.#el("polygon", { points: star(p.x, p.y - SIZE * 0.6, 8, 3.5), class: "af-rm-capital" }, top);
      if (Number(ter.fort) > 0) this.#el("path", { d: tower(p.x - SIZE * 0.5, p.y - SIZE * 0.5, 8), class: "af-rm-fort" }, top);
      if (this._show.buildings) {
        const n = holdings.filter(h => h.territoryId === ter.id).length;
        for (let i = 0; i < Math.min(n, 5); i++) this.#el("rect", { x: p.x - (Math.min(n, 5) * 7 - 2) / 2 + i * 7, y: p.y + SIZE * 0.55, width: 5, height: 5, class: "af-rm-bld" }, top);
      }
      if (this._show.labels && !ter.hideLabel) {
        // Los nombres largos se estrechan para no salirse del hexágono
        const txt = this.#el("text", { x: p.x, y: p.y + SIZE * 0.42, class: "af-rm-label" }, top);
        txt.textContent = ter.name;
        if (ter.name.length > 13) { txt.setAttribute("textLength", SIZE * 1.55); txt.setAttribute("lengthAdjust", "spacingAndGlyphs"); }
      }
    }

    // Nombres de regiones y mares del mapa del mundo cargado (texto grande y tenue, como en un mapa de papel)
    if (this._show.labels && this._scale === "world") {
      const labels = game.settings.get("adventure-forge", "worldMapLabels") ?? [];
      if (labels.length) {
        const gL = this.#el("g", { class: "af-rm-regions" }, root);
        for (const lb of labels) {
          const p = hexToPixel(lb.q, lb.r, SIZE);
          const tx = this.#el("text", { x: p.x, y: p.y, class: lb.water ? "af-rm-region af-rm-sea" : "af-rm-region" }, gL);
          tx.textContent = lb.name;
        }
        gTop.before(gL);
      }
    }

    // Influencia: color del reino dominante, rayado si está disputada
    if (this._show.influence && enabled("realms")) {
      const infl = influenceMap(getTerritories(), holdings);
      const gI = this.#el("g", { class: "af-rm-influence" }, root);
      gTop.before(gI);
      for (const ter of list) {
        const inf = infl.get(ter.id);
        if (!inf?.dominant) continue;
        const realm = realms.get(inf.dominant);
        const p = hexToPixel(ter.q, ter.r, SIZE);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 1), fill: realm?.color, "fill-opacity": Math.min(0.65, 0.15 + inf.strength / 140).toFixed(2), class: "af-rm-infl" }, gI);
        if (inf.contested) this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 1), fill: "url(#af-stripes)", class: "af-rm-infl" }, gI);
        const tx = this.#el("text", { x: p.x, y: p.y - SIZE * 0.12, class: "af-rm-infl-num" }, gI);
        tx.textContent = inf.strength;
      }
    }

    // Fronteras entre reinos distintos
    const gB = this.#el("g", { class: "af-rm-borders" }, root);
    gTop.before(gB);
    for (const ter of list) {
      if (!ter.realmId) continue;
      const realm = realms.get(ter.realmId);
      const p = hexToPixel(ter.q, ter.r, SIZE);
      HEX_DIRS.forEach(([dq, dr], i) => {
        const nb = byKey.get(hexKey(ter.q + dq, ter.r + dr));
        if (nb?.realmId === ter.realmId) return;
        const a0 = (Math.PI / 180) * (60 * ((6 - i) % 6) - 30), a1 = a0 + Math.PI / 3;
        const s = SIZE - 3;
        this.#el("line", { x1: p.x + s * Math.cos(a0), y1: p.y + s * Math.sin(a0), x2: p.x + s * Math.cos(a1), y2: p.y + s * Math.sin(a1), stroke: realm?.color, class: `af-rm-border ${focus && ter.realmId !== focus ? "af-rm-dim" : ""}` }, gB);
      });
    }

    // Amenazas
    const terById = new Map(list.map(x => [x.id, x]));
    if (this._show.threats) {
      const gT = this.#el("g", { class: "af-rm-threats" }, root);
      for (const th of threatsView({ isGM })) {
        const ter = terById.get(th.territoryId);
        if (!ter || hiddenDetail.has(ter.id)) continue;
        const p = hexToPixel(ter.q, ter.r, SIZE);
        const g = this.#el("g", { class: `af-rm-threat ${this._sel?.type === "threat" && this._sel.id === th.id ? "selected" : ""}`, "data-threat": th.id, transform: `translate(${p.x + SIZE * 0.42},${p.y - SIZE * 0.05})` }, gT);
        this.#el("circle", { r: 10, fill: th.color ?? "#a02a2a", class: "af-rm-threat-ring" }, g);
        const clip = `rmt-${th.id}`;
        this.#el("circle", { r: 8 }, this.#el("clipPath", { id: clip }, defs));
        if (th.img) this.#el("image", { href: th.img, x: -8, y: -8, width: 16, height: 16, "clip-path": `url(#${clip})`, class: "af-rm-threat-img" }, g);
        for (let i = 0; i < th.level; i++) this.#el("circle", { cx: -6 + i * 3, cy: 13, r: 1.3, class: "af-rm-threat-pip" }, g);
      }
    }

    // Alcance del ejército seleccionado (días de marcha)
    const selArmy = this._sel?.type === "army" ? getArmies().find(a => a.id === this._sel.id) : null;
    if (selArmy && enabled("armies") && (isGM || selArmy.visible)) {
      const reach = reachable(selArmy.id, REACH_DAYS);
      const gR = this.#el("g", { class: "af-rm-reach" }, root);
      gTop.before(gR);
      for (const [id, days] of reach) {
        const ter = terById.get(id);
        if (!ter) continue;
        const p = hexToPixel(ter.q, ter.r, SIZE);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 6), class: `af-rm-reach-hex ${days <= 3 ? "near" : ""}` }, gR);
        const tx = this.#el("text", { x: p.x, y: p.y - SIZE * 0.3, class: "af-rm-reach-days" }, gR);
        tx.textContent = `${days}d`;
      }
    }

    // Ejércitos y rutas
    if (this._show.armies && enabled("armies")) {
      const gA = this.#el("g", { class: "af-rm-armies" }, root);
      const armies = armiesView().filter(a => a.territoryId && terById.has(a.territoryId) && (isGM || a.visible) && !hiddenDetail.has(a.territoryId));
      for (const a of armies) {
        if (!a.path?.length) continue;
        const pts = [a.territoryId, ...a.path].map(id => terById.get(id)).filter(Boolean).map(x => hexToPixel(x.q, x.r, SIZE));
        this.#el("polyline", { points: pts.map(p => `${p.x},${p.y}`).join(" "), stroke: a.realmColor, class: "af-rm-route" }, gA);
        const end = pts.at(-1);
        this.#el("circle", { cx: end.x, cy: end.y, r: 4, fill: a.realmColor, class: "af-rm-route-end" }, gA);
        const eta = this.#el("text", { x: end.x, y: end.y - 8, class: "af-rm-eta" }, gA);
        eta.textContent = `${a.eta}d`;
      }
      const perHex = new Map();
      for (const a of armies) perHex.set(a.territoryId, [...(perHex.get(a.territoryId) ?? []), a]);
      const clash = new Set(contested().map(c => c.territoryId));
      for (const [terId, as] of perHex) {
        const ter = terById.get(terId);
        const c = hexToPixel(ter.q, ter.r, SIZE);
        as.forEach((a, i) => {
          const off = (i - (as.length - 1) / 2) * 26;
          const g = this.#el("g", { class: `af-rm-army ${this._sel?.type === "army" && this._sel.id === a.id ? "selected" : ""}`, "data-army": a.id, transform: `translate(${c.x + off},${c.y - 5})` }, gA);
          const clip = `rmc-${a.id}`;
          this.#el("circle", { r: 11 }, this.#el("clipPath", { id: clip }, defs));
          this.#el("circle", { r: 14, fill: a.realmColor, class: "af-rm-army-ring" }, g);
          this.#el("image", { href: a.img, x: -11, y: -11, width: 22, height: 22, "clip-path": `url(#${clip})` }, g);
          const lbl = this.#el("text", { y: 14, class: "af-rm-army-size" }, g);
          lbl.textContent = a.size;
        });
      }
      for (const terId of clash) {
        const ter = terById.get(terId);
        if (!ter) continue;
        const c = hexToPixel(ter.q, ter.r, SIZE);
        const sw = this.#el("g", { class: "af-rm-clash", transform: `translate(${c.x},${c.y - SIZE * 0.62})` }, gA);
        this.#el("line", { x1: -7, y1: -7, x2: 7, y2: 7 }, sw);
        this.#el("line", { x1: 7, y1: -7, x2: -7, y2: 7 }, sw);
      }
    }
    // Lugares de interés
    if (this._show.pois) {
      const gP = this.#el("g", { class: "af-rm-pois" }, root);
      for (const ter of list) {
        if (hiddenDetail.has(ter.id) || (!isGM && stOf(ter) < 2)) continue;
        const pois = (ter.pois ?? []).filter(x => isGM || x.discovered).slice(0, 3);
        if (!pois.length) continue;
        const p = hexToPixel(ter.q, ter.r, SIZE);
        pois.forEach((poi, i) => {
          const g = this.#el("g", { class: `af-rm-poi ${poi.discovered ? "" : "undiscovered"}`, transform: `translate(${p.x - SIZE * 0.52 + i * 15},${p.y + SIZE * 0.08})`, "data-ter": ter.id }, gP);
          this.#el("circle", { r: 7.5, class: "af-rm-poi-ring" }, g);
          this.#el("image", { href: `modules/adventure-forge/assets/icons/pois/${poi.kind}.svg`, x: -6, y: -6, width: 12, height: 12 }, g);
          const ti = this.#el("title", {}, g); ti.textContent = poi.name;
        });
      }
    }
    // Grupo de aventureros: rastro y ficha (el GM la arrastra para viajar)
    const party = getParty();
    const partyTer = this._show.party ? terById.get(party.territoryId) : null;
    if (partyTer && (isGM || playerSees(partyTer))) {
      const gG = this.#el("g", { class: "af-rm-partylayer" }, root);
      const trail = (party.trail ?? []).slice(-14).map(id => terById.get(id)).filter(Boolean).map(x => hexToPixel(x.q, x.r, SIZE));
      if (trail.length > 1) this.#el("polyline", { points: trail.map(p => `${p.x},${p.y}`).join(" "), class: "af-rm-trail" }, gG);
      const c = hexToPixel(partyTer.q, partyTer.r, SIZE);
      const g = this.#el("g", { class: `af-rm-party ${this._sel?.type === "party" ? "selected" : ""}`, "data-party": "1", transform: `translate(${c.x},${c.y - SIZE * 0.42})` }, gG);
      this.#el("path", { d: "M0,12 L-9,-2 A10.5,10.5 0 1 1 9,-2 Z", class: "af-rm-party-pin" }, g);
      this.#el("image", { href: "modules/adventure-forge/assets/icons/presets/party.svg", x: -7.5, y: -14, width: 15, height: 15 }, g);
      const ti = this.#el("title", {}, g); ti.textContent = t("Explore.Party");
    }
    // Nombres grandes de los reinos (clic para entrar)
    if (this._scale === "world" && this._show.labels) {
      const gN = this.#el("g", { class: "af-rm-realmnames" }, root);
      gTop.before(gN);
      for (const realm of getRealms()) {
        if (!isGM && !realm.visible) continue;
        const mine = list.filter(x => x.realmId === realm.id && !(hiddenDetail.has(x.id) && stOf(x) === 0));
        if (!mine.length) continue;
        const pts = mine.map(x => hexToPixel(x.q, x.r, SIZE));
        const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
        const size = Math.max(14, Math.min(30, 8 + Math.sqrt(mine.length) * 4.5));
        const tx = this.#el("text", { x: cx, y: cy, class: "af-rm-realmname", fill: realm.color, "font-size": size, "data-realm": realm.id }, gN);
        tx.textContent = realm.name.toUpperCase();
      }
    }
    // Los iconos y nombres van por debajo de amenazas y ejércitos
    const over = root.querySelector(".af-rm-threats, .af-rm-armies");
    if (over) over.before(gTop); else root.append(gTop);
    const partyLayer = root.querySelector(".af-rm-partylayer");
    if (partyLayer) root.append(partyLayer);
    this.#el("g", { class: "af-rm-preview" }, root);
    this.#drawMinimap(list, terrains, realms);
  }

  /** Minimapa: territorios por color de reino (o de terreno) y el recuadro de la vista; clic para centrar. */
  #drawMinimap(list, terrains, realms) {
    const mm = this.element?.querySelector(".af-rm-minimap");
    if (!mm) return;
    mm.replaceChildren();
    if (!list.length) { mm.classList.add("is-empty"); return; }
    mm.classList.remove("is-empty");
    const b = this.#boundsView(list);
    mm.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`);
    const hideUnknown = !this.#editable && fogOn();
    for (const ter of list) {
      const p = hexToPixel(ter.q, ter.r, SIZE);
      const realm = realms.get(ter.realmId);
      if (hideUnknown && exploreState(ter) === 0) { this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE), class: "af-mm-fog" }, mm); continue; }
      this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE), fill: realm?.color ?? shade(terrains.get(ter.terrainId)?.color ?? "#666", -0.35), class: realm ? "" : "af-mm-free" }, mm);
    }
    const v = this._view;
    this.#el("rect", { x: v.x, y: v.y, width: v.w, height: v.h, class: "af-mm-view" }, mm);
    if (!mm.dataset.bound) {
      mm.dataset.bound = "1";
      mm.addEventListener("pointerdown", ev => {
        ev.stopPropagation();
        const p = this.#toSvg(mm, ev.clientX, ev.clientY);
        const svg = this.element.querySelector(".af-rm-svg");
        this._view = { ...this._view, x: p.x - this._view.w / 2, y: p.y - this._view.h / 2 };
        this.#setView(svg, this._view);
        this.#syncMinimap();
      });
    }
  }
  #syncMinimap() {
    const r = this.element?.querySelector(".af-mm-view");
    if (r && this._view) { r.setAttribute("x", this._view.x); r.setAttribute("y", this._view.y); r.setAttribute("width", this._view.w); r.setAttribute("height", this._view.h); }
  }

  #drawCity(svg, defs) {
    const isGM = this.#editable;
    const ter = getTerritories().find(x => x.id === this._cityId);
    if (!ter) return;
    const holdings = getList("holdings");
    const blueprints = getList("blueprints");
    const stats = territoryStats(ter, holdings);
    const grid = cityGrid(ter, { holdings, stats });
    const terrain = stats.terrain;
    const W = grid.cols * CELL, H = grid.rows * CELL, M = CELL * 1.2;
    if (!this._cityView) this._cityView = { x: -M, y: -M, w: W + M * 2, h: H + M * 2 };
    this.#setView(svg, this._cityView);
    const root = this.#el("g", { class: "af-rm-root af-city" }, svg);
    // Terreno alrededor, con su decoración
    const ground = shade(terrain.color ?? "#7a9a5a", -0.12);
    this.#el("rect", { x: -M * 3, y: -M * 3, width: W + M * 6, height: H + M * 6, fill: ground }, root);
    const deco = this.#el("g", { class: "af-rm-decor", opacity: 0.85 }, root);
    let markup = "";
    for (let i = -2; i <= grid.cols + 1; i += 2) for (const j of [-1.6, grid.rows + 0.6]) markup += hexDecor(patternOf(terrain), i * CELL, j * CELL, CELL, i, Math.round(j), { dense: 0.6 });
    for (let j = 0; j <= grid.rows; j += 2) for (const i of [-1.6, grid.cols + 0.6]) markup += hexDecor(patternOf(terrain), i * CELL, j * CELL, CELL, Math.round(i) + 50, j, { dense: 0.6 });
    deco.innerHTML = markup;
    // Muralla si hay fortificación
    if (n0(ter.fort) > 0) this.#el("rect", { x: -6, y: -6, width: W + 12, height: H + 12, rx: 8, class: "af-city-wall", "stroke-width": 3 + n0(ter.fort) * 1.5 }, root);
    this.#el("rect", { x: -2, y: -2, width: W + 4, height: H + 4, rx: 5, fill: shade(terrain.color ?? "#7a9a5a", 0.25), class: "af-city-base" }, root);

    const sel = this._citySel ? holdings.find(h => h.id === this._citySel) : null;
    const selCell = sel ? grid.cells.find(c => c.holdingId === sel.id) : null;
    const gC = this.#el("g", { class: "af-city-cells" }, root);
    for (const c of grid.cells) {
      const x = c.x * CELL, y = c.y * CELL;
      const g = this.#el("g", { class: `af-city-cell ${c.locked ? "locked" : ""} ${c.type ? "special" : ""} ${c.holdingId ? "has-bld" : ""} ${selCell?.key === c.key ? "selected" : ""}`, "data-cell": c.key }, gC);
      if (c.type) { g.innerHTML = cellArt(c.type, x, y, CELL); continue; }
      this.#el("rect", { x: x + 1, y: y + 1, width: CELL - 2, height: CELL - 2, rx: 3, class: "af-city-plot" }, g);
      if (c.locked) { this.#el("use", { href: "#af-s-lock", x: x + CELL * 0.32, y: y + CELL * 0.3, width: CELL * 0.36, height: CELL * 0.4, class: "af-city-lock" }, g); continue; }
      if (!c.holdingId) continue;
      const h = holdings.find(z => z.id === c.holdingId);
      const bp = blueprints.find(b => b.id === h?.blueprintId) ?? {};
      const catc = BUILDING_CATEGORIES[bp.category] ?? BUILDING_CATEGORIES.economy;
      const b = this.#el("g", { class: `af-city-bld status-${h.status}`, "data-holding": h.id }, g);
      this.#el("rect", { x: x + 3, y: y + 3, width: CELL - 6, height: CELL - 6, rx: 6, fill: catc.color, class: "af-city-tile" }, b);
      this.#el("rect", { x: x + 3, y: y + 3, width: CELL - 6, height: CELL - 6, rx: 6, fill: "url(#af-tile)" }, b);
      if (bp.img) this.#el("image", { href: bp.img, x: x + CELL * 0.2, y: y + CELL * 0.14, width: CELL * 0.6, height: CELL * 0.6, class: "af-city-img" }, b);
      const lvl = Math.max(1, n0(h.level));
      for (let i = 0; i < Math.min(lvl, 5); i++) this.#el("rect", { x: x + CELL / 2 - (Math.min(lvl, 5) * 6 - 2) / 2 + i * 6, y: y + CELL - 9, width: 4, height: 4, class: "af-city-pip" }, b);
      if (h.status === "building") {
        this.#el("rect", { x: x + 3, y: y + 3, width: CELL - 6, height: CELL - 6, rx: 6, fill: "url(#af-hatch)" }, b);
        const total = costFor(bp, h.upgrading ? lvl + 1 : lvl).days || 1;
        const pct = Math.max(0, Math.min(1, 1 - n0(h.remaining) / total));
        this.#el("rect", { x: x + 5, y: y + 5, width: (CELL - 10) * pct, height: 3, class: "af-city-progress" }, b);
      }
    }
    // Adyacencia del edificio seleccionado
    if (sel && selCell) {
      const adj = adjacencyBonus(sel, grid, { holdings, blueprints });
      const gAdj = this.#el("g", { class: "af-city-adj" }, root);
      for (const f of adj.from) {
        const [fx, fy] = f.key.split(",").map(Number);
        const x1 = fx * CELL + CELL / 2, y1 = fy * CELL + CELL / 2, x2 = selCell.x * CELL + CELL / 2, y2 = selCell.y * CELL + CELL / 2;
        this.#el("line", { x1, y1, x2, y2, class: "af-city-adj-line" }, gAdj);
        const tx = this.#el("text", { x: x2 + (x1 - x2) * 0.72, y: y2 + (y1 - y2) * 0.72 + 3, class: "af-city-adj-text" }, gAdj);
        tx.textContent = `${f.pct > 0 ? "+" : ""}${f.pct}%`;
      }
    }
    this.#el("rect", { x: -1, y: -1, width: 0, height: 0, class: "af-city-drop" }, root);
  }

  /* ---------------- Interacción ---------------- */

  #toSvg(svg, x, y) {
    const pt = svg.createSVGPoint();
    pt.x = x; pt.y = y;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  #getView() { return this._scale === "city" ? this._cityView : this._view; }
  #putView(svg, v) { if (this._scale === "city") this._cityView = v; else { this._view = v; this.#syncMinimap(); } this.#setView(svg, v); }
  #cellAt(p) {
    const x = Math.floor(p.x / CELL), y = Math.floor(p.y / CELL);
    return `${x},${y}`;
  }

  #bind(svg) {
    if (svg.dataset.bound) return;
    svg.dataset.bound = "1";
    let drag = null;
    svg.addEventListener("wheel", ev => {
      ev.preventDefault();
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      const k = ev.deltaY > 0 ? 1.12 : 1 / 1.12;
      const v = this.#getView();
      this.#putView(svg, { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w: v.w * k, h: v.h * k });
    }, { passive: false });

    svg.addEventListener("pointerdown", ev => {
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      const city = this._scale === "city";
      const armyEl = !city && ev.target.closest("[data-army]");
      const partyEl = !city && ev.target.closest("[data-party]");
      if (partyEl && this.#editable && this._mode === "select") { drag = { type: "party", el: partyEl, start: p, moved: false }; svg.setPointerCapture(ev.pointerId); return; }
      const bldEl = city && ev.target.closest("[data-holding]");
      if (armyEl && this.#editable) drag = { type: "army", id: armyEl.dataset.army, el: armyEl, start: p, moved: false };
      else if (bldEl && this.#editable && this._mode === "select") drag = { type: "bld", id: bldEl.dataset.holding, el: bldEl, start: p, moved: false };
      else if (this.#editable && city && this._mode === "cell" && ev.button === 0) { drag = { type: "cells", done: new Set() }; this.#paintCellAt(p, drag); }
      else if (this.#editable && !city && ["paint", "realm", "erase", "fog"].includes(this._mode) && ev.button === 0) { drag = { type: "paint", changed: new Map(), deleted: new Set() }; this.#paintAt(svg, p, drag); }
      else drag = { type: "pan", sx: ev.clientX, sy: ev.clientY, view: { ...this.#getView() }, moved: false, target: ev.target };
      svg.setPointerCapture(ev.pointerId);
    });
    svg.addEventListener("pointermove", ev => {
      if (!drag) return;
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      if (drag.type === "pan") {
        const r = svg.getBoundingClientRect();
        const v = this.#getView();
        const dx = (ev.clientX - drag.sx) * (v.w / r.width), dy = (ev.clientY - drag.sy) * (v.h / r.height);
        if (Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) > 4) drag.moved = true;
        this.#putView(svg, { ...drag.view, x: drag.view.x - dx, y: drag.view.y - dy });
      } else if (drag.type === "army") {
        if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 6) drag.moved = true;
        if (drag.moved) { drag.el.setAttribute("transform", `translate(${p.x},${p.y})`); this.#previewMarch(svg, drag, p); }
      } else if (drag.type === "party") {
        if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 6) drag.moved = true;
        if (drag.moved) { drag.el.setAttribute("transform", `translate(${p.x},${p.y})`); this.#previewTrip(svg, drag, p); }
      } else if (drag.type === "bld") {
        if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 6) drag.moved = true;
        if (drag.moved) { drag.el.setAttribute("transform", `translate(${p.x - drag.start.x},${p.y - drag.start.y})`); this.#highlightCell(svg, this.#cellAt(p)); }
      } else if (drag.type === "paint") this.#paintAt(svg, p, drag);
      else if (drag.type === "cells") this.#paintCellAt(p, drag);
    });
    svg.addEventListener("pointerup", async ev => {
      const d = drag;
      drag = null;
      if (!d) return;
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      try {
        if (d.type === "paint") await this.#commitPaint(d);
        else if (d.type === "cells") { if (d.pending) await d.pending; }
        else if (d.type === "party") {
          if (!d.moved) { this._sel = { type: "party" }; return this.render(); }
          const { q, r } = pixelToHex(p.x, p.y, SIZE);
          const target = getTerritories().find(x => x.q === q && x.r === r);
          if (!target) return this.#draw(svg);
          if (ev.shiftKey) await placeParty(target.id);
          else await travelParty(target.id);
          this._sel = { type: "party" };
          this.render();
        } else if (d.type === "army") {
          if (!d.moved) { this._sel = { type: "army", id: d.id }; return this.render(); }
          const { q, r } = pixelToHex(p.x, p.y, SIZE);
          const target = getTerritories().find(x => x.q === q && x.r === r);
          if (!target) return this.#draw(svg);
          await orderMarch(d.id, target.id, { instant: ev.shiftKey });
          this._sel = { type: "army", id: d.id };
          ui.notifications.info(ev.shiftKey ? t("Realm.Moved") : t("Realm.Marching", { place: target.name }));
        } else if (d.type === "bld") {
          if (!d.moved) { this._citySel = d.id; return this.render(); }
          await moveHolding(d.id, this.#cellAt(p));
          this._citySel = d.id;
        } else if (d.type === "pan" && !d.moved) await this.#click(d.target);
      } catch (err) { ui.notifications.error(err.message); this.render(); }
    });
    svg.addEventListener("dblclick", ev => {
      if (this._scale === "city") return;
      const armyEl = ev.target.closest("[data-army]");
      if (armyEl) return RealmMap.#openArmies.call(this);
      const terEl = ev.target.closest("[data-ter]");
      if (!terEl) return;
      const ter = getTerritories().find(x => x.id === terEl.dataset.ter);
      if (!ter) return;
      // Mundo → reino → ciudad
      if (this._scale === "world" && ter.realmId) this.#enterRealm(ter.realmId);
      else this.#enterCity(ter.id);
      this._sel = null;
      this.render();
    });
    // Soltar planos de la paleta sobre la ciudad
    svg.addEventListener("dragover", ev => {
      if (this._scale !== "city") return;
      ev.preventDefault();
      this.#highlightCell(svg, this.#cellAt(this.#toSvg(svg, ev.clientX, ev.clientY)));
    });
    svg.addEventListener("dragleave", () => this.#highlightCell(svg, null));
    svg.addEventListener("drop", async ev => {
      if (this._scale !== "city") return;
      ev.preventDefault();
      this.#highlightCell(svg, null);
      let data = null;
      try { data = JSON.parse(ev.dataTransfer.getData("text/plain")); } catch { return; }
      if (!data?.afBlueprint) return;
      await this.#build(data.afBlueprint, this.#cellAt(this.#toSvg(svg, ev.clientX, ev.clientY)), { free: ev.shiftKey });
    });
  }

  async #click(target) {
    if (this._scale === "city") {
      const bld = target.closest?.("[data-holding]");
      const cell = target.closest?.("[data-cell]");
      this._citySel = bld ? bld.dataset.holding : null;
      this._cityCell = !bld && cell && !cell.classList.contains("locked") && !cell.classList.contains("special") ? cell.dataset.cell : null;
      return this.render();
    }
    const realmName = target.closest?.("[data-realm]");
    if (realmName) { this.#enterRealm(realmName.dataset.realm); this._sel = null; return this.render(); }
    const thEl = target.closest?.("[data-threat]");
    if (thEl) { this._sel = { type: "threat", id: thEl.dataset.threat }; return this.render(); }
    const terEl = target.closest?.("[data-ter]");
    if (terEl) { this._sel = { type: "ter", id: terEl.dataset.ter }; return this.render(); }
    const ghost = target.closest?.(".af-rm-ghost");
    if (ghost && this.#editable) {
      const ter = await this.#create(Number(ghost.dataset.q), Number(ghost.dataset.r));
      this._sel = { type: "ter", id: ter.id };
      return this.render();
    }
    if (this._sel) { this._sel = null; this.render(); }
  }

  /** Ruta y días del viaje del grupo mientras se arrastra su ficha. */
  #previewTrip(svg, d, p) {
    const { q, r } = pixelToHex(p.x, p.y, SIZE);
    const key = hexKey(q, r);
    if (d.lastKey === key) return;
    d.lastKey = key;
    const g = svg.querySelector(".af-rm-preview");
    g?.replaceChildren();
    const target = getTerritories().find(x => x.q === q && x.r === r);
    const trip = target ? planTrip(target.id) : null;
    if (!g || !trip) return;
    const byId = new Map(getTerritories().map(x => [x.id, x]));
    const pts = trip.path.map(id => byId.get(id)).filter(Boolean).map(x => hexToPixel(x.q, x.r, SIZE));
    this.#el("polyline", { points: pts.map(p => `${p.x},${p.y}`).join(" "), class: "af-rm-trip" }, g);
    const end = pts.at(-1);
    const tx = this.#el("text", { x: end.x, y: end.y - SIZE * 0.55, class: "af-rm-eta af-rm-trip-days" }, g);
    tx.textContent = t("Explore.DaysShort", { days: trip.days });
  }

  /** Ruta provisional y días mientras se arrastra un ejército. */
  #previewMarch(svg, d, p) {
    const { q, r } = pixelToHex(p.x, p.y, SIZE);
    const key = hexKey(q, r);
    if (d.lastKey === key) return;
    d.lastKey = key;
    const g = svg.querySelector(".af-rm-preview");
    g?.replaceChildren();
    const army = getArmies().find(a => a.id === d.id);
    const ters = getTerritories();
    const target = ters.find(x => x.q === q && x.r === r);
    if (!army || !target || !g) return;
    const route = findPath(army.territoryId, target.id, ters);
    if (!route) return;
    const byId = new Map(ters.map(x => [x.id, x]));
    const pts = route.path.map(id => byId.get(id)).map(x => hexToPixel(x.q, x.r, SIZE));
    this.#el("polyline", { points: pts.map(z => `${z.x},${z.y}`).join(" "), class: "af-rm-route af-rm-route-preview" }, g);
    const days = Math.max(1, Math.ceil(route.cost / armySpeed(army) - 1e-9));
    const end = pts.at(-1);
    const tx = this.#el("text", { x: end.x, y: end.y + SIZE * 0.08, class: "af-rm-eta big" }, g);
    tx.textContent = t("Realm.DaysShort", { n: days });
  }

  #highlightCell(svg, key) {
    const r = svg.querySelector(".af-city-drop");
    if (!r) return;
    if (!key) return r.setAttribute("width", 0);
    const [x, y] = key.split(",").map(Number);
    Object.entries({ x: x * CELL, y: y * CELL, width: CELL, height: CELL }).forEach(([k, v]) => r.setAttribute(k, v));
  }

  #paintCellAt(p, d) {
    const key = this.#cellAt(p);
    if (d.done.has(key)) return;
    d.done.add(key);
    const [x, y] = key.split(",").map(Number);
    const ter = getTerritories().find(z => z.id === this._cityId);
    if (!ter || x < 0 || y < 0) return;
    d.pending = (d.pending ?? Promise.resolve()).then(() => paintCell(this._cityId, key, this._cellBrush));
  }

  /** Pinta (terreno, reino) o borra el hexágono bajo el puntero, con vista previa inmediata. */
  #paintAt(svg, p, d) {
    const { q, r } = pixelToHex(p.x, p.y, SIZE);
    const key = hexKey(q, r);
    const ter = getTerritories().find(x => x.q === q && x.r === r);
    const el = ter ? svg.querySelector(`[data-ter="${ter.id}"] .af-rm-hex`) : svg.querySelector(`.af-rm-ghost[data-q="${q}"][data-r="${r}"]`);
    if (this._mode === "erase") {
      if (ter && !d.deleted.has(ter.id)) { d.deleted.add(ter.id); svg.querySelector(`[data-ter="${ter.id}"]`)?.classList.add("af-rm-erasing"); }
      return;
    }
    if (d.changed.has(key)) return;
    if (this._mode === "fog") {
      if (!ter) return;
      d.changed.set(key, { q, r, id: ter.id });
      svg.querySelector(`[data-ter="${ter.id}"]`)?.classList.add(`af-rm-fogpaint-${this._brushFog}`);
      return;
    }
    d.changed.set(key, { q, r, id: ter?.id ?? null });
    if (!el) return;
    if (this._mode === "paint") { el.setAttribute("fill", terrainOf({ terrainId: this._brushTerrain }).color); el.classList.remove("af-rm-ghost"); el.classList.add("af-rm-hex"); }
    if (this._mode === "realm") {
      const realm = getRealms().find(x => x.id === this._brushRealm);
      el.setAttribute("fill", realm?.color ?? (ter ? terrainOf(ter).color : "#6a6a6a"));
      el.classList.remove("af-rm-ghost");
    }
  }

  async #commitPaint(d) {
    const list = getTerritories();
    if (this._mode === "erase") {
      if (!d.deleted.size) return;
      await saveList("territories", list.filter(x => !d.deleted.has(x.id)));
      if (d.deleted.has(this._sel?.id)) this._sel = null;
      return;
    }
    if (this._mode === "fog") {
      for (const c of d.changed.values()) { const ter = list.find(x => x.id === c.id); if (ter) ter.explored = this._brushFog; }
      if (d.changed.size) await saveList("territories", list);
      return;
    }
    let count = list.length;
    for (const c of d.changed.values()) {
      let ter = c.id ? list.find(x => x.id === c.id) : null;
      if (!ter) {
        ter = newTerritory({ q: c.q, r: c.r, terrainId: this._brushTerrain, realmId: this._mode === "realm" ? this._brushRealm : "", name: this.#autoName(++count) });
        list.push(ter);
      }
      if (this._mode === "paint") ter.terrainId = this._brushTerrain;
      if (this._mode === "realm") ter.realmId = this._brushRealm;
    }
    await saveList("territories", list);
  }

  #autoName(n) {
    const terrain = getList("terrains").find(x => x.id === this._brushTerrain);
    return `${terrain?.name ?? t("Realm.NewTerritory")} ${n}`;
  }

  async #create(q, r) {
    const list = getTerritories();
    const ter = newTerritory({ q, r, terrainId: this._brushTerrain, realmId: this._brushRealm, name: this.#autoName(list.length + 1) });
    list.push(ter);
    await saveList("territories", list);
    return ter;
  }

  /** Construye un plano en una casilla de la ciudad: paga el tesoro del reino (Mayús: gratis). */
  async #build(blueprintId, cell, { free = false } = {}) {
    try {
      const h = await clientBuild({ blueprintId, territoryId: this._cityId, cell, realmPays: this.#editable, free: this.#editable && free });
      if (h?.id) this._citySel = h.id;
    } catch (err) { ui.notifications.error(err.message); }
  }

  /* ---------------- Acciones ---------------- */

  static #setMode(event, target) { this._mode = target.dataset.mode; this.render(); }
  static #toggle(event, target) { this._show[target.dataset.key] = !this._show[target.dataset.key]; this.render(); }
  static #fit() {
    if (this._scale === "city") this._cityView = null;
    else this._view = this._scale === "realm" ? this.#boundsView(getTerritories().filter(x => x.realmId === this._realmId)) : null;
    this.render();
  }
  static #clearSel() { this._sel = null; this._citySel = null; this.render(); }
  static #selectArmy(event, target) { this._sel = { type: "army", id: target.closest("[data-army-id]").dataset.armyId }; this.render(); }
  static #selectTer(event, target) { this._sel = { type: "ter", id: target.dataset.terId }; this.render(); }
  static #selectThreat(event, target) { this._sel = { type: "threat", id: target.dataset.threatId }; this.render(); }
  static #goWorld() { this._scale = "world"; this._view = null; if (this._mode === "cell") this._mode = "select"; this.render(); }
  static #goRealm(event, target) { this.#enterRealm(target.dataset.id ?? this._realmId); this._sel = null; this.render(); }
  static #goCity(event, target) { this.#enterCity(target.dataset.terId ?? target.dataset.id ?? this._sel?.id); this.render(); }
  static #setBrush(event, target) { this._cellBrush = target.dataset.brush; this._mode = "cell"; this.render(); }

  static async #buildBp(event, target) {
    const bpId = target.closest("[data-bp-id]").dataset.bpId;
    const ter = getTerritories().find(x => x.id === this._cityId);
    if (!ter) return;
    // En la casilla elegida o en la primera libre
    let cell = this._cityCell;
    if (!cell) cell = cityGrid(ter).cells.find(c => !c.type && !c.locked && !c.holdingId)?.key;
    if (!cell) return ui.notifications.warn(t("Realm.NoSlots", { name: ter.name }));
    await this.#build(bpId, cell, { free: event.shiftKey });
    this._cityCell = null;
  }

  static async #levelUp(event) {
    await clientUpgrade(this._citySel, null, { realmPays: true, free: event.shiftKey }).catch(err => ui.notifications.error(err.message));
  }
  static async #transform(event) {
    await clientUpgrade(this._citySel, null, { transform: true, realmPays: true, free: event.shiftKey }).catch(err => ui.notifications.error(err.message));
  }
  static async #demolish() {
    const h = getList("holdings").find(x => x.id === this._citySel);
    if (!h || !(await confirm(t("City.Demolish"), t("City.ConfirmDemolish", { name: escapeHTML(h.name) })))) return;
    await clientDemolish(h.id).catch(err => ui.notifications.error(err.message));
    this._citySel = null;
  }

  static async #deleteTer() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter || !(await confirm(t("Realm.DeleteTerritory"), t("Realm.ConfirmDelete", { name: escapeHTML(ter.name) })))) return;
    await saveList("territories", getTerritories().filter(x => x.id !== ter.id));
    this._sel = null;
  }

  /** «Construir»: abre la ciudad del territorio, donde se construye arrastrando planos. */
  static async #buildHere() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter) return;
    if (!getList("blueprints").length) return ui.notifications.warn(t("Building.NoBlueprints"));
    this.#enterCity(ter.id);
    this.render();
  }

  static async #newArmyHere() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter) return;
    const army = newArmy({ territoryId: ter.id, realmId: ter.realmId, name: `${t("Army.NewArmy")} (${ter.name})` });
    await saveList("armies", [...getList("armies"), army]);
    this._sel = { type: "army", id: army.id };
  }

  static async #threatHere() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter) return;
    const res = await promptForm(t("Threat.NewHere", { name: ter.name }), `
      <div class="form-group"><label>${t("Threat.KindLabel")}</label><select name="kind">${Object.keys(THREAT_KINDS).map(k => `<option value="${k}">${t(`Threat.Kind.${k}`)}</option>`).join("")}</select></div>
      <div class="form-group"><label>${t("Threat.Level")}</label><input type="number" name="level" value="1" min="1" max="5"></div>`, t("Common.Create"));
    if (!res) return;
    const th = await spawnThreat(ter.id, res.kind, { level: Math.max(1, Math.min(5, Number(res.level) || 1)) });
    this._sel = { type: "threat", id: th.id };
  }

  static async #threatLevel(event, target) {
    const list = getList("threats");
    const th = list.find(x => x.id === this._sel?.id);
    if (!th) return;
    th.level = Math.max(1, Math.min(n0(th.maxLevel) || 5, n0(th.level) + Number(target.dataset.delta)));
    await saveList("threats", list);
  }

  static async #threatDelete() {
    const th = getList("threats").find(x => x.id === this._sel?.id);
    if (!th || !(await confirm(t("Common.Delete"), t("Threat.ConfirmDelete", { name: escapeHTML(th.name) })))) return;
    await saveList("threats", getList("threats").filter(x => x.id !== th.id));
    this._sel = null;
  }

  static async #halt(event, target) { await haltArmy(target.closest("[data-army-id]").dataset.armyId); }

  static async #battleHere(event, target) {
    const terId = target.dataset.terId ?? (this._sel?.type === "threat" ? getList("threats").find(x => x.id === this._sel.id)?.territoryId : this._sel?.id);
    const c = contested().find(x => x.territoryId === terId);
    const { BattleSim } = await import("./battle-sim.js");
    if (!c) return BattleSim.open({ territoryId: terId });
    const ter = getTerritories().find(x => x.id === terId);
    // Contra amenazas: todos los ejércitos atacan a las amenazas del territorio
    if (c.threats.length && new Set(c.armies.map(a => a.realmId || a.id)).size <= 1) {
      return BattleSim.open({ armiesA: c.armies.map(a => a.id), armiesB: c.threats.map(x => `threat:${x.id}`), territoryId: terId, defender: 1 });
    }
    const realms = [...new Set(c.armies.map(a => a.realmId || a.id))];
    const defRealm = realms.includes(ter?.realmId) ? ter.realmId : realms[1];
    const a = c.armies.filter(x => (x.realmId || x.id) !== defRealm).map(x => x.id);
    const b = c.armies.filter(x => (x.realmId || x.id) === defRealm).map(x => x.id);
    BattleSim.open({ armiesA: a, armiesB: b, territoryId: terId, defender: 1 });
  }

  /** «Siguiente turno»: avanza el reloj del mundo un periodo de los territorios (todo se simula). */
  static async #travelHere() {
    try { await travelParty(this._sel?.id); this._sel = { type: "party" }; this.render(); }
    catch (err) { ui.notifications.warn(err.message); }
  }
  static async #realmEvent() {
    const { generate } = await import("../features/generators.js");
    const ev = await generate("realmEvent");
    const label = await applyRealmEvent(this._realmId, ev.data.effects, ev.title);
    ui.notifications.info(`${ev.title} (${label})`);
  }

  static async #nextTurn() {
    const { resolveBetweenSessions } = await import("../features/time.js");
    const days = Math.max(1, Number(setting("realmPeriodDays")) || 7);
    await resolveBetweenSessions(days, { moveClock: true });
    this.render();
  }

  static async #openArmies() { return RealmMap.#hub("armies"); }
  static async #openHubTab(event, target) { return RealmMap.#hub(target.dataset.tab); }
  static async #hub(tab) {
    const { ForgeHub } = await import("./hub.js");
    const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub();
    app._tab = tab;
    app.render({ force: true });
  }
}

/** «+10 % defensa · +2 estabilidad…» a partir de los efectos sumados. */
function effectsText(e = {}) {
  const parts = [];
  if (n0(e.defense)) parts.push(`${n0(e.defense) > 0 ? "+" : ""}${n0(e.defense)}% ${t("City.Eff.defense")}`);
  if (n0(e.stability)) parts.push(`${n0(e.stability) > 0 ? "+" : ""}${n0(e.stability)} ${t("City.Eff.stability")}`);
  if (n0(e.growth)) parts.push(`${n0(e.growth) > 0 ? "+" : ""}${Math.round(n0(e.growth) * 10) / 10}% ${t("City.Eff.growth")}`);
  if (n0(e.influence)) parts.push(`${n0(e.influence) > 0 ? "+" : ""}${n0(e.influence)} ${t("City.Eff.influence")}`);
  if (n0(e.slots)) parts.push(`${n0(e.slots) > 0 ? "+" : ""}${n0(e.slots)} ${t("City.Eff.slots")}`);
  return parts.join(" · ");
}
function effectsFromBp(bp, lvl) {
  return effectsText({ defense: n0(bp.effDefense) * lvl, stability: n0(bp.effStability) * lvl, growth: n0(bp.effGrowth) * lvl, influence: n0(bp.effInfluence) * lvl, slots: n0(bp.effSlots) });
}
/** Cadena de mejoras de un plano: Granja → Granja grande → Latifundio. */
function upgradeChain(bp, blueprints) {
  const out = [];
  const seen = new Set();
  let cur = bp;
  while (cur && !seen.has(cur.id) && out.length < 6) { seen.add(cur.id); out.push({ name: cur.name, current: cur.id === bp.id }); cur = blueprints.find(b => b.id === cur.upgradeTo); }
  return out.length > 1 ? out : [];
}

function star(cx, cy, R, r) {
  return Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2, rad = i % 2 ? r : R;
    return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
}
function tower(x, y, s) {
  return `M${x - s / 2},${y + s / 2} v${-s} h${s / 4} v${s / 4} h${s / 4} v${-s / 4} h${s / 4} v${s} z`;
}
