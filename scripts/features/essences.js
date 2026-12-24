/**
 * Alquimia por esencias: cada ingrediente lleva una o dos esencias (agua, aire, fuego, tierra, vida, sombra).
 * Al mezclar, las esencias se emparejan en el orden en que se añaden y cada pareja da un efecto;
 * repetir la misma pareja duplica su fuerza. Hasta seis ingredientes.
 *  - Dificultad 6 + 2 por ingrediente; valor 10 + 15 por ingrediente extra; 4 horas por cada 25 de valor.
 *  - Si falla, los ingredientes se pierden.
 *  - Las esencias de un objeto salen de su bandera, de la colección «essenceSources» (por nombre, para objetos del
 *    sistema) o, en los componentes de despiece, del tipo de criatura.
 * Idea de una guía de supervivencia y alquimia; la tabla de efectos y los textos son propios.
 * Característica «crafting.essences».
 */
import { t, escapeHTML, setting, MODULE_ID, randomId } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";

export const ESSENCES = ["water", "air", "fire", "earth", "life", "shadow"];
export const ESSENCE_ICONS = { water: "fa-droplet", air: "fa-wind", fire: "fa-fire", earth: "fa-mountain", life: "fa-sun", shadow: "fa-moon" };
export const MAX_INGREDIENTS = 6;

/** Tabla de parejas: clave ordenada «a+b» → [tipo (potion|bomb), dados base o "" ]. Los textos están en el idioma. */
export const PAIRS = {
  "water+water": ["potion", "1d4+1"], "air+water": ["bomb", ""], "fire+water": ["bomb", "1d4"], "earth+water": ["bomb", ""],
  "life+water": ["potion", ""], "shadow+water": ["bomb", "1d6"], "air+air": ["potion", ""], "air+fire": ["bomb", "1d4"],
  "air+earth": ["bomb", "1d4"], "air+life": ["potion", ""], "air+shadow": ["bomb", "1d4"], "fire+fire": ["bomb", "1d4"],
  "earth+fire": ["bomb", ""], "fire+life": ["bomb", ""], "fire+shadow": ["bomb", "1d4"], "earth+earth": ["potion", ""],
  "earth+life": ["potion", ""], "earth+shadow": ["bomb", "1d6"], "life+life": ["potion", "1d4"], "life+shadow": ["bomb", "1d4"],
  "shadow+shadow": ["bomb", "1d6"]
};
export const pairKey = (a, b) => [a, b].sort().join("+");

/** Esencias por tipo de criatura (componentes de despiece). */
export const CREATURE_ESSENCE = {
  aberration: "shadow", beast: "earth", celestial: "life", construct: "earth", dragon: "fire", elemental: "air", fey: "air",
  fiend: "fire", giant: "earth", humanoid: "life", monstrosity: "earth", ooze: "water", plant: "earth", undead: "shadow"
};
/** Esencia extra según la parte que se guarda. */
export const KEEP_ESSENCE = { blood: "life", organ: "water", venom: "shadow", essence: "air", hard: "earth", soft: "earth" };

const clean = list => (Array.isArray(list) ? list : String(list ?? "").split(/[,;\s]+/)).map(x => String(x).trim().toLowerCase()).filter(x => ESSENCES.includes(x)).slice(0, 3);

/** Esencias de un objeto (o de unos datos de objeto). */
export function essencesOf(item) {
  const f = item?.getFlag?.(MODULE_ID, "essences") ?? item?.flags?.[MODULE_ID]?.essences;
  if (f?.length) return clean(f);
  const name = String(item?.name ?? "").toLowerCase();
  const src = getList("essenceSources").find(s => s.match && name.includes(String(s.match).toLowerCase()));
  if (src) return clean(src.essences);
  const creature = item?.getFlag?.(MODULE_ID, "creature") ?? item?.flags?.[MODULE_ID]?.creature;
  const keep = item?.getFlag?.(MODULE_ID, "component") ?? item?.flags?.[MODULE_ID]?.component;
  if (creature || keep) return clean([CREATURE_ESSENCE[creature], KEEP_ESSENCE[keep]].filter(Boolean));
  return [];
}

/** Calcula la mezcla: parejas, efectos, dificultad, valor y horas. ingredients: [{ name, essences }]. */
export function planMixture(ingredients, { kind = "potion" } = {}) {
  const list = ingredients.slice(0, MAX_INGREDIENTS);
  const ess = list.flatMap(i => i.essences ?? []);
  const pairs = [];
  for (let i = 0; i + 1 < ess.length; i += 2) pairs.push(pairKey(ess[i], ess[i + 1]));
  const leftover = ess.length % 2 ? ess.at(-1) : null;
  const counts = {};
  for (const p of pairs) counts[p] = (counts[p] ?? 0) + 1;
  const effects = Object.entries(counts).map(([key, n]) => {
    const [type, dice] = PAIRS[key] ?? ["potion", ""];
    return { key, type, potency: n, dice: dice ? scaleDice(dice, n) : "", name: t(`Essence.Effect.${key.replace("+", "_")}.Name`), text: t(`Essence.Effect.${key.replace("+", "_")}.Text`, { dice: dice ? scaleDice(dice, n) : "" }), fits: type === kind || (kind === "bomb" ? type === "bomb" : type === "potion") };
  });
  const n = list.length;
  const value = n ? 10 + 15 * (n - 1) : 0;
  const scale = Number(setting("dcScale")) || 1;
  return {
    ingredients: list, essences: ess, pairs, leftover, effects, kind,
    dc: n ? Math.round((6 + 2 * n) * scale) : 0, value, hours: Math.max(1, Math.ceil(value / 25) * 4),
    valid: effects.some(e => e.fits), wasted: effects.filter(e => !e.fits).length
  };
}

