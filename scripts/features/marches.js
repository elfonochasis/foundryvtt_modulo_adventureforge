/**
 * West Marches: un mundo compartido por varios mundos de Foundry, expediciones y peligro por distancia.
 *  - Foundry sólo sirve un mundo a la vez por licencia, pero todos los mundos de un servidor (o de una cuenta
 *    de The Forge) ven la misma carpeta Data. El estado compartido vive en Data/adventure-forge-shared/<campaña>.json.
 *  - Cada guardado lleva una revisión: no se guarda encima de una versión más nueva sin traerla antes.
 *  - Expediciones: se abren y cierran por sesión; el registro de personajes evita que uno salga desde dos mundos.
 *  - Peligro por distancia: cuanto más lejos de la base, más encuentros (franjas de N hexágonos).
 */
import { terName } from "./realms.js";
import { MODULE_ID, t, setting, setSetting, randomId, escapeHTML, worldTime, formatGameDate, partyActors, refreshApps } from "../core/utils.js";
import { buildPackage, readPackage, applyPackage } from "./share.js";
import { registerHandler, requestGM, isResponsibleGM } from "../core/socket.js";
import { enabled } from "../core/features.js";

export const SHARED_DIR = "adventure-forge-shared";
/** Lo que se puede compartir entre mundos: las categorías del paquete sin actores ni misiones (se duplicarían). */
export const SYNC_CATEGORIES = ["world", "story", "quests", "characters", "actors", "economy", "calendar", "settings", "crafts", "buildings", "war", "generators", "other"];
/** Categorías que son documentos de Foundry (no ajustes): las sincroniza este módulo, no el paquete. */
const DOC_CATEGORIES = ["quests", "characters", "actors"];
/** Por defecto se comparte todo el mundo. */
const DEFAULT_CATEGORIES = SYNC_CATEGORIES;
/** Selecciones por defecto de versiones anteriores: se amplían a todo. */
const OLD_DEFAULTS = ["world,story,economy,calendar", "world,story,quests,economy,calendar", "world,story,quests,economy,calendar,settings,crafts,buildings,war,generators,other"];
/** Estado propio de cada mundo: nunca viaja en el fichero compartido. */
const LOCAL_KEYS = new Set(["party", "marchesSync", "simState", "activity", "exploreClock", "gatherLoad", "setupDone", "lifeEventsKnown", "lifeEventsSeeded"]);
/** Estado en marcha que el paquete de configuración no lleva y el mundo compartido sí: mundo vivo, sucesos y tiempo. */
const LIVE_KEYS = { story: ["livingState", "livingLog", "lifeEventState"], world: ["weather"] };
export const STATUSES = ["town", "out", "stranded", "dead"];
/** Color de la cápsula de estado (reutiliza las de las misiones). */
const STATUS_CLASS = { town: "completed", out: "active", stranded: "available", dead: "failed" };

export function syncState() {
  const s = { campaign: "", categories: DEFAULT_CATEGORIES, rev: 0, autoPull: "auto", autoPush: true, syncTime: true, ...(setting("marchesSync") ?? {}) };
  if (OLD_DEFAULTS.includes([...s.categories].join(","))) s.categories = DEFAULT_CATEGORIES;
  return s;
}
const saveSync = patch => setSetting("marchesSync", { ...syncState(), ...patch });
export const getLog = () => setting("marchesLog") ?? [];
export const getRoster = () => setting("marchesRoster") ?? {};
export const getPlans = () => setting("marchesPlans") ?? [];

export const slugify = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
export const sharedFile = (campaign = syncState().campaign) => slugify(campaign) ? `${slugify(campaign)}.json` : "";
const FP = () => foundry.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;

/* ---------------- Fichero compartido ---------------- */

let cache = { at: 0, file: "", data: undefined };

/** Lee el fichero compartido (null si no existe). Se guarda medio minuto para no leerlo en cada pintado. */
export async function fetchRemote({ fresh = false } = {}) {
  const file = sharedFile();
  if (!file) return null;
  if (!fresh && cache.file === file && Date.now() - cache.at < 30000) return cache.data;
  let data = null;
  try {
    // browse da la dirección real (en The Forge, la de la biblioteca de recursos)
    const res = await FP().browse("data", SHARED_DIR);
    const url = (res?.files ?? []).find(f => decodeURIComponent(f).split("?")[0].endsWith(`/${file}`) || f === file);
    if (url) {
      const r = await fetch(`${url}${url.includes("?") ? "&" : "?"}t=${Date.now()}`, { cache: "no-store" });
      if (r.ok) data = await r.json();
    }
  } catch { data = null; }
  cache = { at: Date.now(), file, data };
  return data;
}

