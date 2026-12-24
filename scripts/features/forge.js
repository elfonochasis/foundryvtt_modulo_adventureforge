/* Tiendas, contenedores y tablones: datos comunes, creación de actores y economía */
import {
  MODULE_ID, t, setting, round2, isForge, actorTypes, resolveActor, randomId, deepClone, getProp, hasProp,
  hourOfDay, worldTime, secondsPerDay
} from "../core/utils.js";
import { registerBroadcast, broadcast } from "../core/socket.js";
import { enabled, opt } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { ShopModel, ContainerModel, BoardModel, cleanWith } from "../models/models.js";
import { getList } from "../core/store.js";

export const SHEET_ID = `${MODULE_ID}.ForgeActorSheet`;
const MODELS = { shop: ShopModel, container: ContainerModel, board: BoardModel };

/* ---------------- Datos ---------------- */

export function forgeData(actor) {
  const kind = isForge(actor);
  if (!kind || !MODELS[kind]) return null;
  return cleanWith(MODELS[kind], actor.getFlag(MODULE_ID, kind));
}

export function defaultData(kind, overrides = {}) {
  return cleanWith(MODELS[kind], overrides);
}

export function forgeActors(kind) {
  return game.actors.filter(a => isForge(a) === kind);
}

export const flagPath = (kind, key) => `flags.${MODULE_ID}.${kind}.${key}`;

/* ---------------- Objetos: entregar y retirar ---------------- */

export function cleanItemData(item) {
  const data = item.toObject ? item.toObject() : deepClone(item);
  delete data._id;
  delete data.folder;
  delete data.sort;
  delete data.ownership;
  delete data._stats;
  return data;
}

export function makeEntry(item, { price, qty, kind = "item" } = {}) {
  const data = item?.documentName ? cleanItemData(item) : deepClone(item ?? {});
  const A = adapter();
  return {
    id: randomId(),
    uuid: item?.uuid ?? null,
    kind,
    name: data.name ?? "",
    img: data.img ?? "icons/svg/item-bag.svg",
    type: data.type ?? "",
    price: price ?? A.getPrice(data),
    qty: qty ?? 1,
    hidden: false,
    data: kind === "item" ? data : null,
    rarity: "",
    orderDays: 0,
    description: kind === "item" ? A.description(data) : ""
  };
}

export function mergeEntry(entries, entry) {
  const existing = entries.find(e => e.kind === entry.kind && e.name === entry.name && e.type === entry.type);
  if (existing) {
    if (existing.qty >= 0 && entry.qty >= 0) existing.qty += entry.qty;
    else existing.qty = -1;
    return existing;
  }
  entries.push(entry);
  return entry;
}

/** Entrega un objeto a un actor, sumando cantidad si ya lo tiene. */
export async function giveItem(actor, itemData, qty = 1) {
  qty = Math.max(1, Math.floor(qty) || 1);
  const data = deepClone(itemData);
  delete data._id;
  // Perecederos: la carne, el pescado, las plantas y las comidas caducan (opción «professions.spoilage»)
  const f = data.flags?.["adventure-forge"];
  if (f && !f.spoilsAt && !f.rotten && (f.meal || ["meat", "fish", "plant", "essence"].includes(f.tag))) {
    try { const { spoilFlags } = await import("./timeflow.js"); Object.assign(f, spoilFlags(f.tag, { meal: !!f.meal })); } catch { /* sin caducidad */ }
  }
  const qp = adapter().quantityPath(data);
  if (qp && hasProp(data, qp)) {
    const existing = actor.items.find(i => i.name === data.name && i.type === data.type && hasProp(i, qp));
    if (existing) return existing.update({ [qp]: (Number(getProp(existing, qp)) || 0) + qty });
    foundry.utils.setProperty(data, qp, qty);
    return actor.createEmbeddedDocuments("Item", [data]);
  }
  const copies = Array.from({ length: Math.min(qty, 50) }, () => deepClone(data));
  return actor.createEmbeddedDocuments("Item", copies);
}

