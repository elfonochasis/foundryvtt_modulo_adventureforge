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
import { estatesTick } from "./estates.js";
import { armiesTick } from "./armies.js";
import { threatsTick } from "./threats.js";
import { livingTick, afterTurn } from "./living.js";
import { SIM, refreshApps, setting, setSetting, worldTime, secondsPerDay, t, escapeHTML, formatGameDate, promptForm } from "../core/utils.js";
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
/** Categorías del informe de turno, con su icono. */
export const REPORT_CATS = {
  economy: "fa-scale-balanced", buildings: "fa-city", clocks: "fa-hourglass-half", resources: "fa-cubes", armies: "fa-shield-halved",
  threats: "fa-skull", realms: "fa-chess-rook", kingdom: "fa-crown", guilds: "fa-people-group", sieges: "fa-tower-observation",
  festivals: "fa-masks-theater", injuries: "fa-user-injured", ships: "fa-sailboat", families: "fa-people-roof", rumors: "fa-comments", estates: "fa-wheat-awn", living: "fa-seedling"
};

/**
 * Simulación de N días. Devuelve las líneas (como siempre) y guarda un informe por categorías, al estilo
 * de los avisos de fin de turno de los juegos de estrategia, que se puede revisar en «Informe del turno».
 */
export async function runSimulation(days, { seed = null } = {}) {
  const { withSeed, currentSeed, newSeed } = await import("./forecast.js");
  // Azar fijado: la previsión y la simulación real usan la misma semilla (ajuste «simSeedLock»)
  const lock = setting("simSeedLock") !== false;
  const useSeed = seed ?? (lock && game.user?.isGM ? await currentSeed() : null);
  const steps = [
    ["economy", economyTick], ["buildings", buildingsTick], ["clocks", clocksTick], ["resources", resourcesTick], ["armies", armiesTick],
    ["threats", threatsTick], ["realms", realmsTick], ["kingdom", kingdomTick], ["guilds", guildsTick], ["sieges", siegesTick],
    ["festivals", festivalsTick], ["injuries", injuriesTick], ["ships", shipsTick], ["families", familiesTick], ["rumors", rumorsTick], ["estates", estatesTick], ["living", livingTick]
  ];
  const lines = [];
  const sections = [];
  const exec = async () => {
    for (const [cat, fn] of steps) {
      let out = [];
      try { out = (await fn(days)) ?? []; } catch (err) { console.error(`Adventure Forge | ${cat}`, err); }
      if (out.length) { lines.push(...out); sections.push({ cat, icon: REPORT_CATS[cat], lines: out }); }
    }
  };
  if (useSeed) await withSeed(useSeed, exec); else await exec();
  lines.sections = sections;
  if (SIM.dry) return lines;
  if (useSeed && game.user?.isGM) await setSetting("simSeed", newSeed());
  if (game.user?.isGM) {
    try {
      const prev = setting("turnReports") ?? [];
      const report = { id: foundry.utils.randomID(), num: (prev[0]?.num ?? prev.length) + 1, days, at: worldTime(), date: formatGameDate(), sections };
      await game.settings.set("adventure-forge", "turnReports", [report, ...prev].slice(0, 12));
      await afterTurn(sections, { days, num: report.num });
      if (setting("turnReportAuto") && sections.length) (await import("../apps/turn-report.js")).TurnReport.open();
      if (sections.length) (await import("../core/banner.js")).turnBanner(days, sections);
    } catch (err) { console.warn("Adventure Forge | informe", err); }
  }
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
