/**
 * Oficios y recolección.
 *  - Oficios de recolección (forrajeo, caza, pesca, minería, tala) y de producción (herrería, alquimia…).
 *    Cada actor tiene experiencia y nivel por oficio (bandera del actor) y un número de usos por día.
 *  - Fuentes de recolección: algo que se puede recoger en ciertos terrenos, con CD, cantidad, nivel mínimo,
 *    valor y un hallazgo raro. Cada 5 puntos de margen dan una unidad más; las herramientas bajan la CD.
 *  - Las CD están en escala d20; «Escala de CD» y «Ajuste de CD» las adaptan a otros sistemas.
 * Todo funciona con cualquier sistema: la prueba es la del adaptador (habilidad del sistema o fórmula).
 */
import { t, escapeHTML, randomId, setting, MODULE_ID, secondsPerDay } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPre, callPost } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor, giveItem, countByName } from "./forge.js";
import { grantGains } from "./resources.js";
import { gatherWeatherMod } from "./exploration.js";
import { enabled, opt } from "../core/features.js";
import { herbsPack, professionsPack, nodesPack, PROF_TIERS, alchemyPack, PROFESSION_TAG, smithingPack, cookingPack } from "../data/crafts.js";

const n0 = v => Number(v) || 0;
const lang = () => (String(game.i18n?.lang ?? "es").startsWith("es") ? "es" : "en");
export const ICON = p => `modules/${MODULE_ID}/assets/icons/${p}.svg`;

/* ---------------- Modelos ---------------- */

export function newProfession(data = {}) {
  return {
    id: randomId(), key: "", name: t("Prof.NewName"), img: ICON("crafts/project"), kind: "production", description: "",
    check: "", usesPerDay: 1, tools: "", toolBonus: 2,
    tiers: PROF_TIERS.map(x => ({ level: x.level, xp: x.xp, title: x.title[lang() === "es" ? 0 : 1] })), ...data
  };
}
export function newNode(data = {}) {
  return {
    id: randomId(), name: t("Gather.NewName"), img: ICON("crafts/herb"), professionId: "", terrains: [], dc: 12, qty: "1d4", level: 1,
    value: 1, item: null, rare: "", rareChance: 5, resourceGains: [], hours: 1, hidden: false, notes: "", ...data
  };
}

/** Escala la CD de los paquetes (pensados para d20) al sistema en juego. */
export function scaleDC(dc) {
  const mult = Number(setting("dcScale")) || 1, add = n0(setting("dcOffset"));
  return Math.round(n0(dc) * mult + add);
}

export const getProfessions = () => getList("professions");
export const professionById = id => getProfessions().find(p => p.id === id);

/* ---------------- Progreso por actor ---------------- */

/** { [professionId]: { xp, level, day, uses } } */
export const progressOf = actor => foundry.utils.deepClone(actor?.getFlag(MODULE_ID, "professions") ?? {});
const today = () => Math.floor((game.time?.worldTime ?? 0) / secondsPerDay());

/** Nivel a partir de la experiencia acumulada y los umbrales del oficio. */
export function levelFor(prof, xp) {
  const tiers = [...(prof?.tiers?.length ? prof.tiers : PROF_TIERS)].sort((a, b) => n0(a.xp) - n0(b.xp));
  let tier = tiers[0];
  for (const x of tiers) if (n0(xp) >= n0(x.xp)) tier = x;
  const next = tiers.find(x => n0(x.xp) > n0(xp));
  const title = Array.isArray(tier?.title) ? tier.title[lang() === "es" ? 0 : 1] : tier?.title;
  return { level: n0(tier?.level) || 1, title: title ?? "", next: next ? n0(next.xp) : null, prev: n0(tier?.xp), max: !next };
}

/** Vista del oficio para un actor: nivel, título, barra y usos que le quedan hoy. */
export function profView(prof, actor) {
  const p = progressOf(actor)[prof.id] ?? {};
  const xp = n0(p.xp), lv = levelFor(prof, xp);
  const used = p.day === today() ? n0(p.uses) : 0;
  const per = opt("professions.usesPerDay") ? Math.max(0, n0(prof.usesPerDay)) : 0;
  return {
    ...prof, xp, ...lv, pct: lv.max ? 100 : Math.round(100 * (xp - lv.prev) / Math.max(1, lv.next - lv.prev)),
    usesLeft: per ? Math.max(0, per - used) : null, trained: xp > 0 || !!p.trained
  };
}