/** Qué hay en el fichero compartido respecto a este mundo. */
export async function remoteStatus({ fresh = false } = {}) {
  const s = syncState();
  if (!sharedFile()) return { configured: false };
  const remote = await fetchRemote({ fresh });
  const m = remote?.marches;
  return {
    configured: true, exists: !!remote, file: `${SHARED_DIR}/${sharedFile()}`,
    rev: m?.rev ?? 0, localRev: s.rev, by: m?.worldTitle ?? "", byUser: m?.user ?? "", at: m?.at ?? 0,
    newer: !!m && m.rev > s.rev, mine: m?.world === game.world?.id, sameSystem: !remote?.system || remote.system === game.system.id
  };
}

/**
 * Trae el estado compartido y lo aplica (sustituye las categorías elegidas).
 * Devuelve { rev, keys } o null si no hay fichero.
 */
export async function pullShared() {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const remote = await fetchRemote({ fresh: true });
  if (!remote) return null;
  const { pkg, sameSystem } = readPackage(JSON.stringify(remote));
  if (!sameSystem) throw new Error(t("Marches.OtherSystem", { system: pkg.system }));
  const s = syncState();
  const want = s.categories.filter(c => SYNC_CATEGORIES.includes(c));
  // Lo propio de cada mundo se queda como está
  for (const [cat, keys] of Object.entries(pkg.categories ?? {})) pkg.categories[cat] = keys.filter(k => !LOCAL_KEYS.has(k));
  applying = true;
  let res;
  try {
    res = await applyPackage(pkg, { categories: want.filter(c => !DOC_CATEGORIES.includes(c)), mode: "replace" });
    for (const cat of ["characters", "actors"]) if (want.includes(cat) && remote.docs?.[cat]?.length) res[cat] = await mergeActors(remote.docs[cat], cat);
    for (const [cat, keys] of Object.entries(LIVE_KEYS)) if (want.includes(cat)) for (const k of keys) if (remote.live?.[k] !== undefined) { await setSetting(k, remote.live[k]); res.keys++; }
    if (want.includes("quests") && remote.quests?.length) res.quests = await mergeQuests(remote.quests);
  } finally { applying = false; }
  const m = remote.marches ?? {};
  // La fecha: se adelanta sin volver a simular los días que ya simuló el otro mundo
  if (s.syncTime && Number.isFinite(m.worldTime) && m.worldTime > worldTime()) {
    applying = true;
    try {
      await setSetting("simState", { ...(setting("simState") ?? {}), lastSim: m.worldTime });
      await game.time.advance(m.worldTime - worldTime());
    } finally { applying = false; }
  }
  clearTimeout(pushTimer); dirty = false;
  await saveSync({ rev: m.rev ?? 0, pulledAt: Date.now() });
  refreshApps("marches");
  return { rev: m.rev ?? 0, keys: res.keys };
}

/**
 * Guarda el estado de este mundo en el fichero compartido.
 * Si otro mundo guardó después de nuestra última lectura, no pisa nada (salvo force).
 */
