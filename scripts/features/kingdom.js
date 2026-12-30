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
import { enabled, opt } from "../core/features.js";
import { logActivity } from "../core/events.js";
import { periods } from "./sim-utils.js";
import { EDICTS } from "../data/warfare.js";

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

/** Nivel de cada edicto (por defecto, el normal). */
export const edictLevel = (realm, key) => {
  const e = EDICTS[key];
  const v = realm?.edicts?.[key];
  return Math.max(0, Math.min(e.levels.length - 1, v === undefined || v === null ? e.def : Math.round(n0(v))));
};
/** Suma de los efectos de los edictos de un reino. */
export function edictMods(realm) {
  const out = { yield: 0, stab: 0, def: 0, growth: 0, unrest: 0 };
  if (!opt("realms.edicts")) return out;
  for (const key of Object.keys(EDICTS)) {
    const fx = EDICTS[key].levels[edictLevel(realm, key)] ?? {};
    for (const k of Object.keys(out)) out[k] += n0(fx[k]);
  }
  return out;
}
export async function setEdict(realmId, key, level) {
  if (!EDICTS[key]) return;
  const realms = getList("realms");
  const r = realms.find(x => x.id === realmId);
  if (!r) return;
  r.edicts = { ...(r.edicts ?? {}), [key]: Math.max(0, Math.min(EDICTS[key].levels.length - 1, Math.round(n0(level)))) };
  await saveList("realms", realms);
}

const filled = (realm, key) => opt("realms.court") && !!realm?.roles?.[key] && !!game.actors?.get(realm.roles[key]);

