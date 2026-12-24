/**
 * Consejeros: avisos priorizados de lo que pide atención, como los consejeros y notificaciones de los juegos
 * de estrategia (territorios inquietos, ejércitos desmoralizados, plazos, obras paradas, cartas, familia, minas…).
 * Cada aviso lleva un nivel (alerta, aviso, info), un icono y la pestaña del panel donde se resuelve.
 */
import { t, worldTime, secondsPerDay, setting } from "../core/utils.js";
import { getList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";

const n0 = v => Number(v) || 0;

export async function advisorNotes() {
  const out = [];
  const add = (level, icon, text, tab = "") => out.push({ level, icon, text, tab });
  if (enabled("realms")) {
    for (const x of getList("territories")) {
      if (n0(x.stability) < 25 && x.realmId) add("alert", "fa-fire", t("Advisor.Unrest", { name: x.name, n: n0(x.stability) }), "realms");
    }
    for (const th of getList("threats")) { const ter = getList("territories").find(x => x.id === th.territoryId); if (ter?.realmId && n0(th.level) >= 3) add("alert", "fa-skull", t("Advisor.Threat", { name: th.name, place: ter.name }), "realms"); }
  }
  if (enabled("armies")) for (const a of getList("armies")) if (n0(a.morale) < 35) add("warn", "fa-face-frown", t("Advisor.Morale", { name: a.name, n: n0(a.morale) }), "armies");
  if (enabled("quests")) {
    try {
      const { getQuests } = await import("./quests.js");
      for (const q of getQuests()) if (q.status === "active" && q.deadline && q.deadline - worldTime() < 3 * secondsPerDay() && q.deadline > worldTime()) add("warn", "fa-hourglass-end", t("Advisor.Deadline", { name: q.title, n: Math.max(0, Math.ceil((q.deadline - worldTime()) / secondsPerDay())) }), "quests");
    } catch { /* */ }
  }
  if (enabled("buildings")) for (const h of getList("holdings")) {
    if (h.status === "inactive") add("info", "fa-power-off", t("Advisor.Idle", { name: h.name }), "buildings");
    if (h.mine && opt("buildings.mines")) { const { mineOutput } = await import("./estates.js"); if (mineOutput(h, 1)?.exhausted) add("info", "fa-gem", t("Advisor.MineSpent", { name: h.name }), "buildings"); }
  }
  if (enabled("ships")) for (const s of getList("ships")) if (n0(s.morale) <= 0) add("warn", "fa-sailboat", t("Advisor.Crew", { name: s.name }), "ships");
  if (enabled("mail")) { const n = getList("mail").filter(m => m.status === "delivered" && !m.read && m.to.kind !== "actor").length; if (n) add("info", "fa-envelope", t("Advisor.Mail", { n }), ""); }
  if (enabled("families")) for (const m of getList("families")) if (m.status === "missing" || (m.lastEvent && /lío|trouble/i.test(m.lastEvent))) add("info", "fa-people-roof", t("Advisor.Family", { name: m.name }), "");
  if (enabled("economy")) { const ev = getList("economyEvents").filter(e => e.active); if (ev.length) add("info", "fa-scale-balanced", t("Advisor.Market", { n: ev.length }), "market"); }
  const rank = { alert: 0, warn: 1, info: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level]).slice(0, 30);
}