export async function pushShared({ force = false } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const file = sharedFile();
  if (!file) throw new Error(t("Marches.NoCampaign"));
  const s = syncState();
  const remote = await fetchRemote({ fresh: true });
  const remoteRev = remote?.marches?.rev ?? 0;
  // Una revisión más nueva guardada desde este mismo mundo no pisa nada ajeno
  if (!force && remoteRev > s.rev && remote.marches.world !== game.world.id) throw new Error(t("Marches.Conflict", { world: remote.marches.worldTitle || "?", rev: remoteRev }));
  if (s.categories.includes("quests")) await tagQuests();
  const pkg = await buildPackage(s.categories.filter(c => SYNC_CATEGORIES.includes(c) && c !== "actors"), { name: s.campaign });
  pkg.docs = {};
  for (const cat of ["characters", "actors"]) if (s.categories.includes(cat)) pkg.docs[cat] = await serializeActors(cat);
  // Los encargados viajan por nombre: el id de un actor sólo vale en su mundo
  for (const q of pkg.quests ?? []) q.custom = { ...(q.custom ?? {}), marchesAssignees: (q.assignees ?? []).map(id => game.actors.get(id)?.name).filter(Boolean) };
  for (const k of LOCAL_KEYS) delete pkg.data[k];
  for (const [cat, keys] of Object.entries(pkg.categories)) pkg.categories[cat] = keys.filter(k => !LOCAL_KEYS.has(k));
  const cats = s.categories.filter(c => SYNC_CATEGORIES.includes(c));
  pkg.live = {};
  for (const [cat, keys] of Object.entries(LIVE_KEYS)) if (cats.includes(cat)) for (const k of keys) if (setting(k) !== undefined) pkg.live[k] = setting(k);
  // Nada nuevo desde el último guardado: no se sube (evita revisiones vacías)
  const hash = JSON.stringify([pkg.data, pkg.quests ?? [], pkg.live, pkg.docs]);
  if (!force && hash === lastHash && remoteRev === s.rev) { clearTimeout(pushTimer); dirty = false; return { rev: s.rev, skipped: true }; }
  const rev = Math.max(remoteRev, s.rev) + 1;
  pkg.marches = { rev, world: game.world.id, worldTitle: game.world.title, user: game.user.name, at: Date.now(), worldTime: worldTime() };
  try { await FP().createDirectory("data", SHARED_DIR); } catch { /* ya existe */ }
  await FP().upload("data", SHARED_DIR, new File([JSON.stringify(pkg)], file, { type: "application/json" }), {}, { notify: false });
  cache = { at: Date.now(), file, data: pkg };
  lastHash = hash;
  clearTimeout(pushTimer); dirty = false; warned = false;
  await saveSync({ rev, pushedAt: Date.now() });
  refreshApps("marches");
  return { rev };
}

/** Al abrir el mundo: si hay una versión más nueva, la trae o pregunta (según el ajuste). */
export async function checkOnReady() {
  const s = syncState();
  if (!game.user.isGM || !sharedFile() || s.autoPull === "off") return;
  const st = await remoteStatus({ fresh: true });
  if (!st.newer || !st.sameSystem) return;
  const when = st.at ? new Date(st.at).toLocaleString() : "";
  if (s.autoPull === "ask") {
    const { confirm } = await import("../core/utils.js");
    const ok = await confirm(t("Marches.Title"), t("Marches.AskPull", { world: escapeHTML(st.by), rev: st.rev, when }));
    if (!ok) return;
  }
  try { await pullShared(); ui.notifications.info(t("Marches.Pulled", { rev: st.rev })); } catch (err) { ui.notifications.warn(err.message); }
}

/* ---------------- Guardado automático ---------------- */

let applying = false, dirty = false, warned = false, pushTimer = null, lastHash = "";
/** Segundos de calma tras el último cambio antes de guardar solo. */
export const autoPushDelay = { ms: 8000 };
export const hasUnsaved = () => dirty;

/**
 * Algo del mundo ha cambiado (un ajuste del módulo o una misión): se guarda solo unos segundos después.
 * No se dispara con lo que trae pullShared ni con el estado propio de cada mundo.
 */
export function onLocalChange(key = "") {
  if (applying || !game.user.isGM || !sharedFile() || LOCAL_KEYS.has(key)) return;
  if (!isResponsibleGM()) return;
  dirty = true;
  if (!syncState().autoPush) return refreshApps("marches");
  clearTimeout(pushTimer);
  pushTimer = setTimeout(async () => {
    try { await pushShared(); }
    catch (err) {
      // Otro mundo guardó antes: no se pisa; se avisa una vez y se queda pendiente
      if (!warned) ui.notifications.warn(err.message);
      warned = true;
      refreshApps("marches");
    }
  }, autoPushDelay.ms);
}

/** Guarda en el fichero compartido sin cortar la acción si falla (se avisa). */
async function tryPush() {
  if (!sharedFile()) return false;
  try { await pushShared(); return true; } catch (err) { ui.notifications.warn(err.message); return false; }
}

/* ---------------- Misiones compartidas ---------------- */

/** Da a cada misión un id que sirve en todos los mundos (el suyo propio es el de su página). */
async function tagQuests() {
  const { getQuests, upsertQuest } = await import("./quests.js");
  for (const q of getQuests()) if (!q.custom?.marchesId) await upsertQuest({ ...q, custom: { ...(q.custom ?? {}), marchesId: randomId() } });
}

