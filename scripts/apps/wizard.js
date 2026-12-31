/**
 * Asistentes paso a paso para crear mundo, reino, asentamiento, PNJ, misión y tienda.
 * Cada campo puede tener un dado que lo rellena con un generador; «Tirar todo» rellena el paso entero.
 * Algunos asistentes muestran una vista previa que se actualiza al cambiar cualquier valor.
 */
import { terName } from "../features/realms.js";
import { t, tpl, escapeHTML, randomId, setting, MODULE_ID, dialogClasses } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { AFMixin } from "./base.js";
import {
  generate, planWorld, planPreviewSVG, applyWorldPlan, randomSeed, WORLD_DEFAULTS, roll, loadDefaults, makeRng, personName, createFromResult
} from "../features/generators.js";
import { REALM_BANNERS, newRealm, newTerritory, hexKey, addTerrainPack } from "../features/realms.js";
import { COURT_ROLES } from "../features/kingdom.js";
import { FEATURES, enabled as featureOn, clearFeatureCache } from "../core/features.js";
import { worldMapList } from "../features/worldmaps.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;
const ICON = p => `modules/adventure-forge/assets/icons/${p}.svg`;
const actorOptions = () => [{ value: "", label: "—" }, ...game.actors.filter(a => !a.getFlag("adventure-forge", "kind")).map(a => ({ value: a.id, label: a.name }))];
const rngNow = () => makeRng(randomSeed());

/* ---------------- Definiciones ---------------- */

/** Configurador guiado: qué funciones usar, calendario, mapa, ritmo del mundo y contenido de ejemplo. */
export const SETUP_OFF = {
  oneshot: ["realms", "armies", "sieges", "living", "market", "buildings", "resources", "regions", "networks", "professions", "harvest", "guilds", "durability", "upgrades", "ships", "trade", "bank", "travel", "marches"],
  sandbox: ["armies", "sieges", "guilds", "bank", "networks"],
  domains: []
};
const SETUP_PACKS = ["terrains", "units", "buildings", "events", "resources", "library"];
/** Funciones que quedarán activas con un estilo (las dependencias se respetan). */
export function setupFeatures(style) {
  const off = new Set(SETUP_OFF[style] ?? []);
  const on = id => !off.has(id) && (FEATURES[id] ?? []).every(on);
  return Object.keys(FEATURES).filter(on);
}


let npcGender = "m";

