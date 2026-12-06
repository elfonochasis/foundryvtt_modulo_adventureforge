/* Paso del tiempo de juego: encargos, reabastecimiento, intereses y plazos */
import { isResponsibleGM } from "../core/socket.js";
import { enabled } from "../core/features.js";
import { forgeActors, forgeData, restockDue } from "./forge.js";
import { restockShop, deliverOrders } from "./shops.js";
import { bankTick } from "./bank.js";
import { checkDeadlines } from "./quests.js";
import { refreshApps } from "../core/utils.js";

let timer = null;

export function onWorldTime() {
  if (!isResponsibleGM()) return;
  clearTimeout(timer);
  timer = setTimeout(processTime, 750);
}

export async function processTime() {
  try {
    if (enabled("shops")) {
      await deliverOrders();
      for (const shop of forgeActors("shop")) {
        if (restockDue(forgeData(shop))) await restockShop(shop, { silent: true });
      }
    }
    if (enabled("bank")) await bankTick();
    if (enabled("quests")) await checkDeadlines();
  } catch (err) {
    console.warn("Adventure Forge | tiempo", err);
  }
  refreshApps("time");
}