/** Suma experiencia (GM o dueño del actor). Devuelve el nuevo nivel si sube. */
export async function addProfXP(actor, profId, amount, { useUp = false } = {}) {
  const prof = professionById(profId);
  if (!actor || !prof) return null;
  const all = progressOf(actor);
  const p = all[profId] ?? { xp: 0 };
  const before = levelFor(prof, p.xp).level;
  p.xp = Math.max(0, n0(p.xp) + n0(amount));
  p.trained = true;
  if (useUp) { if (p.day !== today()) { p.day = today(); p.uses = 0; } p.uses = n0(p.uses) + 1; }
  all[profId] = p;
  await actor.setFlag(MODULE_ID, "professions", all);
  const after = levelFor(prof, p.xp);
  if (after.level > before) {
    await chat(t("Prof.LevelUp", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, prof: escapeHTML(prof.name), title: escapeHTML(after.title), level: after.level }), { actor });
    Hooks.callAll(`${MODULE_ID}.professionLevel`, { actor, profession: prof, level: after.level });
    return after.level;
  }
  return null;
}

/** El GM fija la experiencia directamente (panel). */
export async function setProfXP(actor, profId, xp) {
  const all = progressOf(actor);
  all[profId] = { ...(all[profId] ?? {}), xp: Math.max(0, n0(xp)), trained: true };
  await actor.setFlag(MODULE_ID, "professions", all);
}

/* ---------------- Herramientas ---------------- */

/** Bonificador de herramientas: cada herramienta del oficio que lleva el actor baja la CD. */
export function toolBonus(prof, actor) {
  const tools = String(prof?.tools ?? "").split(",").map(s => s.trim()).filter(Boolean);
  const have = opt("professions.tools") ? tools.filter(name => actor && countByName(actor, name) > 0) : [];
  return { have, missing: tools.filter(x => !have.includes(x)), bonus: have.length ? n0(prof.toolBonus || 2) : 0 };
}

/* ---------------- Recolección ---------------- */

const terrainKeyOf = async ter => {
  if (!ter) return "";
  const { terrainOf, patternOf } = await import("./realms.js");
  return patternOf(terrainOf(ter));
};

/** Fuentes de recolección disponibles en un territorio (o todas si no hay territorio). */
export async function nodesAt(territoryId, { actor = null, includeHidden = game.user.isGM } = {}) {
  await refreshDepletionTerritory();
  const ter = territoryId ? getList("territories").find(x => x.id === territoryId) : null;
  const key = await terrainKeyOf(ter);
  return getList("gatherNodes").filter(n => {
    if (n.hidden && !includeHidden) return false;
    const list = Array.isArray(n.terrains) ? n.terrains : String(n.terrains ?? "").split(",").map(s => s.trim()).filter(Boolean);
    return !ter || !list.length || list.includes(key) || list.includes(ter.terrainId);
  }).map(n => {
    const prof = professionById(n.professionId);
    const pv = prof && actor ? profView(prof, actor) : null;
    const tb = toolBonus(prof, actor);
    return {
      ...n, professionName: prof?.name ?? "—", profImg: prof?.img, dcScaled: Math.max(1, scaleDC(n.dc) - tb.bonus + gatherWeatherMod(actor) + depletionMod()), weatherMod: gatherWeatherMod(actor), depletion: depletionMod(), toolBonus: tb.bonus,
      locked: !!(pv && pv.level < n0(n.level)), noUses: !!(pv && pv.usesLeft === 0), myLevel: pv?.level ?? 1
    };
  });
}

/** Creación de un objeto material sencillo, sin depender del sistema. */
export function materialItemData(name, { img = ICON("crafts/component"), value = 0, description = "", flags = {} } = {}) {
  const types = game.documents?.Item?.TYPES ?? Object.keys(CONFIG.Item?.dataModels ?? {});
  const type = ["loot", "consumable", "equipment", "item", "gear", "treasure", "material", "object"].find(x => types.includes(x)) ?? types.find(x => x !== "base") ?? "base";
  const data = { name, type, img, system: {}, flags: { [MODULE_ID]: { material: true, value, ...flags } } };
  // Rutas habituales; los campos que el sistema no conoce se descartan sin error
  const qp = setting("quantityPath") ?? "system.quantity";
  if (qp) foundry.utils.setProperty(data, qp, 1);
  if (value) foundry.utils.setProperty(data, setting("pricePath") || "system.price.value", value);
  if (description) foundry.utils.setProperty(data, "system.description.value", `<p>${escapeHTML(description)}</p>`);
  return data;
}