/** Retira una cantidad de un objeto embebido. */
export async function takeItem(item, qty = 1) {
  const A = adapter();
  const qp = A.quantityPath(item);
  const current = A.getQuantity(item);
  if (qp && qty < current) return item.update({ [qp]: current - qty });
  if (!qp && qty > 1) {
    const same = item.parent.items.filter(i => i.name === item.name && i.type === item.type).slice(0, qty).map(i => i.id);
    return item.parent.deleteEmbeddedDocuments("Item", same);
  }
  return item.delete();
}

/**
 * ¿El objeto sirve para el nombre pedido? Un nombre que empieza por «@» pide una categoría de material
 * («@metal», «@madera»…): vale cualquier objeto marcado con esa categoría al recolectarlo, despiezarlo o fabricarlo.
 */
export const itemTag = i => String(i?.flags?.[MODULE_ID]?.tag ?? i?.getFlag?.(MODULE_ID, "tag") ?? "").toLowerCase();
export function matchesName(i, name) {
  const n = String(name ?? "").trim().toLowerCase();
  if (n.startsWith("@")) return enabled("crafting") && opt("crafting.categories") && itemTag(i) === tagKey(n.slice(1));
  return i.name.trim().toLowerCase() === n;
}
/** Acepta la clave («metal») o su nombre traducido («Metal»). */
export function tagKey(label) {
  const l = String(label).trim().toLowerCase();
  for (const k of ["metal", "wood", "stone", "leather", "bone", "fabric", "plant", "meat", "fish", "gem", "essence"]) {
    if (k === l || String(game.i18n?.localize?.(`AF.Tag.${k}`) ?? "").toLowerCase() === l) return k;
  }
  return l;
}

/** Cantidad total de objetos con ese nombre (o de esa categoría, con «@») que tiene un actor. */
export function countByName(actor, name) {
  const A = adapter();
  return actor.items.filter(i => matchesName(i, name)).reduce((s, i) => s + A.getQuantity(i), 0);
}

/** Retira N unidades de objetos con ese nombre (de varios montones si hace falta). */
export async function consumeByName(actor, name, qty) {
  let left = qty;
  for (const item of actor.items.filter(i => matchesName(i, name))) {
    if (left <= 0) break;
    const have = adapter().getQuantity(item);
    const use = Math.min(have, left);
    await takeItem(item, use);
    left -= use;
  }
  return left <= 0;
}

/* ---------------- Creación de actores ---------------- */

async function getFolder() {
  const existing = game.folders.find(f => f.type === "Actor" && f.getFlag(MODULE_ID, "root"));
  if (existing) return existing;
  return Folder.implementation.create({ name: "Adventure Forge", type: "Actor", color: "#6b3f1d", flags: { [MODULE_ID]: { root: true } } });
}

export function resolveActorType() {
  if (setting("actorMode") === "module") return `${MODULE_ID}.forge`;
  const types = actorTypes();
  const wanted = setting("actorType");
  if (wanted && types.includes(wanted)) return wanted;
  for (const pref of ["loot", "npc", "pnj", "character"]) if (types.includes(pref)) return pref;
  return types[0] ?? "base";
}

const DEFAULT_IMG = { shop: "modules/adventure-forge/assets/icons/presets/tavern.svg", container: "modules/adventure-forge/assets/icons/presets/chest.svg", board: "modules/adventure-forge/assets/icons/presets/board.svg" };

export async function createForgeActor(kind, { name, img, data = {}, ownership } = {}) {
  const folder = await getFolder();
  img ??= DEFAULT_IMG[kind];
  name ??= t(`${kind === "shop" ? "Shop" : kind === "board" ? "Board" : "Container"}.NewName`);
  const level = CONST.DOCUMENT_OWNERSHIP_LEVELS;
  return Actor.implementation.create({
    name,
    type: resolveActorType(),
    img,
    folder: folder.id,
    ownership: ownership ?? { default: data.stash ? level.OWNER : level.LIMITED },
    prototypeToken: {
      name,
      actorLink: true,
      texture: { src: img },
      disposition: CONST.TOKEN_DISPOSITIONS.NEUTRAL,
      displayName: CONST.TOKEN_DISPLAY_MODES.HOVER,
      lockRotation: true
    },
    flags: {
      core: { sheetClass: SHEET_ID },
      [MODULE_ID]: { kind, [kind]: defaultData(kind, data) }
    }
  });
}

