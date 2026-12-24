/**
 * Proyectos de artesanía (para recetas en modo «proyecto»).
 *  - Al empezar se gastan los ingredientes y se elige un material especial (opcional).
 *  - Cada sesión de trabajo es una prueba: un éxito suma 1 punto de progreso más 1 por cada 5 de margen;
 *    fallar por 5 o más es un contratiempo; superar por 10 o más es una inspiración.
 *    Si el sistema no da el resultado numérico, éxito = 1 punto y fracaso = contratiempo.
 *  - Varios personajes pueden trabajar en el mismo proyecto.
 *  - Demasiados contratiempos arruinan el proyecto; se puede desguazar y recuperar la mitad de los ingredientes.
 *  - Las inspiraciones deciden la calidad (tosco, normal, fino, obra maestra, legendario).
 *  - El material cambia nombre, precio, peso, CD y añade su efecto a la descripción.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPre, callPost } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor, giveItem, consumeByName, takeItem, countByName } from "./forge.js";
import { payCosts } from "./resources.js";
import { recipeStatus } from "./crafting.js";
import { enabled, opt } from "../core/features.js";
import { scaleDC, addProfXP, professionById, profView, toolBonus, materialItemData, ICON } from "./professions.js";
import { materialsPack, QUALITIES, qualityName, MATERIAL_CATEGORIES } from "../data/crafts.js";

const n0 = v => Number(v) || 0;
const lang = () => (String(game.i18n?.lang ?? "es").startsWith("es") ? "es" : "en");
export { QUALITIES, MATERIAL_CATEGORIES };

export function newMaterial(data = {}) {
  return { id: randomId(), key: "", name: t("Material.NewName"), img: ICON("crafts/material"), category: "metal", rarity: 1, priceMult: 1, weightMult: 1, dcMod: 0, weaponEffect: "", armorEffect: "", notes: "", ...data };
}
export const getMaterials = () => getList("materials");
export const getProjects = () => getList("craftProjects");

/** Calidad según las inspiraciones (y un contratiempo resta una). */
export function qualityFor(inspirations, setbacks = 0) {
  if (!opt("crafting.quality")) inspirations = setbacks = 0;
  const score = n0(inspirations) - (n0(setbacks) > 0 ? 1 : 0);
  let q = QUALITIES[1];
  for (const x of QUALITIES) if (score >= x.inspirations) q = x;
  return q;
}

/** Vista de un proyecto para la interfaz. */
export function projectView(p) {
  const recipe = getList("recipes").find(r => r.id === p.recipeId);
  const mat = getMaterials().find(m => m.id === p.materialId);
  const q = qualityFor(p.inspirations, p.setbacks);
  return {
    ...p, recipeName: recipe?.name ?? p.name, materialName: mat?.name ?? "", pct: Math.min(100, Math.round(100 * n0(p.progress) / Math.max(1, n0(p.target)))),
    qualityKey: q.key, qualityLabel: t(`Quality.${q.key}`), setbackPips: Array.from({ length: n0(p.maxSetbacks) }, (_, i) => ({ on: i < n0(p.setbacks) })),
    actors: (p.actorIds ?? []).map(id => game.actors.get(id)).filter(Boolean).map(a => ({ id: a.id, name: a.name, img: a.img })),
    dc: projectDC(p), active: p.status === "active"
  };
}
export function projectDC(p) {
  const recipe = getList("recipes").find(r => r.id === p.recipeId);
  const mat = getMaterials().find(m => m.id === p.materialId);
  return Math.max(1, scaleDC(n0(recipe?.dc) + n0(mat?.dcMod)));
}

/* ---------------- Empezar ---------------- */

registerHandler("projectStart", async ({ recipeId, actorUuid, materialId }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const recipe = getList("recipes").find(r => r.id === recipeId);
  if (!recipe) throw new Error(t("Errors.NotFound"));
  const st = recipeStatus(recipe, actor);
  if (!st.ready) throw new Error(t("Errors.MissingIngredients"));
  const prof = professionById(recipe.professionId);
  if (prof && profView(prof, actor).level < n0(recipe.minLevel)) throw new Error(t("Gather.NeedLevel", { level: recipe.minLevel }));
  const mat = opt("crafting.materials") ? getMaterials().find(m => m.id === materialId) : null;
  if (mat && !(n0(recipe.materialUnits) > 0)) throw new Error(t("Project.NoMaterialSlot"));
  // El material especial se gasta como un ingrediente más (unidades con su nombre)
  if (mat && countByName(actor, mat.name) < (n0(recipe.materialUnits) || 1)) throw new Error(t("Project.NeedMaterial", { name: mat.name, n: recipe.materialUnits }));
  const ctx = { recipe, actor, material: mat };
  if (!callPre("projectStart", ctx)) throw new Error(t("Errors.Cancelled"));
  if (enabled("resources")) await payCosts(recipe.resourceCosts, { actor }, 1, recipe.name);
  for (const i of recipe.ingredients ?? []) await consumeByName(actor, i.name, i.qty);
  if (mat) await consumeByName(actor, mat.name, n0(recipe.materialUnits) || 1);
  const p = {
    id: randomId(), recipeId, name: recipe.result?.name ?? recipe.name, img: recipe.result?.img || recipe.img || getList("professions").find(x => x.id === recipe.professionId)?.img || "icons/svg/item-bag.svg", materialId: mat?.id ?? "",
    actorIds: [actor.id], progress: 0, target: Math.max(1, n0(recipe.progressTarget) || 3) + Math.max(0, n0(mat?.rarity) - 2),
    setbacks: 0, maxSetbacks: Math.max(1, n0(recipe.maxSetbacks) || 3), inspirations: 0, status: "active", startedAt: game.time.worldTime, log: []
  };
  const list = getProjects(); list.push(p); await saveList("craftProjects", list);
  await chat(t("Project.Started", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: `<strong>${escapeHTML(p.name)}</strong>` }), { actor });
  callPost("projectStart", { ...ctx, project: p });
  return p;
});
export const clientStartProject = (recipe, actor, materialId = "") => call("projectStart", { recipeId: recipe.id, actorUuid: actor.uuid, materialId });

