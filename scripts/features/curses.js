/**
 * Maldiciones de objetos: un objeto puede llevar una maldición oculta (efecto, cuándo se activa y cómo se quita).
 *  - El GM maldice un objeto desde el Taller o la API; el botín generado puede salir maldito con cierta probabilidad.
 *  - La maldición queda en una bandera del objeto, invisible para el jugador hasta que el GM la revela.
 *  - Revelar añade la maldición a la descripción; quitarla la borra.
 * Idea de las listas de maldiciones para objetos mágicos; textos propios.
 */
import { t, borrar, escapeHTML, setting, MODULE_ID } from "../core/utils.js";
import { chat } from "../core/events.js";
import { enabled, opt } from "../core/features.js";

const SECTION = /<section data-af-curse>[\s\S]*?<\/section>/;
export const curseOf = item => item?.getFlag?.(MODULE_ID, "curse") ?? item?.flags?.[MODULE_ID]?.curse ?? null;

/** Genera una maldición con el generador «curse». */
export async function rollCurse() {
  const { generate } = await import("./generators.js");
  const r = await generate("curse");
  const f = k => r.fields.find(x => x.key === k)?.value ?? "";
  return { effect: r.title, trigger: f("trigger"), removal: f("removal"), revealed: false };
}

export async function curseItem(item, curse = null) {
  if (!enabled("curses") || !item) return null;
  const c = curse ?? await rollCurse();
  await item.setFlag(MODULE_ID, "curse", c);
  await chat(t("Curse.Applied", { item: escapeHTML(item.name), effect: escapeHTML(c.effect) }), { whisperGM: true });
  return c;
}

const descPath = item => (foundry.utils.hasProperty(item, "system.description.value") ? "system.description.value" : "system.description");

export async function revealCurse(item) {
  const c = curseOf(item);
  if (!c) return null;
  const path = descPath(item);
  const desc = String(foundry.utils.getProperty(item, path) ?? "").replace(SECTION, "");
  const html = `<section data-af-curse><p><strong>${escapeHTML(t("Curse.Title"))}:</strong> ${escapeHTML(c.effect)} (${escapeHTML(c.trigger)}). <em>${escapeHTML(t("Curse.RemovalLabel"))}: ${escapeHTML(c.removal)}</em></p></section>`;
  await item.update({ [path]: desc + html, [`flags.${MODULE_ID}.curse.revealed`]: true });
  await chat(t("Curse.Revealed", { item: escapeHTML(item.name), effect: escapeHTML(c.effect) }), { actor: item.parent });
  return c;
}

export async function liftCurse(item) {
  if (!curseOf(item)) return;
  const path = descPath(item);
  const desc = String(foundry.utils.getProperty(item, path) ?? "").replace(SECTION, "");
  await item.update({ [path]: desc, ...borrar(`flags.${MODULE_ID}`, "curse") });
  await chat(t("Curse.Lifted", { item: escapeHTML(item.name) }), { actor: item.parent });
}

/**
 * Botín: cada entrada mágica (con rareza) o la lista dada puede salir maldita según el ajuste «curseChance».
 * Marca entry.data.flags; la maldición viaja con el objeto cuando alguien lo coge.
 */
export async function maybeCurseEntries(entries, { force = false, random = Math.random } = {}) {
  if (!enabled("curses") || (!force && !opt("curses.lootCurses"))) return 0;
  const chance = Math.max(0, Math.min(100, Number(setting("curseChance") ?? 10))) / 100;
  let n = 0;
  for (const e of entries) {
    if (!e?.data || (!force && random() >= chance)) continue;
    const c = await rollCurse();
    foundry.utils.setProperty(e.data, `flags.${MODULE_ID}.curse`, c);
    n++;
  }
  return n;
}

/** Objetos malditos de un actor (para el Taller y el panel). */
export const cursedItems = actor => (actor?.items ?? []).filter(i => curseOf(i)).map(i => ({ uuid: i.uuid, name: i.name, img: i.img, ...curseOf(i) }));
