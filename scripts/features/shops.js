/* Tiendas: compra (con carrito, trueque, servicios y encargos), venta, regateo, historial y deshacer */
import { t, round2, escapeHTML, worldTime, secondsPerDay, randomId, promptQty, resolveActor } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { callPre, callPost, logChat, chat, logActivity, notify } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import {
  forgeData, flagPath, getForge, getOwnedActor, getOwnedItem, giveItem, takeItem, cleanItemData, makeEntry, mergeEntry,
  priceFor, isShopOpen, refusesService, addLog, haggleMod
} from "./forge.js";
import { drawLoot } from "./loot.js";
import { enabled } from "../core/features.js";
import { defById, getValue, resolveOwner, applyChanges, formatValue } from "./resources.js";

/**
 * Cartera de una tienda: dinero del sistema o un recurso personalizado (p. ej. «Puntos de gremio»).
 * Los precios del sistema se convierten con currencyRate (unidades del recurso por cada unidad de dinero).
 */
export function shopWallet(shop, currency = shop?.currency) {
  const A = adapter();
  const def = currency && enabled("resources") ? defById(currency) : null;
  if (!def) {
    return { def: null, none: A.moneyMode === "none", price: v => v, get: a => A.getFunds(a), adjust: (a, v) => A.adjustFunds(a, v), format: v => A.formatMoney(v) };
  }
  const rate = Number(shop?.currencyRate) || 1;
  const dec = Math.max(0, Number(def.decimals) || 0);
  const owner = a => resolveOwner(def, { actor: a, factionId: shop?.faction });
  return {
    def, none: false,
    price: v => Math.round(v * rate * 10 ** dec) / 10 ** dec,
    get: a => (owner(a) ? getValue(def, owner(a)) : 0),
    adjust: (a, v, reason = "") => (owner(a) ? applyChanges([{ def, owner: owner(a), delta: v, reason }]) : null),
    format: v => formatValue(def, v)
  };
}

const nm = s => `<strong>${escapeHTML(s)}</strong>`;

/* ================= GM: compra ================= */