export const WIZARDS = {
  setup: {
    icon: "fa-sliders", img: "gens/seed",
    steps: [
      { id: "campaign", fields: [
        { name: "style", type: "choice", options: ["oneshot", "sandbox", "domains"], icons: { oneshot: "fa-dice-d20", sandbox: "fa-compass", domains: "fa-chess-rook" } }
      ] },
      { id: "world", fields: () => [
        { name: "calendar", type: "select", options: [{ value: "", label: t("Wizard.Setup.Keep") }, ...["gregorian", "fantasy", "lunar", "marca"].map(k => ({ value: k, label: t(`Calendar.Preset.${k}`) }))] },
        { name: "worldMap", type: "select", options: [{ value: "", label: t("Wizard.Setup.NoMap") }, ...worldMapList().map(m => ({ value: m.id, label: m.label }))] },
        { name: "living", type: "choice", options: ["off", "calm", "normal", "lively", "chaotic"], icons: { off: "fa-pause", calm: "fa-feather", normal: "fa-seedling", lively: "fa-fire", chaotic: "fa-tornado" } }
      ] },
      { id: "content", fields: () => [
        { name: "packs", type: "multi", options: () => SETUP_PACKS.map(k => ({ value: k, label: t(`Wizard.Setup.Pack.${k}`) })) }
      ] }
    ],
    defaults: () => ({ style: featureOn("armies") ? "domains" : featureOn("realms") ? "sandbox" : "oneshot", calendar: "", worldMap: "", living: featureOn("living") ? (setting("livingPreset") || "normal") : "off", packs: ["terrains", "events"] }),
    preview: async d => {
      const on = new Set(setupFeatures(d.style));
      const living = d.living !== "off" && on.has("living");
      const changes = Object.keys(FEATURES).filter(id => (id === "living" ? living : on.has(id)) !== featureOn(id));
      const packs = d.packs ?? [];
      const li = (icon, text) => `<li><i class="fa-solid ${icon}" aria-hidden="true"></i> ${text}</li>`;
      return `<div class="af-wiz-card af-wiz-setup"><h4>${escapeHTML(t(`Wizard.Setup.Choice.${d.style}`))}</h4><p>${escapeHTML(t(`Wizard.Setup.Desc.${d.style}`))}</p><ul>
        ${li("fa-list-check", escapeHTML(t("Wizard.Setup.Active", { n: [...on].filter(id => id !== "living" || living).length, total: Object.keys(FEATURES).length })))}
        ${changes.length ? "" : li("fa-check", escapeHTML(t("Wizard.Setup.NoChanges")))}
        ${[["fa-toggle-on", true, "TurnOn"], ["fa-toggle-off", false, "TurnOff"]].map(([icon, v, key]) => { const ids = changes.filter(id => !featureOn(id) === v); return ids.length ? li(icon, escapeHTML(t(`Wizard.Setup.${key}`, { list: ids.map(id => t(`Features.${id}.Name`)).join(", ") }))) : ""; }).join("")}
        ${d.calendar ? li("fa-calendar", escapeHTML(t(`Calendar.Preset.${d.calendar}`))) : ""}
        ${d.worldMap ? li("fa-map", escapeHTML(worldMapList().find(m => m.id === d.worldMap)?.label ?? d.worldMap)) : ""}
        ${li("fa-seedling", escapeHTML(t(`Wizard.Setup.Choice.${living ? d.living : "off"}`)))}
        ${packs.map(k => li("fa-box-open", escapeHTML(t(`Wizard.Setup.Pack.${k}`)))).join("")}
      </ul>${changes.length ? `<p class="af-hint">${escapeHTML(t("Wizard.Setup.ReloadNote"))}</p>` : ""}</div>`;
    },
    finish: async d => runSetup(d)
  },
  world: {
    icon: "fa-earth-europe", img: "presets/map",
    steps: [
      { id: "shape", fields: [
        { name: "shape", type: "choice", options: ["continent", "open", "coast", "archipelago", "highlands"], icons: { continent: "fa-earth-europe", open: "fa-mountain-sun", coast: "fa-water", archipelago: "fa-umbrella-beach", highlands: "fa-mountain" } },
        { name: "climate", type: "choice", options: ["temperate", "cold", "warm", "arid", "wet"], icons: { temperate: "fa-cloud-sun", cold: "fa-snowflake", warm: "fa-sun", arid: "fa-sun-plant-wilt", wet: "fa-cloud-showers-heavy" } },
        { name: "cols", type: "range", min: 6, max: 30, step: 1 }, { name: "rows", type: "range", min: 5, max: 22, step: 1 },
        { name: "seed", type: "number", dice: () => randomSeed() }
      ] },
      { id: "terrain", fields: [
        { name: "water", type: "range", min: 0, max: 60, step: 5, unit: "%" }, { name: "mountains", type: "range", min: 0, max: 40, step: 5, unit: "%" },
        { name: "forest", type: "range", min: 0, max: 70, step: 5, unit: "%" }, { name: "ruins", type: "range", min: 0, max: 15, step: 1, unit: "%" },
        { name: "rivers", type: "range", min: 0, max: 10, step: 1 }
      ] },
      { id: "realms", fields: [
        { name: "realms", type: "range", min: 0, max: 8, step: 1 }, { name: "realmShare", type: "range", min: 10, max: 90, step: 5, unit: "%" },
        { name: "towns", type: "range", min: 0, max: 5, step: 1 }, { name: "roads", type: "checkbox" },
        { name: "threats", type: "range", min: 0, max: 15, step: 1 }, { name: "poiDensity", type: "range", min: 0, max: 50, step: 2, unit: "%" },
        { name: "fog", type: "checkbox" }, { name: "replace", type: "checkbox" }
      ] }
    ],
    defaults: () => ({ ...WORLD_DEFAULTS, seed: randomSeed(), replace: !getList("territories").length }),
    preview: async d => { const plan = await planWorld(d); return `${planPreviewSVG(plan)}<p class="af-wiz-stats">${t("Wizard.World.Stats", { land: plan.cells.filter(c => !["lake", "coast"].includes(c.terrain)).length, realms: plan.realms.length, threats: plan.threats.length, pois: plan.cells.filter(c => c.pois?.length).length })}${t("Wizard.World.StatsExtra", { rivers: plan.riverCount ?? 0, towns: plan.cells.filter(c => c.town).length })}</p>${plan.realms.length ? `<ul class="af-wiz-realms">${plan.realms.map(r => `<li><img src="${ICON(`banners/${r.banner}`)}" alt=""> ${escapeHTML(r.name)}</li>`).join("")}</ul>` : ""}`; },
    finish: async d => {
      if (d.replace && getList("territories").length && !(await foundry.applications.api.DialogV2.confirm({ classes: dialogClasses(), window: { title: t("Wizard.World.Title") }, content: `<p>${t("Wizard.World.ReplaceWarn")}</p>` }))) return false;
      const plan = await planWorld(d);
      const res = await applyWorldPlan(plan, { replace: !!d.replace });
      ui.notifications.info(t("Wizard.World.Done", res));
      const { RealmMap } = await import("./realm-map.js");
      RealmMap.open({ fit: true });
      return true;
    }
  },

  realm: {
    icon: "fa-chess-rook", img: "banners/castle",
    steps: [
      { id: "identity", fields: [
        { name: "name", type: "text", dice: async () => (await generate("realmName")).title },
        { name: "banner", type: "banner" }, { name: "color", type: "color" }
      ] },
      { id: "capital", fields: [
        { name: "capitalId", type: "select", options: () => [{ value: "", label: t("Wizard.Realm.NewCapital") }, ...getList("territories").filter(x => !x.realmId).map(x => ({ value: x.id, label: terName(x) }))] },
        { name: "capitalName", type: "text", dice: async () => { await loadDefaults(); return roll("place", rngNow()); } },
        { name: "claimRadius", type: "range", min: 0, max: 3, step: 1 }
      ] },
      { id: "court", fields: () => Object.keys(COURT_ROLES).map(k => ({ name: `role_${k}`, type: "select", label: t(`Kingdom.Role.${k}`), hint: t(`Kingdom.RoleEffect.${k}`), options: actorOptions })) }
    ],
    defaults: () => { const r = newRealm(); return { name: "", banner: r.img.split("/").pop().replace(".svg", ""), color: r.color, capitalId: "", capitalName: "", claimRadius: 1 }; },
    preview: async d => `<div class="af-wiz-banner" style="--af-realm:${escapeHTML(d.color)}"><img src="${ICON(`banners/${d.banner}`)}" alt=""><strong>${escapeHTML(d.name || t("Realm.NewRealm"))}</strong><small>${escapeHTML(d.capitalId ? getList("territories").find(x => x.id === d.capitalId)?.name ?? "" : d.capitalName || t("Wizard.Realm.NewCapital"))}</small></div>`,
    finish: async d => {
      const { newFaction } = await import("../features/social.js");
      const factions = getList("factions");
      const f = { ...newFaction(), name: d.name || t("Realm.NewRealm") };
      factions.push(f);
      const roles = Object.fromEntries(Object.keys(COURT_ROLES).map(k => [k, d[`role_${k}`] ?? ""]));
      const realm = { ...newRealm(), name: d.name || t("Realm.NewRealm"), color: d.color, img: ICON(`banners/${d.banner}`), factionId: f.id, roles, rulerId: roles.ruler ?? "", unrest: 0 };
      const ters = getList("territories");
      let cap = ters.find(x => x.id === d.capitalId);
      if (!cap) {
        await addTerrainPack();
        const city = getList("terrains").find(x => x.pattern === "city");
        const used = new Set(ters.map(x => hexKey(x.q, x.r)));
        let q = ters.length ? Math.max(...ters.map(x => x.q)) + 2 : 0, r = 0;
        while (used.has(hexKey(q, r))) q++;
        cap = newTerritory({ name: d.capitalName || personName(Math.random), q, r, terrainId: city?.id ?? "", development: 2, population: 3000 });
        ters.push(cap);
      } else if (d.capitalName) cap.name = d.capitalName;
      cap.realmId = realm.id; realm.capitalId = cap.id;
      // Reclama los territorios libres alrededor de la capital
      const radius = Number(d.claimRadius) || 0;
      for (const x of ters) {
        const dist = (Math.abs(x.q - cap.q) + Math.abs(x.q + x.r - cap.q - cap.r) + Math.abs(x.r - cap.r)) / 2;
        if (dist > 0 && dist <= radius && !x.realmId) x.realmId = realm.id;
      }
      await saveList("factions", factions);
      await saveList("realms", [...getList("realms"), realm]);
      await saveList("territories", ters);
      ui.notifications.info(t("Wizard.Created", { name: realm.name }));
      const { RealmMap } = await import("./realm-map.js");
      RealmMap.open({ realmId: realm.id });
      return true;
    }
  },

  settlement: {
    icon: "fa-house-chimney", img: "presets/settlement",
    steps: [
      { id: "concept", fields: [
        { name: "name", type: "text", dice: async () => { await loadDefaults(); return roll("place", rngNow()); } },
        { name: "size", type: "choice", options: ["hamlet", "village", "town", "city"], icons: { hamlet: "fa-tent", village: "fa-house", town: "fa-house-chimney", city: "fa-city" } },
        { name: "gov", type: "text", dice: async () => { await loadDefaults(); return roll("settlement.gov", rngNow()); } },
        { name: "feature", type: "text", dice: async () => { await loadDefaults(); return roll("settlement.feature", rngNow()); } },
        { name: "problem", type: "text", dice: async () => { await loadDefaults(); return roll("settlement.problem", rngNow()); } },
        { name: "inn", type: "text", dice: async () => { await loadDefaults(); return roll("inn", rngNow()); } }
      ] },
      { id: "place", fields: [
        { name: "territoryId", type: "select", options: () => getList("territories").map(x => ({ value: x.id, label: terName(x) })) },
        { name: "buildings", type: "multi", options: () => getList("blueprints").map(b => ({ value: b.id, label: b.name, img: b.img })) },
        { name: "journal", type: "checkbox" }
      ] }
    ],
    defaults: () => ({ name: "", size: "village", gov: "", feature: "", problem: "", inn: "", territoryId: getList("territories")[0]?.id ?? "", buildings: [], journal: true }),
    preview: async d => `<div class="af-wiz-card"><h4>${escapeHTML(d.name || "—")}</h4><p><i class="fa-solid fa-landmark"></i> ${escapeHTML(t(`Wizard.Settlement.Size.${d.size}`))}</p>${d.gov ? `<p><i class="fa-solid fa-gavel"></i> ${escapeHTML(d.gov)}</p>` : ""}${d.feature ? `<p><i class="fa-solid fa-star"></i> ${escapeHTML(d.feature)}</p>` : ""}${d.problem ? `<p><i class="fa-solid fa-triangle-exclamation"></i> ${escapeHTML(d.problem)}</p>` : ""}${d.inn ? `<p><i class="fa-solid fa-beer-mug-empty"></i> ${escapeHTML(d.inn)}</p>` : ""}</div>`,
    finish: async d => {
      const SIZE = { hamlet: { dev: 1, pop: 300 }, village: { dev: 2, pop: 1200 }, town: { dev: 3, pop: 4000 }, city: { dev: 5, pop: 12000 } }[d.size] ?? { dev: 1, pop: 500 };
      const ters = getList("territories");
      const ter = ters.find(x => x.id === d.territoryId);
      if (!ter) { ui.notifications.warn(t("Wizard.Settlement.NeedTerritory")); return false; }
      if (d.name) ter.name = d.name;
      ter.development = Math.max(Number(ter.development) || 1, SIZE.dev);
      ter.population = Math.max(Number(ter.population) || 0, SIZE.pop);
      ter.notes = [ter.notes, d.gov && `${t("Gen.Field.gov")}: ${d.gov}`, d.feature && `${t("Gen.Field.feature")}: ${d.feature}`, d.problem && `${t("Gen.Field.problem")}: ${d.problem}`, d.inn && `${t("Gen.Field.inn")}: ${d.inn}`].filter(Boolean).join("\n");
      await saveList("territories", ters);
      // Edificios iniciales, ya construidos, en las casillas libres más céntricas
      if (d.buildings?.length && enabled("buildings")) {
        const { cityGrid } = await import("../features/cities.js");
        const bps = getList("blueprints");
        const holdings = getList("holdings");
        for (const id of d.buildings) {
          const bp = bps.find(b => b.id === id);
          const free = cityGrid(ter, { holdings }).cells.filter(c => !c.type && !c.locked && !c.holdingId).sort((a, b) => a.d - b.d)[0];
          if (!bp || !free) continue;
          holdings.push({ id: randomId(), blueprintId: bp.id, name: bp.name, ownerId: "", regionId: "", stockpile: "", status: "active", remaining: 0, level: 1, upgrading: false, acc: 0, notes: "", territoryId: ter.id, cell: free.key });
        }
        await saveList("holdings", holdings);
      }
      if (d.journal) await JournalEntry.create({ name: terName(ter), pages: [{ name: terName(ter), type: "text", text: { content: `<ul>${["gov", "feature", "problem", "inn"].filter(k => d[k]).map(k => `<li><strong>${escapeHTML(t(`Gen.Field.${k}`))}:</strong> ${escapeHTML(d[k])}</li>`).join("")}</ul>` } }], flags: { "adventure-forge": { generated: true } } });
      ui.notifications.info(t("Wizard.Created", { name: terName(ter) }));
      const { RealmMap } = await import("./realm-map.js");
      RealmMap.open({ cityId: ter.id });
      return true;
    }
  },

  npc: {
    icon: "fa-user", img: "presets/npc",
    steps: [
      { id: "who", fields: ["name", "role", "look", "trait", "want", "secret", "quirk"].map(k => ({
        name: k, type: k === "secret" || k === "want" ? "textarea" : "text",
        // El nombre fija el género con el que salen oficio y rasgo
        dice: async () => { await loadDefaults(); const r = rngNow(); if (k === "name") { npcGender = r() < 0.5 ? "m" : "f"; return `${personName(r, npcGender)} ${roll("name.surname", r)}`; } return roll(`npc.${k}`, r, { g: npcGender }); }
      })) },
      { id: "create", fields: [{ name: "makeActor", type: "checkbox" }, { name: "post", type: "checkbox" }] }
    ],
    defaults: () => ({ name: "", role: "", look: "", trait: "", want: "", secret: "", quirk: "", makeActor: true, post: false }),
    rollAllOnOpen: true,
    preview: async d => `<div class="af-wiz-card"><h4>${escapeHTML(d.name || "—")}</h4>${["role", "look", "trait", "want", "secret", "quirk"].filter(k => d[k]).map(k => `<p><strong>${escapeHTML(t(`Gen.Field.${k}`))}:</strong> ${escapeHTML(d[k])}</p>`).join("")}</div>`,
    finish: async d => {
      const res = { kind: "npc", title: d.name || "PNJ", img: ICON("presets/npc"), label: t("Gen.Kind.npc"), text: "", fields: ["role", "look", "trait", "want", "secret", "quirk"].filter(k => d[k]).map(k => ({ key: k, label: t(`Gen.Field.${k}`), value: d[k] })) };
      if (d.makeActor) await createFromResult(res);
      if (d.post) { const { postResult } = await import("../features/generators.js"); await postResult(res); }
      ui.notifications.info(t("Wizard.Created", { name: res.title }));
      return true;
    }
  },

  quest: {
    icon: "fa-scroll", img: "presets/quest",
    steps: [
      { id: "hook", fields: [
        { name: "title", type: "text", dice: async d => { const r = await generate("hook"); Object.assign(d, { title: r.title, text: r.text, patron: r.fields[0].value, place: r.fields[1].value, twist: r.fields[2].value, reward: r.fields[3].value }); return r.title; } },
        { name: "text", type: "textarea" }, { name: "patron", type: "text" }, { name: "place", type: "text" },
        { name: "twist", type: "text", dice: async () => { await loadDefaults(); return roll("hook.twist", rngNow()); } },
        { name: "reward", type: "text", dice: async () => { await loadDefaults(); return roll("hook.reward", rngNow()); } }
      ] }
    ],
    defaults: () => ({ title: "", text: "", patron: "", place: "", twist: "", reward: "" }),
    rollAllOnOpen: true,
    preview: async d => `<div class="af-wiz-card"><h4>${escapeHTML(d.title || "—")}</h4><p>${escapeHTML(d.text)}</p>${d.reward ? `<p><i class="fa-solid fa-coins"></i> ${escapeHTML(d.reward)}</p>` : ""}${d.twist ? `<p class="af-wiz-gm"><i class="fa-solid fa-eye-slash"></i> ${escapeHTML(d.twist)}</p>` : ""}</div>`,
    finish: async d => {
      const res = { kind: "hook", title: d.title || t("Quest.NewTitle"), text: d.text, fields: ["patron", "place", "twist", "reward"].map(k => ({ key: k, label: t(`Gen.Field.${k}`), value: d[k] })) };
      await createFromResult(res);
      ui.notifications.info(t("Wizard.Created", { name: res.title }));
      return true;
    }
  },

  shop: {
    icon: "fa-store", img: "presets/blacksmith",
    steps: [
      { id: "shop", fields: [
        { name: "preset", type: "choice", options: ["blacksmith", "apothecary", "tavern", "blackMarket", "temple"], imgs: true },
        { name: "name", type: "text", dice: async () => { await loadDefaults(); return roll("shop", rngNow()); } },
        { name: "keeper", type: "text", dice: async () => { await loadDefaults(); const r = rngNow(); const g = r() < 0.5 ? "m" : "f"; return `${personName(r, g)} (${roll("npc.trait", r, { g })})`; } }
      ] }
    ],
    defaults: () => ({ preset: "blacksmith", name: "", keeper: "" }),
    rollAllOnOpen: true,
    preview: async d => `<div class="af-wiz-card af-wiz-shop"><img src="${ICON(`presets/${d.preset}`)}" alt=""><div><h4>${escapeHTML(d.name || "—")}</h4><p>${escapeHTML(t(`Shop.Presets.${d.preset}`))}</p>${d.keeper ? `<p><i class="fa-solid fa-user"></i> ${escapeHTML(d.keeper)}</p>` : ""}</div></div>`,
    finish: async d => {
      const { createFromPreset } = await import("../features/io.js");
      const actor = await createFromPreset("shop", d.preset);
      if (actor && d.name) await actor.update({ name: d.name });
      if (actor && d.keeper) await actor.setFlag("adventure-forge", "keeper", d.keeper);
      actor?.sheet?.render({ force: true });
      return true;
    }
  }
};

