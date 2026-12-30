/* Misiones guardadas como páginas de diario (permisos por misión), cadenas, ramas, contadores y plazos */
import {
  MODULE_ID, t, deepClone, partyActors, escapeHTML, enrich, worldTime, promptForm, resolveActor, ownersOf, formatDuration, SIM
} from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { callPost, chat, logActivity, notify } from "../core/events.js";
import { getList, saveList } from "../core/store.js";
import { adapter } from "../adapters/index.js";
import { giveItem, getOwnedActor, forgeData } from "./forge.js";
import { cleanWith, QuestData } from "../models/models.js";
import { grantGains } from "./resources.js";
import { enabled } from "../core/features.js";

export const QUEST_TYPE = `${MODULE_ID}.quest`;
export const STATUSES = ["active", "available", "completed", "failed", "hidden"];
export const STATUS_ICONS = {
  hidden: "fa-eye-slash", available: "fa-scroll", active: "fa-compass", completed: "fa-circle-check", failed: "fa-circle-xmark"
};
const L = () => CONST.DOCUMENT_OWNERSHIP_LEVELS;

/* ================= Almacenamiento ================= */

export async function questJournal() {
  let j = game.journal.find(e => e.getFlag(MODULE_ID, "questJournal"));
  if (j) return j;
  if (!game.user.isGM) return null;
  j = await JournalEntry.implementation.create({
    name: t("Quest.JournalName"),
    ownership: { default: L().OBSERVER },
    flags: { [MODULE_ID]: { questJournal: true } }
  });
  return j;
}

export function questPages() {
  const out = [];
  for (const j of game.journal) for (const p of j.pages) if (p.type === QUEST_TYPE) out.push(p);
  return out;
}

export function toQuest(page) {
  const sys = page.system?.toObject ? page.system.toObject() : cleanWith(QuestData, deepClone(page.system ?? {}));
  return { ...sys, id: page.uuid, title: page.name, page };
}

export function getQuests() {
  return questPages().map(toQuest);
}

export function visibleQuests() {
  return questPages().filter(p => game.user.isGM || (p.testUserPermission(game.user, "OBSERVER") && p.system.status !== "hidden")).map(toQuest);
}

export function getQuest(id) {
  const page = questPages().find(p => p.uuid === id || p.id === id || p.system?.legacyId === id);
  return page ? toQuest(page) : null;
}

export function newQuest(data = {}) {
  return { ...cleanWith(QuestData, { created: Date.now(), ...data }), id: null, title: data.title ?? t("Quest.NewTitle") };
}

function systemOf(q) {
  const out = deepClone(q);
  delete out.id; delete out.title; delete out.page;
  return out;
}

function ownershipFor(q) {
  if (q.status === "hidden") return { default: L().NONE };
  if (q.assignees?.length) {
    const own = { default: L().NONE };
    for (const id of q.assignees) {
      const a = game.actors.get(id);
      if (a) for (const u of ownersOf(a)) own[u.id] = L().OBSERVER;
    }
    return own;
  }
  return { default: L().OBSERVER };
}

export async function upsertQuest(q) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const existing = q.id ? questPages().find(p => p.uuid === q.id) : null;
  const system = systemOf(q);
  if (existing) {
    await existing.update({ name: q.title, system }, { diff: false, recursive: true });
    await existing.update({ ownership: ownershipFor(q) }, { diff: false, recursive: false });
    return toQuest(existing);
  }
  // En la previsión (simulación en seco) no se crea nada: se devuelve la misión tal cual para que el suceso la cuente
  if (SIM.dry) return q;
  const j = await questJournal();
  const [page] = await j.createEmbeddedDocuments("JournalEntryPage", [{
    name: q.title, type: QUEST_TYPE, system, ownership: ownershipFor(q),
    sort: (j.pages.size + 1) * 1000
  }]);
  return toQuest(page);
}

export async function deleteQuest(id) {
  const page = questPages().find(p => p.uuid === id);
  if (page) await page.delete();
}