registerHandler("checkout", async ({ shopUuid, actorUuid, items = [], barter = [] }, user) => {
  const A = adapter();
  const shopActor = await getForge(shopUuid, "shop");
  const actor = await getOwnedActor(actorUuid, user);
  const shop = forgeData(shopActor);
  const W = shopWallet(shop);
  if (!isShopOpen(shop) && !user.isGM) throw new Error(t("Errors.ShopClosed"));
  if (refusesService(shop, actor) && !user.isGM) throw new Error(t("Errors.Refused"));

  // Validar artículos y calcular precios
  // Agrupar por artículo: la misma línea repetida no puede saltarse el control de existencias
  const grouped = new Map();
  for (const { entryId, qty } of items) grouped.set(entryId, (grouped.get(entryId) ?? 0) + Math.max(1, Math.floor(qty) || 1));
  const lines = [];
  for (const [entryId, qty] of grouped) {
    const entry = shop.entries.find(e => e.id === entryId);
    if (!entry || (entry.hidden && !user.isGM)) throw new Error(t("Errors.NotFound"));
    const n = Math.max(1, Math.floor(qty) || 1);
    if (entry.qty >= 0 && n > entry.qty) throw new Error(t("Errors.NoStock"));
    const unit = W.price(priceFor(shopActor, shop, entry, actor));
    lines.push({ entry, qty: n, unit, total: round2(unit * n) });
  }
  if (!lines.length) return null;

  // Trueque: objetos del personaje que se entregan como parte del pago
  const offered = [];
  if (barter.length) {
    if (!shop.barter) throw new Error(t("Errors.NoBarter"));
    const byItem = new Map();
    for (const b of barter) byItem.set(b.itemUuid, (byItem.get(b.itemUuid) ?? 0) + Math.max(1, Math.floor(b.qty) || 1));
    for (const [itemUuid, qty] of byItem) {
      const item = await getOwnedItem(itemUuid, user);
      if (item.parent.id !== actor.id) throw new Error(t("Errors.NotOwner"));
      const n = Math.min(qty, A.getQuantity(item));
      const value = round2(W.price(priceFor(shopActor, shop, { name: item.name, type: item.type, price: A.getPrice(item) }, actor, { selling: true })) * n);
      offered.push({ item, qty: n, value });
    }
  }
  const gross = round2(lines.reduce((s, l) => s + l.total, 0));
  const credit = round2(offered.reduce((s, o) => s + o.value, 0));
  const total = round2(Math.max(0, gross - credit));

  const ctx = { shop: shopActor, actor, user, lines, offered, gross, credit, total };
  if (!callPre("buy", ctx)) throw new Error(t("Errors.Cancelled"));
  if (W.get(actor) + 0.001 < ctx.total) throw new Error(W.def ? t("Resource.NotEnough", { name: W.def.name, owner: actor.name, have: W.format(W.get(actor)), need: W.format(ctx.total) }) : t("Errors.NotEnoughFunds"));

  if (ctx.total) await W.adjust(actor, -ctx.total, shopActor.name);

  // Entregar trueque
  const barterLog = [];
  for (const o of offered) {
    const data = cleanItemData(o.item);
    barterLog.push({ name: o.item.name, qty: o.qty, data, value: o.value });
    await takeItem(o.item, o.qty);
    if (shop.resell) mergeEntry(shop.entries, makeEntry(data, { qty: o.qty }));
  }

  // Entregar compra (objetos, servicios o encargos)
  const orders = [];
  const bought = [];
  for (const l of lines) {
    const e = l.entry;
    if (e.kind === "service") {
      await chat(t("Chat.Service", { actor: nm(actor.name), service: nm(e.name), shop: nm(shopActor.name) }) + (e.description ? `<p>${e.description}</p>` : ""), { actor });
    } else if (e.orderDays > 0) {
      orders.push({
        id: randomId(), shopUuid, shopName: shopActor.name, actorUuid: actor.uuid, actorName: actor.name,
        name: e.name, img: e.img, qty: l.qty, data: e.data, due: worldTime() + e.orderDays * secondsPerDay()
      });
    } else {
      await giveItem(actor, e.data, l.qty);
    }
    if (e.qty >= 0) e.qty -= l.qty;
    bought.push({ entryId: e.id, name: e.name, qty: l.qty, price: l.total, data: e.data, kind: e.kind, order: e.orderDays > 0 });
  }
  if (orders.length) await saveList("orders", [...getList("orders"), ...orders]);

  if (shop.funds !== null && shop.funds !== undefined) shop.funds = round2(Number(shop.funds) + ctx.total);
  addLog(shop, { type: "buy", actorUuid: actor.uuid, actorName: actor.name, userId: user.id, items: bought, barter: barterLog, total: ctx.total, currency: shop.currency || "" });
  await shopActor.update({
    [flagPath("shop", "entries")]: shop.entries,
    [flagPath("shop", "funds")]: shop.funds,
    [flagPath("shop", "log")]: shop.log
  });

  const list = bought.map(b => `${b.qty}× ${escapeHTML(b.name)}${b.order ? ` (${t("Shop.Ordered")})` : ""}`).join(", ");
  const barterTxt = barterLog.length ? ` + ${barterLog.map(b => `${b.qty}× ${escapeHTML(b.name)}`).join(", ")}` : "";
  await logChat(t("Chat.Bought", { actor: nm(actor.name), item: list, price: `${W.format(ctx.total)}${barterTxt}`, shop: nm(shopActor.name) }), { actor });
  await logActivity("shop", t("Chat.Bought", { actor: escapeHTML(actor.name), item: list, price: W.format(ctx.total), shop: escapeHTML(shopActor.name) }));
  callPost("buy", ctx);
  return { total: ctx.total, orders: orders.length };
});

/* ================= GM: venta ================= */