/** «1d4+1» con fuerza 2 → «2d4+2». */
export function scaleDice(dice, n) {
  if (n <= 1) return dice;
  return String(dice).replace(/(\d*)d(\d+)/, (_, a, b) => `${(Number(a) || 1) * n}d${b}`).replace(/\+(\d+)$/, (_, k) => `+${Number(k) * n}`);
}

/** Datos del objeto resultado (poción o bomba) con el sistema del mundo (tipo, precio y descripción por el adaptador). */
export async function mixtureItemData(plan, name) {
  const fx = plan.effects.filter(e => e.fits);
  const title = name || t(plan.kind === "bomb" ? "Essence.BombName" : "Essence.PotionName", { effect: fx.map(e => e.name).join(" + ") });
  const desc = [...fx.map(e => `${e.name}: ${e.text}`), plan.kind === "bomb" ? t("Essence.BombNote") : ""].filter(Boolean).join(" · ");
  const { materialItemData } = await import("./professions.js");
  return materialItemData(title, { img: `modules/adventure-forge/assets/icons/crafts/${plan.kind === "bomb" ? "alchemy" : "herb"}.svg`, value: plan.value, description: desc, flags: { mixture: { kind: plan.kind, effects: fx.map(e => ({ key: e.key, potency: e.potency, dice: e.dice })) } } });
}

registerHandler("alchemyMix", async ({ actorUuid, itemIds, kind, name, total, success }, user) => {
  const actor = await fromUuid(actorUuid);
  if (!actor || !(user.isGM || actor.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
  const items = itemIds.map(id => actor.items.get(id)).filter(Boolean);
  const plan = planMixture(items.map(i => ({ name: i.name, essences: essencesOf(i) })), { kind });
  if (!plan.valid) throw new Error(t("Essence.Invalid"));
  // Se gasta una unidad de cada ingrediente
  const { takeItem } = await import("./forge.js");
  for (const it of items) await takeItem(it, 1);
  const ok = total === null || total === undefined ? success !== false : Number(total) >= plan.dc;
  if (setting("craftAdvancesTime") && game.user.isGM) await game.time.advance(plan.hours * 3600);
  if (!ok) {
    await chat(t("Essence.Failed", { actor: `<strong>${escapeHTML(actor.name)}</strong>` }), { actor });
    return { ok: false };
  }
  const { giveItem } = await import("./forge.js");
  const data = await mixtureItemData(plan, name);
  await giveItem(actor, data, 1);
  await chat(t("Essence.Made", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, item: escapeHTML(data.name) }), { actor });
  await logActivity("craft", t("Essence.Made", { actor: escapeHTML(actor.name), item: escapeHTML(data.name) }));
  return { ok: true, name: data.name };
});

export async function clientMix(actor, items, { kind = "potion", name = "" } = {}) {
  const { guard } = await import("./phases.js");
  if (!guard("crafting")) return null;
  const plan = planMixture(items.map(i => ({ name: i.name, essences: essencesOf(i) })), { kind });
  if (!plan.valid) { ui.notifications.warn(t("Essence.Invalid")); return null; }
  const check = setting("check.craft") || "";
  const r = await adapter().rollCheck(actor, check, { dc: plan.dc, flavor: t("Essence.Flavor"), purpose: "craft" });
  if (!r) return null;
  return call("alchemyMix", { actorUuid: actor.uuid, itemIds: items.map(i => i.id), kind, name, total: r.total, success: r.success });
}

export function newEssenceSource(data = {}) { return { id: randomId(), match: "", essences: ["water"], notes: "", ...data }; }

/** Ingredientes clásicos de alquimia por nombre (para que valgan objetos del sistema con ese nombre). */
export async function addEssenceSourcesPack() {
  const lang = (game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en";
  const PACK = [
    [["ojo de tritón", "newt eye"], ["water", "shadow"]], [["ala de murciélago", "bat wing"], ["air", "shadow"]], [["raíz de mandrágora", "mandrake root"], ["earth", "shadow"]],
    [["polvo de perla", "pearl dust"], ["water", "life"]], [["escama de salamandra", "salamander scale"], ["fire", "fire"]], [["pluma de cuervo", "crow feather"], ["air", "shadow"]],
    [["azufre", "sulphur"], ["fire", "earth"]], [["sal", "salt"], ["earth", "water"]], [["miel", "honey"], ["life", "earth"]], [["belladona", "belladonna"], ["shadow", "shadow"]],
    [["lavanda", "lavender"], ["air", "life"]], [["azafrán", "saffron"], ["fire", "life"]], [["musgo", "moss"], ["water", "earth"]], [["colmillo", "fang"], ["earth", "shadow"]],
    [["sangre", "blood"], ["life", "fire"]], [["hongo", "mushroom"], ["earth", "shadow"]], [["ámbar", "amber"], ["fire", "earth"]], [["rocío", "dew"], ["water", "air"]],
    [["ceniza", "ash"], ["fire", "shadow"]], [["manzanilla", "chamomile"], ["life", "water"]], [["árnica", "arnica"], ["life", "earth"]], [["corteza de sauce", "willow bark"], ["water", "life"]],
    [["ortiga", "nettle"], ["earth", "life"]], [["valeriana", "valerian"], ["shadow", "water"]]
  ];
  const list = getList("essenceSources");
  for (const [names, ess] of PACK) {
    const match = names[lang === "es" ? 0 : 1];
    if (!list.some(x => x.match === match)) list.push(newEssenceSource({ match, essences: ess }));
  }
  await saveList("essenceSources", list);
  return list.length;
}
