/**
 * Gestión de reinos (ideas de Kingmaker, Strongholds & Followers y el Arca de Mutant: Year Zero):
 *  - Cargos de la corte asignados a actores. Cada cargo ocupado da una ventaja; algunos vacantes penalizan.
 *  - Malestar (0-20): sube con territorios inestables y cargos vacantes, baja con el consejero.
 *    Resta estabilidad y producción; a partir de 15 estalla una revuelta.
 *  - Sucesos de reino: cada turno, con cierta probabilidad, ocurre un suceso de la lista «event.realm».
 * No importa realms.js de forma estática para evitar dependencias circulares.
 */
import { t, escapeHTML, setting } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled } from "../core/features.js";
import { logActivity } from "../core/events.js";
import { periods } from "./sim-utils.js";

const n0 = v => Number(v) || 0;

/** Cargos: efecto mostrado en la interfaz y aplicado en territoryStats o en el turno. */
export const COURT_ROLES = {
  ruler: { icon: "fa-crown", img: "roles/ruler", vacancy: true },
  counselor: { icon: "fa-scroll", img: "roles/counselor" },
  general: { icon: "fa-shield-halved", img: "roles/general" },
  treasurer: { icon: "fa-coins", img: "roles/treasurer" },
  diplomat: { icon: "fa-handshake", img: "roles/diplomat" },
  priest: { icon: "fa-hands-praying", img: "roles/priest" },
  marshal: { icon: "fa-horse", img: "roles/marshal" },
  spymaster: { icon: "fa-user-secret", img: "roles/spymaster" },
  steward: { icon: "fa-wheat-awn", img: "roles/steward" }
};
export const MAX_UNREST = 20;

const filled = (realm, key) => !!realm?.roles?.[key] && !!game.actors?.get(realm.roles[key]);

/** Modificadores de la corte y del malestar para un territorio del reino (los usa territoryStats). */
export function courtMods(realm) {
  if (!realm) return { stability: 0, defense: 0, yieldPct: 0, influence: 0, growth: 0, threatFactor: 1 };
  const unrest = Math.max(0, Math.min(MAX_UNREST, n0(realm.unrest)));
  return {
    stability: (filled(realm, "ruler") ? 1 : 0) + (filled(realm, "priest") ? 1 : 0) - Math.floor(unrest / 4),
    defense: filled(realm, "general") ? 10 : 0,
    yieldPct: (filled(realm, "treasurer") ? 10 : 0) - unrest * 2,
    influence: (filled(realm, "diplomat") ? 10 : 0) + (filled(realm, "spymaster") ? 5 : 0),
    growth: filled(realm, "steward") ? 0.5 : 0,
    threatFactor: filled(realm, "marshal") ? 0.5 : 1
  };
}

export async function setCourtRole(realmId, role, actorId) {
  const list = getList("realms");
  const r = list.find(x => x.id === realmId);
  if (!r || !COURT_ROLES[role]) return;
  r.roles = { ...(r.roles ?? {}), [role]: actorId || "" };
  if (role === "ruler") r.rulerId = actorId || "";
  await saveList("realms", list);
}
export async function setUnrest(realmId, value) {
  const list = getList("realms");
  const r = list.find(x => x.id === realmId);
  if (!r) return;
  r.unrest = Math.max(0, Math.min(MAX_UNREST, Math.round(n0(value))));
  await saveList("realms", list);
}

/** ¿Es negativo un suceso? (para el jefe de espías) */
const isBad = fx => !!fx.threat || n0(fx.stab) < 0 || n0(fx.treasury) < 0 || n0(fx.pop) < 0 || n0(fx.unrest) > 0;