registerHandler("sell", async ({ shopUuid, itemUuid, qty }, user) => {
  const A = adapter();
  const shopActor = await getForge(shopUuid, "shop");
  const item = await getOwnedItem(itemUuid, user);
  const actor = item.parent;
  const shop = forgeData(shopActor);
  if (!shop.acceptsSales || (!isShopOpen(shop) && !user.isGM)) throw new Error(t("Errors.NoSales"));
  if (refusesService(shop, actor) && !user.isGM) throw new Error(t("Errors.Refused"));
  qty = Math.min(Math.max(1, Math.floor(qty) || 1), A.getQuantity(item));
  const base = A.getPrice(item);
  const W = shopWallet(shop);
  const unit = W.price(priceFor(shopActor, shop, { name: item.name, type: item.type, price: base }, actor, { selling: true }));
  const ctx = { shop: shopActor, actor, user, item, qty, unit, total: round2(unit * qty) };
  if (!callPre("sell", ctx)) throw new Error(t("Errors.Cancelled"));
  if (shop.funds !== null && shop.funds !== undefined && Number(shop.funds) < ctx.total) throw new Error(t("Errors.ShopNoFunds"));
  const data = cleanItemData(item);
  const name = item.name;
  await takeItem(item, qty);
  if (ctx.total) await W.adjust(actor, ctx.total, shopActor.name);
  let entryId = null;
  if (shop.resell) entryId = mergeEntry(shop.entries, makeEntry(data, { price: base, qty })).id;
  if (shop.funds !== null && shop.funds !== undefined) shop.funds = round2(Number(shop.funds) - ctx.total);
  addLog(shop, { type: "sell", actorUuid: actor.uuid, actorName: actor.name, userId: user.id, items: [{ entryId, name, qty, price: ctx.total, data }], total: ctx.total, currency: shop.currency || "" });
  await shopActor.update({ [flagPath("shop", "entries")]: shop.entries, [flagPath("shop", "funds")]: shop.funds, [flagPath("shop", "log")]: shop.log });
  await logChat(t("Chat.Sold", { actor: nm(actor.name), qty, item: nm(name), price: W.format(ctx.total), shop: nm(shopActor.name) }), { actor });
  callPost("sell", ctx);
  return { total: ctx.total };
});

/* ================= GM: regateo (la tirada se hace en el cliente del jugador) ================= */

registerHandler("haggleResult", async ({ shopUuid, actorUuid, success, total }, user) => {
  const shopActor = await getForge(shopUuid, "shop");
  const actor = await getOwnedActor(actorUuid, user);
  const shop = forgeData(shopActor);
  if (!shop.haggle.enabled) throw new Error(t("Errors.NoHaggle"));
  if (shop.haggle.once && shop.haggle.results?.[actor.id]) throw new Error(t("Errors.AlreadyHaggled"));
  const win = success !== false;
  const mod = win ? -Math.abs(shop.haggle.discount) / 100 : Math.abs(shop.haggle.penalty) / 100;
  await shopActor.update({ [flagPath("shop", `haggle.results.${actor.id}`)]: { mod, total } });
  await chat(t(win ? "Chat.HaggleWin" : "Chat.HaggleLose", { actor: nm(actor.name), pct: Math.round(Math.abs(mod) * 100), shop: nm(shopActor.name) }), { actor });
  callPost("haggle", { shop: shopActor, actor, success: win, mod });
  return { mod };
});

/* ================= GM: deshacer una transacción ================= */

registerHandler("undoShop", async ({ shopUuid, logId }, user) => {
  if (!user.isGM) throw new Error(t("Errors.GMOnly"));
  const A = adapter();
  const shopActor = await getForge(shopUuid, "shop");
  const shop = forgeData(shopActor);
  const log = shop.log.find(l => l.id === logId);
  if (!log || log.undone) throw new Error(t("Errors.NotFound"));
  const actor = await resolveActor(log.actorUuid);
  if (!actor) throw new Error(t("Errors.NoActor"));
  const W = shopWallet(shop, log.currency ?? "");
  const removeFromActor = async (name, qty) => {
    let left = qty;
    for (const it of actor.items.filter(i => i.name === name)) {
      if (left <= 0) break;
      const have = A.getQuantity(it);
      const use = Math.min(have, left);
      await takeItem(it, use);
      left -= use;
    }
  };
  if (log.type === "buy") {
    if (log.total) await W.adjust(actor, log.total, t("Shop.Undo"));
    for (const b of log.items) {
      if (!b.order && b.kind !== "service" && b.data) await removeFromActor(b.name, b.qty);
      const entry = shop.entries.find(e => e.id === b.entryId);
      if (entry && entry.qty >= 0) entry.qty += b.qty;
      else if (!entry && b.data) shop.entries.push(makeEntry(b.data, { price: b.price / b.qty, qty: b.qty }));
    }
    for (const b of log.barter ?? []) {
      await giveItem(actor, b.data, b.qty);
      const e = shop.entries.find(x => x.name === b.name && x.kind === "item");
      if (e && e.qty >= 0) e.qty = Math.max(0, e.qty - b.qty);
    }
    if (shop.funds !== null && shop.funds !== undefined) shop.funds = round2(Number(shop.funds) - log.total);
  } else if (log.type === "sell") {
    if (W.get(actor) + 0.001 < log.total) throw new Error(t("Errors.NotEnoughFunds"));
    if (log.total) await W.adjust(actor, -log.total, t("Shop.Undo"));
    for (const s of log.items) {
      await giveItem(actor, s.data, s.qty);
      const e = shop.entries.find(x => x.id === s.entryId);
      if (e && e.qty >= 0) e.qty = Math.max(0, e.qty - s.qty);
    }
    if (shop.funds !== null && shop.funds !== undefined) shop.funds = round2(Number(shop.funds) + log.total);
  }
  log.undone = true;
  await shopActor.update({ [flagPath("shop", "entries")]: shop.entries, [flagPath("shop", "funds")]: shop.funds, [flagPath("shop", "log")]: shop.log });
  await chat(t("Chat.Undone", { actor: nm(actor.name), shop: nm(shopActor.name) }), { whisperGM: true });
});