/** Crea o actualiza las misiones del fichero compartido; las que sólo existen aquí no se tocan. */
export async function mergeQuests(list) {
  const { getQuests, upsertQuest, newQuest } = await import("./quests.js");
  const byShared = new Map(getQuests().filter(q => q.custom?.marchesId).map(q => [q.custom.marchesId, q]));
  const byName = new Map(game.actors.map(a => [a.name, a.id]));
  let n = 0;
  for (const r of list) {
    const sid = r.custom?.marchesId;
    if (!sid) continue;
    const assignees = (r.custom.marchesAssignees ?? []).map(name => byName.get(name)).filter(Boolean);
    const local = byShared.get(sid);
    const data = { ...newQuest(r), ...r, assignees, id: local?.id ?? null };
    delete data.page;
    // Quien da la misión apunta a un actor de otro mundo: se quita si no existe aquí
    // (giver es { uuid, name, img }: se busca por nombre y, si no está, se conserva el nombre sin enlace)
    if (data.giver?.uuid && !game.actors.find(a => a.uuid === data.giver.uuid)) {
      const a = game.actors.find(x => x.name === data.giver.name);
      data.giver = a ? { uuid: a.uuid, name: a.name, img: a.img } : { ...data.giver, uuid: "" };
    }
    try { await upsertQuest(data); n++; } catch (err) { console.warn("Adventure Forge | misión compartida", err); }
  }
  return n;
}

/* ---------------- Personajes, tiendas, cofres y tablones ---------------- */

const FLAG = "marchesId";
/** Los actores de cada categoría: personajes de jugadores o actores del módulo. */
async function actorsOf(cat) {
  const { isForge } = await import("../core/utils.js");
  return game.actors.filter(a => (cat === "characters" ? !isForge(a) && a.hasPlayerOwner : ["shop", "container", "board"].includes(isForge(a))));
}

/** Copia de cada actor con sus objetos y efectos; los permisos y la carpeta son de cada mundo. */
async function serializeActors(cat) {
  const out = [];
  for (const a of await actorsOf(cat)) {
    if (!a.getFlag(MODULE_ID, FLAG)) await a.setFlag(MODULE_ID, FLAG, randomId());
    const d = a.toObject();
    for (const k of ["_id", "folder", "ownership", "_stats", "sort"]) delete d[k];
    for (const coll of ["items", "effects"]) for (const e of d[coll] ?? []) delete e._stats;
    out.push(d);
  }
  return out;
}

/** Sustituye un tipo de documento incrustado (objetos o efectos) por la lista recibida, conservando los ids. */
async function syncEmbedded(actor, type, list = []) {
  const coll = type === "Item" ? actor.items : actor.effects;
  const local = new Set((coll?.contents ?? [...(coll ?? [])]).map(x => x.id));
  const remote = new Map(list.filter(x => x._id).map(x => [x._id, x]));
  const del = [...local].filter(id => !remote.has(id));
  const upd = [...remote.values()].filter(x => local.has(x._id));
  const add = [...remote.values()].filter(x => !local.has(x._id));
  if (del.length) await actor.deleteEmbeddedDocuments(type, del);
  if (upd.length) await actor.updateEmbeddedDocuments(type, upd, { diff: false, recursive: false });
  if (add.length) await actor.createEmbeddedDocuments(type, add, { keepId: true });
}

/**
 * Crea o actualiza actores del fichero compartido. Se reconocen por su id compartido y,
 * la primera vez, un personaje por su nombre. Los que sólo existen aquí no se tocan.
 */
export async function mergeActors(list, cat) {
  const mine = await actorsOf(cat);
  const byId = new Map(mine.filter(a => a.getFlag(MODULE_ID, FLAG)).map(a => [a.getFlag(MODULE_ID, FLAG), a]));
  let n = 0, folder = null;
  for (const r of list) {
    const sid = r.flags?.[MODULE_ID]?.[FLAG];
    if (!sid) continue;
    let a = byId.get(sid) ?? (cat === "characters" ? mine.find(x => x.name === r.name && x.type === r.type && !x.getFlag(MODULE_ID, FLAG)) : null);
    const { items = [], effects = [], ...data } = r;
    try {
      if (a) await a.update({ name: data.name, img: data.img, system: data.system, flags: data.flags }, { diff: false, recursive: false });
      else {
        folder ??= game.folders?.find(f => f.type === "Actor" && f.name === t("Marches.Folder")) ?? await Folder.create({ name: t("Marches.Folder"), type: "Actor" });
        a = await Actor.create({ ...data, folder: folder?.id ?? null });
      }
      await syncEmbedded(a, "Item", items);
      await syncEmbedded(a, "ActiveEffect", effects);
      n++;
    } catch (err) { console.warn("Adventure Forge | actor compartido", r.name, err); }
  }
  return n;
}