registerHandler("gather", async ({ nodeId, actorUuid, total, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const node = getList("gatherNodes").find(n => n.id === nodeId);
  if (!node) throw new Error(t("Errors.NotFound"));
  const prof = professionById(node.professionId);
  const ctx = { node, actor, total, success };
  if (!callPre("gather", ctx)) throw new Error(t("Errors.Cancelled"));
  const pv = prof ? profView(prof, actor) : null;
  if (pv && pv.usesLeft === 0) throw new Error(t("Prof.NoUses"));
  await refreshDepletionTerritory();
  const dc = Math.max(1, scaleDC(node.dc) - toolBonus(prof, actor).bonus + gatherWeatherMod(actor) + depletionMod());
  const ok = ctx.success !== false && (ctx.total === null || ctx.total === undefined || n0(ctx.total) >= dc);
  let qty = 0, rare = false, lines = [];
  if (ok) {
    const roll = await new Roll(String(node.qty || "1")).evaluate();
    const margin = ctx.total === null || ctx.total === undefined ? 0 : Math.max(0, n0(ctx.total) - dc);
    qty = Math.max(1, roll.total) + Math.floor(margin / 5);
    const tag = node.tag || PROFESSION_TAG[prof?.key] || "";
    const data = node.item?.data ?? materialItemData(node.name, { img: node.img, value: node.value, flags: { gathered: node.professionId, tag, ...(node.essences?.length ? { essences: node.essences } : {}) } });
    await giveItem(actor, data, qty);
    lines.push(`${qty} × ${escapeHTML(node.name)}`);
    await addDepletion(1);
    if (node.rare && opt("professions.rareFinds") && Math.random() * 100 < n0(node.rareChance)) {
      rare = true;
      await giveItem(actor, materialItemData(node.rare, { img: ICON("crafts/gem"), value: n0(node.value) * 10, flags: { gathered: node.professionId, rare: true } }), 1);
      lines.push(`<strong>${escapeHTML(t("Gather.Rare", { name: node.rare }))}</strong>`);
    }
    // Materiales especiales del terreno (minería, tala y caza): pueden salir como hallazgo raro
    const special = opt("professions.rareFinds") ? specialMaterialHere(prof) : null;
    if (special && Math.random() * 100 < n0(node.rareChance) / 2) {
      const stag = { wood: "wood", leather: "leather", bone: "bone", crystal: "gem", stone: "stone" }[special.category] ?? "metal";
      await giveItem(actor, materialItemData(special.name, { img: special.img, value: n0(node.value) * 15, flags: { gathered: node.professionId, tag: stag, special: special.id } }), 1);
      lines.push(`<strong>${escapeHTML(t("Gather.Special", { name: special.name }))}</strong>`);
    }
    if (enabled("resources") && node.resourceGains?.length) lines.push(...(await grantGains(node.resourceGains, { actor }, 1, node.name)));
  }
  if (prof) await addProfXP(actor, prof.id, ok ? Math.max(1, n0(node.level)) : 0, { useUp: true });
  if (n0(node.hours) > 0 && setting("craftAdvancesTime")) await game.time.advance(n0(node.hours) * 3600);
  await chat(t(ok ? "Gather.Success" : "Gather.Failure", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, what: escapeHTML(node.name) })
    + (lines.length ? `<ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>` : ""), { actor });
  await logActivity("gather", `${escapeHTML(actor.name)}: ${escapeHTML(node.name)} ${ok ? `×${qty}` : "✗"}`);
  callPost("gather", { ...ctx, ok, qty, rare });
  return { ok, qty, rare };
});

/** El jugador tira la prueba del oficio y el GM resuelve. */
export async function clientGather(node, actor) {
  const prof = professionById(node.professionId);
  const pv = prof ? profView(prof, actor) : null;
  if (pv && pv.level < n0(node.level)) return ui.notifications.warn(t("Gather.NeedLevel", { level: node.level }));
  if (pv && pv.usesLeft === 0) return ui.notifications.warn(t("Prof.NoUses"));
  await refreshDepletionTerritory();
  const dc = Math.max(1, scaleDC(node.dc) - toolBonus(prof, actor).bonus + gatherWeatherMod(actor) + depletionMod());
  const r = await adapter().rollCheck(actor, prof?.check, { dc, flavor: `${prof?.name ?? t("Gather.Title")}: ${node.name}`, purpose: "craft" });
  if (!r) return null;
  return call("gather", { nodeId: node.id, actorUuid: actor.uuid, total: r.total, success: r.success });
}