export async function patchQuest(id, fn) {
  const q = getQuest(id);
  if (!q) return null;
  const before = q.status;
  fn(q);
  const saved = await upsertQuest(q);
  if (before !== q.status) await onStatusChanged(saved, before);
  return saved;
}

/* ================= Estados, cadenas y ramas ================= */

async function onStatusChanged(q, before) {
  await logActivity("quest", t("Activity.QuestStatus", { title: escapeHTML(q.title), status: t(`Quest.Status.${q.status}`) }));
  if (q.status !== "hidden") {
    notify(t("Notify.QuestStatus", { title: q.title, status: t(`Quest.Status.${q.status}`) }), { sound: "sounds/notify.wav" });
  }
  callPost("questStatusChanged", { quest: q, from: before, to: q.status });
  if (q.status === "completed") {
    callPost("questCompleted", { quest: q });
    // Ramas: desbloquear las misiones del desenlace elegido
    const outcome = q.outcomes?.find(o => o.id === q.outcome);
    for (const id of outcome?.unlocks ?? []) await unlockQuest(id);
    await checkPrerequisites();
  }
}

async function unlockQuest(id) {
  const target = getQuest(id);
  if (target && target.status === "hidden") await patchQuest(target.id, x => { x.status = "available"; });
}

/** Activa las misiones cuyos requisitos estén cumplidos. */
export async function checkPrerequisites() {
  const all = getQuests();
  const done = new Set(all.filter(q => q.status === "completed").flatMap(q => [q.id, q.page.id, q.legacyId].filter(Boolean)));
  for (const q of all) {
    if (q.status !== "hidden" || !q.requires?.length) continue;
    if (q.requires.every(r => done.has(r))) await patchQuest(q.id, x => { x.status = "available"; });
  }
}

/** Cambia el estado; si la misión tiene desenlaces y se completa, pide cuál. */
export async function setStatus(id, status) {
  const q = getQuest(id);
  if (!q) return;
  let outcome = q.outcome;
  if (status === "completed" && q.outcomes?.length) {
    const opts = q.outcomes.map(o => `<option value="${o.id}">${escapeHTML(o.label)}</option>`).join("");
    const res = await promptForm(t("Quest.ChooseOutcome"), `<div class="form-group"><label>${t("Quest.Outcome")}</label><select name="o">${opts}</select></div>`);
    if (!res) return;
    outcome = res.o;
  }
  return patchQuest(id, x => { x.status = status; x.outcome = outcome; });
}

/* ================= Objetivos con contador y disparadores ================= */

export async function progressObjective(questId, objectiveId, delta = 1) {
  let completed = null;
  const q = await patchQuest(questId, x => {
    const o = x.objectives.find(y => y.id === objectiveId);
    if (!o) return;
    if (o.target > 0) {
      o.current = Math.max(0, Math.min(o.target, (o.current || 0) + delta));
      const wasDone = o.done;
      o.done = o.current >= o.target;
      if (o.done && !wasDone) completed = o;
    } else {
      o.done = delta > 0 ? true : delta < 0 ? false : !o.done;
      if (o.done) completed = o;
    }
  });
  if (completed && q) {
    notify(t("Notify.Objective", { text: completed.text }), { sound: "sounds/notify.wav" });
    callPost("objectiveCompleted", { quest: q, objective: completed });
    await logActivity("quest", t("Activity.Objective", { title: escapeHTML(q.title), text: escapeHTML(completed.text) }));
  }
  return q;
}

/**
 * Avanza los objetivos de misiones activas cuyo disparador coincide.
 * type: item | kill | region | talk | custom ; value: nombre a comparar
 */
export async function checkTriggers(type, value, amount = 1) {
  if (!game.user.isGM || !value) return;
  const v = String(value).trim().toLowerCase();
  for (const q of getQuests().filter(x => x.status === "active")) {
    for (const o of q.objectives) {
      if (o.done || o.trigger?.type !== type) continue;
      const want = String(o.trigger.value ?? "").trim().toLowerCase();
      if (want && (v === want || v.includes(want))) await progressObjective(q.id, o.id, amount);
    }
  }
}

