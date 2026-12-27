/**
 * Asedios: un ejército rodea un territorio fortificado y lo reduce día a día.
 *  - Murallas y puerta con puntos y umbral de daño según el material y el nivel de fortificación.
 *  - Máquinas de asedio (ariete, balista, mangonel, trebuchet, cañón, torre, zapa) que dañan cada día;
 *    un golpe que no supera el umbral no hace nada.
 *  - Tácticas: bombardeo, hambre (provisiones de la guarnición), subterfugio (abrir la puerta desde dentro)
 *    y zapa (derrumbar un tramo de muralla).
 *  - Asalto: abre el simulador con la fortificación reducida según el estado de las murallas.
 * Inspirado en las reglas de asedio de los manuales de guerra; valores y textos propios.
 */
import { terName } from "./realms.js";
import { t, escapeHTML, randomId, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { chat, logActivity } from "../core/events.js";
import { enabled, opt } from "../core/features.js";
import { WALL_MATERIALS, SIEGE_ENGINES, SIEGE_TACTICS } from "../data/warfare.js";

const n0 = v => Number(v) || 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const getSieges = () => getList("sieges");

/** Asedio nuevo sobre un territorio. La muralla depende del nivel de fortificación del territorio. */
export function newSiege(territory, { material = "stone", attackerIds = [], supplies = 30 } = {}) {
  const fort = Math.max(1, n0(territory?.fort));
  const mat = WALL_MATERIALS[material] ?? WALL_MATERIALS.stone;
  const wall = mat.hp * fort;
  const gate = Math.round(mat.hp * 0.4 * fort);
  return {
    id: randomId(), territoryId: territory?.id ?? "", name: terName(territory), material, fort,
    wallHp: wall, wallMax: wall, gateHp: gate, gateMax: gate,
    attackerIds, engines: [], tactic: "bombard", supplies, suppliesMax: supplies,
    mine: 0, spies: 0, day: 0, status: "active", log: []
  };
}

async function patchSiege(id, fn) {
  const list = getSieges();
  const s = list.find(x => x.id === id);
  if (!s) return null;
  const r = await fn(s, list);
  await saveList("sieges", list);
  return r ?? s;
}

export async function addSiege(territoryId, opts = {}) {
  const ter = getList("territories").find(x => x.id === territoryId);
  if (!ter) return null;
  const list = getSieges();
  if (list.some(s => s.territoryId === territoryId && s.status === "active")) return list.find(s => s.territoryId === territoryId && s.status === "active");
  const s = newSiege(ter, opts);
  list.push(s);
  await saveList("sieges", list);
  return s;
}

export const updateSiege = (id, data) => patchSiege(id, s => { Object.assign(s, data); });
export const deleteSiege = id => saveList("sieges", getSieges().filter(s => s.id !== id));

/** Añade o quita máquinas de asedio. */
export async function setEngines(id, key, count) {
  if (!SIEGE_ENGINES[key]) return null;
  return patchSiege(id, s => {
    const row = s.engines.find(e => e.key === key);
    const c = Math.max(0, Math.round(n0(count)));
    if (row) row.count = c; else if (c) s.engines.push({ key, count: c });
    s.engines = s.engines.filter(e => e.count > 0);
  });
}

/** Fortificación efectiva para el asalto: baja con el daño de la muralla y con las torres. */
export function effectiveFort(s) {
  if (!s) return 0;
  if (s.status === "breached" || n0(s.wallHp) <= 0 || n0(s.gateHp) <= 0) return 0;
  const towers = s.engines.filter(e => SIEGE_ENGINES[e.key]?.fortReduce).reduce((a, e) => a + e.count * SIEGE_ENGINES[e.key].fortReduce, 0);
  const left = s.wallMax ? s.wallHp / s.wallMax : 0;
  return Math.max(0, Math.round(s.fort * left - towers));
}

/** Daño de un día de bombardeo: cada máquina tira entre el 50 % y el 150 % de su daño; sin superar el umbral no hace nada. */
function bombardDay(s, random) {
  const thr = WALL_MATERIALS[s.material]?.threshold ?? 8;
  let wall = 0, gate = 0;
  for (const e of s.engines) {
    const ty = SIEGE_ENGINES[e.key];
    if (!ty) continue;
    for (let i = 0; i < e.count; i++) {
      const roll = 0.5 + random();
      const w = Math.round(ty.wall * roll), g = Math.round(ty.gate * roll);
      if (w > thr) wall += w - thr;
      if (g > thr) gate += g - thr;
    }
  }
  return { wall, gate };
}

/**
 * Avanza un asedio varios días. Devuelve las líneas del registro.
 * opts.random permite una secuencia fija para las pruebas.
 */
export async function advanceSiege(id, days = 1, { random = Math.random } = {}) {
  const lines = [];
  await patchSiege(id, async s => {
    if (s.status !== "active") return;
    const mat = WALL_MATERIALS[s.material] ?? WALL_MATERIALS.stone;
    const command = Math.max(0, ...getList("armies").filter(a => s.attackerIds.includes(a.id)).map(a => n0(a.command)));
    for (let d = 0; d < days && s.status === "active"; d++) {
      s.day += 1;
      const notes = [];
      // Bombardeo (siempre que haya máquinas)
      const dmg = bombardDay(s, random);
      if (dmg.wall || dmg.gate) {
        s.wallHp = Math.max(0, s.wallHp - dmg.wall);
        s.gateHp = Math.max(0, s.gateHp - dmg.gate);
        notes.push(t("Siege.Log.Bombard", { wall: dmg.wall, gate: dmg.gate }));
      }
      // Provisiones: se gastan siempre; con la táctica de hambre, el doble (no entra nada)
      s.supplies = Math.max(0, n0(s.supplies) - (s.tactic === "starvation" ? 2 : 1));
      if (s.tactic === "starvation" && opt("sieges.starvation") && s.supplies <= 0) {
        notes.push(t("Siege.Log.Hunger"));
        // Desgaste de la guarnición
        const armies = getList("armies");
        for (const a of armies.filter(x => x.territoryId === s.territoryId && !s.attackerIds.includes(x.id))) {
          a.morale = clamp(n0(a.morale) - 5, 0, 100);
          for (const u of a.units ?? []) u.count = Math.max(0, Math.floor(n0(u.count) * 0.97));
        }
        await saveList("armies", armies);
        if (random() < 0.1 + n0(s.hungerDays) * 0.02) { s.status = "surrendered"; notes.push(t("Siege.Log.Surrender")); }
        s.hungerDays = n0(s.hungerDays) + 1;
      }
      // Subterfugio: posibilidad de abrir la puerta desde dentro
      if (s.tactic === "subterfuge" && opt("sieges.subterfuge")) {
        const chance = 0.04 + command / 500 + n0(s.spies) * 0.02;
        const r = random();
        if (r < chance) { s.gateHp = 0; notes.push(t("Siege.Log.GateOpened")); }
        else if (r > 0.9) { s.spies = Math.max(0, n0(s.spies) - 1); notes.push(t("Siege.Log.SpiesCaught")); }
        else s.spies = n0(s.spies) + 1;
      }
      // Zapa
      if (s.tactic === "undermining" && opt("sieges.undermining")) {
        const diggers = s.engines.filter(e => SIEGE_ENGINES[e.key]?.mine).reduce((a, e) => a + e.count, 0) || 1;
        s.mine = n0(s.mine) + diggers;
        if (s.mine >= mat.mine * s.fort) {
          s.mine = 0;
          const fall = Math.round(s.wallMax * 0.5);
          s.wallHp = Math.max(0, s.wallHp - fall);
          notes.push(t("Siege.Log.Collapse", { n: fall }));
        }
      }
      if (s.status === "active" && (s.wallHp <= 0 || s.gateHp <= 0)) { s.status = "breached"; notes.push(t("Siege.Log.Breach")); }
      if (notes.length) {
        const text = `${t("Siege.Day", { n: s.day })}: ${notes.join(" ")}`;
        s.log = [{ at: game.time.worldTime, text }, ...(s.log ?? [])].slice(0, 20);
        lines.push(text);
      }
    }
  });
  const s = getSieges().find(x => x.id === id);
  if (lines.length && s && ["breached", "surrendered"].includes(s.status)) {
    await chat(`<strong>${escapeHTML(t("Siege.Of", { place: s.name }))}</strong>: ${escapeHTML(lines.at(-1))}`);
  }
  return lines;
}

/** Tras un asalto desde el simulador: si gana el atacante, el asedio termina tomado; si no, sigue. */
export async function siegeAssaultResult(id, result, { conquer = false } = {}) {
  return patchSiege(id, s => {
    const won = result.winner === 0;
    s.status = won ? "stormed" : s.status;
    const text = t(won ? "Siege.Log.Stormed" : "Siege.Log.Repelled");
    s.log = [{ at: game.time.worldTime, text }, ...(s.log ?? [])].slice(0, 20);
    if (won && conquer) s.conquered = true;
  });
}

/** Simulación por días: avanza los asedios activos. */
export async function siegesTick(days) {
  if (!enabled("sieges") || days <= 0) return [];
  const out = [];
  for (const s of getSieges().filter(x => x.status === "active")) {
    try { out.push(...(await advanceSiege(s.id, Math.min(days, 60)))); } catch (err) { console.warn("adventure-forge | siege", err); }
  }
  for (const l of out.slice(-5)) await logActivity("siege", l);
  return out;
}

/** Vista para la interfaz. */
export function siegeView(s) {
  const armies = getList("armies");
  const owner = getList("territories").find(x => x.id === s.territoryId)?.realmId ?? "";
  const garrison = armies.filter(a => a.territoryId === s.territoryId && !s.attackerIds.includes(a.id));
  const thr = WALL_MATERIALS[s.material]?.threshold ?? 8;
  const mineTarget = (WALL_MATERIALS[s.material]?.mine ?? 12) * s.fort;
  return {
    ...s,
    active: s.status === "active", breached: s.status === "breached",
    statusLabel: t(`Siege.Status.${s.status}`),
    materialLabel: t(`Siege.Material.${s.material}`), threshold: thr,
    wallPct: s.wallMax ? Math.round(100 * s.wallHp / s.wallMax) : 0,
    gatePct: s.gateMax ? Math.round(100 * s.gateHp / s.gateMax) : 0,
    supplyPct: s.suppliesMax ? Math.round(100 * s.supplies / s.suppliesMax) : 0,
    minePct: s.tactic === "undermining" ? Math.round(100 * n0(s.mine) / mineTarget) : null,
    effFort: effectiveFort(s),
    engines: Object.entries(SIEGE_ENGINES).map(([key, e]) => ({
      key, icon: e.icon, label: t(`Siege.Engine.${key}`), hint: t(`Siege.EngineHint.${key}`),
      count: s.engines.find(x => x.key === key)?.count ?? 0, useless: e.wall > 0 && e.wall * 1.5 <= thr
    })),
    tactics: Object.entries(SIEGE_TACTICS).filter(([key]) => key === "bombard" || opt(`sieges.${key}`)).map(([key, x]) => ({ key, icon: x.icon, label: t(`Siege.Tactic.${key}`), hint: t(`Siege.TacticHint.${key}`), active: s.tactic === key })),
    attackers: armies.filter(a => s.attackerIds.includes(a.id) || !owner || a.realmId !== owner).map(a => ({ id: a.id, name: a.name, checked: s.attackerIds.includes(a.id), here: a.territoryId === s.territoryId })),
    garrison: garrison.map(a => ({ id: a.id, name: a.name, size: (a.units ?? []).reduce((x, u) => x + n0(u.count), 0) })),
    logShort: (s.log ?? []).slice(0, 6)
  };
}

export { WALL_MATERIALS, SIEGE_ENGINES };