/* ================= GM: reabastecer desde tabla ================= */

export async function restockShop(shopActor, { silent = false } = {}) {
  const shop = forgeData(shopActor);
  if (!shop.restock.table) throw new Error(t("Errors.NoTable"));
  const { items } = await drawLoot(shop.restock.table, shop.restock.count || 1);
  const entries = shop.restock.clear ? shop.entries.filter(e => e.kind === "service") : shop.entries;
  for (const { item, qty } of items) mergeEntry(entries, makeEntry(item, { qty }));
  await shopActor.update({ [flagPath("shop", "entries")]: entries, [flagPath("shop", "restock.last")]: worldTime() });
  if (!silent) ui.notifications.info(t("Notify.ItemsAdded", { n: items.length }));
  return items.length;
}

/** Entrega los encargos vencidos (lo llama el GM al avanzar el tiempo). */
export async function deliverOrders() {
  const now = worldTime();
  const orders = getList("orders");
  const due = orders.filter(o => o.due <= now);
  if (!due.length) return;
  const failed = new Set();
  for (const o of due) {
    const actor = await resolveActor(o.actorUuid);
    if (!o.data) continue;
    if (!actor) { failed.add(o.id); continue; }
    await giveItem(actor, o.data, o.qty);
    await chat(t("Chat.OrderDelivered", { actor: nm(actor.name), qty: o.qty, item: nm(o.name), shop: nm(o.shopName) }), { actor });
    const users = game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER")).map(u => u.id);
    notify(t("Notify.OrderReady", { item: o.name }), { userIds: users, sound: "sounds/notify.wav" });
  }
  if (failed.size) await chat(t("Shop.OrderUndeliverable", { n: failed.size }), { whisperGM: true });
  await saveList("orders", orders.filter(o => o.due > now || failed.has(o.id)));
}

/* ================= Cliente ================= */

export async function clientCheckout(shopActor, actor, cart, barter = []) {
  { const { guard } = await import("./phases.js"); if (!guard("shops")) return null; }
  const items = [...cart.entries()].map(([entryId, qty]) => ({ entryId, qty }));
  if (!items.length) return null;
  return call("checkout", { shopUuid: shopActor.uuid, actorUuid: actor.uuid, items, barter });
}

export async function clientHaggle(shopActor, actor) {
  { const { guard } = await import("./phases.js"); if (!guard("shops")) return null; }
  const shop = forgeData(shopActor);
  const r = await adapter().rollCheck(actor, shop.haggle.check, { dc: shop.haggle.dc, flavor: t("Shop.HaggleFlavor", { shop: shopActor.name }), purpose: "haggle" });
  if (!r) return null;
  return call("haggleResult", { shopUuid: shopActor.uuid, actorUuid: actor.uuid, success: r.success, total: r.total });
}

export async function clientSell(shopActor, item) {
  { const { guard } = await import("./phases.js"); if (!guard("shops")) return null; }
  const A = adapter();
  const shop = forgeData(shopActor);
  if (!shop.acceptsSales) return ui.notifications.warn(t("Errors.NoSales"));
  const W = shopWallet(shop);
  const unit = W.price(priceFor(shopActor, shop, { name: item.name, type: item.type, price: A.getPrice(item) }, item.parent, { selling: true }));
  const qty = await promptQty({ title: t("Shop.SellTitle", { item: item.name }), max: A.getQuantity(item), extra: `<p>${t("Shop.SellOffer", { price: W.format(unit) })}</p>` });
  if (!qty) return null;
  return call("sell", { shopUuid: shopActor.uuid, itemUuid: item.uuid, qty });
}

export { haggleMod };
