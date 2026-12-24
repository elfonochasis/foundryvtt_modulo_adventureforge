/**
 * Semillas de mundo para compartir, como en los juegos de supervivencia y construcción:
 *  - Un código corto (AF-XXXXX-XXXXX-…) guarda la semilla y todos los parámetros del generador de mundo.
 *  - El mismo código genera siempre el mismo mapa, reinos, amenazas, lugares de interés y extras.
 *  - También vale una palabra o frase cualquiera («dragones del norte»): se convierte en semilla.
 *  - Lleva una letra de control para detectar errores al copiarlo.
 */
import { t, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { WORLD_DEFAULTS, planWorld, applyWorldPlan, makeRng, randomSeed, generate } from "./generators.js";

const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SHAPES = ["continent", "open", "coast"];
export const SEED_DEFAULTS = { ...WORLD_DEFAULTS, rumors: 6, shops: true, factions: 2 };

/** Campos del código: [clave, codificar, decodificar]. Cada uno ocupa un carácter. */
const FIELDS = [
  ["shape", o => SHAPES.indexOf(o.shape) < 0 ? 0 : SHAPES.indexOf(o.shape), v => SHAPES[v] ?? "continent"],
  ["cols", o => clamp(o.cols, 6, 30) - 6, v => v + 6],
  ["rows", o => clamp(o.rows, 5, 22) - 5, v => v + 5],
  ["water", o => Math.round(clamp(o.water, 0, 60) / 5), v => v * 5],
  ["mountains", o => Math.round(clamp(o.mountains, 0, 40) / 5), v => v * 5],
  ["forest", o => Math.round(clamp(o.forest, 0, 70) / 5), v => v * 5],
  ["ruins", o => clamp(o.ruins, 0, 15), v => v],
  ["realms", o => clamp(o.realms, 0, 8), v => v],
  ["realmShare", o => Math.round(clamp(o.realmShare, 10, 90) / 5), v => v * 5],
  ["threats", o => clamp(o.threats, 0, 15), v => v],
  ["poiDensity", o => Math.round(clamp(o.poiDensity, 0, 50) / 2), v => v * 2],
  ["fog", o => (o.fog ? 1 : 0), v => !!v],
  ["rumors", o => clamp(o.rumors, 0, 20), v => v],
  ["shops", o => (o.shops ? 1 : 0), v => !!v],
  ["factions", o => clamp(o.factions, 0, 8), v => v]
];
function clamp(v, a, b) { return Math.max(a, Math.min(b, Math.round(Number(v) || 0))); }

/** FNV-1a de 32 bits: convierte un texto en una semilla numérica. */
export function hashText(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text).trim().toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h || 1;
}

function check(chars) { let s = 0; for (const [i, c] of [...chars].entries()) s += (B36.indexOf(c) + 1) * (i + 1); return B36[s % 36]; }

/** Código para compartir a partir de unos parámetros (versión 1). */
export function encodeSeed(opts = {}) {
  const o = { ...SEED_DEFAULTS, ...opts };
  const seed = (Number(o.seed) >>> 0) || randomSeed();
  const body = "1" + seed.toString(36).toUpperCase().padStart(7, "0") + FIELDS.map(([, enc]) => B36[enc(o)]).join("");
  const all = body + check(body);
  return "AF-" + all.match(/.{1,5}/g).join("-");
}

/** Lee un código (o un texto libre) y devuelve los parámetros, o null si el código está mal. */
export function decodeSeed(code, base = SEED_DEFAULTS) {
  const raw = String(code ?? "").trim();
  if (!raw) return null;
  const clean = raw.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (clean.startsWith("AF1") && clean.length === 2 + 1 + 7 + FIELDS.length + 1) {
    const body = clean.slice(2, -1), ctl = clean.slice(-1);
    if (check(body) !== ctl) return { error: "checksum" };
    const seed = parseInt(body.slice(1, 8), 36);
    const out = { ...base, seed };
    FIELDS.forEach(([key, , dec], i) => { out[key] = dec(B36.indexOf(body[8 + i])); });
    return out;
  }
  if (clean.startsWith("AF") && /^AF-?[0-9A-Z-]+$/i.test(raw)) return { error: "format" };
  // Texto libre: misma frase, mismo mundo
  return { ...base, seed: hashText(raw), text: raw };
}

export async function previewSeed(code) {
  const o = decodeSeed(code);
  if (!o || o.error) return { error: o?.error ?? "format" };
  const plan = await planWorld(o);
  return { opts: o, plan, code: encodeSeed(o) };
}

/**
 * Genera el mundo del código. replace borra antes territorios, reinos y amenazas.
 * Los extras (rumores, facciones y tiendas en las ciudades) también salen de la semilla.
 */
export async function generateFromSeed(code, { replace = true } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const o = decodeSeed(code);
  if (!o || o.error) throw new Error(t("Seed.Bad"));
  const plan = await planWorld(o);
  const res = await applyWorldPlan(plan, { replace });
  const rng = makeRng(`${o.seed}x`);
  const nextSeed = () => Math.floor(rng() * 2 ** 31);
  // Facciones menores
  if (o.factions) {
    const { newFaction } = await import("./social.js");
    const list = getList("factions");
    for (let i = 0; i < o.factions; i++) {
      const r = await generate("faction", { seed: nextSeed() });
      list.push({ ...newFaction(), name: r.title, description: r.fields.map(f => `${f.label}: ${f.value}`).join(". ") });
    }
    await saveList("factions", list);
  }
  // Rumores públicos sobre el mundo nuevo
  if (o.rumors) {
    const { newRumor } = await import("./rumors.js");
    const list = getList("rumors");
    for (let i = 0; i < o.rumors; i++) {
      const r = await generate("rumor", { seed: nextSeed() });
      list.push({ ...newRumor(), text: r.text || r.title, truth: rng() < 0.6 ? "true" : rng() < 0.5 ? "partial" : "false", public: false });
    }
    await saveList("rumors", list);
  }
  // Una tienda por ciudad (capitales primero, hasta 8)
  let shops = 0;
  if (o.shops) {
    const { createFromResult } = await import("./generators.js");
    const cities = getList("territories").filter(x => {
      const terr = getList("terrains").find(y => y.id === x.terrainId);
      return terr?.pattern === "city";
    }).slice(0, 8);
    for (const c of cities) {
      const r = await generate("merchant", { seed: nextSeed() });
      r.kind = "merchant";
      try { const a = await createFromResult(r, { territoryId: c.id }); if (a) shops++; } catch (err) { console.warn(err); }
    }
  }
  const codeOut = encodeSeed(o);
  await game.settings.set(MODULE_ID, "worldSeed", { code: codeOut, text: o.text ?? "", at: Date.now() });
  return { ...res, shops, code: codeOut };
}

export const currentSeed = () => setting("worldSeed")?.code ?? "";