/* ---------------- Sobreexplotación ---------------- */

/**
 * Cada recolección con éxito en un territorio deja la zona algo más esquilmada: cada 3 usos, +1 a la dificultad
 * (máximo +6). La zona se recupera un punto por día de juego. Solo cuenta si el grupo está en el mapa.
 */
function loadState() { return setting("gatherLoad") ?? {}; }
function currentLoad(terId, st = loadState()) {
  const e = st[terId];
  if (!e) return 0;
  const days = Math.max(0, (game.time.worldTime - n0(e.at)) / secondsPerDay());
  return Math.max(0, n0(e.load) - Math.floor(days));
}
async function partyTer() { try { const { getParty } = await import("./exploration.js"); return getParty().territoryId || ""; } catch { return ""; } }
let lastTer = "";
export function depletionMod(terId = lastTer) {
  if (!opt("professions.depletion") || !terId) return 0;
  return Math.min(6, Math.floor(currentLoad(terId) / 3));
}
export async function refreshDepletionTerritory() { lastTer = await partyTer(); return lastTer; }
async function addDepletion(n) {
  if (!opt("professions.depletion")) return;
  const ter = await refreshDepletionTerritory();
  if (!ter) return;
  const st = { ...loadState() };
  st[ter] = { load: currentLoad(ter, st) + n, at: game.time.worldTime };
  await game.settings.set(MODULE_ID, "gatherLoad", st);
}
export const depletionView = terId => ({ load: currentLoad(terId), mod: depletionMod(terId) });

/** Un material especial que se puede encontrar en el terreno donde está el grupo, según el oficio. */
function specialMaterialHere(prof) {
  const cats = { mining: ["metal", "crystal", "stone"], woodcutting: ["wood"], hunting: ["leather", "bone"] }[prof?.key];
  if (!cats || !lastTer) return null;
  const ter = getList("territories").find(x => x.id === lastTer);
  const terrain = getList("terrains").find(x => x.id === ter?.terrainId);
  const pattern = terrain?.pattern ?? "";
  const list = getList("materials").filter(m => cats.includes(m.category) && (m.terrains ?? []).includes(pattern));
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}

/* ---------------- Paquete por defecto ---------------- */

/** Añade los oficios y fuentes por defecto que falten (por clave o nombre). */
export async function addCraftsPack() {
  const profs = getList("professions");
  for (const p of professionsPack(lang())) if (!profs.some(x => x.key === p.key || x.name === p.name)) profs.push(newProfession(p));
  await saveList("professions", profs);
  const nodes = getList("gatherNodes");
  for (const n of nodesPack(lang())) {
    if (nodes.some(x => x.name === n.name)) continue;
    const prof = profs.find(p => p.key === n.professionKey);
    const img = { foraging: "crafts/herb", hunting: "crafts/meat", fishing: "crafts/fish", mining: "crafts/ore", woodcutting: "crafts/wood" }[n.professionKey] ?? "crafts/component";
    const { professionKey, ...rest } = n;
    nodes.push(newNode({ ...rest, terrains: String(rest.terrains).split(",").map(x => x.trim()), img: ICON(img), professionId: prof?.id ?? "" }));
  }
  await saveList("gatherNodes", nodes);
  return { professions: profs.length, nodes: nodes.length };
}

/** Hierbas medicinales como fuentes del forrajeo, con su uso en las notas y en la descripción del objeto. */
export async function addHerbsPack() {
  if (!getList("professions").some(p => p.key === "foraging")) await addCraftsPack();
  const prof = getList("professions").find(p => p.key === "foraging");
  const nodes = getList("gatherNodes");
  for (const n of herbsPack(lang())) {
    if (nodes.some(x => x.name === n.name)) continue;
    const { professionKey, ...rest } = n;
    nodes.push(newNode({ ...rest, terrains: String(rest.terrains).split(",").map(x => x.trim()), img: ICON("gens/herbs"), professionId: prof?.id ?? "",
      item: { name: n.name, img: ICON("gens/herbs"), data: materialItemData(n.name, { img: ICON("gens/herbs"), value: n.value, description: n.notes, flags: { tag: "plant", gathered: prof?.id ?? "", essences: n.essences } }) } }));
  }
  await saveList("gatherNodes", nodes);
  return nodes.length;
}

