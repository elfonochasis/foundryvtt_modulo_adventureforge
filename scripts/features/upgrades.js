/**
 * Mejoras de equipo: un maestro artesano mejora un arma, armadura o escudo (también mágicos) por rangos.
 *  - Cada mejora tiene categoría (física, elemental, utilidad), tipo de objeto y rango máximo.
 *  - Coste exponencial: el primer rango cuesta la base y cada rango comprado después cuesta el doble que el anterior,
 *    sea de la misma mejora o de otra. Así el oro sobrante tiene un destino y nadie lo compra todo.
 *  - El objeto lleva «+N» en el nombre y la lista de mejoras en la descripción.
 * Idea de los sistemas de mejora de equipo; valores y textos propios.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor } from "./forge.js";
import { ICON } from "./professions.js";
import { upgradesPack } from "../data/crafts.js";

const n0 = v => Number(v) || 0;
const lang = () => ((game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en");
const typeList = key => String(setting(key) ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

export const getUpgrades = () => getList("upgrades");
export function newUpgrade(data = {}) {
  return { id: randomId(), key: "", name: t("Upgrade.NewName"), img: ICON("war/upgrade"), category: "physical", appliesTo: "weapon", maxRank: 3, effect: "", ...data };
}

/** Clase de objeto para las mejoras: weapon, armor, shield o null. */
export function upgradeKind(item) {
  if (!item) return null;
  const type = String(item.type ?? "").toLowerCase();
  const shieldish = /shield|escudo/i.test(`${item.name} ${item.system?.type?.value ?? ""} ${item.system?.armor?.type ?? ""} ${item.system?.category ?? ""}`);
  if (typeList("upgradeWeaponTypes").includes(type)) return "weapon";
  if (typeList("upgradeArmorTypes").includes(type)) return shieldish ? "shield" : "armor";
  return null;
}

export const upgradesOf = item => item?.getFlag?.(MODULE_ID, "upgrades") ?? [];
export const totalRanks = item => upgradesOf(item).reduce((a, u) => a + n0(u.rank), 0);
/** Coste del próximo rango. */
export const nextUpgradeCost = item => Math.round(Math.max(0, n0(setting("upgradeBaseCost"))) * 2 ** totalRanks(item));

/** Mejoras disponibles para un objeto, con su rango actual. */
export function upgradeOptions(item) {
  const kind = upgradeKind(item);
  if (!kind) return [];
  const have = upgradesOf(item);
  return getUpgrades().filter(u => u.appliesTo === "any" || u.appliesTo === kind).map(u => {
    const rank = have.find(h => h.id === u.id)?.rank ?? 0;
    return { id: u.id, name: u.name, category: u.category, effect: u.effect, rank, maxRank: n0(u.maxRank) || 1, maxed: rank >= (n0(u.maxRank) || 1) };
  });
}

const stripSuffix = name => String(name).replace(/\s\+\d+$/, "");
const SECTION = /<section data-af-upgrades>[\s\S]*?<\/section>/;

registerHandler("upgrade", async ({ actorUuid, itemUuid, upgradeId, free = false }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const item = await fromUuid(itemUuid);
  if (!item || item.parent?.id !== actor.id) throw new Error(t("Errors.NotFound"));
  const opt = upgradeOptions(item).find(o => o.id === upgradeId);
  if (!opt) throw new Error(t("Upgrade.NotApplicable"));
  if (opt.maxed) throw new Error(t("Upgrade.Maxed"));
  if (!setting("upgradesPlayers") && !user.isGM) throw new Error(t("Errors.GMOnly"));
  const cost = free && user.isGM ? 0 : nextUpgradeCost(item);
  if (cost) {
    const funds = adapter().getFunds?.(actor);
    if (funds !== null && funds !== undefined && funds < cost) throw new Error(t("Errors.NotEnoughFunds"));
    await adapter().adjustFunds?.(actor, -cost);
  }
  const list = upgradesOf(item).map(u => ({ ...u }));
  const row = list.find(u => u.id === upgradeId);
  if (row) row.rank += 1; else list.push({ id: upgradeId, rank: 1 });
  const total = list.reduce((a, u) => a + u.rank, 0);
  const lines = list.map(u => {
    const up = getUpgrades().find(x => x.id === u.id);
    return up ? `<li><strong>${escapeHTML(up.name)} ${u.rank}</strong>: ${escapeHTML(up.effect)}</li>` : "";
  }).join("");
  const descPath = foundry.utils.hasProperty(item, "system.description.value") ? "system.description.value" : "system.description";
  const desc = String(foundry.utils.getProperty(item, descPath) ?? "").replace(SECTION, "");
  const section = `<section data-af-upgrades><p><strong>${escapeHTML(t("Upgrade.Title"))}</strong></p><ul>${lines}</ul></section>`;
  await item.update({ name: `${stripSuffix(item.name)} +${total}`, [descPath]: desc + section, [`flags.${MODULE_ID}.upgrades`]: list });
  const text = t("Upgrade.Done", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: escapeHTML(stripSuffix(item.name)), upgrade: escapeHTML(opt.name), rank: opt.rank + 1 })
    + (cost ? ` (${escapeHTML(adapter().formatMoney?.(cost) ?? String(cost))})` : "");
  await chat(text, { actor });
  await logActivity("upgrade", text);
  Hooks.callAll(`${MODULE_ID}.itemUpgraded`, { actor, item, upgrade: opt, cost });
  return { cost, total };
});

export const clientUpgrade = (item, actor, upgradeId, opts = {}) => call("upgrade", { actorUuid: actor.uuid, itemUuid: item.uuid, upgradeId, ...opts });

export async function addUpgradesPack() {
  const list = getUpgrades();
  for (const u of upgradesPack(lang())) if (!list.some(x => x.key === u.key || x.name === u.name)) list.push(newUpgrade(u));
  await saveList("upgrades", list);
  return list.length;
}

/** Objetos de un actor que se pueden mejorar, con opciones y coste. */
export function upgradeView(actor) {
  if (!actor) return [];
  return actor.items.filter(i => upgradeKind(i)).map(i => ({
    uuid: i.uuid, name: i.name, img: i.img, kind: upgradeKind(i), kindLabel: t(`Upgrade.Kind.${upgradeKind(i)}`),
    ranks: totalRanks(i), cost: nextUpgradeCost(i), costText: adapter().formatMoney?.(nextUpgradeCost(i)) ?? String(nextUpgradeCost(i)),
    options: upgradeOptions(i).filter(o => !o.maxed).map(o => ({ value: o.id, label: `${o.name} ${o.rank + 1}/${o.maxRank}`, effect: o.effect })),
    applied: upgradesOf(i).map(u => ({ name: getUpgrades().find(x => x.id === u.id)?.name ?? "?", rank: u.rank }))
  }));
}
