/* Facciones, relaciones con PNJ y logros */
import { t, escapeHTML, randomId, worldTime } from "../core/utils.js";
import { chat, notify, logActivity, callPost } from "../core/events.js";
import { getList, saveList, getObject, saveObject } from "../core/store.js";

/* ---------------- Rangos de reputación (-100 a 100) ---------------- */

export const TIERS = [
  { min: 60, key: "allied", color: "#3f8f4f" },
  { min: 20, key: "friendly", color: "#6fae5a" },
  { min: -19, key: "neutral", color: "#9a8f6a" },
  { min: -59, key: "unfriendly", color: "#c07a3a" },
  { min: -Infinity, key: "hostile", color: "#b23a32" }
];

export function tierFor(rep) {
  const v = Number(rep) || 0;
  const tier = TIERS.find(x => v >= x.min);
  return { ...tier, label: t(`Faction.Tier.${tier.key}`) };
}

export function standing(rep) {
  const v = Math.max(-100, Math.min(100, Number(rep) || 0));
  return { rep: v, tier: tierFor(v), pct: Math.round((v + 100) / 2) };
}

/* ---------------- Facciones ---------------- */

export function newFaction() {
  return { id: randomId(), name: t("Faction.NewName"), img: "modules/adventure-forge/assets/icons/presets/faction.svg", description: "", hidden: false, rep: {} };
}

export async function changeRep(factionId, actorId, delta) {
  const list = getList("factions");
  const f = list.find(x => x.id === factionId);
  if (!f) return;
  f.rep ??= {};
  f.rep[actorId] = Math.max(-100, Math.min(100, (Number(f.rep[actorId]) || 0) + delta));
  await saveList("factions", list);
}

/* ---------------- Relaciones con PNJ: { npcId: { hidden, notes, values: { pcId: n } } } ---------------- */

export function getRelations() { return getObject("relations"); }

export async function addRelationNPC(actor) {
  const rel = getRelations();
  rel[actor.id] ??= { hidden: false, notes: "", values: {} };
  await saveObject("relations", rel);
}

export async function setRelation(npcId, pcId, value) {
  const rel = getRelations();
  rel[npcId] ??= { hidden: false, notes: "", values: {} };
  rel[npcId].values[pcId] = Math.max(-100, Math.min(100, Number(value) || 0));
  await saveObject("relations", rel);
}

/* ---------------- Logros ---------------- */

export function newAchievement() {
  return { id: randomId(), name: t("Achievement.NewName"), img: "modules/adventure-forge/assets/icons/presets/achievement.svg", description: "", hidden: false, awarded: {} };
}

export async function toggleAchievement(id, actorId) {
  const list = getList("achievements");
  const a = list.find(x => x.id === id);
  if (!a) return;
  a.awarded ??= {};
  const actor = game.actors.get(actorId);
  if (a.awarded[actorId]) {
    delete a.awarded[actorId];
    await saveList("achievements", list);
    return;
  }
  a.awarded[actorId] = worldTime() || Date.now();
  await saveList("achievements", list);
  if (actor) {
    await chat(`<div class="af-achievement"><img src="${a.img}" alt=""><div><h3>${t("Achievement.Unlocked")}</h3><strong>${escapeHTML(a.name)}</strong><p>${escapeHTML(a.description)}</p><small>${escapeHTML(actor.name)}</small></div></div>`);
    notify(t("Notify.Achievement", { name: a.name, actor: actor.name }), { sound: "sounds/notify.wav" });
    await logActivity("achievement", t("Activity.Achievement", { name: escapeHTML(a.name), actor: escapeHTML(actor.name) }));
    callPost("achievementAwarded", { achievement: a, actor });
  }
}