/** Plazos: falla las misiones vencidas. */
export async function checkDeadlines() {
  const now = worldTime();
  for (const q of getQuests().filter(x => x.status === "active" && x.deadline && x.failOnDeadline)) {
    if (q.deadline <= now) {
      await patchQuest(q.id, x => { x.status = "failed"; });
      await chat(t("Chat.QuestExpired", { title: escapeHTML(q.title) }));
    }
  }
}

export function deadlineText(q) {
  if (!q.deadline) return null;
  return formatDuration(q.deadline - worldTime());
}

/* ================= Tablón de anuncios ================= */

registerHandler("acceptQuest", async ({ questId, actorUuid, boardUuid }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const q = getQuest(questId);
  if (!q || q.status !== "available") throw new Error(t("Errors.NotFound"));
  if (boardUuid) {
    const board = await resolveActor(boardUuid);
    if (!board || q.board !== board.id || !forgeData(board)?.allowAccept) throw new Error(t("Errors.NotFound"));
  }
  await patchQuest(q.id, x => {
    x.status = "active";
    if (!x.assignees.includes(actor.id)) x.assignees.push(actor.id);
  });
  await chat(t("Chat.QuestAccepted", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, title: `<strong>${escapeHTML(q.title)}</strong>` }), { actor });
});

export function boardQuests(boardActor) {
  return visibleQuests().filter(q => q.board === boardActor.id && ["available", "active"].includes(q.status));
}

export async function clientAccept(boardActor, actor, questId) {
  return call("acceptQuest", { questId, actorUuid: actor.uuid, boardUuid: boardActor.uuid });
}

/* ================= Compartir y recompensas ================= */

export async function shareQuest(quest) {
  const desc = await enrich(quest.description);
  const content = `
    <div class="af-quest-card">
      <header><img src="${quest.img}" alt=""><div><h3>${escapeHTML(quest.title)}</h3>
      <span class="af-status af-status-${quest.status}">${t(`Quest.Status.${quest.status}`)}</span></div></header>
      <div class="af-quest-card-body">${desc}</div>
      <button type="button" data-af-open-quest="${quest.id}"><i class="fa-solid fa-book-open"></i> ${t("Quest.OpenLog")}</button>
    </div>`;
  return chat(content);
}

/** Recompensas efectivas: las del desenlace elegido o las generales. */
export function effectiveRewards(q) {
  const o = q.outcomes?.find(x => x.id === q.outcome);
  const r = o?.rewards;
  const has = r && ((r.items?.length) || r.currency || r.xp || r.other || r.reputation?.length || r.resources?.length);
  const base = has ? { items: [], currency: 0, xp: 0, other: "", choice: false, reputation: [], ...r } : q.rewards;
  // Los recursos generales se mantienen si el desenlace no define los suyos
  return { ...base, resources: r?.resources?.length ? r.resources : (q.rewards?.resources ?? []) };
}

