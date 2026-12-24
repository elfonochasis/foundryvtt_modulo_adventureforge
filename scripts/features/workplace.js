/**
 * Lugar de trabajo: dónde se fabrica cambia la dificultad.
 *  - A la intemperie +4, en un campamento +2, en un taller 0, en un taller de maestro −2.
 *  - El taller de maestro existe si en el territorio del grupo (o en un edificio del personaje) hay una estancia
 *    que lo dé para ese oficio (por ejemplo, Herrería para la herrería). Así las fortalezas sirven para algo.
 * Idea de los fuegos de cocina y talleres de los manuales de oficios; valores propios.
 */
import { t, setting, MODULE_ID } from "../core/utils.js";
import { getList } from "../core/store.js";
import { opt } from "../core/features.js";

export const WORKPLACES = { field: 4, camp: 2, workshop: 0, master: -2 };
const scale = v => Math.round(v * (Number(setting("dcScale")) || 1));

/** Estancias activas que dan una ventaja (perk) a un actor o al grupo. */
export function roomPerks({ actorId = null, territoryId = null } = {}) {
  const rooms = getList("rooms");
  const out = new Set();
  for (const h of getList("holdings")) {
    if (h.status !== "active") continue;
    if (!(h.ownerId && actorId && h.ownerId === actorId) && !(territoryId && h.territoryId === territoryId) && !(!h.ownerId && !h.territoryId)) continue;
    for (const r of h.rooms ?? []) {
      if (r.status && r.status !== "active") continue;
      const def = rooms.find(x => x.id === r.roomId);
      if (def?.perk) out.add(def.perk);
    }
  }
  return out;
}

/** Ventajas de las estancias del grupo: edificios de cualquier personaje del grupo o del territorio donde está. */
export function partyPerks() {
  const out = new Set(roomPerks({ territoryId: partyTerritoryId() }));
  const ids = (game.actors ?? []).filter(a => a.hasPlayerOwner).map(a => a.id);
  for (const id of ids) for (const p of roomPerks({ actorId: id })) out.add(p);
  return opt("buildings.rooms") ? out : new Set();
}

export function partyTerritoryId() {
  try { return (setting("party") ?? {}).territoryId || null; } catch { return null; }
}

/** Lugares disponibles para un oficio; el de maestro solo si hay estancia que lo dé. */
export function workplaceOptions(actor, profKey, current = "workshop") {
  const perks = roomPerks({ actorId: actor?.id, territoryId: partyTerritoryId() });
  const master = profKey === "*" ? [...perks].some(p => p.startsWith("workshop:")) : !!profKey && perks.has(`workshop:${profKey}`);
  return Object.keys(WORKPLACES).filter(k => k !== "master" || master).map(k => ({ value: k, label: t(`Workplace.${k}`), mod: scale(WORKPLACES[k]), selected: k === current }));
}

/** Modificador a la dificultad del lugar elegido (0 si la característica está apagada). */
export function workplaceMod(key, actor = null, profKey = "") {
  if (!opt("crafting.workplace")) return 0;
  if (key === "master" && !workplaceOptions(actor, profKey).some(o => o.value === "master")) return 0;
  return scale(WORKPLACES[key] ?? 0);
}

export const currentWorkplace = () => { try { return game.settings.get(MODULE_ID, "workplace") || "workshop"; } catch { return "workshop"; } };
