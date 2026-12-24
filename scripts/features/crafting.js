/* Fabricación (recetas) y actividades entre aventuras */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPre, callPost } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor, giveItem, countByName, consumeByName } from "./forge.js";
import { checkCosts, payCosts, grantGains, describeEntries } from "./resources.js";
import { enabled, opt } from "../core/features.js";

/* ================= Recetas ================= */

export function newRecipe() {
  return {
    id: randomId(), name: t("Craft.NewName"), img: "modules/adventure-forge/assets/icons/presets/recipe.svg", description: "",
    ingredients: [], tools: "", check: "", dc: 12, hours: 0, consumeOnFail: false,
    result: null, resultQty: 1, hidden: false, known: [],
    resourceCosts: [], resourceGains: []
  };
}

/** Recetas visibles para un actor. */
export function recipesFor(actor) {
  return getList("recipes").filter(r => {
    if (game.user.isGM) return true;
    if (r.hidden) return false;
    // Recetas con esquema: solo para quien lo ha aprendido
    if (r.needsSchematic && opt("crafting.schematics")) return (r.known ?? []).includes(actor?.id);
    return !r.known?.length || r.known.includes(actor?.id);
  });
}

/** ¿Conoce el actor la receta? (las recetas sin esquema se conocen siempre). */
export const knowsRecipe = (r, actor) => !(r.needsSchematic && opt("crafting.schematics")) || (r.known ?? []).includes(actor?.id);

/** Objeto «esquema» que enseña una receta al leerlo. */
export function schematicItemData(recipe) {
  const types = game.documents?.Item?.TYPES ?? [];
  const type = ["loot", "consumable", "equipment", "item", "gear", "treasure"].find(x => types.includes(x)) ?? types.find(x => x !== "base") ?? "base";
  return { name: t("Schematic.Name", { name: recipe.name }), type, img: "modules/adventure-forge/assets/icons/war/schematic.svg", system: {}, flags: { [MODULE_ID]: { schematic: recipe.id } } };
}

registerHandler("learnSchematic", async ({ actorUuid, itemUuid }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const item = await fromUuid(itemUuid);
  const recipeId = item?.getFlag?.(MODULE_ID, "schematic");
  const list = getList("recipes");
  const r = list.find(x => x.id === recipeId);
  if (!r || item.parent?.id !== actor.id) throw new Error(t("Errors.NotFound"));
  r.known = [...new Set([...(r.known ?? []), actor.id])];
  await saveList("recipes", list);
  let keep = false;
  try { const { partyPerks } = await import("./workplace.js"); keep = partyPerks().has("library"); } catch { /* sin estancias */ }
  if (setting("schematicConsumed") && !keep) await item.delete();
  await chat(t("Schematic.Learned", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, recipe: escapeHTML(r.name) }), { actor });
  return true;
});
export const clientLearnSchematic = (actor, item) => call("learnSchematic", { actorUuid: actor.uuid, itemUuid: item.uuid });

export function recipeStatus(recipe, actor) {
  const ing = (recipe.ingredients ?? []).map(i => ({ ...i, have: actor ? countByName(actor, i.name) : 0 }));
  const tools = String(recipe.tools ?? "").split(",").map(s => s.trim()).filter(Boolean).map(name => ({ name, have: actor ? countByName(actor, name) > 0 : false }));
  const res = enabled("resources") ? checkCosts(recipe.resourceCosts, { actor }) : { rows: [], ok: true };
  const ready = ing.every(i => i.have >= i.qty) && tools.every(x => x.have) && (!actor || res.ok);
  const gains = enabled("resources") ? describeEntries(recipe.resourceGains) : "";
  return { ingredients: ing, tools, resourceRows: res.rows, gainsText: gains, ready };
}

registerHandler("craft", async ({ recipeId, actorUuid, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const recipe = getList("recipes").find(r => r.id === recipeId);
  if (!recipe) throw new Error(t("Errors.NotFound"));
  const st = recipeStatus(recipe, actor);
  if (!st.ready) throw new Error(t("Errors.MissingIngredients"));
  const ctx = { recipe, actor, success };
  if (!callPre("craft", ctx)) throw new Error(t("Errors.Cancelled"));
  const ok = ctx.success !== false;
  const why = t("Craft.Flavor", { item: recipe.name });
  if (ok || recipe.consumeOnFail) {
    if (enabled("resources")) await payCosts(recipe.resourceCosts, { actor }, 1, why);
    for (const i of recipe.ingredients) await consumeByName(actor, i.name, i.qty);
  }
  if (ok && recipe.result?.data) await giveItem(actor, recipe.result.data, recipe.resultQty || 1);
  const gained = ok && enabled("resources") ? await grantGains(recipe.resourceGains, { actor }, 1, why) : [];
  if (recipe.hours > 0 && setting("craftAdvancesTime")) await game.time.advance(recipe.hours * 3600);
  await chat(t(ok ? "Craft.Success" : "Craft.Failure", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: `<strong>${escapeHTML(recipe.result?.name ?? recipe.name)}</strong>` })
    + (gained.length ? `<ul>${gained.map(l => `<li>${l}</li>`).join("")}</ul>` : ""), { actor });
  await logActivity("craft", t(ok ? "Craft.Success" : "Craft.Failure", { actor: escapeHTML(actor.name), item: escapeHTML(recipe.result?.name ?? recipe.name) }));
  callPost("craft", ctx);
  return { ok };
});

