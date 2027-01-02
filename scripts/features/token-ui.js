/* Interfaz sobre el lienzo y el directorio: HUD de token, marcadores de misión y menús contextuales */
import { MODULE_ID, borrar, t, isForge, promptForm, escapeHTML, setting } from "../core/utils.js";
import { call } from "../core/socket.js";
import { enabled } from "../core/features.js";
import { forgeData, flagPath, convertActor } from "./forge.js";
import { restockShop } from "./shops.js";
import { generateLoot, convertTokenToLoot, distributeContainer } from "./loot.js";
import { markerFor } from "./quests.js";

/* ================= HUD de token ================= */

export function onRenderTokenHUD(hud, html) {
  if (!game.user.isGM || !enabled("tokenUI")) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const col = root?.querySelector(".col.right");
  const token = hud.object;
  const actor = token?.actor;
  if (!col || !actor) return;
  const add = (icon, title, fn, active = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `control-icon af-hud${active ? " active" : ""}`;
    btn.dataset.tooltip = title;
    btn.innerHTML = `<i class="${icon}"></i>`;
    btn.addEventListener("click", async ev => { ev.preventDefault(); ev.stopPropagation(); await fn(); hud.render(); });
    col.append(btn);
  };
  const kind = isForge(actor);
  if (kind) add("fa-solid fa-hammer", "AF.HUD.OpenSheet", () => actor.sheet.render({ force: true }));
  if (kind === "container") {
    const c = forgeData(actor);
    add(c.opened ? "fa-solid fa-box-open" : "fa-solid fa-box", c.opened ? "AF.Container.Close" : "AF.Container.Open",
      () => call(c.opened ? "closeContainer" : "open", { containerUuid: actor.uuid }), c.opened);
    add(c.locked ? "fa-solid fa-lock" : "fa-solid fa-lock-open", "AF.HUD.ToggleLock",
      () => actor.update({ [flagPath("container", "locked")]: !c.locked }), c.locked);
    if (enabled("tables")) add("fa-solid fa-dice", "AF.HUD.FillLoot", () => fillLootDialog(actor));
    if (enabled("loot")) add("fa-solid fa-scale-balanced", "AF.Loot.Distribute", () => distributeContainer(actor));
  } else if (kind === "shop") {
    const s = forgeData(actor);
    add(s.open ? "fa-solid fa-door-open" : "fa-solid fa-door-closed", "AF.HUD.ToggleShop",
      () => actor.update({ [flagPath("shop", "open")]: !s.open }), s.open);
    if (s.restock.table) add("fa-solid fa-boxes-stacked", "AF.Shop.RestockNow", () => restockShop(actor));
  } else if (!actor.hasPlayerOwner && enabled("loot")) {
    add("fa-solid fa-skull", "AF.HUD.ToLoot", () => convertTokenToLoot(token.document));
  }
}

async function fillLootDialog(actor) {
  const tables = game.tables.map(tb => `<option value="${tb.uuid}">${escapeHTML(tb.name)}</option>`).join("");
  if (!tables) return ui.notifications.warn(t("Tables.None"));
  const res = await promptForm(t("HUD.FillLoot"), `
    <div class="form-group"><label>${t("Common.Table")}</label><select name="table">${tables}</select></div>
    <div class="form-group"><label>${t("Common.Draws")}</label><input type="number" name="count" value="3" min="1"></div>
    <div class="form-group"><label>${t("Loot.Budget")}</label><input type="number" name="budget" value="0" min="0"></div>`);
  if (!res) return;
  await generateLoot({ tableUuid: res.table, count: res.count || 1, budget: res.budget || 0, destination: `actor:${actor.id}` });
}

/* ================= Marcadores «!» y «?» ================= */

export function drawMarker(token) {
  if (token.afMarker) { token.afMarker.destroy(); token.afMarker = null; }
  if (!enabled("markers") || !token.actor || token.document.hidden) return;
  const ids = [token.actor.uuid, token.document.actorId ? `Actor.${token.document.actorId}` : null, token.document.uuid].filter(Boolean);
  let mark = null;
  for (const id of ids) { mark = markerFor(id); if (mark) break; }
  if (!mark) return;
  const style = new PIXI.TextStyle({
    fontFamily: "Signika", fontSize: Math.max(28, token.h * 0.45), fontWeight: "bold",
    fill: mark === "!" ? "#f5c242" : "#7ec8ff", stroke: "#111111", strokeThickness: 5
  });
  const text = new PIXI.Text(mark, style);
  text.anchor.set(0.5, 1);
  text.position.set(token.w / 2, -2);
  token.addChild(text);
  token.afMarker = text;
}

export function refreshMarkers() {
  if (!canvas?.ready) return;
  for (const tk of canvas.tokens.placeables) drawMarker(tk);
}

/* ================= Menú contextual del directorio de actores ================= */

function actorFromLi(li) {
  const el = li instanceof HTMLElement ? li : li?.[0];
  const id = el?.dataset?.entryId ?? el?.dataset?.documentId;
  return game.actors.get(id);
}

export function actorContextOptions(app, options) {
  if (!game.user.isGM) return;
  const add = (name, icon, condition, callback) => options.push({
    label: name, icon: `<i class="${icon}"></i>`, visible: condition, onClick: (_ev, li) => callback(li),
    name, condition, callback // v13:
  });
  const notForge = li => !isForge(actorFromLi(li));
  if (enabled("shops")) add("AF.Context.ToShop", "fa-solid fa-store", notForge, li => convertActor(actorFromLi(li), "shop"));
  if (enabled("containers")) add("AF.Context.ToContainer", "fa-solid fa-box", notForge, li => convertActor(actorFromLi(li), "container"));
  if (enabled("board")) add("AF.Context.ToBoard", "fa-solid fa-thumbtack", notForge, li => convertActor(actorFromLi(li), "board"));
  add("AF.Context.Duplicate", "fa-solid fa-copy", li => !!isForge(actorFromLi(li)), async li => {
    const a = actorFromLi(li);
    await a.clone({ name: `${a.name} (${t("Common.Copy")})` }, { save: true });
  });
  add("AF.Context.Restore", "fa-solid fa-rotate-left", li => !!isForge(actorFromLi(li)) && setting("actorMode") !== "module", li => {
    const a = actorFromLi(li);
    return a.update({ ...borrar(`flags.${MODULE_ID}`, "kind"), "flags.core.sheetClass": "" });
  });
}

