/* Botín: tiradas de tablas (presupuesto, condiciones), generación, cadáveres saqueables y reparto */
import {
  MODULE_ID, t, setting, escapeHTML, round2, isForge, partyActors, promptForm, resolveActor
} from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { callPost, chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import {
  forgeData, flagPath, createForgeActor, placeToken, makeEntry, mergeEntry, giveItem, getForge, getOwnedActor
} from "./forge.js";

/* ================= Tablas ================= */

export function resultUuid(r) {
  if (r.documentUuid) return r.documentUuid;
  const coll = r.documentCollection, id = r.documentId;
  if (!coll || !id) return null;
  const pack = game.packs.get(coll);
  return pack ? `Compendium.${coll}.${pack.documentName}.${id}` : `${coll}.${id}`;
}

export function resultName(r) {
  return r.name || r.text || r.description || "";
}

export function partyLevel() {
  const party = partyActors();
  if (!party.length) return 1;
  return Math.round(party.reduce((s, a) => s + adapter().level(a), 0) / party.length);
}

/** Evalúa la condición de un resultado («@level >= 5»). */
export function conditionOk(expr) {
  if (!expr) return true;
  const src = String(expr).replace(/@level/g, String(partyLevel())).replace(/@party/g, String(partyActors().length));
  try { return !!Roll.safeEval(src); } catch { return true; }
}

async function qtyOf(r) {
  const qf = r.getFlag?.(MODULE_ID, "qty");
  if (!qf) return 1;
  try { return Math.max(1, (await new Roll(String(qf)).evaluate()).total); } catch { return 1; }
}

/**
 * Tira una tabla y devuelve { items:[{item, qty, rarity}], currency, value }.
 * Opciones: count (tiradas), budget (valor objetivo: sigue tirando hasta alcanzarlo).
 */
export async function drawLoot(table, count = 1, { budget = 0, maxDraws = 60 } = {}) {
  if (typeof table === "string") table = await fromUuid(table);
  if (!table) throw new Error(t("Errors.NotFound"));
  const A = adapter();
  const out = new Map();
  let currency = 0, value = 0, draws = 0;
  const target = budget > 0 ? Infinity : Math.max(1, count);
  while (draws < target && draws < maxDraws) {
    draws++;
    let results = [];
    for (let attempt = 0; attempt < 5; attempt++) {
      ({ results } = await table.draw({ displayChat: false }));
      if (results.every(r => conditionOk(r.getFlag?.(MODULE_ID, "condition")))) break;
    }
    for (const r of results) {
      const coins = r.getFlag?.(MODULE_ID, "currency");
      if (coins) {
        try {
          const c = Math.max(0, (await new Roll(String(coins)).evaluate()).total);
          currency += c; value += c;
        } catch { /* fórmula no válida */ }
        continue;
      }
      const uuid = resultUuid(r);
      if (!uuid) continue;
      const doc = await fromUuid(uuid);
      if (doc?.documentName !== "Item") continue;
      const qty = await qtyOf(r);
      value += A.getPrice(doc) * qty;
      const key = doc.uuid;
      if (out.has(key)) out.get(key).qty += qty;
      else out.set(key, { item: doc, qty, rarity: r.getFlag?.(MODULE_ID, "rarity") ?? "" });
    }
    if (budget > 0 && value >= budget) break;
  }
  return { items: [...out.values()], currency: round2(currency), value: round2(value) };
}

/** Simula N tiradas y devuelve la frecuencia de cada resultado (para el constructor de tablas). */
export function simulate(entries, n = 1000) {
  const total = entries.reduce((s, e) => s + Math.max(0, Number(e.weight) || 0), 0);
  const counts = Object.fromEntries(entries.map(e => [e.id, 0]));
  if (!total) return counts;
  for (let i = 0; i < n; i++) {
    let r = Math.random() * total;
    for (const e of entries) {
      r -= Math.max(0, Number(e.weight) || 0);
      if (r < 0) { counts[e.id]++; break; }
    }
  }
  return counts;
}

/** Presupuesto de botín sugerido según el nivel medio del grupo. */
export function suggestedBudget() {
  const lvl = partyLevel();
  const per = Number(setting("budgetPerLevel")) || 50;
  return lvl * per * Math.max(1, partyActors().length);
}

/**
 * Genera botín y lo envía a un destino: "new" → contenedor nuevo en la escena, "actor:<id>" → actor.
 */
export async function generateLoot({ tableUuid, count = 1, destination = "new", budget = 0 }) {
  const A = adapter();
  const table = await fromUuid(tableUuid);
  const { items, currency } = await drawLoot(table, count, { budget });
  if (!items.length && !currency) {
    ui.notifications.info(t("Notify.NoLoot"));
    return null;
  }
  const entries = [];
  for (const { item, qty, rarity } of items) {
    const e = mergeEntry(entries, makeEntry(item, { qty }));
    if (rarity) e.rarity = rarity;
  }
  // Maldiciones: los objetos mágicos (con rareza) pueden salir malditos
  try { const { maybeCurseEntries } = await import("./curses.js"); await maybeCurseEntries(entries.filter(e => e.rarity)); } catch (err) { console.warn(err); }
  let target;
  if (destination === "new") {
    target = await createForgeActor("container", { name: table.name, data: { entries, currency } });
    if (canvas?.ready) await placeToken(target);
  } else {
    target = game.actors.get(destination.replace("actor:", ""));
    if (!target) throw new Error(t("Errors.NotFound"));
    const kind = isForge(target);
    if (kind === "shop" || kind === "container") {
      const data = forgeData(target);
      for (const e of entries) mergeEntry(data.entries, e);
      const update = { [flagPath(kind, "entries")]: data.entries };
      if (kind === "container" && currency) update[flagPath("container", "currency")] = round2((data.currency || 0) + currency);
      await target.update(update);
    } else {
      for (const e of entries) await giveItem(target, e.data, e.qty);
      if (currency) await A.adjustFunds(target, currency);
    }
  }
  const list = entries.map(e => `<li>${e.qty}× ${escapeHTML(e.name)}</li>`).join("") + (currency ? `<li>${A.formatMoney(currency)}</li>` : "");
  await chat(`<h3>${t("Loot.Generated", { table: escapeHTML(table.name), target: escapeHTML(target.name) })}</h3><ul>${list}</ul>`, { whisperGM: true });
  ui.notifications.info(t("Notify.LootDone", { target: target.name }));
  callPost("lootGenerated", { table, target, entries, currency });
  return target;
}

/* ================= Cadáveres saqueables ================= */

export async function convertTokenToLoot(tokenDoc) {
  const A = adapter();
  const actor = tokenDoc.actor;
  if (!actor || isForge(actor)) return null;
  const entries = [];
  for (const item of actor.items) {
    if (!A.isLootable(item)) continue;
    mergeEntry(entries, makeEntry(item, { qty: A.getQuantity(item) }));
  }
  let currency = 0;
  if (A.nativeMoney(actor)) {
    const f = A.getFunds(actor);
    currency = Number.isFinite(f) ? round2(f) : 0;
  }
  const container = await createForgeActor("container", {
    name: t("Loot.CorpseName", { name: tokenDoc.name }),
    img: tokenDoc.texture?.src ?? actor.img,
    data: { entries, currency, opened: true, hideUntilOpen: false, corpse: true, allowDeposit: false, deleteWhenEmpty: !!setting("corpseDelete") }
  });
  const scene = tokenDoc.parent;
  const td = await container.getTokenDocument({ x: tokenDoc.x, y: tokenDoc.y, width: tokenDoc.width, height: tokenDoc.height });
  await scene.createEmbeddedDocuments("Token", [td.toObject()]);
  const mode = setting("corpseOriginal");
  if (mode === "delete") await tokenDoc.delete();
  else if (mode === "hide") await tokenDoc.update({ hidden: true });
  await logActivity("loot", t("Loot.CorpseCreated", { name: escapeHTML(tokenDoc.name) }));
  return container;
}

/** Al terminar un combate: ofrece convertir a los enemigos derrotados en botín. */
export async function onCombatEnd(combat) {
  const mode = setting("lootCorpses");
  if (mode === "off") return;
  const A = adapter();
  const defeated = combat.combatants.filter(c => c.token && c.actor && !c.actor.hasPlayerOwner && !isForge(c.actor) && A.isDefeated(c.actor, c));
  if (!defeated.length) return;
  let chosen = defeated;
  if (mode === "ask") {
    const rows = defeated.map(c => `<label class="af-check"><input type="checkbox" name="c.${c.id}" checked> <img src="${c.img}" alt=""> ${escapeHTML(c.name)}</label>`).join("");
    const res = await promptForm(t("Loot.CorpsesTitle"), `<p>${t("Loot.CorpsesHint")}</p><div class="af-actor-checks">${rows}</div>`, t("Loot.Convert"));
    if (!res) return;
    chosen = defeated.filter(c => res.c?.[c.id]);
  }
  for (const c of chosen) await convertTokenToLoot(c.token);
  if (chosen.length) ui.notifications.info(t("Notify.CorpsesDone", { n: chosen.length }));
}

/* ================= Reparto del botín ================= */

export async function distributeContainer(cActor) {
  const A = adapter();
  const party = partyActors();
  if (!party.length) return ui.notifications.warn(t("Errors.NoParty"));
  const rows = party.map(a => `<label class="af-check"><input type="checkbox" name="a.${a.id}" checked> <img src="${a.img}" alt=""> ${escapeHTML(a.name)}</label>`).join("");
  const res = await promptForm(t("Loot.Distribute"), `
    <fieldset><legend>${t("Quest.Recipients")}</legend><div class="af-actor-checks">${rows}</div></fieldset>
    <div class="form-group"><label>${t("Loot.Mode")}</label><select name="mode">
      <option value="equal">${t("Loot.ModeEqual")}</option>
      <option value="random">${t("Loot.ModeRandom")}</option>
      <option value="needGreed">${t("Loot.ModeNeedGreed")}</option>
    </select></div>`, t("Loot.Distribute"));
  if (!res) return;
  const recipients = party.filter(a => res.a?.[a.id]);
  if (!recipients.length) return;
  const c = forgeData(cActor);

  if (res.mode === "needGreed") {
    for (const e of c.entries) await postNeedGreed(cActor, e, recipients);
    if (c.currency > 0) await splitCurrency(cActor, c, recipients);
    return;
  }

  // Cada unidad por separado, de más a menos valiosa
  const units = [];
  for (const e of c.entries) for (let i = 0; i < e.qty; i++) units.push({ e, value: e.price || A.getPrice(e.data ?? {}) });
  units.sort((a, b) => b.value - a.value);
  const totals = new Map(recipients.map(a => [a.id, 0]));
  const given = new Map(recipients.map(a => [a.id, new Map()]));
  for (const u of units) {
    let id;
    if (res.mode === "random") id = recipients[Math.floor(Math.random() * recipients.length)].id;
    else id = [...totals.entries()].sort((a, b) => a[1] - b[1])[0][0];
    totals.set(id, totals.get(id) + u.value);
    const m = given.get(id);
    m.set(u.e.id, (m.get(u.e.id) ?? 0) + 1);
  }
  const lines = [];
  for (const a of recipients) {
    const m = given.get(a.id);
    const parts = [];
    for (const [entryId, qty] of m) {
      const e = c.entries.find(x => x.id === entryId);
      if (e?.data) await giveItem(a, e.data, qty);
      if (e) parts.push(`${qty}× ${escapeHTML(e.name)}`);
    }
    if (parts.length) lines.push(`<li><strong>${escapeHTML(a.name)}</strong>: ${parts.join(", ")}</li>`);
  }
  await cActor.update({ [flagPath("container", "entries")]: [] });
  if (c.currency > 0) await splitCurrency(cActor, c, recipients);
  await chat(`<h3><i class="fa-solid fa-scale-balanced"></i> ${t("Loot.Distributed", { name: escapeHTML(cActor.name) })}</h3><ul>${lines.join("")}</ul>`);
}

async function splitCurrency(cActor, c, recipients) {
  const A = adapter();
  const each = Math.floor((c.currency / recipients.length) * 100) / 100;
  for (const a of recipients) await A.adjustFunds(a, each);
  await cActor.update({ [flagPath("container", "currency")]: round2(c.currency - each * recipients.length) });
  await chat(t("Loot.CurrencySplit", { amount: A.formatMoney(each), n: recipients.length }));
}

/* ---------------- Necesidad / codicia ---------------- */

async function postNeedGreed(cActor, entry, recipients) {
  const content = `<div class="af-ng" data-af-ng>
    <header><img src="${entry.img}" alt=""><h3>${entry.qty > 1 ? `${entry.qty}× ` : ""}${escapeHTML(entry.name)}</h3></header>
    <div class="af-ng-buttons">
      <button type="button" data-af-ng-vote="need"><i class="fa-solid fa-hand"></i> ${t("Loot.Need")}</button>
      <button type="button" data-af-ng-vote="greed"><i class="fa-solid fa-coins"></i> ${t("Loot.Greed")}</button>
      <button type="button" data-af-ng-vote="pass"><i class="fa-solid fa-xmark"></i> ${t("Loot.Pass")}</button>
    </div>
    <ol class="af-ng-votes"></ol>
    <button type="button" class="af-gm-only" data-af-ng-resolve><i class="fa-solid fa-gavel"></i> ${t("Loot.Resolve")}</button>
  </div>`;
  return chat(content, {
    flags: { [MODULE_ID]: { ng: { containerUuid: cActor.uuid, entryId: entry.id, name: entry.name, recipients: recipients.map(a => a.id), votes: {}, resolved: false } } }
  });
}

function renderVotes(ng) {
  return Object.values(ng.votes).map(v => `<li>${escapeHTML(v.name)}: ${t(`Loot.${v.choice === "need" ? "Need" : v.choice === "greed" ? "Greed" : "Pass"}`)}${v.choice !== "pass" ? ` (${v.roll})` : ""}</li>`).join("");
}

registerHandler("ngVote", async ({ messageId, choice, actorUuid }, user) => {
  const msg = game.messages.get(messageId);
  const ng = msg?.getFlag(MODULE_ID, "ng");
  if (!ng || ng.resolved) throw new Error(t("Errors.NotFound"));
  const actor = await getOwnedActor(actorUuid, user);
  if (!ng.recipients.includes(actor.id)) throw new Error(t("Errors.NotRecipient"));
  const roll = choice === "pass" ? 0 : (await new Roll("1d100").evaluate()).total;
  ng.votes[actor.id] = { choice, roll, name: actor.name, uuid: actor.uuid };
  const content = msg.content.replace(/<ol class="af-ng-votes">[\s\S]*?<\/ol>/, `<ol class="af-ng-votes">${renderVotes(ng)}</ol>`);
  await msg.update({ content, [`flags.${MODULE_ID}.ng`]: ng });
});

registerHandler("ngResolve", async ({ messageId }, user) => {
  if (!user.isGM) throw new Error(t("Errors.GMOnly"));
  const msg = game.messages.get(messageId);
  const ng = msg?.getFlag(MODULE_ID, "ng");
  if (!ng || ng.resolved) return;
  const votes = Object.values(ng.votes);
  const pick = choice => votes.filter(v => v.choice === choice).sort((a, b) => b.roll - a.roll)[0];
  const winner = pick("need") ?? pick("greed");
  const cActor = await getForge(ng.containerUuid, "container");
  const c = forgeData(cActor);
  const entry = c.entries.find(e => e.id === ng.entryId);
  let result = t("Loot.NoWinner");
  if (winner && entry) {
    const actor = await resolveActor(winner.uuid);
    await giveItem(actor, entry.data, entry.qty);
    await cActor.update({ [flagPath("container", "entries")]: c.entries.filter(e => e.id !== entry.id) });
    result = t("Loot.Winner", { actor: escapeHTML(actor.name), item: escapeHTML(entry.name) });
  }
  ng.resolved = true;
  const content = msg.content
    .replace(/<div class="af-ng-buttons">[\s\S]*?<\/div>/, `<p class="af-ng-result">${result}</p>`)
    .replace(/<button type="button" class="af-gm-only" data-af-ng-resolve>[\s\S]*?<\/button>/, "");
  await msg.update({ content, [`flags.${MODULE_ID}.ng`]: ng });
});

/** Botones de las tarjetas de necesidad/codicia. */
export function bindNeedGreed(message, html) {
  const ng = message.getFlag?.(MODULE_ID, "ng");
  if (!ng) return;
  if (!game.user.isGM) html.querySelectorAll(".af-gm-only").forEach(b => b.remove());
  html.querySelectorAll("[data-af-ng-vote]").forEach(btn => btn.addEventListener("click", async () => {
    const mine = game.actors.filter(a => a.isOwner && ng.recipients.includes(a.id));
    let actor = mine.find(a => a.id === game.user.character?.id) ?? mine[0];
    if (mine.length > 1) {
      const res = await promptForm(t("Loot.Need"), `<select name="a">${mine.map(a => `<option value="${a.id}">${escapeHTML(a.name)}</option>`).join("")}</select>`);
      if (!res) return;
      actor = game.actors.get(res.a);
    }
    if (!actor) return ui.notifications.warn(t("Errors.NotRecipient"));
    await call("ngVote", { messageId: message.id, choice: btn.dataset.afNgVote, actorUuid: actor.uuid });
  }));
  html.querySelector("[data-af-ng-resolve]")?.addEventListener("click", () => call("ngResolve", { messageId: message.id }));
}