/** Convierte un actor existente en tienda/contenedor/tablón (conserva su imagen). */
export async function convertActor(actor, kind) {
  return actor.update({
    [`flags.${MODULE_ID}.kind`]: kind,
    [`flags.${MODULE_ID}.${kind}`]: defaultData(kind, {}),
    "flags.core.sheetClass": SHEET_ID
  });
}

export async function placeToken(actor, { x, y, scene, hidden = false } = {}) {
  scene ??= canvas?.scene;
  if (!scene) { ui.notifications.warn(t("Errors.NoScene")); return null; }
  if (x === undefined) { x = canvas.stage.pivot.x; y = canvas.stage.pivot.y; }
  const td = await actor.getTokenDocument({ x, y, hidden });
  const gs = canvas.grid.size;
  let pos = { x: x - (td.width * gs) / 2, y: y - (td.height * gs) / 2 };
  try { pos = canvas.grid.getSnappedPoint(pos, { mode: CONST.GRID_SNAPPING_MODES.TOP_LEFT_CORNER }); } catch { /* sin cuadrícula */ }
  td.updateSource(pos);
  const [token] = await scene.createEmbeddedDocuments("Token", [td.toObject()]);
  return token;
}

export function showToPlayers(actor) {
  broadcast("openSheet", { uuid: actor.uuid });
  ui.notifications.info(t("Notify.Shown", { name: actor.name }));
}

registerBroadcast("openSheet", async ({ uuid }) => {
  const actor = await fromUuid(uuid);
  if (actor?.testUserPermission(game.user, "LIMITED")) actor.sheet.render({ force: true });
});

export async function setContainerImage(actor, open) {
  const c = forgeData(actor);
  const img = open ? c.imgOpen : c.imgClosed;
  if (!img) return;
  await actor.update({ "prototypeToken.texture.src": img });
  for (const scene of game.scenes) {
    const ids = scene.tokens.filter(tk => tk.actorId === actor.id).map(tk => ({ _id: tk.id, "texture.src": img }));
    if (ids.length) await scene.updateEmbeddedDocuments("Token", ids);
  }
}

export async function deleteForgeTokens(actor) {
  for (const scene of game.scenes) {
    const ids = scene.tokens.filter(tk => tk.actorId === actor.id).map(tk => tk.id);
    if (ids.length) await scene.deleteEmbeddedDocuments("Token", ids);
  }
}

/* ---------------- Validaciones ---------------- */

export async function getForge(uuid, kind) {
  const actor = await resolveActor(uuid);
  if (isForge(actor) !== kind) throw new Error(t("Errors.NotFound"));
  return actor;
}

export async function getOwnedActor(uuid, user) {
  const actor = await resolveActor(uuid);
  if (!actor) throw new Error(t("Errors.NoActor"));
  if (!actor.testUserPermission(user, "OWNER")) throw new Error(t("Errors.NotOwner"));
  return actor;
}

export async function getOwnedItem(uuid, user) {
  const item = await fromUuid(uuid);
  if (!item?.parent) throw new Error(t("Errors.NotFound"));
  if (!item.parent.testUserPermission(user, "OWNER")) throw new Error(t("Errors.NotOwner"));
  return item;
}

export function inRange(actor, target) {
  const max = Number(setting("interactionDistance")) || 0;
  if (!max || game.user.isGM || !canvas?.ready || !actor || !target) return true;
  const tt = target.getActiveTokens(true)[0];
  const at = actor.getActiveTokens(true)[0];
  if (!tt || !at) return true;
  try { return canvas.grid.measurePath([at.center, tt.center]).distance <= max + 0.01; }
  catch { return true; }
}

/* ---------------- Economía ---------------- */

export function haggleMod(shop, actor) {
  return Number(shop?.haggle?.results?.[actor?.id]?.mod) || 0;
}

export function isShopOpen(shop) {
  if (!shop.open) return false;
  if (!shop.hours?.enabled) return true;
  const h = hourOfDay();
  const { open, close } = shop.hours;
  return open <= close ? h >= open && h < close : h >= open || h < close;
}

