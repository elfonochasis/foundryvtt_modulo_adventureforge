/**
 * Gremios: una sede con miembros (actores o PNJ con nombre), nivel por experiencia y un tablón de encargos.
 *  - «Nuevos encargos» genera varios encargos de dificultad aleatoria.
 *  - Asignar miembros: cada miembro extra suma 5 a la tirada de éxito.
 *  - Resolver: tirada d100; por debajo del umbral de fracaso falla, por encima del de tesoro trae un hallazgo.
 *    Los encargos en curso se resuelven solos al pasar los días que requieren.
 *  - Cada encargo cumplido da experiencia al gremio; cada nivel admite un miembro más y suma un beneficio.
 *  - Trabajadores (granjeros, herreros…) con coste por periodo y un beneficio de texto o de recursos.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { chat, logActivity } from "../core/events.js";
import { enabled } from "../core/features.js";
import { GUILD_DIFFICULTIES, GUILD_LEVELS, guildMissionNames } from "../data/crafts.js";
import { periods } from "./sim-utils.js";

const n0 = v => Number(v) || 0;
const lang = () => (String(game.i18n?.lang ?? "es").startsWith("es") ? "es" : "en");
export { GUILD_DIFFICULTIES, GUILD_LEVELS };

export function newGuild(data = {}) {
  return {
    id: randomId(), name: t("Guild.NewName"), img: `modules/${MODULE_ID}/assets/icons/crafts/guild.svg`, factionId: "", territoryId: "",
    xp: 0, baseMembers: 4, members: [], missions: [], workers: [], perks: "", treasureTable: "", rewardGains: [], log: [], notes: "", acc: 0, ...data
  };
}
export const getGuilds = () => getList("guilds");

export function guildLevel(g) {
  let level = 1;
  GUILD_LEVELS.forEach((need, i) => { if (n0(g.xp) >= need) level = i + 1; });
  const next = GUILD_LEVELS[level] ?? null;
  return { level, next, prev: GUILD_LEVELS[level - 1] ?? 0, capacity: n0(g.baseMembers || 4) + level - 1 };
}

async function patchGuild(id, fn) {
  const list = getGuilds();
  const g = list.find(x => x.id === id);
  if (!g) return null;
  const r = await fn(g);
  await saveList("guilds", list);
  return r ?? g;
}

export const addMember = (guildId, { actorId = "", name = "" } = {}) => patchGuild(guildId, g => {
  const cap = guildLevel(g).capacity;
  if (g.members.length >= cap) throw new Error(t("Guild.Full", { n: cap }));
  const a = actorId ? game.actors.get(actorId) : null;
  g.members.push({ id: randomId(), actorId, name: a?.name ?? name ?? "", rank: t("Guild.RankMember"), missions: 0 });
});
export const removeMember = (guildId, memberId) => patchGuild(guildId, g => {
  g.members = g.members.filter(m => m.id !== memberId);
  for (const ms of g.missions) ms.assigned = (ms.assigned ?? []).filter(x => x !== memberId);
});

/** Genera n encargos con dificultad aleatoria (más fáciles que difíciles). */
export const rollMissions = (guildId, n = 5) => patchGuild(guildId, g => {
  const names = guildMissionNames(lang());
  const pickDiff = () => { const r = Math.random() * 100; return r < 5 ? "trivial" : r < 45 ? "easy" : r < 80 ? "normal" : r < 97 ? "hard" : "deadly"; };
  g.missions = g.missions.filter(m => m.status === "active");
  for (let i = 0; i < n; i++) g.missions.push({ id: randomId(), name: names[Math.floor(Math.random() * names.length)], difficulty: pickDiff(), assigned: [], status: "open", daysLeft: 0, result: "" });
});
export const assign = (guildId, missionId, memberId) => patchGuild(guildId, g => {
  const m = g.missions.find(x => x.id === missionId);
  if (!m || m.status !== "open") return;
  const busy = new Set(g.missions.filter(x => x.status === "active").flatMap(x => x.assigned));
  if (busy.has(memberId)) throw new Error(t("Guild.Busy"));
  m.assigned = m.assigned.includes(memberId) ? m.assigned.filter(x => x !== memberId) : [...m.assigned, memberId].slice(0, 4);
});
/** Envía el encargo: queda en curso los días que pide su dificultad. */
export const dispatch = (guildId, missionId) => patchGuild(guildId, g => {
  const m = g.missions.find(x => x.id === missionId);
  if (!m || !m.assigned.length) throw new Error(t("Guild.NoneAssigned"));
  m.status = "active"; m.daysLeft = GUILD_DIFFICULTIES[m.difficulty]?.days ?? 7;
});