/* ---------------- Propuestas de los jugadores ---------------- */

/** Los jugadores proponen salidas y se apuntan; el GM valida y guarda (también viaja a los demás mundos). */
registerHandler("marchesPlan", async ({ op, planId, goal, when, actorId }, user) => {
  const plans = getPlans();
  const actor = actorId ? game.actors.get(actorId) : null;
  if (actorId && (!actor || !(user.isGM || actor.testUserPermission(user, "OWNER")))) throw new Error(t("Errors.NotOwner"));
  const plan = plans.find(p => p.id === planId);
  if (op === "add") {
    const g = String(goal ?? "").trim().slice(0, 140);
    if (!g) throw new Error(t("Marches.PlanNoGoal"));
    if (plans.length >= 30) throw new Error(t("Marches.PlanFull"));
    plans.unshift({ id: randomId(), goal: g, when: String(when ?? "").trim().slice(0, 60), by: user.name, byId: user.id, world: game.world.id, worldTitle: game.world.title, created: Date.now(), signed: actor ? [{ name: actor.name, user: user.name }] : [] });
  } else if (!plan) throw new Error(t("Marches.PlanGone"));
  else if (op === "join" && actor) {
    if (getRoster()[actor.name]?.status === "dead") throw new Error(t("Marches.IsDead", { name: actor.name }));
    if (!plan.signed.some(x => x.name === actor.name)) plan.signed.push({ name: actor.name, user: user.name });
  } else if (op === "leave" && actor) plan.signed = plan.signed.filter(x => x.name !== actor.name);
  else if (op === "remove") {
    if (!user.isGM && plan.byId !== user.id) throw new Error(t("Errors.GMOnly"));
    plans.splice(plans.indexOf(plan), 1);
  }
  await setSetting("marchesPlans", plans);
  if (sharedFile()) pushShared().catch(err => console.warn("Adventure Forge | West Marches", err.message));
  return true;
});

export const planAction = payload => requestGM("marchesPlan", payload);

/** Lo que ve cada jugador en «Mi aventura». */
export function playerMarches(actor) {
  const r = actor ? getRoster()[actor.name] : null;
  return {
    me: actor ? { name: actor.name, label: t(`Marches.Status.${r?.status ?? "town"}`), cls: STATUS_CLASS[r?.status ?? "town"], sessions: r?.sessions ?? 0, where: r && r.world !== game.world?.id ? r.worldTitle : "" } : null,
    plans: getPlans().map(p => ({ ...p, names: p.signed.map(x => x.name).join(", "), count: p.signed.length, mine: !!actor && p.signed.some(x => x.name === actor.name), canRemove: game.user.isGM || p.byId === game.user.id, here: p.world === game.world?.id })),
    reports: getLog().filter(e => e.status === "closed").slice(0, 3).map(e => ({ goal: e.goal, worldTitle: e.worldTitle, report: e.report, people: e.characters.map(c => c.name).join(", ") })),
    canJoin: !!actor && r?.status !== "dead"
  };
}

/* ---------------- Expediciones ---------------- */

export const openExpedition = () => getLog().find(e => e.status === "open" && e.world === game.world?.id) ?? null;

/** Personajes que ya están fuera en otro mundo (no pueden estar en dos sitios a la vez). */
export function busyElsewhere(names) {
  const roster = getRoster();
  return names.filter(n => roster[n]?.status === "out" && roster[n].world && roster[n].world !== game.world?.id);
}

