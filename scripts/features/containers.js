/* Contenedores: cerraduras (varias, con herramienta o llave), trampas, mímicos, capacidad, ocultos y botín */
import { t, setting, escapeHTML, randomId, resolveActor, promptQty, getSpeaker, isForge } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { callPre, callPost, logChat, chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import {
  forgeData, flagPath, getForge, getOwnedActor, getOwnedItem, giveItem, takeItem, cleanItemData, makeEntry, mergeEntry,
  setContainerImage, deleteForgeTokens, countByName
} from "./forge.js";

const nm = s => `<strong>${escapeHTML(s)}</strong>`;

/* ================= Trampas ================= */

/** GM: anuncia la trampa y deja pendiente la salvación del personaje. */
async function prepareTrap(cActor, c, actor, { persist = true } = {}) {
  const trap = c.trap;
  let html = `<h3><i class="fa-solid fa-burst"></i> ${escapeHTML(trap.name || t("Trap.Default"))}</h3>`;
  if (trap.description) html += `<p>${trap.description}</p>`;
  await chat(html);
  const token = randomId();
  if (persist) {
    trap.detected = true;
    if (!trap.rearm) trap.armed = false;
  }
  trap.pending = { ...(trap.pending ?? {}), [token]: { actorId: actor?.id ?? null } };
  await cActor.update({ [flagPath("container", "trap")]: trap });
  callPost("trapTriggered", { container: cActor, actor });
  return { token, saveCheck: trap.saveCheck, saveDC: trap.saveDC, name: trap.name || t("Trap.Default"), hasDamage: !!trap.damage };
}

registerHandler("trapDamage", async ({ containerUuid, actorUuid, token, saved }, user) => {
  const cActor = await getForge(containerUuid, "container");
  const c = forgeData(cActor);
  const pend = c.trap.pending?.[token];
  if (!pend) throw new Error(t("Errors.NotFound"));
  const actor = actorUuid ? await resolveActor(actorUuid) : null;
  if (actor && !user.isGM && !actor.testUserPermission(user, "OWNER")) throw new Error(t("Errors.NotOwner"));
  await cActor.update({ [flagPath("container", `trap.pending.-=${token}`)]: null });
  if (!c.trap.damage) return;
  const roll = await new Roll(String(c.trap.damage), actor?.getRollData?.() ?? {}).evaluate();
  let dmg = roll.total;
  if (saved) dmg = c.trap.halfOnSave ? Math.floor(dmg / 2) : 0;
  await roll.toMessage({ speaker: getSpeaker(null), flavor: `<strong>${t("Trap.Damage")}</strong>${saved ? ` (${t("Trap.Saved")})` : ""}` });
  if (actor && dmg > 0 && (await adapter().applyDamage(actor, dmg))) {
    await chat(t("Chat.TrapDamage", { actor: nm(actor.name), dmg }), { actor });
  }
});

/** Cliente: salvación del jugador y daño. */
async function resolveTrapClient(cActor, actor, info) {
  if (!info?.token) return;
  let saved = false;
  if (actor && info.saveCheck !== "none") {
    const r = await adapter().rollCheck(actor, info.saveCheck, { dc: info.saveDC, flavor: t("Trap.Save"), purpose: "save" });
    saved = r?.success === true;
  }
  await call("trapDamage", { containerUuid: cActor.uuid, actorUuid: actor?.uuid ?? null, token: info.token, saved });
}

/* ================= Cerraduras ================= */

registerHandler("unlock", async ({ containerUuid, actorUuid, useKey, success }, user) => {
  const cActor = await getForge(containerUuid, "container");
  const actor = await getOwnedActor(actorUuid, user);
  const c = forgeData(cActor);
  if (!c.locked) return { unlocked: true };
  const key = c.lock.key?.trim();
  if (useKey) {
    if (!key || countByName(actor, key) < 1) throw new Error(t("Errors.NoKey"));
    await cActor.update({ [flagPath("container", "locked")]: false, [flagPath("container", "lock.progress")]: 0 });
    await chat(t("Chat.KeyUsed", { actor: nm(actor.name), name: nm(cActor.name) }), { actor });
    return { unlocked: true };
  }
  if (c.lock.check === "none") throw new Error(t("Errors.NeedsKey"));
  if (c.lock.tool && countByName(actor, c.lock.tool) < 1) throw new Error(t("Errors.NeedsTool", { tool: c.lock.tool }));
  if (success !== false) {
    const progress = (c.lock.progress || 0) + 1;
    const done = progress >= (c.lock.count || 1);
    await cActor.update({ [flagPath("container", "locked")]: !done, [flagPath("container", "lock.progress")]: done ? 0 : progress });
    if (!done) await chat(t("Chat.LockProgress", { actor: nm(actor.name), n: progress, total: c.lock.count }), { actor });
    else await chat(t("Chat.Unlocked", { actor: nm(actor.name), name: nm(cActor.name) }), { actor });
    return { unlocked: done };
  }
  if (c.trap.enabled && c.trap.armed && c.trap.onFailedUnlock) return { unlocked: false, trap: await prepareTrap(cActor, c, actor) };
  return { unlocked: false };
});

registerHandler("detectTrap", async ({ containerUuid, actorUuid, success }, user) => {
  const cActor = await getForge(containerUuid, "container");
  const actor = await getOwnedActor(actorUuid, user);
  const c = forgeData(cActor);
  const found = c.trap.enabled && c.trap.armed && success !== false;
  if (found) {
    await cActor.update({ [flagPath("container", "trap.detected")]: true });
    await chat(t("Chat.TrapFound", { actor: nm(actor.name), trap: nm(c.trap.name || t("Trap.Default")) }), { actor });
  } else {
    await chat(t("Chat.NoTrapFound", { actor: nm(actor.name) }), { actor });
  }
  return { found };
});

registerHandler("disarmTrap", async ({ containerUuid, actorUuid, success }, user) => {
  const cActor = await getForge(containerUuid, "container");
  const actor = await getOwnedActor(actorUuid, user);
  const c = forgeData(cActor);
  if (!c.trap.enabled || !c.trap.armed || (!c.trap.detected && !user.isGM)) throw new Error(t("Errors.NoTrapKnown"));
  if (success !== false) {
    await cActor.update({ [flagPath("container", "trap.armed")]: false });
    await chat(t("Chat.TrapDisarmed", { actor: nm(actor.name) }), { actor });
    return { disarmed: true };
  }
  if (c.trap.onFailedDisarm) return { disarmed: false, trap: await prepareTrap(cActor, c, actor) };
  return { disarmed: false };
});

/* ================= Abrir / cerrar ================= */

async function springMimic(cActor, c) {
  const monster = await resolveActor(c.mimic.actorUuid);
  if (!monster) return false;
  for (const scene of game.scenes) {
    const tokens = scene.tokens.filter(tk => tk.actorId === cActor.id);
    for (const tk of tokens) {
      const td = await monster.getTokenDocument({ x: tk.x, y: tk.y, hidden: false });
      await scene.createEmbeddedDocuments("Token", [td.toObject()]);
    }
    if (tokens.length) await scene.deleteEmbeddedDocuments("Token", tokens.map(tk => tk.id));
  }
  await chat(`<h3><i class="fa-solid fa-teeth-open"></i> ${t("Chat.Mimic", { name: escapeHTML(cActor.name) })}</h3>`);
  return true;
}

registerHandler("open", async ({ containerUuid, actorUuid }, user) => {
  const cActor = await getForge(containerUuid, "container");
  const actor = actorUuid ? await getOwnedActor(actorUuid, user) : null;
  const c = forgeData(cActor);
  if (c.opened) return { opened: true };
  if (c.locked && !user.isGM) throw new Error(t("Errors.Locked"));
  const ctx = { container: cActor, actor, user };
  if (!callPre("openContainer", ctx)) throw new Error(t("Errors.Cancelled"));
  if (c.mimic.enabled && c.mimic.actorUuid) {
    await springMimic(cActor, c);
    return { mimic: true };
  }
  let trap = null;
  if (c.trap.enabled && c.trap.armed && actor) trap = await prepareTrap(cActor, c, actor);
  await cActor.update({ [flagPath("container", "opened")]: true, [flagPath("container", "locked")]: false });
  await setContainerImage(cActor, true);
  if (actor) await logChat(t("Chat.Opened", { actor: nm(actor.name), name: nm(cActor.name) }), { actor });
  callPost("openContainer", ctx);
  return { opened: true, trap };
});

registerHandler("closeContainer", async ({ containerUuid }, user) => {
  if (!user.isGM) throw new Error(t("Errors.GMOnly"));
  const cActor = await getForge(containerUuid, "container");
  const c = forgeData(cActor);
  await cActor.update({
    [flagPath("container", "opened")]: false,
    [flagPath("container", "locked")]: c.lock.enabled && c.lock.relock ? true : c.locked
  });
  await setContainerImage(cActor, false);
});

registerHandler("testTrap", async ({ containerUuid, actorUuid }, user) => {
  if (!user.isGM) throw new Error(t("Errors.GMOnly"));
  const cActor = await getForge(containerUuid, "container");
  const actor = actorUuid ? await resolveActor(actorUuid) : null;
  return { trap: await prepareTrap(cActor, forgeData(cActor), actor, { persist: false }) };
});

/* ================= Coger / guardar ================= */

async function afterTake(cActor, c) {
  if (c.deleteWhenEmpty && !c.entries.length && !(c.currency > 0)) {
    await deleteForgeTokens(cActor);
    await cActor.delete();
    return true;
  }
  return false;
}

registerHandler("take", async ({ containerUuid, entryId, qty, actorUuid, all }, user) => {
  const A = adapter();
  const cActor = await getForge(containerUuid, "container");
  const actor = await getOwnedActor(actorUuid, user);
  const c = forgeData(cActor);
  if (!c.opened && !user.isGM) throw new Error(t("Errors.NotOpen"));
  const targets = all ? [...c.entries] : c.entries.filter(e => e.id === entryId);
  if (!targets.length && !(all && c.currency > 0)) throw new Error(t("Errors.NotFound"));
  const ctx = { container: cActor, actor, user, entries: targets, all };
  if (!callPre("take", ctx)) throw new Error(t("Errors.Cancelled"));
  const taken = [];
  for (const entry of targets) {
    const n = all ? entry.qty : Math.min(Math.max(1, Math.floor(qty) || 1), entry.qty);
    if (n <= 0 || !entry.data) continue;
    await giveItem(actor, entry.data, n);
    entry.qty -= n;
    taken.push(`${n}× ${escapeHTML(entry.name)}`);
  }
  c.entries = c.entries.filter(e => e.qty > 0);
  const update = { [flagPath("container", "entries")]: c.entries };
  if (all && c.currency > 0) {
    await A.adjustFunds(actor, c.currency);
    taken.push(A.formatMoney(c.currency));
    c.currency = 0;
    update[flagPath("container", "currency")] = 0;
  }
  await cActor.update(update);
  if (taken.length) {
    await logChat(t("Chat.Took", { actor: nm(actor.name), items: taken.join(", "), name: nm(cActor.name) }), { actor });
    await logActivity("loot", t("Chat.Took", { actor: escapeHTML(actor.name), items: taken.join(", "), name: escapeHTML(cActor.name) }));
  }
  callPost("take", ctx);
  await afterTake(cActor, c);
});

registerHandler("takeCurrency", async ({ containerUuid, actorUuid }, user) => {
  const A = adapter();
  const cActor = await getForge(containerUuid, "container");
  const actor = await getOwnedActor(actorUuid, user);
  const c = forgeData(cActor);
  if (!c.opened && !user.isGM) throw new Error(t("Errors.NotOpen"));
  if (!(c.currency > 0)) return;
  await A.adjustFunds(actor, c.currency);
  await cActor.update({ [flagPath("container", "currency")]: 0 });
  await logChat(t("Chat.Took", { actor: nm(actor.name), items: A.formatMoney(c.currency), name: nm(cActor.name) }), { actor });
  c.currency = 0;
  await afterTake(cActor, c);
});

registerHandler("deposit", async ({ containerUuid, itemUuid, qty }, user) => {
  const A = adapter();
  const cActor = await getForge(containerUuid, "container");
  const item = await getOwnedItem(itemUuid, user);
  const c = forgeData(cActor);
  if (!user.isGM && (!c.allowDeposit || !c.opened)) throw new Error(t("Errors.NoDeposit"));
  qty = Math.min(Math.max(1, Math.floor(qty) || 1), A.getQuantity(item));
  const data = cleanItemData(item);
  // Capacidad
  if (c.capacity.items > 0 && !c.entries.some(e => e.name === data.name) && c.entries.length >= c.capacity.items) throw new Error(t("Errors.Full"));
  if (c.capacity.weight > 0) {
    const w = c.entries.reduce((s, e) => s + A.weight(e.data ?? {}) * e.qty, 0) + A.weight(data) * qty;
    if (w > c.capacity.weight) throw new Error(t("Errors.TooHeavy"));
  }
  const name = item.name;
  const actor = item.parent;
  await takeItem(item, qty);
  mergeEntry(c.entries, makeEntry(data, { qty }));
  await cActor.update({ [flagPath("container", "entries")]: c.entries });
  await logChat(t("Chat.Deposited", { actor: nm(actor.name), qty, item: nm(name), name: nm(cActor.name) }), { actor });
});

/* ================= Contenedores ocultos ================= */

registerHandler("searchArea", async ({ actorUuid, tokenUuid, total, success }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const tokenDoc = await fromUuid(tokenUuid);
  if (!tokenDoc?.parent) throw new Error(t("Errors.NoToken"));
  const scene = tokenDoc.parent;
  const radius = Number(setting("searchRadius")) || 10;
  const gridDist = scene.grid.distance || 1, gridSize = scene.grid.size || 100;
  const center = t2 => ({ x: t2.x + (t2.width * gridSize) / 2, y: t2.y + (t2.height * gridSize) / 2 });
  const me = center(tokenDoc);
  const found = [];
  for (const tk of scene.tokens) {
    if (!tk.hidden || !tk.actor || isForge(tk.actor) !== "container") continue;
    const c = forgeData(tk.actor);
    if (c.hiddenDC === null || c.hiddenDC === undefined) continue;
    const p = center(tk);
    const dist = (Math.hypot(p.x - me.x, p.y - me.y) / gridSize) * gridDist;
    if (dist > radius) continue;
    const ok = Number.isFinite(total) && total !== null ? total >= c.hiddenDC : success === true;
    if (ok) found.push(tk);
  }
  if (found.length) {
    await scene.updateEmbeddedDocuments("Token", found.map(tk => ({ _id: tk.id, hidden: false })));
    await chat(t("Chat.FoundHidden", { actor: nm(actor.name), items: found.map(tk => escapeHTML(tk.name)).join(", ") }), { actor });
  } else {
    await chat(t("Chat.FoundNothing", { actor: nm(actor.name) }), { actor });
  }
  return { found: found.length };
});

/* ================= Cliente ================= */

export async function clientUnlock(cActor, actor) {
  const c = forgeData(cActor);
  const key = c.lock.key?.trim();
  if (key && countByName(actor, key) > 0) return call("unlock", { containerUuid: cActor.uuid, actorUuid: actor.uuid, useKey: true });
  if (c.lock.tool && countByName(actor, c.lock.tool) < 1) return ui.notifications.warn(t("Errors.NeedsTool", { tool: c.lock.tool }));
  if (c.lock.check === "none") return ui.notifications.warn(t("Errors.NeedsKey"));
  const r = await adapter().rollCheck(actor, c.lock.check, { dc: c.lock.dc, flavor: t("Container.PickLock", { name: cActor.name }), purpose: "lock" });
  if (!r) return null;
  const res = await call("unlock", { containerUuid: cActor.uuid, actorUuid: actor.uuid, success: r.success });
  if (res?.trap) await resolveTrapClient(cActor, actor, res.trap);
  return res;
}

export async function clientDetect(cActor, actor) {
  const c = forgeData(cActor);
  const r = await adapter().rollCheck(actor, c.trap.detectCheck, { dc: c.trap.detectDC, flavor: t("Container.SearchTraps", { name: cActor.name }), purpose: "detect" });
  if (!r) return null;
  return call("detectTrap", { containerUuid: cActor.uuid, actorUuid: actor.uuid, success: r.success });
}

export async function clientDisarm(cActor, actor) {
  const c = forgeData(cActor);
  const r = await adapter().rollCheck(actor, c.trap.disarmCheck, { dc: c.trap.disarmDC, flavor: t("Container.Disarm", { name: cActor.name }), purpose: "disarm" });
  if (!r) return null;
  const res = await call("disarmTrap", { containerUuid: cActor.uuid, actorUuid: actor.uuid, success: r.success });
  if (res?.trap) await resolveTrapClient(cActor, actor, res.trap);
  return res;
}

export async function clientOpen(cActor, actor) {
  const res = await call("open", { containerUuid: cActor.uuid, actorUuid: actor?.uuid ?? null });
  if (res?.trap) await resolveTrapClient(cActor, actor, res.trap);
  return res;
}

export async function clientTestTrap(cActor, actor) {
  const res = await call("testTrap", { containerUuid: cActor.uuid, actorUuid: actor?.uuid ?? null });
  if (res?.trap) await resolveTrapClient(cActor, actor, res.trap);
}

export async function clientTake(cActor, actor, entry) {
  const qty = entry.qty > 1 ? await promptQty({ title: t("Container.TakeTitle", { item: entry.name }), max: entry.qty }) : 1;
  if (!qty) return null;
  return call("take", { containerUuid: cActor.uuid, entryId: entry.id, qty, actorUuid: actor.uuid });
}

export async function clientDeposit(cActor, item) {
  const c = forgeData(cActor);
  if (!c.allowDeposit || !c.opened) return ui.notifications.warn(t("Errors.NoDeposit"));
  const qty = await promptQty({ title: t("Container.DepositTitle", { item: item.name }), max: adapter().getQuantity(item) });
  if (!qty) return null;
  return call("deposit", { containerUuid: cActor.uuid, itemUuid: item.uuid, qty });
}

/** Buscar contenedores ocultos alrededor del token controlado. */
export async function clientSearch() {
  const token = canvas?.tokens?.controlled?.[0];
  const actor = token?.actor;
  if (!actor || !actor.isOwner) return ui.notifications.warn(t("Errors.NoToken"));
  const r = await adapter().rollCheck(actor, "", { dc: null, flavor: t("Search.Flavor"), purpose: "search" });
  if (!r) return;
  return call("searchArea", { actorUuid: actor.uuid, tokenUuid: token.document.uuid, total: r.total, success: r.success });
}

