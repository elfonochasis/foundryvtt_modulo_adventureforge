/* Viajes: días de marcha según ritmo y terreno, raciones y encuentros aleatorios */
import { t, escapeHTML, secondsPerDay, randomId, setting } from "../core/utils.js";
import { chat, logActivity, callPost } from "../core/events.js";
import { getList } from "../core/store.js";
import { countByName, consumeByName } from "./forge.js";

export function newTerrain() {
  return { id: randomId(), name: t("Travel.NewTerrain"), speed: 1, chance: 15, table: "" };
}

export const PACES = { slow: 0.75, normal: 1, fast: 1.33 };

/**
 * Simula un viaje (sólo GM).
 * @param {object} o { distance, perDay, pace, terrainId, actorIds, ration, rationsPerDay, advanceTime }
 */
export async function travel(o) {
  const terrains = getList("terrains");
  const terrain = terrains.find(x => x.id === o.terrainId) ?? { name: "—", speed: 1, chance: 0, table: "" };
  const speed = (Number(o.perDay) || 30) * (PACES[o.pace] ?? 1) * (Number(terrain.speed) || 1);
  const days = Math.max(1, Math.ceil((Number(o.distance) || 0) / speed));
  const actors = (o.actorIds ?? []).map(id => game.actors.get(id)).filter(Boolean);
  const table = terrain.table ? await fromUuid(terrain.table) : null;
  const log = [];
  for (let d = 1; d <= days; d++) {
    const notes = [];
    // Raciones
    if (o.ration) {
      for (const a of actors) {
        const need = Number(o.rationsPerDay) || 1;
        if (countByName(a, o.ration) >= need) await consumeByName(a, o.ration, need);
        else notes.push(t("Travel.Hungry", { actor: escapeHTML(a.name) }));
      }
    }
    // Encuentros
    const roll = Math.ceil(Math.random() * 100);
    if (roll <= (Number(terrain.chance) || 0)) {
      notes.push(`<strong>${t("Travel.Encounter")}</strong> (${roll})`);
      if (table) await table.draw();
    }
    log.push(`<li><strong>${t("Travel.Day", { n: d })}</strong>${notes.length ? `: ${notes.join("; ")}` : ""}</li>`);
  }
  if (o.advanceTime && game.user.isGM) await game.time.advance(days * secondsPerDay());
  const html = `<h3><i class="fa-solid fa-route"></i> ${t("Travel.Summary", { days, distance: o.distance, unit: setting("distanceUnit") || "km" })}</h3>
    <p>${escapeHTML(terrain.name)} · ${t(`Travel.Pace.${o.pace}`)}</p><ol class="af-travel-log">${log.join("")}</ol>`;
  await chat(html);
  await logActivity("travel", t("Travel.Summary", { days, distance: o.distance, unit: setting("distanceUnit") || "km" }));
  callPost("travel", { days, terrain, actors });
  return days;
}
