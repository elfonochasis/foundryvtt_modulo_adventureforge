/* Buscador rápido (Mayús+K): salta a cualquier elemento del módulo o lanza una acción frecuente */
import { MODULE_ID, t, tpl, escapeHTML } from "../core/utils.js";
import { enabled, opt } from "../core/features.js";
import { getList } from "../core/store.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const MAX = 14;

/** Texto normalizado para comparar sin mayúsculas ni tildes. */
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Puntuación sencilla: empieza por > palabra que empieza por > contiene > letras en orden. */
function score(text, q) {
  const s = norm(text);
  if (!q) return 1;
  if (s.startsWith(q)) return 100 - s.length / 100;
  if (s.split(/[\s·,()-]+/).some(w => w.startsWith(q))) return 70 - s.length / 100;
  if (s.includes(q)) return 50 - s.length / 100;
  let i = 0;
  for (const ch of s) if (ch === q[i]) i++;
  return i === q.length ? 20 - s.length / 100 : 0;
}

/** Resalta en negrita la parte del texto que coincide con la búsqueda (sin tildes ni mayúsculas). */
function highlight(text, q) {
  const raw = String(text ?? "");
  if (!q) return escapeHTML(raw);
  const i = norm(raw).indexOf(q);
  if (i < 0) return escapeHTML(raw);
  return `${escapeHTML(raw.slice(0, i))}<b>${escapeHTML(raw.slice(i, i + q.length))}</b>${escapeHTML(raw.slice(i + q.length))}`;
}

const api = () => game.modules.get(MODULE_ID).api;

async function openHubTab(tab) {
  const { ForgeHub } = await import("./hub.js");
  const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub();
  app._tab = tab;
  app.render({ force: true });
}

/** Todo lo que se puede buscar, según permisos y funciones activas. */
function index() {
  const isGM = game.user.isGM;
  const out = [];
  const push = (kind, icon, label, run, sub = "") => out.push({ kind, icon, label, sub, run });

  // Acciones
  const cmd = (icon, key, run, when = true) => when && push("command", icon, t(`QuickFind.Cmd.${key}`), run, t("QuickFind.Command"));
  cmd("fa-book-open", "log", () => api().openQuestLog(), enabled("quests"));
  cmd("fa-calendar-days", "calendar", () => api().calendar.open(), enabled("calendar"));
  cmd("fa-hammer", "hub", () => api().openHub(), isGM);
  cmd("fa-forward", "resolve", () => api().simulation.prompt(), isGM);
  cmd("fa-plus", "newQuest", () => api().openQuestEditor(null), isGM && enabled("quests"));
  cmd("fa-calendar-plus", "manageCalendars", () => api().calendar.manage(), isGM && enabled("calendar"));
  cmd("fa-database", "export", () => api().exportData(), isGM);
  cmd("fa-book-atlas", "library", () => api().library.open(), isGM);
  cmd("fa-flag-checkered", "turn", () => api().turnReport.open(), isGM);
  cmd("fa-binoculars", "forecast", () => api().forecast.open(), isGM);
  cmd("fa-map", "realmMap", () => api().realms.openMap(), enabled("realms"));
  cmd("fa-graduation-cap", "tutorials", () => api().tutorials.open(), true);
  cmd("fa-screwdriver-wrench", "workshop", () => api().workshop.open(), true);
  for (const g of ["dungeon", "darkGift", "scene", "stronghold", "trap", "itemHistory", "blackMarket", "dread", "companion", "catastrophe", "injury", "curse", "plot", "merchant", "hoard"]) cmd("fa-dice", `gen_${g}`, async () => api().generators.post(await api().generators.generate(g)), isGM);
  cmd("fa-beer-mug-empty", "tavern", () => api().tavern.open(), enabled("tavern"));
  cmd("fa-hourglass-half", "clockSearch", () => api().clock.spend(1, t("Clock.Action.search")), isGM && opt("realms.exploreClock"));
  for (const w of ["world", "realm", "settlement", "npc", "quest", "shop"]) cmd("fa-wand-magic-sparkles", `wizard_${w}`, () => api().wizards.open(w), isGM);
  for (const g of ["npc", "hook", "encounter", "rumor", "site"]) cmd("fa-dice", `gen_${g}`, async () => api().generators.post(await api().generators.generate(g)), isGM);
  cmd("fa-swords", "battle", () => api().battles.open(), isGM && enabled("armies"));
  cmd("fa-magnifying-glass", "search", () => api().search(), enabled("containers"));

  // Misiones
  if (enabled("quests")) {
    for (const q of api()?.quests?.visible?.() ?? []) push("quest", "fa-scroll", q.title, () => api().openQuestLog(q.id), t(`Quest.Status.${q.status}`));
  }
  // Tiendas, contenedores, tablones
  if (isGM) {
    const kinds = { shop: ["fa-store", "Hub.Tab.shops"], container: ["fa-box-open", "Hub.Tab.containers"], board: ["fa-thumbtack", "Hub.Tab.boards"] };
    for (const a of game.actors) {
      const k = a.getFlag(MODULE_ID, "kind");
      if (kinds[k]) push(k, kinds[k][0], a.name, () => a.sheet.render({ force: true }), t(kinds[k][1]));
    }
  }
  // Colecciones del GM que se abren en su pestaña del panel
  const coll = (key, feature, icon, tab, label = x => x.name) => {
    if (!isGM || !enabled(feature)) return;
    for (const x of getList(key)) push(key, icon, label(x), () => openHubTab(tab), t(`Hub.Tab.${tab}`));
  };
  coll("factions", "factions", "fa-flag", "factions");
  coll("clocks", "clocks", "fa-hourglass-half", "clocks");
  coll("blueprints", "buildings", "fa-building", "buildings");
  coll("holdings", "buildings", "fa-building-flag", "buildings");
  coll("resourceDefs", "resources", "fa-cubes", "resources");
  coll("recipes", "crafting", "fa-hammer", "recipes");
  coll("rumors", "rumors", "fa-ear-listen", "rumors", x => x.text ?? x.name ?? "");
  coll("unitTypes", "armies", "fa-person-military-rifle", "armies");
  if (enabled("realms")) {
    for (const x of getList("threats")) if (isGM || x.visible) push("threat", "fa-skull", x.name, () => api().realms.openMap({ threatId: x.id }), t("Threat.Threat"));
    for (const r of getList("realms")) if (isGM || r.visible) push("realm", "fa-chess-rook", r.name, () => api().realms.openMap({ realmId: r.id }), t("Realm.Realm"));
  }
  if (enabled("realms")) {
    for (const x of getList("territories")) if (isGM || x.visible) push("territory", "fa-map-location-dot", x.name, () => api().realms.openMap({ territoryId: x.id }), t("Realm.Territory"));
  }
  if (enabled("armies")) {
    for (const a of getList("armies")) if (isGM || a.visible) push("army", "fa-chess-knight", a.name, () => api().realms.openMap({ armyId: a.id }), t("Army.Army"));
  }
  // Redes (también los jugadores, si son visibles)
  if (enabled("networks")) {
    for (const n of api()?.networks?.getAll?.({ forPlayers: !isGM }) ?? []) push("network", "fa-diagram-project", n.name, () => api().networks.open(n.id), t("Network.Title"));
  }
  // Calendarios
  if (isGM && enabled("calendar")) {
    for (const c of api().calendar.getAll()) push("calendar", "fa-calendar", c.name, () => api().calendar.manage(), t("Calendar.Calendars"));
  }
  return out.filter(x => x.label);
}

