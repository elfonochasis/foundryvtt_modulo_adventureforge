/**
 * Barcos del grupo: tipo, casco, tripulación y mejoras.
 *  - El barco activo multiplica la velocidad del viaje por hexágonos de agua (costa, lago, mar, río).
 *  - La tripulación cobra por periodo (opción «ships.crewWages»); sin pagar, la moral cae y el barco pierde velocidad.
 *  - Las mejoras ocupan puntos del casco (opción «ships.upgrades»).
 *  - Un muelle (estancia «Muelles» en un edificio) repara el casco gratis.
 * Idea de las reglas ampliadas de navegación; los números son propios y se editan en la colección.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { logActivity } from "../core/events.js";
import { SHIP_TYPES, SHIP_UPGRADES, shipName } from "../data/crafts.js";
import { WIND } from "../data/catalog.js";
import { periods } from "./sim-utils.js";

const n0 = v => Number(v) || 0;
const lang = () => ((game.i18n?.lang ?? "en").startsWith("es") ? "es" : "en");

export function newShip(type = "sloop", data = {}) {
  const T = SHIP_TYPES[type] ?? SHIP_TYPES.sloop;
  return {
    id: randomId(), type, name: shipName(type, lang()), img: "modules/adventure-forge/assets/icons/war/ship.svg",
    hp: T.hp, crew: T.crew, wage: 2, upgrades: [], ownerId: "", morale: 3, notes: "", acc: 0, ...data
  };
}

/** Valores efectivos del barco con sus mejoras. */
export function shipStats(s) {
  const T = SHIP_TYPES[s?.type] ?? SHIP_TYPES.sloop;
  const ups = opt("ships.upgrades") ? (s?.upgrades ?? []) : [];
  const st = { speed: T.speed, cargo: T.cargo, maxHp: T.hp, threshold: T.threshold, crew: T.crew, guns: 0, passengers: 0, ram: 0, points: T.upgrades, used: 0 };
  for (const k of ups) {
    const u = SHIP_UPGRADES[k];
    if (!u) continue;
    st.used += u.points;
    if (u.speed) st.speed += u.speed;
    if (u.cargo) st.cargo = Math.round(st.cargo * (1 + u.cargo));
    if (u.hp) st.maxHp = Math.round(st.maxHp * (1 + u.hp));
    if (u.threshold) st.threshold += u.threshold;
    if (u.guns) st.guns += u.guns;
    if (u.passengers) st.passengers += u.passengers;
    if (u.ram) st.ram += u.ram;
  }
  // Tripulación escasa o con la moral baja: navega más despacio
  const crewRatio = Math.min(1, n0(s?.crew) / Math.max(1, T.crew));
  const moraleMod = n0(s?.morale) <= 0 ? 0.8 : 1;
  st.speed = Math.round(st.speed * (0.5 + 0.5 * crewRatio) * moraleMod * 100) / 100;
  return st;
}

/** Barco activo del grupo (o null). Lo usa el viaje por agua. */
export function activeShip() {
  if (!enabled("ships")) return null;
  const id = setting("activeShip");
  const s = getList("ships").find(x => x.id === id);
  return s ? { ...s, ...shipStats(s) } : null;
}

/**
 * Viento del día (2d6, tabla de la Marca) para un barco: velocidad a vela escalada desde un barco de 5 Hp/día,
 * los remos no dependen del viento. Devuelve { roll, key, factor, lost, flood, sailing }.
 *  - factor: multiplica la velocidad de ese día (1 = la normal del barco).
 *  - lost / flood: % de perder el rumbo y de inundarse (sólo a vela; con temporal, también a remo).
 */
export function windFor(ship, roll) {
  const T = SHIP_TYPES[ship?.type] ?? {};
  const sail = n0(T.sail), oars = n0(T.oars);
  const r = Math.max(2, Math.min(12, Math.round(n0(roll)) || 2));
  const [key, lost, flood, hp5] = WIND[r];
  if (!sail) return { roll: r, key, factor: 1, lost: 0, flood: r >= 11 ? Math.round(flood / 2) : 0, sailing: false };
  const sailHp = hp5 * sail / 5;
  const best = Math.max(sailHp, oars);
  const sailing = sailHp > oars;
  return { roll: r, key, factor: Math.round(best / sail * 100) / 100, lost: sailing ? lost : 0, flood: sailing ? flood : Math.round(flood / 2), sailing };
}

export async function setActiveShip(id) { await game.settings.set(MODULE_ID, "activeShip", id || ""); }