export async function distributeRewards(quest) {
  const A = adapter();
  const actors = partyActors();
  if (!actors.length) return ui.notifications.warn(t("Errors.NoParty"));
  const r = effectiveRewards(quest);
  const checked = a => (!quest.assignees?.length || quest.assignees.includes(a.id) ? "checked" : "");
  const actorRows = actors.map(a => `<label class="af-check"><input type="checkbox" name="actors.${a.id}" ${checked(a)}> <img src="${a.img}" alt=""> ${escapeHTML(a.name)}</label>`).join("");
  const opt = actors.map(a => `<option value="${a.id}">${escapeHTML(a.name)}</option>`).join("");
  const itemPick = r.choice && r.items?.length
    ? `<div class="form-group"><label>${t("Quest.PickOne")}</label><select name="pick">${r.items.map(i => `<option value="${i.id}">${escapeHTML(i.name)}</option>`).join("")}</select></div>`
    : "";
  const res = await promptForm(t("Quest.Distribute"), `
    <p>${t("Quest.DistributeHint")}</p>
    <fieldset><legend>${t("Quest.Recipients")}</legend><div class="af-actor-checks">${actorRows}</div></fieldset>
    ${r.items?.length ? `<div class="form-group"><label>${t("Quest.ItemsTo")}</label><select name="itemsTo">${opt}</select></div>${itemPick}` : ""}
    ${r.currency ? `<div class="form-group"><label>${t("Quest.CurrencyMode")} (${A.formatMoney(r.currency)})</label>
      <select name="currencyMode"><option value="split">${t("Quest.Split")}</option><option value="each">${t("Quest.Each")}</option></select></div>` : ""}
    ${r.xp ? `<div class="form-group"><label>${t("Quest.XpMode")} (${r.xp})</label>
      <select name="xpMode"><option value="each">${t("Quest.Each")}</option><option value="split">${t("Quest.Split")}</option></select></div>` : ""}`,
  t("Quest.Distribute"));
  if (!res) return;
  const chosen = actors.filter(a => res.actors?.[a.id]);
  if (!chosen.length) return;
  const lines = [];
  if (r.items?.length) {
    const target = game.actors.get(res.itemsTo) ?? chosen[0];
    const list = r.choice ? r.items.filter(i => i.id === res.pick) : r.items;
    for (const it of list) {
      try {
        await giveItem(target, it.data, it.qty || 1);
        lines.push(`${it.qty || 1}× ${escapeHTML(it.name)} → ${escapeHTML(target.name)}`);
      } catch (err) { ui.notifications.error(err.message); }
    }
  }
  if (r.currency) {
    const each = res.currencyMode === "each" ? r.currency : Math.floor((r.currency / chosen.length) * 100) / 100;
    for (const a of chosen) await A.adjustFunds(a, each);
    lines.push(`${A.formatMoney(each)} ${t("Quest.PerCharacter")}`);
  }
  if (r.xp) {
    const each = res.xpMode === "split" ? Math.floor(r.xp / chosen.length) : Number(r.xp);
    for (const a of chosen) await A.addXP(a, each);
    lines.push(`${each} XP ${t("Quest.PerCharacter")}`);
  }
  if (r.reputation?.length) {
    const factions = getList("factions");
    for (const rep of r.reputation) {
      const f = factions.find(x => x.id === rep.factionId);
      if (!f) continue;
      f.rep ??= {};
      for (const a of chosen) f.rep[a.id] = Math.max(-100, Math.min(100, (Number(f.rep[a.id]) || 0) + Number(rep.amount)));
      lines.push(`${escapeHTML(f.name)} ${rep.amount > 0 ? "+" : ""}${rep.amount}`);
    }
    await saveList("factions", factions);
  }
  if (r.resources?.length && enabled("resources")) {
    // Recursos de personaje: a cada receptor; de grupo, mundo o facción: una sola vez
    try { lines.push(...(await grantGains(r.resources, { actors: chosen }, 1, quest.title))); }
    catch (err) { ui.notifications.error(err.message); }
  }
  if (r.other) lines.push(escapeHTML(r.other));
  await patchQuest(quest.id, q => { q.rewardsGiven = true; });
  await chat(`<h3><i class="fa-solid fa-gift"></i> ${t("Quest.RewardsFor", { title: escapeHTML(quest.title) })}</h3>
    <p>${chosen.map(a => escapeHTML(a.name)).join(", ")}</p><ul>${lines.map(l => `<li>${l}</li>`).join("")}</ul>`);
  await logActivity("quest", t("Activity.Rewards", { title: escapeHTML(quest.title) }));
}

/* ================= Marcadores sobre quien encarga ================= */

let markerCache = null;

/** Mapa uuid de quien encarga → "!" (misión disponible) o "?" (misión activa con todo cumplido). */
function markerMap() {
  if (markerCache) return markerCache;
  markerCache = new Map();
  for (const q of visibleQuests()) {
    const id = q.giver?.uuid;
    if (!id) continue;
    if (q.status === "active" && q.objectives.length && q.objectives.every(o => o.done)) markerCache.set(id, "?");
    else if (q.status === "available" && markerCache.get(id) !== "?") markerCache.set(id, "!");
  }
  return markerCache;
}

export function invalidateMarkers() { markerCache = null; }

export function markerFor(actorUuid) {
  return markerMap().get(actorUuid) ?? null;
}