/** Rango de reputación del actor con la facción de la tienda (o null). */
export function factionTierKey(shop, actor) {
  if (!enabled("factions") || !shop.faction || !actor) return null;
  const f = getList("factions").find(x => x.id === shop.faction);
  if (!f) return null;
  const rep = Number(f.rep?.[actor.id]) || 0;
  return rep >= 60 ? "allied" : rep >= 20 ? "friendly" : rep > -20 ? "neutral" : rep > -60 ? "unfriendly" : "hostile";
}

export function refusesService(shop, actor) {
  return factionTierKey(shop, actor) === "hostile" && shop.factionMods?.hostileRefuse;
}

export function activeEvents() {
  return enabled("economy") ? getList("economyEvents").filter(e => e.active) : [];
}

function eventMatches(ev, entry, shop) {
  const list = s => String(s ?? "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  const types = list(ev.itemTypes), tags = list(ev.shopTags), shopTags = list(shop.tags);
  if (types.length && !types.includes(String(entry.type).toLowerCase())) return false;
  if (ev.nameContains && !entry.name.toLowerCase().includes(ev.nameContains.toLowerCase())) return false;
  if (tags.length && !tags.some(x => shopTags.includes(x))) return false;
  return true;
}

/**
 * Precio final de una entrada para un actor, con todos los modificadores.
 * Otros módulos pueden añadir multiplicadores con el hook «adventure-forge.calculatePrice».
 */
export function priceFor(shopActor, shop, entry, actor, { selling = false, base = null } = {}) {
  const ctx = { shop: shopActor, shopData: shop, entry, actor, selling, base: base ?? entry.price, multipliers: [] };
  if (selling) ctx.multipliers.push({ id: "sellRatio", value: shop.sellRatio });
  else ctx.multipliers.push({ id: "shop", value: shop.priceMultiplier });
  const hm = haggleMod(shop, actor);
  if (hm) ctx.multipliers.push({ id: "haggle", value: selling ? 1 - hm : 1 + hm });
  const tier = factionTierKey(shop, actor);
  const pct = tier && tier !== "hostile" ? Number(shop.factionMods?.[tier]) || 0 : 0;
  if (pct) ctx.multipliers.push({ id: "faction", value: selling ? 1 - pct / 100 : 1 + pct / 100 });
  for (const ev of activeEvents()) if (eventMatches(ev, entry, shop)) ctx.multipliers.push({ id: ev.name, value: Number(ev.multiplier) || 1 });
  Hooks.callAll(`${MODULE_ID}.calculatePrice`, ctx);
  return round2(ctx.multipliers.reduce((p, m) => p * m.value, Number(ctx.base) || 0));
}

/** Modificadores visibles (para la barra de la tienda). */
export function priceBadges(shop, actor) {
  const out = [];
  const hm = haggleMod(shop, actor);
  if (hm) out.push({ label: t("Shop.Haggle"), pct: Math.round(hm * 100) });
  const tier = factionTierKey(shop, actor);
  const pct = tier && tier !== "hostile" ? Number(shop.factionMods?.[tier]) || 0 : 0;
  if (pct) out.push({ label: t(`Faction.Tier.${tier}`), pct });
  for (const ev of activeEvents()) {
    const m = Number(ev.multiplier) || 1;
    if (m !== 1 && (!ev.shopTags || eventMatches({ ...ev, itemTypes: "", nameContains: "" }, { type: "", name: "" }, shop))) {
      out.push({ label: ev.name, pct: Math.round((m - 1) * 100), partial: !!(ev.itemTypes || ev.nameContains) });
    }
  }
  return out;
}

/* ---------------- Reabastecimiento y encargos (tiempo de juego) ---------------- */

export function restockDue(shop) {
  const every = Number(shop.restock?.everyDays) || 0;
  return every > 0 && shop.restock.table && worldTime() - (shop.restock.last || 0) >= every * secondsPerDay();
}

export function addLog(shop, entry) {
  shop.log ??= [];
  shop.log.unshift({ id: randomId(), t: Date.now(), wt: worldTime(), undone: false, ...entry });
  shop.log = shop.log.slice(0, 100);
}