/** Modificadores de la corte y del malestar para un territorio del reino (los usa territoryStats). */
export function courtMods(realm) {
  if (!realm) return { stability: 0, defense: 0, yieldPct: 0, influence: 0, growth: 0, threatFactor: 1 };
  const unrest = opt("realms.unrest") ? Math.max(0, Math.min(MAX_UNREST, n0(realm.unrest))) : 0;
  const ed = edictMods(realm);
  return {
    stability: (filled(realm, "ruler") ? 1 : 0) + (filled(realm, "priest") ? 1 : 0) - Math.floor(unrest / 4) + ed.stab,
    defense: (filled(realm, "general") ? 10 : 0) + ed.def,
    yieldPct: (filled(realm, "treasurer") ? 10 : 0) - unrest * 2 + ed.yield,
    influence: (filled(realm, "diplomat") ? 10 : 0) + (filled(realm, "spymaster") ? 5 : 0),
    growth: (filled(realm, "steward") ? 0.5 : 0) + ed.growth,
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
/**
 * Qué edificios amortiguan cada clase de catástrofe (Nation Builder y Living Fantasy: graneros contra el hambre,
 * hospitales y baños contra la peste, fuentes y pozos contra el fuego, murallas contra saqueos y monstruos).
 * La clase sale de la amenaza que deja o, si no deja ninguna, de palabras del texto en cualquiera de los dos idiomas.
 */
const CATASTROPHE_GUARDS = [
  { re: /sequía|langosta|hambre|cosecha|ratas|drought|locust|famine|harvest|rats/i, icons: ["granary", "warehouse", "mill", "watermill"] },
  { re: /epidemia|peste|pozos.*envenen|plague|epidemic|poison/i, threat: ["plague"], icons: ["hospital", "bathhouse", "temple", "aqueduct", "monastery"] },
  { re: /incendio|fuego|fire|blaze/i, icons: ["well", "fountain", "aqueduct"] },
  { re: /riada|inundaci|crecida|flood/i, icons: ["aqueduct", "walls", "watermill"] },
  { re: /terremoto|earthquake/i, icons: ["fortress", "keep", "guild"] },
  { re: /saqueador|bandid|invas|raider|bandit|invad/i, threat: ["bandits", "invasion", "rebels"], icons: ["walls", "palisade", "fortress", "barracks", "watchtower", "gate"] },
  { re: /muertos|dragón|monstruo|undead|dragon|monster/i, threat: ["undead", "monsters"], icons: ["walls", "fortress", "temple", "mageTower", "barracks"] }
];

/** Si el reino tiene un edificio adecuado y en uso, la catástrofe hace la mitad de daño y no deja amenaza. */
export function mitigateCatastrophe(realmId, text = "", effects = {}) {
  const guard = CATASTROPHE_GUARDS.find(g => g.threat?.includes(effects.threat) || g.re.test(text));
  if (!guard) return { effects, by: "" };
  const terIds = new Set(getList("territories").filter(x => x.realmId === realmId).map(x => x.id));
  const bps = getList("blueprints");
  const iconOf = h => String(bps.find(b => b.id === h.blueprintId)?.img ?? "").split("/").pop().replace(/\.\w+$/, "");
  const h = getList("holdings").find(x => terIds.has(x.territoryId) && x.status !== "building" && x.status !== "inactive" && guard.icons.includes(iconOf(x)));
  if (!h) return { effects, by: "" };
  const out = {};
  for (const [k, v] of Object.entries(effects)) {
    if (k === "threat") continue;
    const n = Number(v);
    // Sólo se suaviza lo que hace daño: menos estabilidad, población o tesoro, y más descontento
    out[k] = !Number.isFinite(n) ? v : (k === "unrest" ? (n > 0 ? Math.ceil(n / 2) : n) : (n < 0 ? Math.trunc(n / 2) : n));
  }
  return { effects: out, by: h.name || bps.find(b => b.id === h.blueprintId)?.name || "" };
}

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
      if (!opt("realms.unrest")) continue;
      let delta = 0;
      if (COURT_ROLES.ruler.vacancy && opt("realms.court") && !filled(realm, "ruler")) delta += 1;
      if (mine.some(x => n0(x.stability) < 25)) delta += 1;
      if (filled(realm, "counselor")) delta -= 1;
      delta += edictMods(realm).unrest;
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
      if (!opt("realms.realmEvents") || !ters.some(x => x.realmId === realm.id) || Math.random() >= chance) continue;
      let ev = await generate("realmEvent");
      if (filled(realm, "spymaster") && isBad(ev.data.effects)) ev = await generate("realmEvent");
      const label = await applyRealmEvent(realm.id, ev.data.effects, ev.title);
      lines.push(`<strong>${escapeHTML(realm.name)}</strong>: ${escapeHTML(ev.title)} <small>(${escapeHTML(label)})</small>`);
    }
    // Catástrofes: raras pero graves (probabilidad aparte)
    const cat = Math.max(0, Math.min(100, n0(setting("catastropheChance")))) / 100;
    if (opt("realms.catastrophes") && cat > 0) {
      for (const realm of getList("realms")) {
        if (!ters.some(x => x.realmId === realm.id) || Math.random() >= cat) continue;
        const ev = await generate("catastrophe");
        const { effects, by } = mitigateCatastrophe(realm.id, ev.title, ev.data.effects);
        const label = await applyRealmEvent(realm.id, effects, ev.title);
        const note = by ? ` · ${t("Realm.Mitigated", { name: by })}` : "";
        lines.push(`<strong>${escapeHTML(realm.name)}</strong>: <i class="fa-solid fa-house-flood-water"></i> ${escapeHTML(ev.title)} <small>(${escapeHTML(label + note)})</small>`);
      }
    }
  }
  for (const l of lines) await logActivity("realm", l);
  return lines;
}

/* ---------------- Títulos y vasallaje ---------------- */

export const TITLE_RANKS = ["lordship", "barony", "county", "duchy", "kingdom", "empire"];

/** Rango del título según el número de territorios (umbrales configurables). */
export function titleOf(realm, territories = getList("territories")) {
  const n = territories.filter(x => x.realmId === realm?.id).length;
  const th = String(setting("titleThresholds") || "1,3,6,12,25,50").split(",").map(x => Number(x) || 0);
  let rank = 0;
  th.forEach((v, i) => { if (n >= v) rank = i; });
  return { key: TITLE_RANKS[Math.min(rank, TITLE_RANKS.length - 1)], territories: n };
}

/** Reinos vasallos directos de un reino. */
export const vassalsOf = (realmId, realms = getList("realms")) => realms.filter(r => r.liegeId === realmId);

/** ¿B está por encima de A en la cadena de vasallaje? (evita ciclos). */
function isAbove(realms, a, b) {
  let cur = realms.find(r => r.id === a), guard = 0;
  while (cur?.liegeId && guard++ < 50) { if (cur.liegeId === b) return true; cur = realms.find(r => r.id === cur.liegeId); }
  return false;
}