export async function startExpedition({ goal = "", actorIds = [], planId = "" } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  if (openExpedition()) throw new Error(t("Marches.AlreadyOpen"));
  // Antes de salir, lo último del mundo compartido: así se ve quién está fuera
  if (sharedFile() && (await remoteStatus({ fresh: true })).newer) await pullShared();
  const actors = actorIds.map(id => game.actors.get(id)).filter(Boolean);
  if (!actors.length) throw new Error(t("Marches.NoCharacters"));
  const busy = busyElsewhere(actors.map(a => a.name));
  if (busy.length) throw new Error(t("Marches.Busy", { names: busy.join(", ") }));
  const { getParty, placeParty } = await import("./exploration.js");
  const base = setting("marchesBase");
  if (base) { try { await placeParty(base); } catch { /* sin mapa */ } }
  const exp = {
    id: randomId(), world: game.world.id, worldTitle: game.world.title, gm: game.user.name, status: "open",
    started: Date.now(), gameStart: worldTime(), goal: String(goal).trim(),
    characters: actors.map(a => ({ name: a.name, img: a.img })), trailFrom: (getParty().trail ?? []).length
  };
  const roster = getRoster();
  for (const a of actors) roster[a.name] = { ...(roster[a.name] ?? {}), status: "out", world: game.world.id, worldTitle: game.world.title, exp: exp.id, since: Date.now() };
  await setSetting("marchesRoster", roster);
  await setSetting("marchesLog", [exp, ...getLog()].slice(0, 200));
  if (planId) await setSetting("marchesPlans", getPlans().filter(p => p.id !== planId));
  await tryPush();
  return exp;
}

/** fates: { nombre: "town" | "stranded" | "dead" } */
export async function endExpedition({ report = "", fates = {} } = {}) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  const exp = openExpedition();
  if (!exp) throw new Error(t("Marches.NoneOpen"));
  const { getParty } = await import("./exploration.js");
  const { getTerritories } = await import("./realms.js");
  const byId = new Map(getTerritories().map(x => [x.id, x]));
  const route = (getParty().trail ?? []).slice(exp.trailFrom ?? 0).map(id => terName(byId.get(id))).filter(Boolean);
  const done = { ...exp, status: "closed", ended: Date.now(), gameEnd: worldTime(), report: String(report).trim(), route: route.filter((n, i) => n !== route[i - 1]),
    characters: exp.characters.map(c => ({ ...c, fate: STATUSES.includes(fates[c.name]) && fates[c.name] !== "out" ? fates[c.name] : "town" })) };
  const roster = getRoster();
  for (const c of done.characters) roster[c.name] = { ...(roster[c.name] ?? {}), status: c.fate, world: game.world.id, worldTitle: game.world.title, exp: done.id, since: Date.now(), sessions: (roster[c.name]?.sessions ?? 0) + 1 };
  await setSetting("marchesRoster", roster);
  await setSetting("marchesLog", getLog().map(e => (e.id === done.id ? done : e)));
  // Los que no vuelven pasan al registro de caídos del libro del grupo
  const dead = done.characters.filter(c => c.fate === "dead");
  if (dead.length && enabled("ledger")) {
    const { addFallen } = await import("./ledger.js");
    const where = done.route.at(-1) ?? "";
    for (const c of dead) await addFallen({ name: c.name, img: game.actors?.getName?.(c.name)?.img ?? "icons/svg/skull.svg", player: c.player ?? "", place: where, death: done.goal || "" });
  }
  const { chat } = await import("../core/events.js");
  await chat(expeditionCard(done));
  await tryPush();
  return done;
}

export function expeditionCard(e) {
  const li = e.characters.map(c => `<li>${escapeHTML(c.name)} · ${escapeHTML(t(`Marches.Status.${c.fate ?? "out"}`))}</li>`).join("");
  return `<div class="af-card"><h3><i class="fa-solid fa-compass"></i> ${escapeHTML(e.goal || t("Marches.Expedition"))}</h3>
<p>${escapeHTML(t("Marches.CardMeta", { gm: e.gm, days: Math.max(0, Math.round(((e.gameEnd ?? e.gameStart) - e.gameStart) / 86400)) }))}</p>
${e.route?.length ? `<p><strong>${escapeHTML(t("Marches.Route"))}:</strong> ${escapeHTML(e.route.join(", "))}</p>` : ""}
<ul>${li}</ul>${e.report ? `<p>${escapeHTML(e.report)}</p>` : ""}</div>`;
}

/* ---------------- Peligro por distancia ---------------- */

const axial = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;

