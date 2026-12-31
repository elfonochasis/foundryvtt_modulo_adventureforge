/**
 * Convertir un mapa (v2.19): sube o elige una imagen, di qué es (mundo, región, reino o plano de ciudad),
 * revisa a qué terreno corresponde cada color y conviértela en territorios o en la distribución de una ciudad.
 */
import { terName } from "../features/realms.js";
import { t, tpl, escapeHTML } from "../core/utils.js";
import { getList } from "../core/store.js";
import { AFMixin, withBusy } from "./base.js";
import { TERRAIN_PACK } from "../features/realms.js";
import { CELL_TYPES } from "../features/cities.js";
import { MAP_KINDS, clusterColors, readGrid, terrainGrid, guessTerrain, guessCells, createMapTerritories, applyCityLayout, hex } from "../features/map-import.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const SQ3 = Math.sqrt(3);
const KIND_DEFAULTS = { world: { cols: 56, km: 150, perDay: 0.25 }, region: { cols: 40, km: 30, perDay: 1 }, kingdom: { cols: 32, km: 12, perDay: 2.5 }, city: { cols: 16, km: 0, perDay: 0 } };

export class MapImport extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    id: "af-map-import",
    classes: ["adventure-forge", "af-map-import"],
    position: { width: 980, height: 760 },
    window: { title: "AF.MapImport.Title", icon: "fa-solid fa-file-image", resizable: true },
    actions: {
      pickFile: MapImport.#pickFile,
      convert: function (event, target) { return withBusy(target, () => MapImport.#convert.call(this)); },
      reguess: function () { this.#guessAll(); this.render(); }
    }
  };
  static PARTS = { main: { template: tpl("map-import"), scrollable: [".af-mi"] } };

  opts = { name: "", kind: "world", cols: 56, k: 8, sea: "coast", crop: [0, 0, 0, 0], km: 150, perDay: 0.25, realms: 0, cityId: "", replace: false };
  _img = null; _src = ""; _clusters = []; _assign = []; _grid = null; _busy = false; _result = null;

  static open(options = {}) {
    if (!game.user.isGM) return ui.notifications.warn(game.i18n.localize("AF.Errors.GMOnly"));
    const app = foundry.applications.instances.get("af-map-import") ?? new MapImport();
    if (options.kind) { app.opts.kind = options.kind; Object.assign(app.opts, { cols: KIND_DEFAULTS[options.kind].cols }); }
    if (options.cityId) app.opts.cityId = options.cityId;
    return app.render({ force: true });
  }

  async _prepareContext() {
    const isCity = this.opts.kind === "city";
    const choices = isCity
      ? [{ value: "", label: t("MapImport.Buildable") }, ...Object.keys(CELL_TYPES).map(k => ({ value: k, label: t(`City.Cell.${k}`) })), { value: "skip", label: t("MapImport.Skip") }]
      : [...TERRAIN_PACK.map(p => ({ value: p.key, label: t(`Realm.TerrainName.${p.key}`) })), { value: "skip", label: t("MapImport.Skip") }];
    const cities = getList("territories").filter(x => !x.hideLabel || x.id === this.opts.cityId).map(x => ({ value: x.id, label: terName(x), selected: x.id === this.opts.cityId })).sort((a, b) => a.label.localeCompare(b.label));
    return {
      o: this.opts, isCity, hasImage: !!this._img, busy: this._busy, src: this._src, result: this._result,
      kinds: MAP_KINDS.map(k => ({ value: k, label: t(`MapImport.Kind.${k}`), selected: k === this.opts.kind })),
      seas: ["coast", "all", "none"].map(k => ({ value: k, label: t(`MapImport.Sea.${k}`), selected: k === this.opts.sea })),
      cities,
      clusters: this._clusters.map((c, i) => ({
        i, color: hex(c.color), share: Math.round(c.share * 1000) / 10,
        options: choices.map(o => ({ ...o, selected: o.value === (this._assign[i] ?? "") }))
      })),
      gridInfo: this._grid ? t("MapImport.GridInfo", { cols: this._grid.cols, rows: this._grid.rows, n: this._grid.cells.length }) : ""
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    el.querySelector("[data-local-file]")?.addEventListener("change", ev => this.#readLocal(ev.currentTarget.files?.[0]));
    for (const inp of el.querySelectorAll("[data-opt]")) inp.addEventListener("change", ev => this.#setOpt(ev.currentTarget));
    for (const sel of el.querySelectorAll("[data-assign]")) sel.addEventListener("change", ev => { this._assign[Number(ev.currentTarget.dataset.assign)] = ev.currentTarget.value; this.#drawPreview(); });
    const drop = el.querySelector(".af-mi-drop");
    if (drop) {
      drop.addEventListener("dragover", ev => { ev.preventDefault(); drop.classList.add("over"); });
      drop.addEventListener("dragleave", () => drop.classList.remove("over"));
      drop.addEventListener("drop", ev => { ev.preventDefault(); drop.classList.remove("over"); const f = ev.dataTransfer?.files?.[0]; if (f) this.#readLocal(f); });
    }
    this.#drawSource();
    this.#drawPreview();
  }

  /* ---------------- Imagen ---------------- */

  static #pickFile() {
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    if (!FP) return;
    new FP({ type: "image", current: this._src && !this._src.startsWith("data:") ? this._src : "", callback: path => this.#load(path) }).render({ force: true });
  }
  #readLocal(file) {
    if (!file || !file.type?.startsWith("image/")) return ui.notifications.warn(t("MapImport.NotImage"));
    const reader = new FileReader();
    reader.onload = () => this.#load(String(reader.result), file.name);
    reader.readAsDataURL(file);
  }
  async #load(src, fileName = "") {
    this._busy = true; this._result = null; this.render();
    try {
      const img = await new Promise((res, rej) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onload = () => res(im); im.onerror = () => rej(new Error(t("MapImport.LoadFail"))); im.src = src; });
      const w = Math.min(1000, img.naturalWidth || img.width), h = Math.round(w * (img.naturalHeight || img.height) / (img.naturalWidth || img.width));
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      this._img = ctx.getImageData(0, 0, w, h);
      this._src = src;
      this._thumb = cv;
      if (!this.opts.name) this.opts.name = (fileName || src.split("/").pop() || "").replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").slice(0, 40) || t("MapImport.DefaultName");
      this.#analyze(true);
    } catch (err) { ui.notifications.error(err.message); }
    this._busy = false; this.render();
  }

  /* ---------------- Análisis ---------------- */

  #analyze(recluster) {
    if (!this._img) return;
    if (recluster || !this._clusters.length) { this._clusters = clusterColors(this._img, this.opts.k); this.#guessAll(); }
    if (this.opts.kind === "city") this.opts.cols = Math.max(4, Math.min(24, this.opts.cols));
    this._grid = readGrid(this._img, this._clusters, { cols: this.opts.cols, square: this.opts.kind === "city", crop: this.opts.crop.map(v => (Number(v) || 0) / 100) });
  }
  #guessAll() { this._assign = this.opts.kind === "city" ? guessCells(this._clusters) : this._clusters.map(c => guessTerrain(c.color)); }

  #setOpt(input) {
    const k = input.dataset.opt;
    const v = input.type === "checkbox" ? input.checked : input.type === "number" || input.type === "range" ? Number(input.value) : input.value;
    if (k.startsWith("crop")) this.opts.crop[Number(k.slice(4))] = Math.max(0, Math.min(45, v));
    else this.opts[k] = v;
    if (k === "kind") {
      const d = KIND_DEFAULTS[v]; Object.assign(this.opts, { cols: d.cols, km: d.km, perDay: d.perDay });
      this.#guessAll();
    }
    if (["kind", "cols", "k"].includes(k) || k.startsWith("crop")) this.#analyze(k === "k");
    this.render();
  }

  /* ---------------- Vistas previas ---------------- */

  #drawSource() {
    const cv = this.element?.querySelector(".af-mi-source");
    if (!cv || !this._thumb) return;
    const w = cv.width = 420, h = cv.height = Math.round(420 * this._thumb.height / this._thumb.width);
    const ctx = cv.getContext("2d");
    ctx.drawImage(this._thumb, 0, 0, w, h);
    const [t0, r0, b0, l0] = this.opts.crop.map(v => (Number(v) || 0) / 100);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, w, h * t0); ctx.fillRect(0, h * (1 - b0), w, h * b0); ctx.fillRect(0, 0, w * l0, h); ctx.fillRect(w * (1 - r0), 0, w * r0, h);
  }

  #drawPreview() {
    const cv = this.element?.querySelector(".af-mi-preview");
    if (!cv || !this._grid) return;
    const isCity = this.opts.kind === "city";
    const g = this._grid;
    const W = 420;
    const cw = W / (g.cols + (isCity ? 0 : 0.5));
    const size = isCity ? cw / 2 : cw / SQ3;
    const dy = isCity ? cw : size * 1.5;
    cv.width = W; cv.height = Math.ceil(isCity ? g.rows * cw : size * 2 + (g.rows - 1) * dy);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#141a22"; ctx.fillRect(0, 0, cv.width, cv.height);
    const colorOf = key => isCity ? (key ? CELL_TYPES[key]?.color : "#9bbf5a") : TERRAIN_PACK.find(p => p.key === key)?.color;
    if (isCity) {
      for (const cell of g.cells) {
        const key = this._assign[cell.cluster] ?? "";
        if (key === "skip") continue;
        ctx.fillStyle = colorOf(key) ?? "#555"; ctx.fillRect(cell.c * cw + 0.5, cell.r * cw + 0.5, cw - 1, cw - 1);
      }
      return;
    }
    const terr = terrainGrid(g, this._assign, { sea: this.opts.sea });
    for (const [k, key] of terr) {
      const [c, r] = k.split(",").map(Number);
      const cx = cw * (c + 0.5 * (r & 1)) + cw / 2, cy = size + dy * r;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 180 * (60 * i - 30); const x = cx + (size - 0.6) * Math.cos(a), y = cy + (size - 0.6) * Math.sin(a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.closePath(); ctx.fillStyle = colorOf(key) ?? "#666"; ctx.fill();
    }
  }

  /* ---------------- Convertir ---------------- */

  static async #convert() {
    if (!this._grid) return ui.notifications.warn(t("MapImport.NoImage"));
    try {
      if (this.opts.kind === "city") {
        if (!this.opts.cityId) return ui.notifications.warn(t("MapImport.NoCity"));
        const r = await applyCityLayout(this.opts.cityId, this._grid, this._assign);
        this._result = t("MapImport.CityDone", r);
        const { RealmMap } = await import("./realm-map.js");
        RealmMap.open({ cityId: this.opts.cityId });
      } else {
        const terr = terrainGrid(this._grid, this._assign, { sea: this.opts.sea });
        if (!terr.size) return ui.notifications.warn(t("MapImport.Empty"));
        const r = await createMapTerritories(terr, { name: this.opts.name, kind: this.opts.kind, kmPerHex: this.opts.km, hexesPerDay: this.opts.perDay, realms: this.opts.realms, replace: this.opts.replace });
        this._result = t("MapImport.Done", { ...r, name: escapeHTML(this.opts.name) });
        const { RealmMap } = await import("./realm-map.js");
        RealmMap.open();
      }
      ui.notifications.info(this._result);
    } catch (err) { ui.notifications.error(err.message); }
    this.render();
  }
}
