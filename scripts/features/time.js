/* Paso del tiempo de juego: encargos, reabastecimiento, intereses, plazos y simulación por días */
import { isResponsibleGM } from "../core/socket.js";
import { enabled } from "../core/features.js";
import { forgeActors, forgeData, restockDue } from "./forge.js";
import { restockShop, deliverOrders } from "./shops.js";
import { bankTick } from "./bank.js";
import { checkDeadlines } from "./quests.js";
import { economyTick } from "./economy-sim.js";
import { clocksTick } from "./clocks.js";
import { buildingsTick } from "./buildings.js";
import { resourcesTick } from "./resources.js";
import { refreshApps, setting, setSetting, worldTime, secondsPerDay, t, escapeHTML, formatGameDate } from "../core/utils.js";
import { chat } from "../core/events.js";

let timer = null;
let running = false;

export function onWorldTime() {
  if (!isResponsibleGM()) return;
  clearTimeout(timer);
  timer = setTimeout(processTime, 750);
}

export async function processTime() {
  if (running) return;
  running = true;
  try {
    if (enabled("shops")) {
      await deliverOrders();
      for (const shop of forgeActors("shop")) {
        if (restockDue(forgeData(shop))) await restockShop(shop, { silent: true });
      }
    }
    if (enabled("bank")) await bankTick();
    if (enabled("quests")) await checkDeadlines();

    // Simulación por días completos desde la última vez
    const state = setting("simState") ?? {};
    const now = worldTime();
    const spd = secondsPerDay();
    if (state.lastSim === undefined || state.lastSim === null || now < state.lastSim) {
      await setSetting("simState", { lastSim: now });
    } else {
      const days = Math.floor((now - state.lastSim) / spd);
      if (days >= 1) {
        await setSetting("simState", { lastSim: state.lastSim + days * spd });
        const lines = await runSimulation(days);
        if (lines.length && setting("meanwhileSummary")) await postMeanwhile(days, lines);
      }
    }
  } catch (err) {
    console.warn("Adventure Forge | tiempo", err);
  } finally {
    running = false;
  }
  refreshApps("time");
}

/** Ejecuta N días de simulación (economía, relojes y edificios) sin mover el reloj del mundo. */
export async function runSimulation(days) {
  const lines = [];
  lines.push(...(await economyTick(days)));
  lines.push(...(await buildingsTick(days)));
  lines.push(...(await clocksTick(days)));
  lines.push(...(await resourcesTick(days)));
  refreshApps("simulation");
  return lines;
}

export async function postMeanwhile(days, lines) {
  const html = `<h3><i class="fa-solid fa-hourglass-half"></i> ${t("Sim.Meanwhile", { days })}</h3><p><i class="fa-solid fa-calendar-days"></i> ${escapeHTML(formatGameDate())}</p><ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>`;
  return chat(html, { whisperGM: true });
}

/**
 * Resolución entre sesiones (GM): avanza N días de simulación.
 * Si moveClock, avanza el reloj del mundo y deja que el paso del tiempo lo resuelva todo.
 */
export async function resolveBetweenSessions(days, { moveClock = false } = {}) {
  days = Math.max(1, Math.floor(Number(days) || 1));
  if (moveClock) {
    await game.time.advance(days * secondsPerDay());
    return;
  }
  const lines = await runSimulation(days);
  await postMeanwhile(days, lines.length ? lines : [escapeHTML(t("Sim.Nothing"))]);
}
