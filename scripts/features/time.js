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
import { realmsTick } from "./realms.js";
import { kingdomTick } from "./kingdom.js";
import { guildsTick } from "./guilds.js";
import { siegesTick } from "./sieges.js";
import { festivalsTick } from "./festivals.js";
import { injuriesTick } from "./injuries.js";
import { shipsTick } from "./ships.js";
import { familiesTick } from "./families.js";
import { mailTick } from "./mail.js";
import { spoilageTick, rumorsTick } from "./timeflow.js";
import { armiesTick } from "./armies.js";
import { threatsTick } from "./threats.js";
import { refreshApps, setting, setSetting, worldTime, secondsPerDay, t, escapeHTML, formatGameDate, promptForm } from "../core/utils.js";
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
    // Correo y perecederos: se comprueban con cada cambio de hora
    await mailTick();
    const rotted = await spoilageTick();
    if (rotted.length) await chat(`<ul>${rotted.map(l => `<li>${l}</li>`).join("")}</ul>`, { whisperGM: true });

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
  lines.push(...(await armiesTick(days)));
  lines.push(...(await threatsTick(days)));
  lines.push(...(await realmsTick(days)));
  lines.push(...(await kingdomTick(days)));
  lines.push(...(await guildsTick(days)));
  lines.push(...(await siegesTick(days)));
  lines.push(...(await festivalsTick(days)));
  lines.push(...(await injuriesTick(days)));
  lines.push(...(await shipsTick(days)));
  lines.push(...(await familiesTick(days)));
  lines.push(...(await rumorsTick(days)));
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

/** Diálogo «Resolver días» (panel, buscador rápido y API). */
export async function promptResolve() {
  if (!game.user.isGM) return;
  const res = await promptForm(t("Sim.Resolve"), `
    <p>${t("Sim.ResolveHint")}</p>
    <div class="form-group"><label>${t("Sim.Days")}</label><input type="number" name="days" min="1" value="7"></div>
    <div class="form-group"><label class="af-check"><input type="checkbox" name="moveClock"> ${t("Sim.MoveClock")}</label></div>`, t("Sim.Resolve"));
  if (res) await resolveBetweenSessions(Math.max(1, Number(res.days) || 1), { moveClock: !!res.moveClock });
}
