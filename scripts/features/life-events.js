/**
 * Acontecimientos (v2.21): sucesos del mundo, de los reinos, del grupo y de cada personaje.
 * Cada acontecimiento se define en una colección editable («lifeEvents»):
 *  - ámbito (mundo, reino, grupo, personaje), peso, probabilidad, espera entre repeticiones y máximo de veces;
 *  - condiciones (estación, tiempo, terreno, lugar, estabilidad, nivel, dentro de un reino);
 *  - texto con marcadores ({actor}, {place}, {realm}, {party}) y a quién se muestra;
 *  - efectos inmediatos y hasta cuatro opciones, cada una con prueba opcional y efectos de éxito y de fallo.
 * Se tiran una vez por periodo de reino desde el «Mundo vivo».
 */
import { terName } from "./realms.js";
import { t, escapeHTML, randomId, setting, setSetting, worldTime, secondsPerDay, partyActors, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { LIFE_EVENTS } from "../data/life-events.js";

const n0 = v => Number(v) || 0;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const lang = () => ((game.i18n?.lang ?? "en").startsWith("es") ? 0 : 1);
const loc = v => (String(v ?? "").includes("|") ? String(v).split("|")[lang()] ?? String(v).split("|")[0] : String(v ?? ""));

export const EVENT_SCOPES = ["world", "realm", "party", "character"];
export const EFFECT_TYPES = ["money", "xp", "damage", "injury", "item", "reputation", "resource", "letter", "rumor", "quest", "stability", "unrest", "population", "threat", "clock", "market", "weather", "message"];
export const EFFECT_TARGETS = { money: ["actor", "each", "one"], xp: ["actor", "each", "one"], damage: ["actor", "each", "one"], injury: ["actor", "each", "one"], item: ["actor", "one", "each"], reputation: ["actor", "each", "one"], resource: ["actor", "one", "party", "world", "realm"], letter: ["actor", "one", "each"], stability: ["place"], population: ["place"], threat: ["place"], unrest: ["realm"], market: ["demand", "supply"] };
export const LOCATIONS = ["any", "settlement", "wild", "water"];
const WATER = new Set(["sea", "coast", "lake", "ocean", "river", "reef"]);
const THREAT_KINDS = ["bandits", "monsters", "rebels", "plague", "undead", "invasion", "cult", "custom"];
const MARKET_KINDS = ["war", "food", "medicine", "luxury"];

export function newEventDef(data = {}) {
  return {
    id: randomId(), key: "", name: t("Events.NewName"), scope: "party", icon: "fa-star", enabled: true,
    weight: 1, chance: 100, cooldown: 30, maxTimes: 0, visibility: "owner",
    cond: { seasons: [], weathers: "", terrains: "", location: "any", minStability: "", maxStability: "", minLevel: "", maxLevel: "", inRealm: false },
    text: "", effects: [], choices: [], ...data
  };
}
export const newEffect = (type = "message") => ({ id: randomId(), type, target: EFFECT_TARGETS[type]?.[0] ?? "", value: "", ref: "", amount: 0 });
export const newChoice = () => ({ id: randomId(), label: t("Events.NewChoice"), check: "", dc: 0, effects: [], fail: [] });

/** Añade los acontecimientos de ejemplo que falten (o los repone). Devuelve cuántos añadió. */
export async function loadEventPack({ replace = false, only = null } = {}) {
  const list = getList("lifeEvents");
  const fx = arr => (arr ?? []).map(e => ({ id: randomId(), type: e.type, target: e.target || EFFECT_TARGETS[e.type]?.[0] || "", value: loc(e.value), ref: loc(e.ref), amount: n0(e.amount) }));
  let added = 0;
  for (const d of LIFE_EVENTS) {
    if (only && !only.has(d.key)) continue;
    const id = `le-${d.key}`;
    const i = list.findIndex(x => x.id === id);
    if (i >= 0 && !replace) continue;
    const def = newEventDef({
      id, key: d.key, scope: d.scope, icon: d.icon, weight: d.weight, chance: d.chance, cooldown: d.cooldown ?? 30,
      visibility: d.scope === "world" || d.scope === "realm" ? "gm" : "owner",
      name: loc(d.name.join("|")), text: loc(d.text.join("|")),
      cond: { ...newEventDef().cond, ...(d.cond ?? {}) },
      effects: fx(d.effects),
      choices: (d.choices ?? []).map(c => ({ id: randomId(), label: loc(c.label.join("|")), check: c.check ?? "", dc: n0(c.dc), effects: fx(c.effects), fail: fx(c.fail) }))
    });
    if (i >= 0) list[i] = def; else { list.push(def); added++; }
  }
  await saveList("lifeEvents", list);
  return added;
}

/**
 * Primera vez: carga todos los ejemplos. Después, sólo los que trae una versión nueva del módulo
 * (los que hayas borrado no vuelven).
 */
export async function syncEventPack() {
  if (!game.user?.isGM) return 0;
  const seeded = !!setting("lifeEventsSeeded");
  // Mundos de la 2.21: ya conocían los 46 primeros (desde la 2.22 se guarda la lista)
  const stored = setting("lifeEventsKnown") ?? [];
  const known = new Set(stored.length ? stored : seeded ? LIFE_EVENTS.slice(0, 46).map(d => d.key) : []);
  const fresh = LIFE_EVENTS.filter(d => !known.has(d.key));
  if (seeded && !fresh.length) return 0;
  let added = 0;
  if (!seeded) added = await loadEventPack();
  else {
    const list = getList("lifeEvents");
    const ids = new Set(list.map(d => d.id));
    added = fresh.filter(d => !ids.has(`le-${d.key}`)).length;
    if (added) await loadEventPack({ only: new Set(fresh.map(d => d.key)) });
  }
  await setSetting("lifeEventsKnown", LIFE_EVENTS.map(d => d.key));
  await setSetting("lifeEventsSeeded", true);
  return added;
}

/* ---------------- Contexto y condiciones ---------------- */

async function season() { try { return await (await import("./exploration.js")).currentSeason(); } catch { return 0; } }
function weatherNow() { return setting("weather")?.kind ?? "clear"; }

async function placeInfo(ter) {
  if (!ter) return { ter: null, pattern: "", terrainKeys: [], settlement: false };
  const { terrainOf, patternOf } = await import("./realms.js");
  const terrain = terrainOf(ter);
  const pattern = patternOf(terrain);
  // El terreno se reconoce por su estilo (forest), por su clave del catálogo (taiga) o por su nombre
  const terrainKeys = [pattern, terrain?.terrainKey, terrain?.key, String(terrain?.name ?? "").toLowerCase()].filter(Boolean);
  const settlement = pattern === "city" || n0(ter.development) >= 3 || !!getList("realms").find(r => r.capitalId === ter.id);
  return { ter, pattern, terrainKeys, settlement };
}

/** ¿Se cumplen las condiciones del acontecimiento en este contexto? */
export function conditionsOk(def, ctx) {
  const c = def.cond ?? {};
  if (c.seasons?.length && !c.seasons.map(Number).includes(Number(ctx.season))) return false;
  if (c.weathers && !String(c.weathers).split(",").map(s => s.trim()).filter(Boolean).includes(ctx.weather)) return false;
  if (c.terrains) {
    const want = String(c.terrains).toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    const have = ctx.terrainKeys?.length ? ctx.terrainKeys : [ctx.pattern];
    if (want.length && !want.some(w => have.includes(w))) return false;
  }
  if (c.location === "settlement" && !ctx.settlement) return false;
  if (c.location === "wild" && (ctx.settlement || WATER.has(ctx.pattern) || !ctx.ter)) return false;
  if (c.location === "water" && !WATER.has(ctx.pattern) && !(ctx.terrainKeys ?? []).some(k => WATER.has(k))) return false;
  const st = n0(ctx.ter?.stability ?? 50);
  if (c.minStability !== "" && c.minStability !== undefined && c.minStability !== null && st < n0(c.minStability)) return false;
  if (c.maxStability !== "" && c.maxStability !== undefined && c.maxStability !== null && st > n0(c.maxStability)) return false;
  if (c.inRealm && !ctx.realm) return false;
  if (ctx.actor && (c.minLevel !== "" && c.minLevel != null || c.maxLevel !== "" && c.maxLevel != null)) {
    const lv = adapter().level(ctx.actor);
    if (c.minLevel !== "" && c.minLevel != null && lv < n0(c.minLevel)) return false;
    if (c.maxLevel !== "" && c.maxLevel != null && lv > n0(c.maxLevel)) return false;
  }
  return true;
}

function ready(def, state, now) {
  if (def.enabled === false) return false;
  const s = state[def.id];
  if (!s) return true;
  if (n0(def.maxTimes) > 0 && n0(s.times) >= n0(def.maxTimes)) return false;
  return now - n0(s.last) >= n0(def.cooldown) * secondsPerDay();
}

function weighted(defs) {
  const total = defs.reduce((s, d) => s + Math.max(0, n0(d.weight) || 1), 0);
  let r = Math.random() * total;
  for (const d of defs) { r -= Math.max(0, n0(d.weight) || 1); if (r <= 0) return d; }
  return defs.at(-1);
}

/* ---------------- Tirada por periodo ---------------- */

const on = part => enabled("living") && opt(`living.${part}`);

/**
 * Un periodo de acontecimientos. k = intensidad del mundo vivo.
 * Devuelve las líneas para el informe del turno.
 */
export async function eventsTick(k = 1) {
  if (!enabled("living")) return [];
  await syncEventPack();
  const defs = getList("lifeEvents").filter(d => d.enabled !== false);
  if (!defs.length) return [];
  const state = { ...(setting("lifeEventState") ?? {}) };
  const now = worldTime();
  const lines = [];
  const base = { season: await season(), weather: weatherNow() };
  const ters = getList("territories");
  const realms = getList("realms");
  const realmOf = ter => realms.find(r => r.id === ter?.realmId) ?? null;
  const fire = async (def, ctx) => {
    if (Math.random() * 100 >= Math.max(0, n0(def.chance))) return;
    const out = await fireEvent(def, ctx);
    if (out) { lines.push(out); state[def.id] = { last: now, times: n0(state[def.id]?.times) + 1 }; }
  };
  // Mundo y reinos: varios intentos por periodo
  if (on("globalEvents")) {
    const tries = Math.max(0, Math.round(n0(setting("eventsWorldPerPeriod") ?? 1) * Math.min(3, k)));
    for (let i = 0; i < tries; i++) {
      const scope = realms.length && Math.random() < 0.35 ? "realm" : "world";
      let ctx;
      if (scope === "realm") {
        const realm = pick(realms);
        const ter = ters.find(x => x.id === realm.capitalId) ?? ters.find(x => x.realmId === realm.id);
        ctx = { ...base, ...(await placeInfo(ter)), realm, scope };
      } else {
        const ter = pick(ters.filter(x => x.realmId)) ?? pick(ters);
        ctx = { ...base, ...(await placeInfo(ter)), realm: realmOf(ter), scope };
      }
      const cand = defs.filter(d => d.scope === scope && ready(d, state, now) && conditionsOk(d, ctx));
      if (cand.length) await fire(weighted(cand), ctx);
    }
  }
  // Grupo: en el lugar donde está el grupo
  const party = partyActors();
  const pState = setting("party") ?? {};
  const pTer = ters.find(x => x.id === pState.territoryId) ?? null;
  const pInfo = await placeInfo(pTer);
  if (party.length && on("partyEvents") && Math.random() * 100 < n0(setting("eventsPartyChance") ?? 40) * Math.min(2.5, k)) {
    const ctx = { ...base, ...pInfo, realm: realmOf(pTer), party, scope: "party" };
    const cand = defs.filter(d => d.scope === "party" && ready(d, state, now) && conditionsOk(d, ctx));
    if (cand.length) await fire(weighted(cand), ctx);
  }
  // Personajes: cada uno por separado
  if (party.length && on("characterEvents")) {
    const chance = n0(setting("eventsCharacterChance") ?? 15) * Math.min(2.5, k);
    for (const actor of party) {
      if (Math.random() * 100 >= chance) continue;
      const ctx = { ...base, ...pInfo, realm: realmOf(pTer), party, actor, scope: "character" };
      const cand = defs.filter(d => d.scope === "character" && ready(d, state, now) && conditionsOk(d, ctx));
      if (cand.length) await fire(weighted(cand), ctx);
    }
  }
  await setSetting("lifeEventState", state);
  return lines;
}

/* ---------------- Disparo ---------------- */

function fmt(text, ctx) {
  const party = ctx.party ?? partyActors();
  return String(text ?? "")
    .replace(/\{actor\}/g, ctx.actor?.name ?? party[0]?.name ?? t("Events.Someone"))
    .replace(/\{place\}/g, terName(ctx.ter) || t("Events.Somewhere"))
    .replace(/\{realm\}/g, ctx.realm?.name ?? t("Events.TheRealm"))
    .replace(/\{party\}/g, party.map(a => a.name).join(", ") || t("Events.TheParty"));
}

/** Contexto guardable en el mensaje (ids en lugar de documentos). */
const pack = ctx => ({ scope: ctx.scope, terId: ctx.ter?.id ?? "", realmId: ctx.realm?.id ?? "", actorId: ctx.actor?.id ?? "", partyIds: (ctx.party ?? []).map(a => a.id) });
async function unpack(p) {
  const ter = getList("territories").find(x => x.id === p.terId) ?? null;
  return { ...(await placeInfo(ter)), scope: p.scope, realm: getList("realms").find(r => r.id === p.realmId) ?? null, actor: game.actors.get(p.actorId) ?? null, party: (p.partyIds ?? []).map(id => game.actors.get(id)).filter(Boolean) };
}

function whisperFor(def, ctx) {
  const gms = game.users.filter(u => u.isGM).map(u => u.id);
  if (def.visibility === "all") return [];
  if (def.visibility === "gm") return gms;
  const actors = ctx.actor ? [ctx.actor] : (ctx.party ?? []);
  const owners = game.users.filter(u => !u.isGM && actors.some(a => a.testUserPermission?.(u, "OWNER"))).map(u => u.id);
  return [...new Set([...gms, ...owners])];
}

/** Dispara un acontecimiento: aplica sus efectos inmediatos y publica la tarjeta (con opciones si las tiene). */
export async function fireEvent(def, ctx) {
  ctx.def ??= def;
  const outcome = def.effects?.length ? await applyEffects(def.effects, ctx) : [];
  const text = fmt(def.text, ctx);
  const choices = (def.choices ?? []).map((c, i) => `<button type="button" data-af-life-choice="${i}"><i class="fa-solid ${c.check ? "fa-dice-d20" : "fa-hand-pointer"}"></i> ${escapeHTML(fmt(c.label, ctx))}${c.check ? ` <small>${escapeHTML(adapter().checkLabel(c.check))}${n0(c.dc) ? ` · ${n0(c.dc)}` : ""}</small>` : ""}</button>`).join("");
  // Quién o dónde: el personaje; el reino si es un suceso de reino; si no, el lugar
  const who = ctx.actor?.name ?? (def.scope === "realm" ? ctx.realm?.name : null) ?? (terName(ctx.ter) || ctx.realm?.name) ?? "";
  const content = `<div class="af-life-event" data-scope="${def.scope}"><h3><i class="fa-solid ${escapeHTML(def.icon || "fa-star")}"></i> ${escapeHTML(def.name)}</h3>
    <p class="af-life-meta">${escapeHTML(t(`Events.Scope.${def.scope}`))}${who ? ` · ${escapeHTML(who)}` : ""}</p><p>${escapeHTML(text)}</p>
    ${outcome.length ? `<ul class="af-life-out">${outcome.map(l => `<li>${l}</li>`).join("")}</ul>` : ""}
    ${choices ? `<div class="af-life-choices">${choices}</div>` : ""}<div class="af-life-result"></div></div>`;
  try {
    await ChatMessage.implementation.create({
      content: `<div class="adventure-forge af-chat">${content}</div>`, speaker: { alias: t("Events.Title") }, whisper: whisperFor(def, ctx),
      flags: { [MODULE_ID]: { lifeEvent: { defId: def.id, ctx: pack(ctx), choices: (def.choices ?? []).length, resolved: false } } }
    });
  } catch (err) { console.warn("Adventure Forge | acontecimiento", err); }
  const line = t("Events.Line", { name: escapeHTML(def.name), who: escapeHTML(who) }) + (outcome.length ? ` — ${outcome.join(" · ")}` : "");
  await logActivity("event", line);
  return line;
}

/* ---------------- Efectos ---------------- */

async function roll(formula) {
  const f = String(formula ?? "").trim();
  if (!f) return 0;
  if (/^-?\d+(\.\d+)?$/.test(f)) return Number(f);
  try { const r = await new Roll(f).evaluate(); return Math.round(Number(r.total) || 0); } catch { return n0(parseInt(f, 10)); }
}

function targetsOf(e, ctx) {
  const party = ctx.party?.length ? ctx.party : partyActors();
  switch (e.target) {
    case "actor": return ctx.actor ? [ctx.actor] : party.slice(0, 1);
    case "each": return party;
    case "one": return ctx.actor ? [ctx.actor] : party.length ? [pick(party)] : [];
    default: return ctx.actor ? [ctx.actor] : party;
  }
}

async function itemData(name) {
  const w = game.items?.getName?.(name);
  if (w) return w.toObject();
  const types = game.documentTypes?.Item ?? Object.keys(CONFIG.Item?.dataModels ?? {});
  const type = ["loot", "treasure", "equipment", "item", "gear", "base"].find(x => types.includes(x)) ?? types[0] ?? "base";
  return { name, type, img: "icons/svg/item-bag.svg" };
}

/** Aplica una lista de efectos. Devuelve frases cortas con lo que ha pasado. */
export async function applyEffects(effects, ctx) {
  const out = [];
  const A = adapter();
  for (const e of effects ?? []) {
    try {
      const v = ["money", "xp", "damage", "reputation", "resource", "stability", "unrest", "population", "clock", "market"].includes(e.type) ? await roll(e.value) : 0;
      const text = fmt(e.value, ctx);
      switch (e.type) {
        case "money": for (const a of targetsOf(e, ctx)) {
          if (!v) continue;
          // Nadie paga más de lo que tiene: lo que falta se anota
          const d = v < 0 ? -Math.min(Math.max(0, n0(A.getFunds(a))), -v) : v;
          if (d) { try { await A.adjustFunds(a, d); } catch (err) { console.warn(err); continue; } out.push(t(d > 0 ? "Events.Fx.MoneyUp" : "Events.Fx.MoneyDown", { name: escapeHTML(a.name), n: Math.abs(d) })); }
          if (v < 0 && -d < -v) out.push(t("Events.Fx.Broke", { name: escapeHTML(a.name), n: -v + d }));
        } break;
        case "xp": for (const a of targetsOf(e, ctx)) { if (v && await A.addXP(a, v)) out.push(t("Events.Fx.XP", { name: escapeHTML(a.name), n: v })); } break;
        case "damage": for (const a of targetsOf(e, ctx)) { if (v > 0 && await A.applyDamage(a, v)) { out.push(t("Events.Fx.Damage", { name: escapeHTML(a.name), n: v })); } } break;
        case "injury": {
          const { addInjury } = await import("./injuries.js");
          for (const a of targetsOf(e, ctx)) { await addInjury(a, { name: text || t("Events.Fx.Ailment"), days: n0(e.amount) || 3, source: t("Events.Title") }); out.push(t("Events.Fx.Injury", { name: escapeHTML(a.name), what: escapeHTML(text), days: n0(e.amount) || 3 })); }
          break;
        }
        case "item": {
          const { giveItem } = await import("./forge.js");
          const data = await itemData(text);
          for (const a of targetsOf(e, ctx)) { await giveItem(a, data, Math.max(1, n0(e.amount) || 1)); out.push(t("Events.Fx.Item", { name: escapeHTML(a.name), what: escapeHTML(text) })); }
          break;
        }
        case "reputation": {
          if (!enabled("factions") || !v) break;
          const { changeRep } = await import("./social.js");
          const factions = getList("factions");
          const f = factions.find(x => x.id === e.ref) ?? (ctx.realm?.factionId ? factions.find(x => x.id === ctx.realm.factionId) : null) ?? pick(factions);
          if (!f) break;
          for (const a of targetsOf(e, ctx)) await changeRep(f.id, a.id, v);
          out.push(t("Events.Fx.Rep", { faction: escapeHTML(f.name), n: v > 0 ? `+${v}` : v }));
          break;
        }
        case "resource": {
          if (!enabled("resources") || !v || !e.ref) break;
          const R = await import("./resources.js");
          const def = R.defById(e.ref);
          if (!def) break;
          const actors = ["actor", "one"].includes(e.target) ? targetsOf(e, ctx) : [null];
          for (const a of actors) await R.changeResource(def.id, R.resolveOwner(def, { actor: a ?? ctx.actor ?? null, factionId: ctx.realm?.factionId || undefined }), { delta: v, reason: t("Events.Title") });
          out.push(t("Events.Fx.Resource", { name: escapeHTML(def.name), n: v > 0 ? `+${v}` : v }));
          break;
        }
        case "letter": {
          if (!enabled("mail")) break;
          const { sendSystemLetter } = await import("./mail.js");
          for (const a of targetsOf(e, ctx)) await sendSystemLetter({ toActorId: a.id, fromName: fmt(e.ref, ctx) || t("Events.Stranger"), subject: ctx.def?.name || t("Events.Letter"), body: `<p>${escapeHTML(text)}</p>`, days: Math.max(0, n0(e.amount)) || 1 });
          out.push(t("Events.Fx.Letter"));
          break;
        }
        case "rumor": {
          if (!enabled("rumors") || !text) break;
          const { newRumor } = await import("./rumors.js");
          await saveList("rumors", [...getList("rumors"), { ...newRumor(), text, location: terName(ctx.ter) || "", auto: true }]);
          out.push(t("Events.Fx.Rumor"));
          break;
        }
        case "quest": {
          if (!enabled("quests") || !text) break;
          const Q = await import("./quests.js");
          await Q.upsertQuest(Q.newQuest({ title: text, status: "available", location: terName(ctx.ter) || "", category: t("Events.Title"), description: `<p>${escapeHTML(fmt((ctx.def?.text) ?? "", ctx))}</p>`, custom: { lifeEvent: true } }));
          out.push(t("Events.Fx.Quest", { title: escapeHTML(text) }));
          break;
        }
        case "stability": case "population": {
          if (!ctx.ter) break;
          const ters = getList("territories");
          const ter = ters.find(x => x.id === ctx.ter.id);
          if (!ter) break;
          if (e.type === "stability") ter.stability = Math.max(0, Math.min(100, n0(ter.stability ?? 50) + v));
          else ter.population = Math.max(0, Math.round(n0(ter.population) * (1 + v / 100)));
          await saveList("territories", ters);
          out.push(t(`Events.Fx.${e.type === "stability" ? "Stability" : "Population"}`, { place: escapeHTML(terName(ter)), n: v > 0 ? `+${v}` : v }));
          break;
        }
        case "unrest": {
          if (!ctx.realm || !v) break;
          const { setUnrest } = await import("./kingdom.js");
          const r = getList("realms").find(x => x.id === ctx.realm.id);
          if (r) { await setUnrest(r.id, n0(r.unrest) + v); out.push(t("Events.Fx.Unrest", { realm: escapeHTML(r.name), n: v > 0 ? `+${v}` : v })); }
          break;
        }
        case "threat": {
          if (!enabled("realms") || !ctx.ter) break;
          const max = n0(setting("livingMaxThreats") ?? 12);
          if (getList("threats").length >= max) break;
          const { spawnThreat } = await import("./threats.js");
          const th = await spawnThreat(ctx.ter.id, THREAT_KINDS.includes(e.ref) ? e.ref : "bandits", n0(e.amount) > 1 ? { level: Math.min(5, n0(e.amount)) } : {});
          out.push(t("Events.Fx.Threat", { name: escapeHTML(th.name), place: escapeHTML(terName(ctx.ter)) }));
          break;
        }
        case "clock": {
          if (!enabled("clocks") || !e.ref) break;
          const { advanceClock } = await import("./clocks.js");
          await advanceClock(e.ref, v || 1);
          out.push(t("Events.Fx.Clock", { name: escapeHTML(getList("clocks").find(c => c.id === e.ref)?.name ?? "?"), n: v || 1 }));
          break;
        }
        case "market": {
          if (!enabled("market") || !v) break;
          const { marketShift } = await import("./living.js");
          const goods = await marketShift(MARKET_KINDS.includes(e.ref) ? e.ref : "luxury", e.target === "supply" ? "supply" : "demand", v / 100);
          if (goods) out.push(t(e.target === "supply" ? "Events.Fx.Supply" : "Events.Fx.Demand", { goods: escapeHTML(goods), n: v > 0 ? `+${v}` : v }));
          break;
        }
        case "weather": {
          const ex = await import("./exploration.js");
          if (e.ref) { await ex.setWeather(e.ref); out.push(t("Events.Fx.Weather", { weather: t(`Weather.${e.ref}`) })); }
          break;
        }
        case "message": if (text) out.push(escapeHTML(text)); break;
      }
    } catch (err) { console.warn(`Adventure Forge | efecto ${e.type}`, err); }
  }
  return out;
}

/* ---------------- Opciones en el chat ---------------- */

registerHandler("lifeEventResolve", async ({ messageId, choice, success }, user) => {
  const msg = game.messages.get(messageId);
  const data = msg?.getFlag(MODULE_ID, "lifeEvent");
  if (!data || data.resolved) throw new Error(t("Events.AlreadyResolved"));
  const def = getList("lifeEvents").find(d => d.id === data.defId);
  const c = def?.choices?.[Number(choice)];
  if (!c) throw new Error(t("Errors.NotFound"));
  const ctx = await unpack(data.ctx);
  ctx.def = def;
  if (!user.isGM) {
    const actors = ctx.actor ? [ctx.actor] : ctx.party;
    if (!actors.some(a => a.testUserPermission?.(user, "OWNER"))) throw new Error(t("Errors.GMOnly"));
  }
  const ok = success !== false;
  const lines = await applyEffects(ok ? c.effects : c.fail, ctx);
  const head = `${escapeHTML(fmt(c.label, ctx))}${c.check ? ` — ${escapeHTML(t(ok ? "Events.Success" : "Events.Failure"))}` : ""}`;
  const icon = !c.check ? "fa-hand-pointer" : ok ? "fa-check" : "fa-xmark";
  const res = `<p class="af-life-picked"><i class="fa-solid ${icon}" aria-hidden="true"></i> ${head}</p>${lines.length ? `<ul class="af-life-out">${lines.map(l => `<li>${l}</li>`).join("")}</ul>` : ""}`;
  const html = msg.content.replace(/<div class="af-life-choices">[\s\S]*?<\/div><div class="af-life-result"><\/div>/, `<div class="af-life-result">${res}</div>`);
  await msg.update({ content: html, [`flags.${MODULE_ID}.lifeEvent.resolved`]: true });
  await logActivity("event", `${escapeHTML(def.name)}: ${head}${lines.length ? ` — ${lines.join(" · ")}` : ""}`);
  return true;
});

/** Botones de las opciones: el dueño del personaje (o el director) elige; si hay prueba, la tira en su cliente. */
export function bindLifeEvent(message, html) {
  const data = message.getFlag?.(MODULE_ID, "lifeEvent");
  if (!data || data.resolved) return;
  html.querySelectorAll("[data-af-life-choice]").forEach(btn => btn.addEventListener("click", async () => {
    const def = getList("lifeEvents").find(d => d.id === data.defId);
    const c = def?.choices?.[Number(btn.dataset.afLifeChoice)];
    if (!c) return;
    const ids = data.ctx.actorId ? [data.ctx.actorId] : data.ctx.partyIds ?? [];
    const mine = ids.map(id => game.actors.get(id)).filter(a => a?.isOwner);
    if (!game.user.isGM && !mine.length) return ui.notifications.warn(t("Errors.NotRecipient"));
    if (btn.disabled) return;
    let success = true;
    if (c.check) {
      const actor = mine.find(a => a.id === game.user.character?.id) ?? mine[0] ?? game.actors.get(ids[0]);
      const r = await adapter().rollCheck(actor, c.check, { dc: n0(c.dc) || null, flavor: `${def.name}: ${c.label}` });
      if (!r) return;
      success = r.success ?? (n0(c.dc) ? n0(r.total) >= n0(c.dc) : true);
    }
    const all = html.querySelectorAll("[data-af-life-choice]");
    all.forEach(b => { b.disabled = true; });
    btn.setAttribute("aria-busy", "true");
    // call() ya avisa del error; si falla, las opciones vuelven a estar disponibles
    const ok = await call("lifeEventResolve", { messageId: message.id, choice: Number(btn.dataset.afLifeChoice), success });
    if (!ok) { all.forEach(b => { b.disabled = false; }); btn.removeAttribute("aria-busy"); }
  }));
}

/** Probar un acontecimiento ahora (editor): con el grupo, el lugar del grupo y un personaje al azar. */
export async function testEvent(defId) {
  const def = getList("lifeEvents").find(d => d.id === defId);
  if (!def) return null;
  const ters = getList("territories");
  const party = partyActors();
  const pTer = ters.find(x => x.id === setting("party")?.territoryId) ?? ters.find(x => x.realmId) ?? null;
  const realm = getList("realms").find(r => r.id === pTer?.realmId) ?? getList("realms")[0] ?? null;
  const ctx = { season: await season(), weather: weatherNow(), ...(await placeInfo(pTer)), realm, party, actor: def.scope === "character" ? party[0] ?? null : null, scope: def.scope, def };
  return fireEvent(def, ctx);
}

/* ---------------- Vista del editor ---------------- */

export function editorOptions() {
  return {
    scopes: EVENT_SCOPES, types: EFFECT_TYPES, targets: EFFECT_TARGETS, locations: LOCATIONS,
    threatKinds: THREAT_KINDS, marketKinds: MARKET_KINDS,
    weathers: ["clear", "cloudy", "rain", "storm", "fog", "snow", "blizzard", "heat", "wind"]
  };
}