/** Aplica los efectos de un suceso a un reino. Devuelve el texto de efectos. */
export async function applyRealmEvent(realmId, effects = {}, text = "") {
  const realms = getList("realms");
  const realm = realms.find(x => x.id === realmId);
  if (!realm) return "";
  const ters = getList("territories");
  const mine = ters.filter(x => x.realmId === realmId);
  if (effects.stab) for (const ter of mine) ter.stability = Math.max(0, Math.min(100, n0(ter.stability) + n0(effects.stab)));
  if (effects.pop) for (const ter of mine) ter.population = Math.max(0, Math.round(n0(ter.population) * (1 + n0(effects.pop) / 100)));
  if (effects.unrest) realm.unrest = Math.max(0, Math.min(MAX_UNREST, n0(realm.unrest) + n0(effects.unrest)));
  if (effects.stab || effects.pop) await saveList("territories", ters);
  if (effects.treasury && realm.factionId && enabled("resources")) {
    try {
      const { getDefs, getValue, changeResource } = await import("./resources.js");
      for (const d of getDefs().filter(x => x.scope === "faction")) {
        const owner = `faction:${realm.factionId}`;
        const v = n0(getValue(d, owner));
        const delta = Math.round(Math.max(Math.abs(v), 10) * n0(effects.treasury) / 100);
        if (delta) await changeResource(d.id, owner, { delta, reason: text || realm.name });
      }
    } catch (err) { console.warn(err); }
  }
  if (effects.threat && mine.length) {
    const { spawnThreat } = await import("./threats.js");
    const target = mine[Math.floor(Math.random() * mine.length)];
    try { await spawnThreat(target.id, String(effects.threat)); } catch (err) { console.warn(err); }
  }
  const { effectsLabel } = await import("./generators.js");
  const label = effectsLabel(effects);
  realm.log = [{ at: game.time?.worldTime ?? 0, text, effects: label }, ...(realm.log ?? [])].slice(0, 12);
  await saveList("realms", realms);
  return label;
}

/** Turno de los reinos: malestar, revueltas y sucesos. Se llama desde la simulación por días. */
export async function kingdomTick(days) {
  if (!enabled("realms") || days <= 0) return [];
  const every = Math.max(1, n0(setting("realmPeriodDays")) || 7);
  const state = { ...(setting("kingdomState") ?? {}) };
  const n = periods(state, days, every);
  await game.settings.set("adventure-forge", "kingdomState", state);
  if (!n) return [];
  const lines = [];
  const { generate } = await import("./generators.js");
  const chance = Math.max(0, Math.min(100, n0(setting("realmEventChance")))) / 100;
  for (let i = 0; i < Math.min(n, 12); i++) {
    const realms = getList("realms");
    const ters = getList("territories");
    for (const realm of realms) {
      const mine = ters.filter(x => x.realmId === realm.id);
      if (!mine.length) continue;
      let delta = 0;
      if (COURT_ROLES.ruler.vacancy && !filled(realm, "ruler")) delta += 1;
      if (mine.some(x => n0(x.stability) < 25)) delta += 1;
      if (filled(realm, "counselor")) delta -= 1;
      realm.unrest = Math.max(0, Math.min(MAX_UNREST, n0(realm.unrest) + delta));
      // Revuelta
      if (realm.unrest >= 15) {
        const worst = [...mine].sort((a, b) => n0(a.stability) - n0(b.stability))[0];
        const { spawnThreat } = await import("./threats.js");
        try { await spawnThreat(worst.id, "rebels"); } catch (err) { console.warn(err); }
        realm.unrest -= 5;
        lines.push(t("Kingdom.Revolt", { realm: escapeHTML(realm.name), place: escapeHTML(worst.name) }));
      }
    }
    await saveList("realms", realms);
    // Sucesos
    for (const realm of getList("realms")) {
      if (!ters.some(x => x.realmId === realm.id) || Math.random() >= chance) continue;
      let ev = await generate("realmEvent");
      if (filled(realm, "spymaster") && isBad(ev.data.effects)) ev = await generate("realmEvent");
      const label = await applyRealmEvent(realm.id, ev.data.effects, ev.title);
      lines.push(`<strong>${escapeHTML(realm.name)}</strong>: ${escapeHTML(ev.title)} <small>(${escapeHTML(label)})</small>`);
    }
  }
  for (const l of lines) await logActivity("realm", l);
  return lines;
}

/** Vista de la corte de un reino para la interfaz. */
export function courtView(realm) {
  const mods = courtMods(realm);
  return {
    unrest: n0(realm?.unrest), unrestPct: Math.round(100 * n0(realm?.unrest) / MAX_UNREST), unrestBad: n0(realm?.unrest) >= 10,
    roles: Object.entries(COURT_ROLES).map(([k, r]) => {
      const a = game.actors?.get(realm?.roles?.[k] ?? "");
      return { key: k, icon: r.icon, img: `modules/adventure-forge/assets/icons/${r.img}.svg`, label: t(`Kingdom.Role.${k}`), effect: t(`Kingdom.RoleEffect.${k}`), actorId: a?.id ?? "", actorName: a?.name ?? "", actorImg: a?.img ?? "", vacant: !a, penalty: !a && !!r.vacancy };
    }),
    mods,
    log: (realm?.log ?? []).slice(0, 6)
  };
}