/** Franja de peligro de un hexágono (0 = junto a la base). null si no hay base o no aplica. */
export function dangerRing(ter, list) {
  const baseId = setting("marchesBase");
  if (!baseId || !ter || !Number.isFinite(ter.q)) return null;
  const base = list.find(x => x.id === baseId);
  if (!base) return null;
  return Math.floor(axial(ter, base) / Math.max(1, Number(setting("marchesRingSize")) || 3));
}
/** Cuánto suma la franja a la probabilidad de encuentro (0–1). */
export const ringBonus = ring => (ring ? ring * Math.max(0, Number(setting("marchesRingStep")) || 0) / 100 : 0);

/* ---------------- Vista del panel ---------------- */

export async function marchesView() {
  const s = syncState();
  const roster = getRoster();
  const open = openExpedition();
  const { getParty } = await import("./exploration.js");
  const { getTerritories } = await import("./realms.js");
  const ters = getTerritories();
  const baseId = setting("marchesBase");
  const party = getParty();
  const status = await remoteStatus();
  const fmt = ms => (ms ? new Date(ms).toLocaleString() : "");
  return {
    s, status: { ...status, when: fmt(status.at) }, unsaved: dirty,
    categories: SYNC_CATEGORIES.map(c => ({ key: c, label: t(c === "other" ? "Marches.CatOther" : c === "characters" ? "Marches.CatCharacters" : `Share.Cat.${c}`), on: s.categories.includes(c) })),
    autoPulls: ["ask", "auto", "off"].map(v => ({ value: v, label: t(`Marches.AutoPull.${v}`), selected: s.autoPull === v })),
    bases: [{ value: "", label: t("Marches.NoBase") }, ...ters.map(x => ({ value: x.id, label: terName(x), selected: x.id === baseId })).sort((a, b) => a.label.localeCompare(b.label))].slice(0, 400),
    ringSize: setting("marchesRingSize"), ringStep: setting("marchesRingStep"),
    open: open ? { ...open, when: fmt(open.started), atBase: !baseId || party.territoryId === baseId, here: terName(ters.find(x => x.id === party.territoryId)),
      characters: open.characters.map(c => ({ ...c, fates: ["town", "stranded", "dead"].map(v => ({ value: v, label: t(`Marches.Status.${v}`), selected: (!baseId || party.territoryId === baseId ? "town" : "stranded") === v })) })) } : null,
    candidates: partyActors().filter(a => a.type !== "npc").map(a => {
      const r = roster[a.name];
      const busy = r?.status === "out" && r.world !== game.world?.id;
      return { id: a.id, name: a.name, img: a.img, busy, note: r ? `${t(`Marches.Status.${r.status}`)}${r.worldTitle && r.world !== game.world?.id ? ` · ${r.worldTitle}` : ""}` : "", dead: r?.status === "dead" };
    }),
    plans: getPlans().map(p => {
      const ids = p.signed.map(x => game.actors.find(a => a.name === x.name)?.id).filter(Boolean);
      return { ...p, names: p.signed.map(x => x.name).join(", ") || t("Marches.PlanNobody"), ids: ids.join(","), usable: ids.length > 0 && !open };
    }),
    roster: Object.entries(roster).map(([name, r]) => ({ name, ...r, label: t(`Marches.Status.${r.status}`), cls: STATUS_CLASS[r.status] ?? "hidden", when: fmt(r.since), here: r.world === game.world?.id }))
      .sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || a.name.localeCompare(b.name)),
    log: getLog().filter(e => e.status === "closed").slice(0, 25).map(e => ({ ...e, when: fmt(e.ended), date: formatGameDate(e.gameEnd ?? e.gameStart),
      people: e.characters.map(c => `${c.name}${c.fate && c.fate !== "town" ? ` (${t(`Marches.Status.${c.fate}`).toLowerCase()})` : ""}`).join(", ") }))
  };
}

export async function setSyncOption(key, value) {
  if (key === "category") {
    const s = syncState();
    const cats = new Set(s.categories);
    if (value.on) cats.add(value.key); else cats.delete(value.key);
    return saveSync({ categories: SYNC_CATEGORIES.filter(c => cats.has(c)) });
  }
  if (key === "campaign") { cache = { at: 0, file: "", data: undefined }; return saveSync({ campaign: String(value).trim(), rev: 0 }); }
  if (["autoPull", "syncTime", "autoPush"].includes(key)) return saveSync({ [key]: value });
}

