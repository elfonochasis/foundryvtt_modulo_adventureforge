/**
 * Amenazas del mapa: bandidos, monstruos, rebeldes, plagas, no muertos, invasores, cultos…
 * Cada amenaza vive en un territorio, crece cada periodo («progreso»), sube de nivel al llenarse
 * y, a nivel máximo, puede extenderse a un territorio vecino. Resta estabilidad y producción al territorio
 * (ver realms.js → territoryStats) y se combate con ejércitos en el simulador de batallas.
 */
import { terName } from "./realms.js";
import { t, randomId, escapeHTML, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { logActivity, callPost } from "../core/events.js";
import { periods } from "./sim-utils.js";
import { territoryIndex, getTerritories } from "./realms.js";
import { grantGains } from "./resources.js";

/** Tipos de amenaza con sus valores por defecto (todo es editable en cada amenaza). */
export const THREAT_KINDS = {
  bandits: { img: "modules/adventure-forge/assets/icons/threats/bandits.svg", color: "#b0603a", growth: 15, stability: -2, yieldPct: -10, spread: true, units: [["levy", 60], ["archers", 20]] },
  monsters: { img: "modules/adventure-forge/assets/icons/threats/monsters.svg", color: "#7a3a9a", growth: 10, stability: -3, yieldPct: -8, spread: false, units: [["ogre", 8]] },
  rebels: { img: "modules/adventure-forge/assets/icons/threats/rebels.svg", color: "#d0402a", growth: 20, stability: -4, yieldPct: -15, spread: true, units: [["levy", 120], ["spearmen", 40]] },
  plague: { img: "modules/adventure-forge/assets/icons/threats/plague.svg", color: "#7a9a2a", growth: 25, stability: -3, yieldPct: -20, spread: true, units: [] },
  undead: { img: "modules/adventure-forge/assets/icons/threats/undead.svg", color: "#5a6a7a", growth: 12, stability: -3, yieldPct: -12, spread: true, units: [["levy", 150]] },
  invasion: { img: "modules/adventure-forge/assets/icons/threats/invasion.svg", color: "#a02a2a", growth: 18, stability: -5, yieldPct: -20, spread: true, units: [["swordsmen", 120], ["lightCavalry", 60], ["archers", 60]] },
  cult: { img: "modules/adventure-forge/assets/icons/threats/cult.svg", color: "#5a2a6a", growth: 8, stability: -2, yieldPct: -5, spread: true, units: [["levy", 40]] },
  custom: { img: "modules/adventure-forge/assets/icons/threats/custom.svg", color: "#c08a2a", growth: 10, stability: -2, yieldPct: -10, spread: false, units: [] }
};

export function newThreat(data = {}) {
  const kind = THREAT_KINDS[data.kind] ? data.kind : "bandits";
  const k = THREAT_KINDS[kind];
  return {
    id: randomId(), name: t(`Threat.Kind.${kind}`), kind, img: k.img, color: k.color, territoryId: "",
    level: 1, maxLevel: 5, progress: 0, growth: k.growth, stability: k.stability, yieldPct: k.yieldPct, spread: k.spread,
    units: [], reward: [], visible: true, notes: "", acc: 0, ...data
  };
}

/** Unidades por defecto de un tipo de amenaza, enlazadas con los tipos de unidad existentes (por clave del paquete o nombre). */
export function defaultThreatUnits(kind) {
  const types = getList("unitTypes");
  return (THREAT_KINDS[kind]?.units ?? []).map(([key, count]) => {
    const name = t(`Army.Unit.${key}`).toLowerCase();
    const ty = types.find(x => x.key === key || x.name.toLowerCase() === name);
    return ty ? { id: randomId(), unitTypeId: ty.id, count } : null;
  }).filter(Boolean);
}

export const getThreats = () => getList("threats");
const n0 = v => Number(v) || 0;

/** Fuerza escalada por nivel: +25 % de tropas por nivel por encima del 1. */
export const threatScale = threat => 1 + 0.25 * (Math.max(1, n0(threat.level)) - 1);

/** Crea una amenaza en un territorio con los valores de su tipo. */
export async function spawnThreat(territoryId, kind = "bandits", extra = {}) {
  const threat = newThreat({ kind, territoryId, units: defaultThreatUnits(kind), ...extra });
  await saveList("threats", [...getThreats(), threat]);
  return threat;
}

/** Crecimiento, subida de nivel y propagación cada «realmPeriodDays». */
export async function threatsTick(days) {
  if (!enabled("realms") || days <= 0) return [];
  const list = getThreats();
  if (!list.length) return [];
  const every = Math.max(1, Number(setting("realmPeriodDays")) || 7);
  const ters = getTerritories();
  const byId = new Map(ters.map(x => [x.id, x]));
  const { neighbors } = territoryIndex(ters);
  const lines = [];
  const spawned = [];
  for (const th of list) {
    const ter = byId.get(th.territoryId);
    if (!ter) continue;
    const n = periods(th, days, every);
    for (let i = 0; i < n; i++) {
      th.progress = n0(th.progress) + n0(th.growth) * (Number(setting("threatGrowthMult")) || 1);
      while (th.progress >= 100) {
        th.progress -= 100;
        if (n0(th.level) < n0(th.maxLevel || 5)) {
          th.level = n0(th.level) + 1;
          lines.push(t("Threat.LevelUp", { name: escapeHTML(th.name), place: escapeHTML(terName(ter)), level: th.level }));
        } else if (th.spread) {
          // A nivel máximo se extiende a un vecino sin amenazas
          const busy = new Set([...list, ...spawned].map(x => x.territoryId));
          const free = neighbors(ter).filter(x => !busy.has(x.id));
          if (free.length) {
            const dest = free[Math.floor(Math.random() * free.length)];
            spawned.push(newThreat({ ...th, id: randomId(), territoryId: dest.id, level: 1, progress: 0, acc: 0, units: (th.units ?? []).map(u => ({ ...u, id: randomId() })) }));
            lines.push(t("Threat.Spread", { name: escapeHTML(th.name), from: escapeHTML(terName(ter)), to: escapeHTML(terName(dest)) }));
          }
          th.progress = 0;
          break;
        } else { th.progress = 100; break; }
      }
    }
  }
  await saveList("threats", [...list, ...spawned]);
  for (const l of lines) await logActivity("realm", l);
  callPost("threatsTick", { threats: list.length + spawned.length });
  return lines;
}

/** Derrota de una amenaza: desaparece y entrega su recompensa al reino vencedor. */
export async function defeatThreat(threatId, { realm = null } = {}) {
  const list = getThreats();
  const th = list.find(x => x.id === threatId);
  if (!th) return [];
  await saveList("threats", list.filter(x => x.id !== threatId));
  const lines = [t("Threat.Defeated", { name: escapeHTML(th.name) })];
  if (th.reward?.length && realm) {
    const ruler = realm.rulerId ? game.actors.get(realm.rulerId) : null;
    const got = await grantGains(th.reward, { factionId: realm.factionId || undefined, actor: ruler }, 1, th.name).catch(() => []);
    if (got.length) lines.push(`${escapeHTML(realm.name)}: ${got.join(", ")}`);
  }
  for (const l of lines) await logActivity("realm", l);
  return lines;
}

export function threatsView({ isGM = game.user.isGM } = {}) {
  const ters = getTerritories();
  const types = getList("unitTypes");
  return getThreats().filter(x => isGM || x.visible).map(x => {
    const scale = threatScale(x);
    const units = (x.units ?? []).map(u => {
      const ty = types.find(y => y.id === u.unitTypeId);
      return { ...u, name: ty?.name ?? "?", img: ty?.img, scaled: Math.round(n0(u.count) * scale) };
    });
    return {
      ...x, kindLabel: t(`Threat.Kind.${x.kind}`), territoryName: terName(ters.find(y => y.id === x.territoryId)) || "—",
      units, size: units.reduce((a, u) => a + u.scaled, 0), progressPct: Math.min(100, Math.round(n0(x.progress))),
      pips: Array.from({ length: n0(x.maxLevel || 5) }, (_, i) => i < n0(x.level))
    };
  });
}