export async function clientCraft(recipe, actor) {
  { const { guard } = await import("./phases.js"); if (!guard("crafting")) return null; }
  const st = recipeStatus(recipe, actor);
  if (!st.ready) return ui.notifications.warn(t("Errors.MissingIngredients"));
  const { workplaceMod, currentWorkplace } = await import("./workplace.js");
  const prof = getList("professions").find(p => p.id === recipe.professionId);
  const r = await adapter().rollCheck(actor, recipe.check, { dc: Math.max(1, (Number(recipe.dc) || 0) + workplaceMod(currentWorkplace(), actor, prof?.key)), flavor: t("Craft.Flavor", { item: recipe.name }), purpose: "craft" });
  if (!r) return null;
  return call("craft", { recipeId: recipe.id, actorUuid: actor.uuid, success: r.success });
}

/* ================= Entre aventuras ================= */

export function newActivity() {
  return {
    id: randomId(), name: t("Downtime.NewName"), img: "modules/adventure-forge/assets/icons/presets/downtime.svg", description: "", days: 7, check: "", dc: 12,
    successMoney: "", successText: "", failureMoney: "", failureText: "", table: "", enabled: true,
    resourceCosts: [], resourceGains: []
  };
}

registerHandler("downtime", async ({ activityId, actorUuid, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const act = getList("downtime").find(a => a.id === activityId && a.enabled);
  if (!act) throw new Error(t("Errors.NotFound"));
  const ok = success !== false;
  const A = adapter();
  // El coste en recursos se paga siempre (es el esfuerzo de la actividad); las ganancias sólo con éxito
  if (enabled("resources")) await payCosts(act.resourceCosts, { actor }, 1, act.name);
  const gained = ok && enabled("resources") ? await grantGains(act.resourceGains, { actor }, 1, act.name) : [];
  const formula = ok ? act.successMoney : act.failureMoney;
  let money = 0;
  if (formula) {
    try { money = (await new Roll(String(formula), actor.getRollData?.() ?? {}).evaluate()).total; } catch { money = 0; }
    if (money > 0) await A.adjustFunds(actor, money);
    else if (money < 0) await A.adjustFunds(actor, Math.max(money, -A.getFunds(actor)));
  }
  let html = `<h3><i class="fa-solid fa-mug-hot"></i> ${escapeHTML(act.name)}</h3>`;
  html += `<p>${t(ok ? "Downtime.Success" : "Downtime.Failure", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, days: act.days })}</p>`;
  const text = ok ? act.successText : act.failureText;
  if (text) html += `<p>${escapeHTML(text)}</p>`;
  if (money) html += `<p>${money > 0 ? "+" : ""}${A.formatMoney(money)}</p>`;
  if (gained.length) html += `<ul>${gained.map(l => `<li>${l}</li>`).join("")}</ul>`;
  await chat(html, { actor });
  if (act.table) {
    const table = await fromUuid(act.table);
    if (table) await table.draw();
  }
  await logActivity("downtime", `${escapeHTML(actor.name)}: ${escapeHTML(act.name)} (${t(ok ? "Common.Success" : "Common.Failure")})`);
  callPost("downtime", { activity: act, actor, success: ok, money });
});

export function activityStatus(act, actor) {
  if (!enabled("resources")) return { resourceRows: [], gainsText: "", ready: true };
  const res = checkCosts(act.resourceCosts, { actor });
  return { resourceRows: res.rows, gainsText: describeEntries(act.resourceGains), ready: !actor || res.ok };
}

export async function clientDowntime(activity, actor) {
  { const { guard } = await import("./phases.js"); if (!guard("downtime")) return null; }
  if (!activityStatus(activity, actor).ready) return ui.notifications.warn(t("Resource.Missing"));
  const r = await adapter().rollCheck(actor, activity.check, { dc: activity.dc, flavor: activity.name, purpose: "downtime" });
  if (!r) return null;
  return call("downtime", { activityId: activity.id, actorUuid: actor.uuid, success: r.success });
}