/* ---------------- Trabajar ---------------- */

registerHandler("projectWork", async ({ projectId, actorUuid, total, success, natural }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const list = getProjects();
  const p = list.find(x => x.id === projectId);
  if (!p || p.status !== "active") throw new Error(t("Errors.NotFound"));
  const recipe = getList("recipes").find(r => r.id === p.recipeId);
  const dc = projectDC(p);
  const known = total !== null && total !== undefined;
  const margin = known ? n0(total) - dc : (success ? 0 : -5);
  const ok = known ? margin >= 0 : success !== false;
  let delta = 0, note = "";
  const setback = natural === 1 || (!ok && margin <= -5);
  const inspiration = natural === 20 || (ok && margin >= 10);
  if (ok) delta = 1 + Math.floor(Math.max(0, margin) / 5);
  if (setback && opt("crafting.setbacks")) { p.setbacks++; note = t("Project.Setback"); }
  if (inspiration && opt("crafting.quality")) { p.inspirations++; note = t("Project.Inspiration"); }
  p.progress = Math.min(n0(p.target), n0(p.progress) + delta);
  if (!p.actorIds.includes(actor.id)) p.actorIds.push(actor.id);
  p.log = [{ actor: actor.name, total: known ? total : null, delta, note, at: game.time.worldTime }, ...(p.log ?? [])].slice(0, 20);
  let finished = null;
  if (p.setbacks >= p.maxSetbacks) { p.status = "failed"; note = t("Project.Ruined"); }
  else if (p.progress >= p.target) { p.status = "done"; finished = await finishProject(p, actor, recipe); }
  await saveList("craftProjects", list);
  if (recipe?.professionId) await addProfXP(actor, recipe.professionId, ok ? 1 : 0, { useUp: true });
  if (n0(recipe?.hours) > 0 && setting("craftAdvancesTime")) await game.time.advance(n0(recipe.hours) * 3600);
  await chat(t("Project.Worked", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: escapeHTML(p.name), delta, progress: p.progress, target: p.target })
    + (note ? ` <em>${escapeHTML(note)}</em>` : "") + (finished ? `<p>${t("Project.Done", { item: `<strong>${escapeHTML(finished)}</strong>` })}</p>` : ""), { actor });
  callPost("projectWork", { project: p, actor, delta });
  return { delta, status: p.status };
});

export async function clientWork(project, actor) {
  const recipe = getList("recipes").find(r => r.id === project.recipeId);
  const prof = professionById(recipe?.professionId);
  const { workplaceMod, currentWorkplace } = await import("./workplace.js");
  const wp = workplaceMod(currentWorkplace(), actor, prof?.key);
  const dc = Math.max(1, projectDC(project) - toolBonus(prof, actor).bonus + wp);
  const r = await adapter().rollCheck(actor, recipe?.check, { dc, flavor: t("Project.WorkFlavor", { item: project.name }), purpose: "craft" });
  if (!r) return null;
  return call("projectWork", { projectId: project.id, actorUuid: actor.uuid, total: r.total === null ? null : r.total + toolBonus(prof, actor).bonus - wp, success: r.success, natural: r.natural });
}