export async function addUpgrade(shipId, key, { free = false } = {}) {
  const list = getList("ships");
  const s = list.find(x => x.id === shipId);
  const u = SHIP_UPGRADES[key];
  if (!s || !u) throw new Error(t("Errors.NotFound"));
  const st = shipStats(s);
  if (st.used + u.points > st.points) throw new Error(t("Ship.NoPoints"));
  const owner = game.actors.get(s.ownerId);
  if (!free && owner) {
    const A = adapter();
    if (A.getFunds(owner) + 0.001 < u.cost) throw new Error(t("Errors.NotEnoughFunds"));
    await A.adjustFunds(owner, -u.cost);
  }
  (s.upgrades ??= []).push(key);
  await saveList("ships", list);
  return s;
}
export async function removeUpgrade(shipId, index) {
  const list = getList("ships");
  const s = list.find(x => x.id === shipId);
  if (!s) return;
  s.upgrades.splice(index, 1);
  await saveList("ships", list);
}

/** Daña el casco; por debajo del umbral no hace nada (golpes menores). */
export async function damageShip(shipId, amount) {
  const list = getList("ships");
  const s = list.find(x => x.id === shipId);
  if (!s) return null;
  const st = shipStats(s);
  const dmg = n0(amount) < st.threshold ? 0 : n0(amount);
  s.hp = Math.max(0, n0(s.hp) - dmg);
  await saveList("ships", list);
  return { hp: s.hp, dmg, sunk: s.hp <= 0 };
}

/** Coste de reparar todo el casco: gratis con muelles; si no, 1 % del valor del barco por punto que falta. */
export function repairCost(s) {
  const st = shipStats(s);
  const missing = Math.max(0, st.maxHp - n0(s.hp));
  if (!missing) return 0;
  if (hasDocks()) return 0;
  return Math.ceil((SHIP_TYPES[s.type]?.cost ?? 0) * 0.01 * missing / Math.max(1, st.maxHp) * 10);
}
function hasDocks() {
  try {
    const rooms = getList("rooms");
    return getList("holdings").some(h => h.status === "active" && (h.rooms ?? []).some(r => r.status !== "building" && rooms.find(d => d.id === r.roomId)?.perk === "docks"));
  } catch { return false; }
}
export async function repairShip(shipId) {
  const list = getList("ships");
  const s = list.find(x => x.id === shipId);
  if (!s) return 0;
  const cost = repairCost(s);
  const owner = game.actors.get(s.ownerId);
  if (cost && owner) {
    const A = adapter();
    if (A.getFunds(owner) + 0.001 < cost) throw new Error(t("Errors.NotEnoughFunds"));
    await A.adjustFunds(owner, -cost);
  }
  s.hp = shipStats(s).maxHp;
  await saveList("ships", list);
  return cost;
}

/** Simulación: sueldos de la tripulación por periodo (los mismos días que los edificios). */
export async function shipsTick(days) {
  if (!enabled("ships") || !opt("ships.crewWages")) return [];
  const list = getList("ships");
  const A = adapter();
  const every = n0(setting("buildingPeriodDays")) || 7;
  const lines = [];
  for (const s of list) {
    const n = periods(s, days, every);
    for (let i = 0; i < n; i++) {
      const wages = Math.round(n0(s.crew) * n0(s.wage));
      if (!wages) continue;
      const owner = game.actors.get(s.ownerId);
      if (owner && A.getFunds(owner) + 0.001 >= wages) {
        await A.adjustFunds(owner, -wages);
        s.morale = Math.min(3, n0(s.morale) + 1);
        lines.push(t("Ship.Paid", { name: escapeHTML(s.name), amount: A.formatMoney(wages) }));
      } else if (owner) {
        s.morale = Math.max(0, n0(s.morale) - 1);
        lines.push(t("Ship.Unpaid", { name: escapeHTML(s.name) }));
      }
    }
  }
  await saveList("ships", list);
  for (const l of lines) await logActivity("building", l);
  return lines;
}

export function shipsView() {
  const A = adapter();
  const active = setting("activeShip");
  const L = lang();
  return getList("ships").map(s => {
    const st = shipStats(s);
    const T = SHIP_TYPES[s.type] ?? {};
    return {
      ...s, ...st, typeName: shipName(s.type, L), active: s.id === active,
      hpPct: Math.round(Math.max(0, Math.min(1, n0(s.hp) / Math.max(1, st.maxHp))) * 100),
      owner: game.actors.get(s.ownerId)?.name ?? "",
      repair: n0(s.hp) < st.maxHp ? A.formatMoney(repairCost(s)) : "",
      free: st.points - st.used,
      upgradeList: (s.upgrades ?? []).map((k, i) => ({ i, key: k, name: t(`Ship.Up.${k}`) })),
      upgradeOptions: opt("ships.upgrades") ? Object.entries(SHIP_UPGRADES).filter(([, u]) => u.points <= st.points - st.used).map(([k, u]) => ({ value: k, label: `${t(`Ship.Up.${k}`)} · ${A.formatMoney(u.cost)}` })) : [],
      morale: n0(s.morale), lowMorale: n0(s.morale) <= 0, typeCost: A.formatMoney(T.cost ?? 0)
    };
  });
}

export const shipTypeOptions = () => Object.keys(SHIP_TYPES).map(k => ({ value: k, label: shipName(k, lang()) }));