/** Resuelve un encargo ya; devuelve el texto del resultado. */
export async function resolveMission(guildId, missionId, { roll = null } = {}) {
  let out = "";
  await patchGuild(guildId, async g => {
    const m = g.missions.find(x => x.id === missionId);
    if (!m) return;
    const d = GUILD_DIFFICULTIES[m.difficulty] ?? GUILD_DIFFICULTIES.normal;
    const r = Math.min(100, (roll ?? Math.ceil(Math.random() * 100)) + Math.max(0, (m.assigned?.length ?? 1) - 1) * 5);
    const names = m.assigned.map(id => g.members.find(x => x.id === id)?.name).filter(Boolean).join(", ");
    if (r <= d.fail) { m.result = "fail"; out = t("Guild.MissionFail", { name: m.name, who: names }); }
    else {
      const before = guildLevel(g).level;
      g.xp = n0(g.xp) + d.xp;
      for (const id of m.assigned) { const mem = g.members.find(x => x.id === id); if (mem) mem.missions = n0(mem.missions) + 1; }
      m.result = r >= d.treasure ? "treasure" : "success";
      out = t(m.result === "treasure" ? "Guild.MissionTreasure" : "Guild.MissionSuccess", { name: m.name, who: names, xp: d.xp });
      if (m.result === "treasure") out += await guildTreasure(g, r === 100 ? 2 : 1);
      const after = guildLevel(g).level;
      if (after > before) out += ` ${t("Guild.LevelUp", { level: after })}`;
    }
    m.status = "done";
    g.log = [{ at: game.time.worldTime, text: out }, ...(g.log ?? [])].slice(0, 15);
  });
  if (out) {
    const guild = getGuilds().find(x => x.id === guildId);
    await chat(`<strong>${escapeHTML(guild?.name ?? "")}</strong>: ${out}`); await logActivity("guild", out);
    Hooks.callAll(`${MODULE_ID}.guildMission`, { guild, mission: guild?.missions.find(x => x.id === missionId), text: out });
  }
  return out;
}

/** Tesoro: tira en la tabla configurada (RollTable) o reparte las ganancias de recursos del gremio. */
async function guildTreasure(g, times = 1) {
  const parts = [];
  if (g.treasureTable) {
    const table = await fromUuid(g.treasureTable).catch(() => null) ?? game.tables.get(g.treasureTable);
    for (let i = 0; i < times && table; i++) {
      const res = await table.draw({ displayChat: false });
      parts.push(...res.results.map(r => r.name ?? r.text ?? r.description ?? ""));
    }
  }
  if (enabled("resources") && g.rewardGains?.length && g.factionId) {
    const { grantGains } = await import("./resources.js");
    parts.push(...(await grantGains(g.rewardGains, { factionId: g.factionId }, times, g.name)));
  }
  return parts.length ? ` (${parts.map(escapeHTML).join(", ")})` : "";
}

/** Simulación por días: avanza los encargos en curso y cobra a los trabajadores por periodo. */
export async function guildsTick(days) {
  if (!enabled("guilds") || days <= 0) return [];
  const lines = [];
  const list = getGuilds();
  for (const g of list) for (const m of g.missions.filter(x => x.status === "active")) m.daysLeft = Math.max(0, n0(m.daysLeft) - days);
  await saveList("guilds", list);
  for (const g of getGuilds()) for (const m of g.missions.filter(x => x.status === "active" && x.daysLeft <= 0)) lines.push(await resolveMission(g.id, m.id));
  // Trabajadores: pagan su coste en recursos de la facción del gremio cada periodo de reinos
  const every = Math.max(1, n0(setting("realmPeriodDays")) || 7);
  const all = getGuilds();
  for (const g of all) {
    const n = periods(g, days, every);
    if (!n || !g.workers?.length || !g.factionId || !enabled("resources")) continue;
    const { payCosts } = await import("./resources.js");
    for (const w of g.workers) if (w.costs?.length) {
      try { await payCosts(w.costs.map(c => ({ ...c, amount: n0(c.amount) * n0(w.count || 1) })), { factionId: g.factionId }, n, g.name); }
      catch (err) { lines.push(`${escapeHTML(g.name)}: ${escapeHTML(err.message)}`); }
    }
  }
  await saveList("guilds", all);
  return lines.filter(Boolean);
}

export function guildView(g) {
  const lv = guildLevel(g);
  const busy = new Set(g.missions.filter(x => x.status === "active").flatMap(x => x.assigned));
  return {
    ...g, ...lv, pct: lv.next ? Math.round(100 * (n0(g.xp) - lv.prev) / Math.max(1, lv.next - lv.prev)) : 100,
    members: g.members.map(m => { const a = game.actors.get(m.actorId); return { ...m, img: a?.img ?? `modules/${MODULE_ID}/assets/icons/presets/npc.svg`, busy: busy.has(m.id) }; }),
    full: g.members.length >= lv.capacity,
    missions: g.missions.map(m => ({
      ...m, diffLabel: t(`Guild.Diff.${m.difficulty}`), chance: Math.max(0, 100 - (GUILD_DIFFICULTIES[m.difficulty]?.fail ?? 45) + Math.max(0, m.assigned.length - 1) * 5),
      open: m.status === "open", active: m.status === "active", done: m.status === "done", resultLabel: m.result ? t(`Guild.Result.${m.result}`) : "",
      slots: g.members.map(mem => ({ id: mem.id, name: mem.name, on: m.assigned.includes(mem.id), busy: busy.has(mem.id) && !m.assigned.includes(mem.id) }))
    }))
  };
}