export class QuickFind extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-quick-find",
    classes: ["adventure-forge", "af-quick-find"],
    position: { width: 520, height: "auto", top: 90 },
    window: { title: "AF.QuickFind.Title", icon: "fa-solid fa-magnifying-glass", minimizable: false },
    actions: { pick: QuickFind.#pick }
  };

  static PARTS = { main: { template: tpl("quick-find") } };

  static open() {
    const app = foundry.applications.instances.get("af-quick-find") ?? new QuickFind();
    app._query = "";
    app._sel = 0;
    return app.render({ force: true });
  }

  _query = "";
  _sel = 0;
  #items = [];

  #compute() {
    const q = norm(this._query.trim());
    this.#items = index()
      .map(x => ({ ...x, score: Math.max(score(x.label, q), score(x.sub, q) * 0.5) }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score || (a.kind === "command" ? -1 : 0))
      .slice(0, MAX);
    this._sel = Math.min(this._sel, Math.max(0, this.#items.length - 1));
    return this.#items.map((x, i) => ({ i, icon: x.icon, label: highlight(x.label, q), sub: escapeHTML(x.sub), selected: i === this._sel }));
  }

  async _prepareContext() {
    return { query: this._query, results: this.#compute() };
  }

  /** Sólo se redibuja la lista: el campo de texto no se toca y no se pierden pulsaciones. */
  #refreshList() {
    const list = this.element.querySelector(".af-qf-list");
    const rows = this.#compute();
    list.innerHTML = rows.length
      ? rows.map(r => `<li role="option" data-action="pick" data-qf-i="${r.i}" tabindex="-1" class="${r.selected ? "selected" : ""}" aria-selected="${r.selected}"><i class="fa-solid ${r.icon} fa-fw"></i> <span class="af-grow">${r.label}</span> <small>${r.sub}</small></li>`).join("")
      : `<li class="af-empty">${t("QuickFind.NoResults")}</li>`;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const input = this.element.querySelector("[data-qf-input]");
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    input.addEventListener("input", ev => { this._query = ev.target.value; this._sel = 0; this.#refreshList(); });
    input.addEventListener("keydown", ev => {
      if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
        ev.preventDefault();
        const n = this.#items.length;
        if (!n) return;
        this._sel = (this._sel + (ev.key === "ArrowDown" ? 1 : -1) + n) % n;
        this.element.querySelectorAll("[data-qf-i]").forEach(el => {
          const on = Number(el.dataset.qfI) === this._sel;
          el.classList.toggle("selected", on);
          el.setAttribute("aria-selected", String(on));
        });
        this.element.querySelector(".af-qf-list .selected")?.scrollIntoView({ block: "nearest" });
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        this.#run(this._sel);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        this.close();
      }
    });
  }

  #run(i) {
    const item = this.#items[i];
    if (!item) return;
    this.close();
    try { item.run(); } catch (err) { ui.notifications.error(err.message); }
  }

  static #pick(event, target) { this.#run(Number(target.dataset.qfI)); }
}