/** Recetas de fundición y forja (herrería) y de cocina, enlazadas a sus oficios y a las fuentes de recolección. */
export async function addSmithingCookingPack() {
  if (!getList("professions").some(p => p.key === "smithing")) await addCraftsPack();
  const profs = getList("professions");
  const smith = profs.find(p => p.key === "smithing"), cook = profs.find(p => p.key === "cooking");
  const recipes = getList("recipes");
  const { newRecipe } = await import("./crafting.js");
  // «@categoría|nombre»: con categorías activas vale cualquier material de la categoría; si no, el objeto concreto
  const cats = opt("crafting.categories");
  const add = (r, prof, img, extra) => {
    if (recipes.some(x => x.name === r.name || x.key === r.key)) return;
    r = { ...r, ingredients: r.ingredients.map(i => String(i.name).includes("|") ? { ...i, name: String(i.name).split("|")[cats ? 0 : 1] } : i) };
    const data = materialItemData(r.name, { img, value: r.value, description: r.effect ?? "", flags: { tag: r.tag ?? "", ...extra } });
    recipes.push({ ...newRecipe(), key: r.key, name: r.name, img, description: r.effect ? `<p>${escapeHTML(r.effect)}</p>` : "", ingredients: r.ingredients, dc: r.dc, check: prof?.check ?? "", hours: 0,
      mode: r.mode, professionId: prof?.id ?? "", minLevel: r.minLevel, progressTarget: 3, maxSetbacks: 2, materialUnits: r.mode === "project" ? 1 : 0, result: { name: r.name, img, data }, resultQty: r.key === "nails" ? 5 : 1 });
  };
  for (const r of smithingPack(lang())) add(r, smith, ICON("crafts/smithing"), {});
  for (const r of cookingPack(lang())) add(r, cook, ICON("crafts/cooking"), { meal: r.effect });
  await saveList("recipes", recipes);
  return recipes.length;
}

/* ---------------- Comidas ---------------- */

/** Comer: aplica el efecto de la comida al personaje hasta el día siguiente y gasta una unidad. */
export async function eatMeal(actor, item) {
  if (!opt("professions.meals")) return null;
  const effect = item?.getFlag?.(MODULE_ID, "meal") ?? item?.flags?.[MODULE_ID]?.meal;
  if (!effect) return null;
  await actor.setFlag(MODULE_ID, "wellFed", { name: item.name, effect, until: game.time.worldTime + secondsPerDay() });
  const { takeItem } = await import("./forge.js");
  await takeItem(item, 1);
  await chat(t("Meal.Eaten", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, meal: escapeHTML(item.name), effect: escapeHTML(effect) }), { actor });
  return effect;
}
export function wellFedOf(actor) {
  const w = actor?.getFlag?.(MODULE_ID, "wellFed");
  return w && n0(w.until) > game.time.worldTime ? w : null;
}

/** Recetas de alquimia (pociones y venenos) enlazadas al oficio de alquimia. */
export async function addAlchemyPack() {
  if (!getList("professions").some(p => p.key === "alchemy")) await addCraftsPack();
  const alchemy = getList("professions").find(p => p.key === "alchemy");
  const recipes = getList("recipes");
  const { newRecipe } = await import("./crafting.js");
  for (const r of alchemyPack(lang())) {
    if (recipes.some(x => x.name === r.name || x.key === r.key)) continue;
    const poison = r.poison ? `<p><strong>${t("Poison.Type")}:</strong> ${t(`Poison.${r.poison}`)}</p>` : "";
    const img = ICON(r.poison ? "war/poison" : "crafts/alchemy");
    const data = materialItemData(r.name, { img, value: r.value, description: `<p>${escapeHTML(r.effect)}</p>${poison}`, flags: { alchemy: r.key, poison: r.poison || null } });
    recipes.push({
      ...newRecipe(), key: r.key, name: r.name, img, description: `<p>${escapeHTML(r.effect)}</p>${poison}`,
      ingredients: r.ingredients, dc: r.dc, check: alchemy?.check ?? "", hours: 0,
      mode: r.mode, professionId: alchemy?.id ?? "", minLevel: r.minLevel, progressTarget: 3, maxSetbacks: 2, materialUnits: 0,
      result: { name: r.name, img, data }, resultQty: 1
    });
  }
  await saveList("recipes", recipes);
  return recipes.length;
}
