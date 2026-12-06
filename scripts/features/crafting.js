/* Fabricación (recetas) y actividades entre aventuras */
import { t, escapeHTML, randomId, setting } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPre, callPost } from "../core/events.js";
import { getList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor, giveItem, countByName, consumeByName } from "./forge.js";

/* ================= Recetas ================= */

export function newRecipe() {
  return {
    id: randomId(), name: t("Craft.NewName"), img: "icons/svg/sword.svg", description: "",
    ingredients: [], tools: "", check: "", dc: 12, hours: 0, consumeOnFail: false,
    result: null, resultQty: 1, hidden: false, known: []
  };
}

/** Recetas visibles para un actor. */
export function recipesFor(actor) {
  return getList("recipes").filter(r => game.user.isGM || (!r.hidden && (!r.known?.length || r.known.includes(actor?.id))));
}

export function recipeStatus(recipe, actor) {
  const ing = (recipe.ingredients ?? []).map(i => ({ ...i, have: actor ? countByName(actor, i.name) : 0 }));
  const tools = String(recipe.tools ?? "").split(",").map(s => s.trim()).filter(Boolean).map(name => ({ name, have: actor ? countByName(actor, name) > 0 : false }));
  const ready = ing.every(i => i.have >= i.qty) && tools.every(x => x.have);
  return { ingredients: ing, tools, ready };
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
  if (ok || recipe.consumeOnFail) for (const i of recipe.ingredients) await consumeByName(actor, i.name, i.qty);
  if (ok && recipe.result?.data) await giveItem(actor, recipe.result.data, recipe.resultQty || 1);
  if (recipe.hours > 0 && setting("craftAdvancesTime")) await game.time.advance(recipe.hours * 3600);
  await chat(t(ok ? "Craft.Success" : "Craft.Failure", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: `<strong>${escapeHTML(recipe.result?.name ?? recipe.name)}</strong>` }), { actor });
  await logActivity("craft", t(ok ? "Craft.Success" : "Craft.Failure", { actor: escapeHTML(actor.name), item: escapeHTML(recipe.result?.name ?? recipe.name) }));
  callPost("craft", ctx);
  return { ok };
});

export async function clientCraft(recipe, actor) {
  const st = recipeStatus(recipe, actor);
  if (!st.ready) return ui.notifications.warn(t("Errors.MissingIngredients"));
  const r = await adapter().rollCheck(actor, recipe.check, { dc: recipe.dc, flavor: t("Craft.Flavor", { item: recipe.name }), purpose: "craft" });
  if (!r) return null;
  return call("craft", { recipeId: recipe.id, actorUuid: actor.uuid, success: r.success });
}

/* ================= Entre aventuras ================= */

export function newActivity() {
  return {
    id: randomId(), name: t("Downtime.NewName"), img: "icons/svg/sun.svg", description: "", days: 7, check: "", dc: 12,
    successMoney: "", successText: "", failureMoney: "", failureText: "", table: "", enabled: true
  };
}

registerHandler("downtime", async ({ activityId, actorUuid, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const act = getList("downtime").find(a => a.id === activityId && a.enabled);
  if (!act) throw new Error(t("Errors.NotFound"));
  const ok = success !== false;
  const A = adapter();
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
  await chat(html, { actor });
  if (act.table) {
    const table = await fromUuid(act.table);
    if (table) await table.draw();
  }
  await logActivity("downtime", `${escapeHTML(actor.name)}: ${escapeHTML(act.name)} (${t(ok ? "Common.Success" : "Common.Failure")})`);
  callPost("downtime", { activity: act, actor, success: ok, money });
});

export async function clientDowntime(activity, actor) {
  const r = await adapter().rollCheck(actor, activity.check, { dc: activity.dc, flavor: activity.name, purpose: "downtime" });
  if (!r) return null;
  return call("downtime", { activityId: activity.id, actorUuid: actor.uuid, success: r.success });
}