/** Crea el objeto final con material y calidad, y lo entrega. Devuelve su nombre. */
async function finishProject(p, actor, recipe) {
  const mat = getMaterials().find(m => m.id === p.materialId);
  const q = qualityFor(p.inspirations, p.setbacks);
  const qn = qualityName(q, lang());
  const base = recipe?.result?.data ? foundry.utils.deepClone(recipe.result.data) : materialItemData(recipe?.name ?? p.name);
  delete base._id;
  const extras = [mat?.name, qn].filter(Boolean);
  base.name = extras.length ? `${base.name} (${extras.join(", ")})` : base.name;
  const A = adapter();
  const price = A.getPrice(base);
  const mult = n0(mat?.priceMult || 1) * q.price;
  if (price && mult !== 1) foundry.utils.setProperty(base, setting("pricePath") || (foundry.utils.getProperty(base, "system.price.value") !== undefined ? "system.price.value" : "system.price"), Math.round(price * mult * 100) / 100);
  const wp = setting("weightPath") || "system.weight";
  const w = foundry.utils.getProperty(base, wp);
  if (mat && typeof w === "number") foundry.utils.setProperty(base, wp, Math.round(w * n0(mat.weightMult || 1) * 100) / 100);
  if (typeof w === "object" && w && typeof w.value === "number" && mat) foundry.utils.setProperty(base, `${wp}.value`, Math.round(w.value * n0(mat.weightMult || 1) * 100) / 100);
  const lines = [];
  if (mat?.weaponEffect && mat.weaponEffect !== "—") lines.push(`<strong>${escapeHTML(mat.name)} (${escapeHTML(t("Material.Weapon"))}):</strong> ${escapeHTML(mat.weaponEffect)}`);
  if (mat?.armorEffect && mat.armorEffect !== "—") lines.push(`<strong>${escapeHTML(mat.name)} (${escapeHTML(t("Material.Armor"))}):</strong> ${escapeHTML(mat.armorEffect)}`);
  if (q.key !== "normal") lines.push(`<strong>${escapeHTML(t("Quality.Label"))}:</strong> ${escapeHTML(t(`Quality.${q.key}`))}`);
  if (lines.length) {
    const dp = "system.description.value";
    const prev = foundry.utils.getProperty(base, dp);
    foundry.utils.setProperty(base, dp, `${typeof prev === "string" ? prev : ""}<p>${lines.join("<br>")}</p>`);
  }
  base.flags = foundry.utils.mergeObject(base.flags ?? {}, { [MODULE_ID]: { crafted: { recipeId: p.recipeId, materialId: p.materialId, quality: q.key, by: p.actorIds } } });
  await giveItem(actor, base, n0(recipe?.resultQty) || 1);
  await logActivity("craft", `${escapeHTML(actor.name)}: ${escapeHTML(base.name)}`);
  Hooks.callAll(`${MODULE_ID}.projectDone`, { project: p, actor, item: base, quality: q.key, material: mat });
  return base.name;
}

/* ---------------- Desguace ---------------- */

/** Proyecto arruinado o abandonado: devuelve la mitad de los ingredientes y lo borra. */
registerHandler("projectScrap", async ({ projectId, actorUuid }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const list = getProjects();
  const p = list.find(x => x.id === projectId);
  if (!p) throw new Error(t("Errors.NotFound"));
  const recipe = getList("recipes").find(r => r.id === p.recipeId);
  const back = [];
  for (const i of recipe?.ingredients ?? []) {
    const n = Math.floor(n0(i.qty) / 2);
    if (n > 0) { await giveItem(actor, materialItemData(i.name), n); back.push(`${n} × ${escapeHTML(i.name)}`); }
  }
  await saveList("craftProjects", list.filter(x => x.id !== projectId));
  await chat(t("Project.Scrapped", { item: escapeHTML(p.name) }) + (back.length ? `<ul>${back.map(l => `<li>${l}</li>`).join("")}</ul>` : ""), { actor });
  return back;
});
export const clientScrap = (project, actor) => call("projectScrap", { projectId: project.id, actorUuid: actor.uuid });

/**
 * Desguace de un objeto: si es fabricado, devuelve la mitad de sus ingredientes; si no,
 * una pieza de recuperación por valor de un cuarto de su precio.
 */
registerHandler("salvage", async ({ itemUuid, actorUuid }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const item = await fromUuid(itemUuid);
  if (!item || item.parent?.id !== actor.id) throw new Error(t("Errors.NotFound"));
  const crafted = item.getFlag(MODULE_ID, "crafted");
  const recipe = crafted ? getList("recipes").find(r => r.id === crafted.recipeId) : null;
  const back = [];
  if (recipe) {
    for (const i of recipe.ingredients ?? []) { const n = Math.floor(n0(i.qty) / 2); if (n > 0) { await giveItem(actor, materialItemData(i.name), n); back.push(`${n} × ${escapeHTML(i.name)}`); } }
  } else {
    const value = Math.round(adapter().getPrice(item) / 4 * 100) / 100;
    const name = t("Salvage.Scrap", { name: item.name });
    await giveItem(actor, materialItemData(name, { img: ICON("crafts/repair"), value }), 1);
    back.push(escapeHTML(name));
  }
  await takeItem(item, 1);
  await chat(t("Salvage.Done", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: escapeHTML(item.name) }) + `<ul>${back.map(l => `<li>${l}</li>`).join("")}</ul>`, { actor });
  return back;
});
export const clientSalvage = (item, actor) => call("salvage", { itemUuid: item.uuid, actorUuid: actor.uuid });

/* ---------------- Paquete ---------------- */

export async function addMaterialsPack() {
  const list = getMaterials();
  for (const m of materialsPack(lang())) if (!list.some(x => x.key === m.key || x.name === m.name)) list.push(newMaterial({ ...m, img: ICON("crafts/material") }));
  await saveList("materials", list);
  return list.length;
}