/* ---------------- Aplicación ---------------- */

export class Wizard extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static DEFAULT_OPTIONS = {
    classes: ["adventure-forge", "af-wizard"],
    position: { width: 820, height: "auto" },
    window: { title: "AF.Wizard.Title", icon: "fa-solid fa-wand-magic-sparkles", resizable: true },
    actions: {
      next: Wizard.#next, back: Wizard.#back, goStep: Wizard.#goStep, finish: Wizard.#finish,
      dice: Wizard.#dice, rollStep: Wizard.#rollStep, choose: Wizard.#choose, banner: Wizard.#banner
    }
  };
  static PARTS = { main: { template: tpl("wizard") } };

  /** Abre un asistente por su clave: world, realm, settlement, npc, quest, shop. */
  static async open(kind, data = {}) {
    if (!game.user.isGM) return ui.notifications.warn(t("Errors.GMOnly"));
    if (!WIZARDS[kind]) throw new Error(`Asistente desconocido: ${kind}`);
    const app = new Wizard({ id: `af-wizard-${kind}`, window: { title: t(`Wizard.${cap(kind)}.Title`) } });
    app._kind = kind;
    app._data = { ...WIZARDS[kind].defaults(), ...data };
    app._step = 0;
    if (WIZARDS[kind].rollAllOnOpen) await app.#rollFields(app.#allFields());
    return app.render({ force: true });
  }

  get #def() { return WIZARDS[this._kind]; }
  #stepFields(i = this._step) { const f = this.#def.steps[i].fields; return typeof f === "function" ? f() : f; }
  #allFields() { return this.#def.steps.flatMap((_, i) => this.#stepFields(i)); }

  async _prepareContext() {
    const def = this.#def, kind = this._kind, K = cap(kind);
    const d = this._data;
    const steps = def.steps.map((s, i) => ({ index: i, num: i + 1, label: t(`Wizard.${K}.Step.${s.id}`), active: i === this._step, done: i < this._step }));
    const lbl = f => f.label ?? t(`Wizard.${K}.Field.${f.name}`);
    const fields = this.#stepFields().map(f => {
      const value = d[f.name];
      const base = { ...f, label: lbl(f), hint: f.hint ?? hintFor(K, f.name), value, hasDice: !!f.dice, [`is_${f.type}`]: true };
      if (f.type === "choice") base.choices = f.options.map(o => ({ value: o, label: t(`Wizard.${K}.Choice.${o}`) !== `AF.Wizard.${K}.Choice.${o}` ? t(`Wizard.${K}.Choice.${o}`) : t(`Shop.Presets.${o}`), icon: f.icons?.[o], img: f.imgs ? ICON(`presets/${o}`) : null, active: o === value }));
      if (f.type === "select") base.choices = (typeof f.options === "function" ? f.options() : f.options).map(o => ({ ...o, selected: o.value === value }));
      if (f.type === "multi") base.choices = f.options().map(o => ({ ...o, checked: (value ?? []).includes(o.value) }));
      if (f.type === "banner") base.banners = REALM_BANNERS.map(b => ({ id: b, img: ICON(`banners/${b}`), active: b === value }));
      return base;
    });
    return {
      kind, title: t(`Wizard.${K}.Title`), intro: t(`Wizard.${K}.Intro`), img: ICON(def.img), steps, fields,
      stepLabel: steps[this._step].label, hasDice: fields.some(f => f.hasDice), hasPreview: !!def.preview,
      isFirst: this._step === 0, isLast: this._step === def.steps.length - 1,
      finishLabel: hintFor(K, "finish") || t("Wizard.Create")
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    for (const el of this.element.querySelectorAll("[data-wiz-field]")) {
      el.addEventListener(el.type === "range" || el.tagName === "TEXTAREA" || el.type === "text" ? "input" : "change", ev => this.#read(ev.currentTarget));
    }
    this.#refreshPreview();
  }

  #read(el) {
    const name = el.dataset.wizField;
    if (el.dataset.multi !== undefined) {
      const set = new Set(this._data[name] ?? []);
      el.checked ? set.add(el.value) : set.delete(el.value);
      this._data[name] = [...set];
    } else if (el.type === "checkbox") this._data[name] = el.checked;
    else if (el.type === "number" || el.type === "range") this._data[name] = Number(el.value);
    else this._data[name] = el.value;
    if (el.type === "range") { const out = el.parentElement.querySelector("output"); if (out) out.textContent = el.value + (el.dataset.unit ?? ""); }
    this.#refreshPreview();
  }

  #refreshPreview() {
    const box = this.element?.querySelector(".af-wiz-preview");
    if (!box || !this.#def.preview) return;
    clearTimeout(this._pt);
    this._pt = setTimeout(async () => {
      try { box.innerHTML = await this.#def.preview(this._data); } catch (err) { console.warn(err); }
    }, 120);
  }

  async #rollFields(fields) {
    for (const f of fields) if (f.dice) this._data[f.name] = await f.dice(this._data);
  }

  static #next() { if (this._step < this.#def.steps.length - 1) { this._step++; this.render(); } }
  static #back() { if (this._step > 0) { this._step--; this.render(); } }
  static #goStep(event, target) { this._step = Number(target.dataset.step) || 0; this.render(); }
  static async #dice(event, target) {
    const f = this.#stepFields().find(x => x.name === target.dataset.field);
    if (f?.dice) { this._data[f.name] = await f.dice(this._data); this.render(); }
  }
  static async #rollStep() { await this.#rollFields(this.#stepFields()); this.render(); }
  static #choose(event, target) { this._data[target.dataset.field] = target.dataset.value; this.render(); }
  static #banner(event, target) { this._data.banner = target.dataset.value; this.render(); }
  static async #finish(event, target) {
    target.disabled = true;
    try { if (await this.#def.finish(this._data) !== false) this.close(); }
    catch (err) { console.error(err); ui.notifications.error(err.message); }
    finally { target.disabled = false; }
  }
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function hintFor(K, name) {
  const key = `AF.Wizard.${K}.Hint.${name}`;
  const v = game.i18n.localize(key);
  return v === key ? "" : v;
}

/** Aplica el configurador. Devuelve true para cerrar el asistente. */
export async function runSetup(d) {
  const on = new Set(setupFeatures(d.style));
  if (d.living === "off") on.delete("living");
  let reload = false;
  for (const id of Object.keys(FEATURES)) {
    const v = on.has(id);
    if ((setting(`feature.${id}`) !== false) !== v) { await game.settings.set(MODULE_ID, `feature.${id}`, v); reload = true; }
  }
  clearFeatureCache();
  if (d.living !== "off") await game.settings.set(MODULE_ID, "livingPreset", d.living);
  if (d.calendar) {
    const { presetCalendar, getCalendars, saveCalendars } = await import("../features/calendar.js");
    const cals = getCalendars();
    let cal = cals.find(c => c.preset === d.calendar);
    if (!cal) { cal = { ...presetCalendar(d.calendar), preset: d.calendar }; await saveCalendars([...cals, cal]); }
    await game.settings.set(MODULE_ID, "activeCalendar", cal.id);
  }
  // Las partes del contenido se cargan aunque su función se active al recargar: los datos ya estarán
  const packs = new Set(d.packs ?? []);
  if (packs.has("terrains") || d.worldMap) await addTerrainPack();
  if (d.worldMap) await (await import("../features/worldmaps.js")).loadWorldMap(d.worldMap, { replace: !getList("territories").length });
  if (packs.has("units")) await (await import("../features/armies.js")).addUnitPack();
  if (packs.has("buildings")) await (await import("../features/buildings.js")).addBlueprintPack();
  if (packs.has("events")) await (await import("../features/life-events.js")).syncEventPack();
  if (packs.has("resources")) { const { addResourcePack } = await import("../features/resources.js"); for (const id of d.style === "domains" ? ["survival", "kingdom"] : ["survival"]) await addResourcePack(id); }
  if (packs.has("library")) await (await import("../features/library.js")).importLibrary();
  await game.settings.set(MODULE_ID, "setupDone", true);
  ui.notifications.info(t("Wizard.Setup.Done"));
  if (reload) foundry.applications.settings?.SettingsConfig?.reloadConfirm?.({ world: true }) ?? ui.notifications.warn(t("Config.Reload"));
  return true;
}
