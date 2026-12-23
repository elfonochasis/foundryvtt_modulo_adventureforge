/* Mapa del reino: editor hexagonal de territorios, reinos y ejércitos */
import { t, tpl, escapeHTML, promptForm, confirm } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import {
  getTerritories, getRealms, getTraits, newTerritory, territoryView, realmsView, hexToPixel, pixelToHex, hexCorners, hexKey,
  HEX_DIRS, territoryIndex, terrainOf
} from "../features/realms.js";
import { armiesView, orderMarch, haltArmy, contested, newArmy } from "../features/armies.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const SIZE = 48;
const NS = "http://www.w3.org/2000/svg";
const MODES = ["select", "paint", "realm", "erase"];

export class RealmMap extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["territories", "realms", "armies", "terrains", "territoryTraits", "holdings", "unitTypes", "collections"];

  static DEFAULT_OPTIONS = {
    id: "af-realm-map",
    classes: ["adventure-forge", "af-realm-map"],
    position: { width: 1100, height: 720 },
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
      haltArmy: RealmMap.#halt,
      battleHere: RealmMap.#battleHere,
      openArmies: RealmMap.#openArmies,
      addTerrainPack: async () => { const { addTerrainPack } = await import("../features/realms.js"); const n = await addTerrainPack(); ui.notifications.info(n ? t("Realm.PackAdded", { n }) : t("Resource.PackNothing")); }
    }
  };

  static PARTS = { main: { template: tpl("realm-map"), scrollable: [".af-rm-side"] } };

  static open(options = {}) {
    const app = foundry.applications.instances.get("af-realm-map") ?? new RealmMap();
    if (options.territoryId) app._sel = { type: "ter", id: options.territoryId };
    if (options.armyId) app._sel = { type: "army", id: options.armyId };
    return app.render({ force: true });
  }

  _mode = "select";
  _brushTerrain = "";
  _brushRealm = "";
  _sel = null;
  _show = { labels: true, armies: true, buildings: true, grid: true };
  _view = null;

  get #editable() { return game.user.isGM; }

  async _prepareContext() {
    const isGM = this.#editable;
    const terrains = getList("terrains");
    const realms = realmsView().filter(r => isGM || r.visible);
    if (!this._brushTerrain && terrains[0]) this._brushTerrain = terrains[0].id;
    const ctx = {
      isGM, mode: this._mode, show: this._show,
      modes: MODES.map(m => ({ id: m, icon: { select: "fa-arrow-pointer", paint: "fa-paintbrush", realm: "fa-flag", erase: "fa-eraser" }[m], label: t(`Realm.Mode.${m}`), active: m === this._mode })),
      terrains: terrains.map(x => ({ id: x.id, name: x.name, color: x.color ?? "#7a9a5a", selected: x.id === this._brushTerrain })),
      realmsBrush: [{ id: "", name: t("Realm.NoRealm"), color: "transparent", selected: !this._brushRealm }, ...realms.map(r => ({ id: r.id, name: r.name, color: r.color, selected: r.id === this._brushRealm }))],
      realms, hasTerrains: terrains.length > 0, empty: !getTerritories().length,
      hint: t(`Realm.ModeHint.${this._mode}`)
    };
    // Panel lateral
    if (this._sel?.type === "ter") {
      const ter = getTerritories().find(x => x.id === this._sel.id);
      if (ter && (isGM || ter.visible)) {
        const v = territoryView(ter);
        const armies = armiesView().filter(a => a.territoryId === ter.id && (isGM || a.visible));
        ctx.ter = {
          ...v, armies,
          contested: new Set(armies.map(a => a.realmId || a.id)).size > 1,
          terrainOptions: terrains.map(x => ({ value: x.id, label: x.name, selected: x.id === ter.terrainId })),
          realmOptions: [{ value: "", label: "—" }, ...getRealms().map(r => ({ value: r.id, label: r.name, selected: r.id === ter.realmId }))],
          traitOptions: getTraits().map(x => ({ id: x.id, name: x.name, icon: x.icon, color: x.color, checked: (ter.traitIds ?? []).includes(x.id), description: x.description })),
          stabilityClass: ter.stability < 25 ? "af-bad" : ter.stability > 70 ? "af-good" : "",
          canBuild: isGM && enabled("buildings") && v.slotsFree > 0, canArmy: isGM && enabled("armies")
        };
      } else this._sel = null;
    } else if (this._sel?.type === "army") {
      const a = armiesView().find(x => x.id === this._sel.id);
      if (a && (isGM || a.visible)) ctx.army = a;
      else this._sel = null;
    }
    return ctx;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const svg = this.element.querySelector(".af-rm-svg");
    if (svg) this.#draw(svg);
    // Selectores de pincel
    this.element.querySelector("[data-brush-terrain]")?.addEventListener("change", ev => { this._brushTerrain = ev.target.value; });
    this.element.querySelector("[data-brush-realm]")?.addEventListener("change", ev => { this._brushRealm = ev.target.value; });
    // Edición del territorio seleccionado
    for (const el of this.element.querySelectorAll("[data-ter-field]")) {
      el.addEventListener("change", ev => this.#patchTer(ev.currentTarget));
    }
  }

  async #patchTer(el) {
    const list = getTerritories();
    const ter = list.find(x => x.id === this._sel?.id);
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

  /* ---------------- Dibujo ---------------- */

  #el(tag, attrs = {}, parent = null) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
    parent?.append(e);
    return e;
  }

  #draw(svg) {
    const isGM = this.#editable;
    const terrains = new Map(getList("terrains").map(x => [x.id, x]));
    const realms = new Map(getRealms().map(r => [r.id, r]));
    const list = getTerritories().filter(x => isGM || x.visible);
    const { byKey } = territoryIndex(list);
    const holdings = getList("holdings");
    const capitals = new Set(getRealms().map(r => r.capitalId).filter(Boolean));
    svg.replaceChildren();
    const defs = this.#el("defs", {}, svg);
    const root = this.#el("g", { class: "af-rm-root" }, svg);

    // Extensión: territorios + margen para la rejilla vacía
    const qs = list.map(x => x.q), rs = list.map(x => x.r);
    const minQ = Math.min(0, ...qs) - 2, maxQ = Math.max(9, ...qs) + 2, minR = Math.min(0, ...rs) - 2, maxR = Math.max(6, ...rs) + 2;
    if (!this._view) {
      // Encuadre: los territorios existentes con un hexágono de margen (o la rejilla inicial si no hay ninguno)
      const pts = list.length ? list.map(x => hexToPixel(x.q, x.r, SIZE)) : [hexToPixel(0, 0, SIZE), hexToPixel(9, 6, SIZE), hexToPixel(-3, 6, SIZE)];
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), pad = SIZE * 1.6;
      this._view = { x: Math.min(...xs) - pad, y: Math.min(...ys) - pad, w: Math.max(...xs) - Math.min(...xs) + pad * 2, h: Math.max(...ys) - Math.min(...ys) + pad * 2 };
    }
    svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);

    // Rejilla vacía (sólo GM, para crear territorios)
    if (isGM && this._show.grid) {
      const g = this.#el("g", { class: "af-rm-grid" }, root);
      for (let r = minR; r <= maxR; r++) for (let q = minQ - Math.ceil(r / 2); q <= maxQ - Math.floor(r / 2); q++) {
        if (byKey.has(hexKey(q, r))) continue;
        const p = hexToPixel(q, r, SIZE);
        this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 1), class: "af-rm-ghost", "data-q": q, "data-r": r }, g);
      }
    }

    // Territorios
    const gTer = this.#el("g", { class: "af-rm-ters" }, root);
    for (const ter of list) {
      const p = hexToPixel(ter.q, ter.r, SIZE);
      const terrain = terrains.get(ter.terrainId);
      const realm = realms.get(ter.realmId);
      const g = this.#el("g", { class: `af-rm-ter ${this._sel?.type === "ter" && this._sel.id === ter.id ? "selected" : ""} ${ter.visible ? "" : "is-hidden"}`, "data-ter": ter.id }, gTer);
      this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 1), fill: terrain?.color ?? "#6a6a6a", class: "af-rm-hex" }, g);
      if (realm) this.#el("polygon", { points: hexCorners(p.x, p.y, SIZE - 5), fill: realm.color, class: "af-rm-realmfill" }, g);
      // Inestabilidad
      if (Number(ter.stability) <= 20) this.#el("circle", { cx: p.x + SIZE * 0.5, cy: p.y - SIZE * 0.45, r: 7, class: "af-rm-unrest" }, g);
      // Capital y fortificación
      if (capitals.has(ter.id)) this.#el("polygon", { points: star(p.x, p.y - SIZE * 0.6, 8, 3.5), class: "af-rm-capital" }, g);
      if (Number(ter.fort) > 0) this.#el("path", { d: tower(p.x - SIZE * 0.5, p.y - SIZE * 0.5, 8), class: "af-rm-fort" }, g);
      // Edificios
      if (this._show.buildings) {
        const n = holdings.filter(h => h.territoryId === ter.id).length;
        for (let i = 0; i < Math.min(n, 5); i++) this.#el("rect", { x: p.x - (Math.min(n, 5) * 7 - 2) / 2 + i * 7, y: p.y + SIZE * 0.55, width: 5, height: 5, class: "af-rm-bld" }, g);
      }
      if (this._show.labels) {
        const txt = this.#el("text", { x: p.x, y: p.y + SIZE * 0.42, class: "af-rm-label" }, g);
        txt.textContent = ter.name;
      }
    }

    // Fronteras entre reinos distintos
    const gB = this.#el("g", { class: "af-rm-borders" }, root);
    for (const ter of list) {
      if (!ter.realmId) continue;
      const realm = realms.get(ter.realmId);
      const p = hexToPixel(ter.q, ter.r, SIZE);
      HEX_DIRS.forEach(([dq, dr], i) => {
        const n = byKey.get(hexKey(ter.q + dq, ter.r + dr));
        if (n?.realmId === ter.realmId) return;
        // Lado del hexágono que da al vecino i (vértices (6-i)%6 y (7-i)%6, con vértice k a 60k-30°)
        const a0 = (Math.PI / 180) * (60 * ((6 - i) % 6) - 30), a1 = a0 + Math.PI / 3;
        const s = SIZE - 3;
        this.#el("line", { x1: p.x + s * Math.cos(a0), y1: p.y + s * Math.sin(a0), x2: p.x + s * Math.cos(a1), y2: p.y + s * Math.sin(a1), stroke: realm?.color, class: "af-rm-border" }, gB);
      });
    }

    // Ejércitos y sus rutas
    if (this._show.armies && enabled("armies")) {
      const ters = new Map(list.map(x => [x.id, x]));
      const gA = this.#el("g", { class: "af-rm-armies" }, root);
      const armies = armiesView().filter(a => a.territoryId && ters.has(a.territoryId) && (isGM || a.visible));
      for (const a of armies) {
        if (!a.path?.length) continue;
        const pts = [a.territoryId, ...a.path].map(id => ters.get(id)).filter(Boolean).map(x => hexToPixel(x.q, x.r, SIZE));
        this.#el("polyline", { points: pts.map(p => `${p.x},${p.y}`).join(" "), stroke: a.realmColor, class: "af-rm-route" }, gA);
      }
      const perHex = new Map();
      for (const a of armies) perHex.set(a.territoryId, [...(perHex.get(a.territoryId) ?? []), a]);
      for (const [terId, as] of perHex) {
        const ter = ters.get(terId);
        const c = hexToPixel(ter.q, ter.r, SIZE);
        as.forEach((a, i) => {
          const off = (i - (as.length - 1) / 2) * 26;
          const x = c.x + off, y = c.y - 5;
          const g = this.#el("g", { class: `af-rm-army ${this._sel?.type === "army" && this._sel.id === a.id ? "selected" : ""}`, "data-army": a.id, transform: `translate(${x},${y})` }, gA);
          const clip = `rmc-${a.id}`;
          const cp = this.#el("clipPath", { id: clip }, defs);
          this.#el("circle", { r: 11 }, cp);
          this.#el("circle", { r: 14, fill: a.realmColor, class: "af-rm-army-ring" }, g);
          this.#el("image", { href: a.img, x: -11, y: -11, width: 22, height: 22, "clip-path": `url(#${clip})` }, g);
          const lbl = this.#el("text", { y: 14, class: "af-rm-army-size" }, g);
          lbl.textContent = a.size;
        });
        // Batalla pendiente
        if (new Set(as.map(a => a.realmId || a.id)).size > 1) {
          const sw = this.#el("g", { class: "af-rm-clash", transform: `translate(${c.x},${c.y - SIZE * 0.62})` }, gA);
          this.#el("line", { x1: -7, y1: -7, x2: 7, y2: 7 }, sw);
          this.#el("line", { x1: 7, y1: -7, x2: -7, y2: 7 }, sw);
        }
      }
    }
    this.#bind(svg);
  }

  /* ---------------- Interacción ---------------- */

  #toSvg(svg, x, y) {
    const pt = svg.createSVGPoint();
    pt.x = x; pt.y = y;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  #bind(svg) {
    if (svg.dataset.bound) return;
    svg.dataset.bound = "1";
    let drag = null;
    svg.addEventListener("wheel", ev => {
      ev.preventDefault();
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      const k = ev.deltaY > 0 ? 1.12 : 1 / 1.12;
      const v = this._view;
      this._view = { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w: v.w * k, h: v.h * k };
      svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);
    }, { passive: false });

    svg.addEventListener("pointerdown", ev => {
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      const armyEl = ev.target.closest("[data-army]");
      if (armyEl && this.#editable) {
        drag = { type: "army", id: armyEl.dataset.army, el: armyEl, start: p, moved: false };
      } else if (this.#editable && ["paint", "realm", "erase"].includes(this._mode) && ev.button === 0) {
        drag = { type: "paint", changed: new Map(), deleted: new Set(), created: [] };
        this.#paintAt(svg, p, drag);
      } else {
        drag = { type: "pan", sx: ev.clientX, sy: ev.clientY, view: { ...this._view }, moved: false, target: ev.target };
      }
      svg.setPointerCapture(ev.pointerId);
    });
    svg.addEventListener("pointermove", ev => {
      if (!drag) return;
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      if (drag.type === "pan") {
        const r = svg.getBoundingClientRect();
        const dx = (ev.clientX - drag.sx) * (this._view.w / r.width), dy = (ev.clientY - drag.sy) * (this._view.h / r.height);
        if (Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) > 4) drag.moved = true;
        this._view = { ...drag.view, x: drag.view.x - dx, y: drag.view.y - dy };
        svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);
      } else if (drag.type === "army") {
        if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 6) drag.moved = true;
        if (drag.moved) drag.el.setAttribute("transform", `translate(${p.x},${p.y})`);
      } else if (drag.type === "paint") this.#paintAt(svg, p, drag);
    });
    svg.addEventListener("pointerup", async ev => {
      const d = drag;
      drag = null;
      if (!d) return;
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      try {
        if (d.type === "paint") await this.#commitPaint(d);
        else if (d.type === "army") {
          if (!d.moved) { this._sel = { type: "army", id: d.id }; return this.render(); }
          const { q, r } = pixelToHex(p.x, p.y, SIZE);
          const target = getTerritories().find(x => x.q === q && x.r === r);
          if (!target) return this.#draw(svg);
          await orderMarch(d.id, target.id, { instant: ev.shiftKey });
          ui.notifications.info(ev.shiftKey ? t("Realm.Moved") : t("Realm.Marching", { place: target.name }));
        } else if (d.type === "pan" && !d.moved) {
          // Clic: seleccionar territorio o crear uno en la rejilla
          const terEl = d.target.closest?.("[data-ter]");
          if (terEl) { this._sel = { type: "ter", id: terEl.dataset.ter }; return this.render(); }
          const ghost = d.target.closest?.(".af-rm-ghost");
          if (ghost && this.#editable) {
            const ter = await this.#create(Number(ghost.dataset.q), Number(ghost.dataset.r));
            this._sel = { type: "ter", id: ter.id };
            return this.render();
          }
          if (this._sel) { this._sel = null; this.render(); }
        }
      } catch (err) { ui.notifications.error(err.message); this.render(); }
    });
    svg.addEventListener("dblclick", ev => {
      const armyEl = ev.target.closest("[data-army]");
      if (armyEl) RealmMap.#openArmies.call(this);
    });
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

  /* ---------------- Acciones ---------------- */

  static #setMode(event, target) { this._mode = target.dataset.mode; this.render(); }
  static #toggle(event, target) { this._show[target.dataset.key] = !this._show[target.dataset.key]; this.render(); }
  static #fit() { this._view = null; this.render(); }
  static #clearSel() { this._sel = null; this.render(); }
  static #selectArmy(event, target) { this._sel = { type: "army", id: target.closest("[data-army-id]").dataset.armyId }; this.render(); }
  static #selectTer(event, target) { this._sel = { type: "ter", id: target.dataset.terId }; this.render(); }

  static async #deleteTer() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter || !(await confirm(t("Realm.DeleteTerritory"), t("Realm.ConfirmDelete", { name: escapeHTML(ter.name) })))) return;
    await saveList("territories", getTerritories().filter(x => x.id !== ter.id));
    this._sel = null;
  }

  static async #buildHere() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter) return;
    const bps = getList("blueprints");
    if (!bps.length) return ui.notifications.warn(t("Building.NoBlueprints"));
    const actors = game.actors.filter(a => a.hasPlayerOwner || a.type === "character");
    const res = await promptForm(t("Realm.BuildHere", { name: ter.name }), `
      <div class="form-group"><label>${t("Building.Blueprint")}</label><select name="bp">${bps.map(b => `<option value="${b.id}">${escapeHTML(b.name)}</option>`).join("")}</select></div>
      <div class="form-group"><label>${t("Building.Payer")}</label><select name="payer"><option value="">${t("Building.Free")}</option>${actors.map(a => `<option value="${a.uuid}">${escapeHTML(a.name)}</option>`).join("")}</select></div>`, t("Building.Start"));
    if (!res) return;
    const { clientBuild } = await import("../features/buildings.js");
    await clientBuild({ blueprintId: res.bp, payerUuid: res.payer || null, territoryId: ter.id }).catch(err => ui.notifications.error(err.message));
  }

  static async #newArmyHere() {
    const ter = getTerritories().find(x => x.id === this._sel?.id);
    if (!ter) return;
    const army = newArmy({ territoryId: ter.id, realmId: ter.realmId, name: `${t("Army.NewArmy")} (${ter.name})` });
    await saveList("armies", [...getList("armies"), army]);
    this._sel = { type: "army", id: army.id };
  }

  static async #halt(event, target) { await haltArmy(target.closest("[data-army-id]").dataset.armyId); }

  static async #battleHere(event, target) {
    const terId = target.dataset.terId ?? this._sel?.id;
    const c = contested().find(x => x.territoryId === terId);
    const { BattleSim } = await import("./battle-sim.js");
    if (!c) return BattleSim.open({ territoryId: terId });
    const realms = [...new Set(c.armies.map(a => a.realmId || a.id))];
    const ter = getTerritories().find(x => x.id === terId);
    // Defiende el dueño del territorio (o el segundo bando)
    const defRealm = realms.includes(ter?.realmId) ? ter.realmId : realms[1];
    const a = c.armies.filter(x => (x.realmId || x.id) !== defRealm).map(x => x.id);
    const b = c.armies.filter(x => (x.realmId || x.id) === defRealm).map(x => x.id);
    BattleSim.open({ armiesA: a, armiesB: b, territoryId: terId, defender: 1 });
  }

  static async #openArmies() {
    const { ForgeHub } = await import("./hub.js");
    const app = foundry.applications.instances.get("af-hub") ?? new ForgeHub();
    app._tab = "armies";
    app.render({ force: true });
  }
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