/** Fija el señor de un reino y el tributo (% de su producción). */
export async function setLiege(realmId, liegeId, tribute = null) {
  const realms = getList("realms");
  const r = realms.find(x => x.id === realmId);
  if (!r) return;
  if (liegeId && (liegeId === realmId || isAbove(realms, liegeId, realmId))) throw new Error(t("Vassal.Cycle"));
  r.liegeId = liegeId || "";
  if (tribute !== null) r.tribute = Math.max(0, Math.min(100, Math.round(n0(tribute))));
  else r.tribute ??= Number(setting("defaultTribute") ?? 10);
  await saveList("realms", realms);
}

/** Parte de la producción que se queda el vasallo y la que va a su señor. */
export function tributeShare(realm, realms = getList("realms")) {
  if (!opt("realms.vassals") || !realm?.liegeId) return { keep: 1, give: 0, liege: null };
  const liege = realms.find(x => x.id === realm.liegeId);
  if (!liege) return { keep: 1, give: 0, liege: null };
  const give = Math.max(0, Math.min(1, n0(realm.tribute ?? setting("defaultTribute") ?? 10) / 100));
  return { keep: 1 - give, give, liege };
}

/** Vista del vasallaje de un reino para el panel. */
export function vassalView(realm) {
  const realms = getList("realms");
  const title = titleOf(realm);
  const liege = realms.find(x => x.id === realm?.liegeId);
  return {
    on: opt("realms.vassals"), titleKey: title.key, titleLabel: t(`Vassal.Title.${title.key}`), territories: title.territories,
    liegeName: liege?.name ?? "", liegeColor: liege?.color ?? "", tribute: n0(realm?.tribute ?? setting("defaultTribute") ?? 10),
    vassals: vassalsOf(realm?.id, realms).map(v => ({ id: v.id, name: v.name, color: v.color, tribute: n0(v.tribute ?? 10), title: t(`Vassal.Title.${titleOf(v).key}`) })),
    liegeOptions: [{ value: "", label: t("Vassal.Independent") }, ...realms.filter(x => x.id !== realm?.id && !isAbove(realms, x.id, realm?.id)).map(x => ({ value: x.id, label: x.name, selected: x.id === realm?.liegeId }))]
  };
}

/** Texto corto con los efectos de un nivel de edicto. */
export function edictEffectText(fx) {
  const sign = v => (v > 0 ? `+${v}` : `${v}`);
  const parts = [];
  if (fx.yield) parts.push(`${t("Edict.Fx.yield")} ${sign(fx.yield)} %`);
  if (fx.stab) parts.push(`${t("Edict.Fx.stab")} ${sign(fx.stab)}`);
  if (fx.def) parts.push(`${t("Edict.Fx.def")} ${sign(fx.def)} %`);
  if (fx.growth) parts.push(`${t("Edict.Fx.growth")} ${sign(fx.growth)}`);
  if (fx.unrest) parts.push(`${t("Edict.Fx.unrest")} ${sign(fx.unrest)}`);
  return parts.join(", ") || t("Edict.Fx.none");
}

/** Vista de la corte de un reino para la interfaz. */
export function courtView(realm) {
  const mods = courtMods(realm);
  return {
    unrestOn: opt("realms.unrest"), courtOn: opt("realms.court"), edictsOn: opt("realms.edicts"),
    unrest: n0(realm?.unrest), unrestPct: Math.round(100 * n0(realm?.unrest) / MAX_UNREST), unrestBad: n0(realm?.unrest) >= 10,
    roles: Object.entries(COURT_ROLES).map(([k, r]) => {
      const a = game.actors?.get(realm?.roles?.[k] ?? "");
      return { key: k, icon: r.icon, img: `modules/adventure-forge/assets/icons/${r.img}.svg`, label: t(`Kingdom.Role.${k}`), effect: t(`Kingdom.RoleEffect.${k}`), actorId: a?.id ?? "", actorName: a?.name ?? "", actorImg: a?.img ?? "", vacant: !a, penalty: !a && !!r.vacancy };
    }),
    mods,
    edicts: Object.entries(EDICTS).map(([key, e]) => {
      const lv = edictLevel(realm, key);
      return {
        key, icon: e.icon, label: t(`Edict.${key}.Label`), level: lv,
        options: e.levels.map((fx, i) => ({ value: i, label: t(`Edict.${key}.L${i}`), selected: i === lv, effects: edictEffectText(fx) })),
        effects: edictEffectText(e.levels[lv] ?? {})
      };
    }),
    log: (realm?.log ?? []).slice(0, 6)
  };
}
