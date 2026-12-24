/* Rumores: se compran en tiendas o se averiguan con una tirada */
import { t, escapeHTML, randomId } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity, callPost } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor } from "./forge.js";

export function newRumor() {
  return { id: randomId(), text: "", truth: "true", price: 0, check: "", dc: 12, source: "", location: "", public: false, revealedTo: [], createdAt: globalThis.game?.time?.worldTime ?? 0 };
}

export function knownRumors(actorIds) {
  // Los rumores viejos (opción «rumors.expire») solo los ve el GM
  return getList("rumors").filter(r => (r.public || r.revealedTo?.some(id => actorIds.includes(id))) && (game.user.isGM || !r.stale));
}

/** Rumores disponibles en una tienda que el actor todavía no conoce. */
export function shopRumors(shopActor, actor) {
  return getList("rumors").filter(r => r.source === shopActor.id && !r.public && !r.stale && !(actor && r.revealedTo?.includes(actor.id)));
}

async function reveal(rumorId, actor) {
  const list = getList("rumors");
  const r = list.find(x => x.id === rumorId);
  if (!r) throw new Error(t("Errors.NotFound"));
  r.revealedTo ??= [];
  if (!r.revealedTo.includes(actor.id)) r.revealedTo.push(actor.id);
  await saveList("rumors", list);
  const whisper = game.users.filter(u => u.isGM || actor.testUserPermission(u, "OWNER")).map(u => u.id);
  await ChatMessage.implementation.create({
    content: `<div class="adventure-forge af-chat af-rumor"><h3><i class="fa-solid fa-ear-listen"></i> ${t("Rumor.Heard")}</h3><p>«${escapeHTML(r.text)}»</p></div>`,
    whisper
  });
  await logActivity("rumor", t("Activity.Rumor", { actor: escapeHTML(actor.name) }));
  callPost("rumorRevealed", { rumor: r, actor });
}

registerHandler("buyRumor", async ({ rumorId, actorUuid }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const r = getList("rumors").find(x => x.id === rumorId);
  if (!r) throw new Error(t("Errors.NotFound"));
  const A = adapter();
  if (r.price > 0) {
    if (A.getFunds(actor) + 0.001 < r.price) throw new Error(t("Errors.NotEnoughFunds"));
    await A.adjustFunds(actor, -r.price);
  }
  await reveal(rumorId, actor);
});

registerHandler("investigateRumor", async ({ rumorId, actorUuid, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  if (success === false) {
    await chat(t("Rumor.Nothing", { actor: `<strong>${escapeHTML(actor.name)}</strong>` }), { actor });
    return { found: false };
  }
  await reveal(rumorId, actor);
  return { found: true };
});

export async function clientBuyRumor(rumor, actor) {
  return call("buyRumor", { rumorId: rumor.id, actorUuid: actor.uuid });
}

export async function clientInvestigate(rumor, actor) {
  const res = await adapter().rollCheck(actor, rumor.check, { dc: rumor.dc, flavor: t("Rumor.Investigate"), purpose: "rumor" });
  if (!res) return null;
  return call("investigateRumor", { rumorId: rumor.id, actorUuid: actor.uuid, success: res.success });
}
