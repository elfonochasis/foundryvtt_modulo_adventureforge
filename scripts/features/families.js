/**
 * Familias de los personajes: parientes con edad, estado, lugar, oficio y actitud.
 *  - Se generan con una semilla o se crean a mano; un pariente puede enlazarse a un Actor.
 *  - Con el paso del tiempo envejecen y les pasan cosas (bodas, nacimientos, enfermedades, mudanzas,
 *    problemas, muertes por la edad). Los sucesos pueden mandar una carta al personaje (correo).
 *  - Se pueden volcar en una red familiar para verla como árbol.
 * Opciones: «families.aging» (edad y muertes por edad), «families.events» (sucesos), «families.letters» (cartas).
 */
import { t, escapeHTML, randomId, setting, worldTime, secondsPerDay, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { enabled, opt } from "../core/features.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { makeRng, randomSeed, personName, roll, loadDefaults } from "./generators.js";

const n0 = v => Number(v) || 0;

/** Parentescos: clave → [generación respecto al personaje, sexo por defecto]. */
export const RELATIONS = {
  grandfather: [-2, "m"], grandmother: [-2, "f"], father: [-1, "m"], mother: [-1, "f"], uncle: [-1, "m"], aunt: [-1, "f"],
  brother: [0, "m"], sister: [0, "f"], spouse: [0, ""], cousin: [0, ""], son: [1, "m"], daughter: [1, "f"],
  nephew: [1, "m"], niece: [1, "f"], mentor: [-1, ""], ward: [1, ""]
};
export const STATUSES = ["alive", "ill", "missing", "estranged", "dead"];
export const ATTITUDES = [-2, -1, 0, 1, 2];

let yearDaysProvider = () => 365;
/** El calendario registra cuántos días tiene el año actual (evita dependencias circulares). */
export function setYearProvider(fn) { yearDaysProvider = fn; }
export const yearDays = () => Math.max(1, n0(yearDaysProvider()) || 365);
const YEAR = () => Math.max(1, n0(yearDaysProvider()) || 365) * secondsPerDay();

export const ageOf = m => (m?.born === undefined || m?.born === null || m.born === "") ? null : Math.max(0, Math.floor((worldTime() - n0(m.born)) / YEAR()));
export const bornFromAge = age => Math.round(worldTime() - n0(age) * YEAR() - Math.random() * YEAR() * 0.9);

export function newRelative(actorId, data = {}) {
  return {
    id: randomId(), actorId, name: t("Family.NewName"), relation: "brother", gender: "", born: bornFromAge(25), status: "alive",
    territoryId: "", place: "", occupation: "", attitude: 1, notes: "", secret: "", npcUuid: "", hidden: false, lastEvent: "", ...data
  };
}

export const getFamily = actorId => getList("families").filter(m => !actorId || m.actorId === actorId);

/** Edad del personaje según su fecha de nacimiento (si se conoce). */
export function pcAgeOf(actorId) {
  const b = (setting("pcBirth") ?? {})[actorId];
  return b === undefined ? null : Math.max(0, Math.floor((worldTime() - n0(b)) / YEAR()));
}

/** Edad aproximada del personaje para colocar a la familia (de la ficha si existe, o 25). */
function pcAge(actor) {
  const pc = setting("pcBirth") ?? {};
  if (pc[actor?.id] !== undefined) return Math.floor((worldTime() - n0(pc[actor.id])) / YEAR());
  const raw = foundry.utils.getProperty(actor ?? {}, "system.details.age") ?? foundry.utils.getProperty(actor ?? {}, "system.age");
  const a = parseInt(raw, 10);
  return Number.isFinite(a) && a > 0 ? a : 25;
}

/**
 * Genera una familia para un actor. Determinista con la semilla.
 * size: small (padres y un hermano), normal, large (abuelos, tíos, primos, hijos).
 */
export async function generateFamily(actor, { seed = randomSeed(), size = "normal", replace = false } = {}) {
  await loadDefaults();
  const rng = makeRng(seed);
  const age = pcAge(actor);
  const surname = roll("family.surname", rng) || roll("name.surname", rng);
  const plan = [["father"], ["mother"]];
  const siblings = size === "small" ? 1 : size === "large" ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 2);
  for (let i = 0; i < siblings; i++) plan.push([rng() < 0.5 ? "brother" : "sister"]);
  if (size !== "small") { if (age >= 22 && rng() < 0.5) plan.push(["spouse"]); if (rng() < 0.6) plan.push([rng() < 0.5 ? "uncle" : "aunt"]); }
  if (size === "large") {
    plan.push([rng() < 0.5 ? "grandfather" : "grandmother"], ["cousin"], ["cousin"]);
    if (age >= 26) for (let i = 0; i < 1 + Math.floor(rng() * 2); i++) plan.push([rng() < 0.5 ? "son" : "daughter"]);
    if (rng() < 0.5) plan.push(["mentor"]);
  }
  const members = [];
  for (const [relation] of plan) {
    const [gen, sx] = RELATIONS[relation];
    const gender = sx || (rng() < 0.5 ? "m" : "f");
    const relAge = Math.max(0, Math.round(age - gen * (24 + rng() * 8) + (gen === 0 ? (rng() - 0.5) * 12 : 0)));
    const own = ["father", "mother", "brother", "sister", "son", "daughter", "grandfather", "grandmother", "uncle", "aunt", "cousin", "nephew", "niece"].includes(relation);
    const name = `${personName(rng, gender)} ${own ? surname : roll("family.surname", rng) || roll("name.surname", rng)}`;
    // Los mayores pueden haber muerto ya; algunos se han alejado o desaparecido
    let status = "alive";
    const deadChance = relAge > 70 ? 0.55 : relAge > 55 ? 0.25 : gen < 0 ? 0.08 : 0.03;
    const r = rng();
    if (r < deadChance) status = "dead"; else if (r < deadChance + 0.06) status = "estranged"; else if (r < deadChance + 0.09) status = "missing"; else if (r < deadChance + 0.13) status = "ill";
    members.push(newRelative(actor.id, {
      name, relation, gender, born: Math.round(worldTime() - relAge * YEAR() - rng() * YEAR() * 0.9), status,
      occupation: roll("npc.role", rng, { g: gender === "f" ? "f" : "m" }), attitude: status === "estranged" ? -1 : Math.round(rng() * 3 - 0.5),
      place: roll("place", rng), notes: roll("family.trait", rng), secret: rng() < 0.35 ? roll("family.secret", rng) : ""
    }));
  }
  // Fecha de nacimiento del personaje, para que también envejezca
  const pcb = { ...(setting("pcBirth") ?? {}) };
  if (pcb[actor.id] === undefined) { pcb[actor.id] = Math.round(worldTime() - age * YEAR()); try { await game.settings.set(MODULE_ID, "pcBirth", pcb); } catch { /* sin ajuste */ } }
  const list = replace ? getList("families").filter(m => m.actorId !== actor.id) : getList("families");
  list.push(...members);
  await saveList("families", list);
  return members;
}

/* ---------------- Paso del tiempo ---------------- */

/**
 * Sucesos familiares. Una tirada por pariente y mes de juego (proporcional a los días).
 * Devuelve líneas para el resumen; los sucesos importantes avisan al jugador y pueden mandar carta.
 */
export async function familiesTick(days, { random = Math.random } = {}) {
  if (!enabled("families") || days <= 0) return [];
  const list = getList("families");
  if (!list.length) return [];
  const lines = [];
  const born = [];
  const monthly = Math.min(1, days / 30);
  const chance = Math.max(0, n0(setting("familyEventChance"))) / 100;
  for (const m of list) {
    if (m.status === "dead") continue;
    const age = ageOf(m) ?? 30;
    // Muerte por edad (envejecimiento)
    if (opt("families.aging") && age >= 60) {
      const p = Math.min(0.5, ((age - 55) / 100) ** 2 * 3) * Math.min(1, days / 365) * (m.status === "ill" ? 3 : 1);
      if (random() < p) { await event(m, "died", lines); m.status = "dead"; continue; }
    }
    if (!opt("families.events") || random() >= chance * monthly) continue;
    // Elige un suceso según edad y estado
    const pool = [];
    if (m.status === "ill") pool.push("recovered", "recovered", "worse");
    else {
      pool.push("news", "news", "moved", "trouble", "fortune", "ill");
      if (age >= 18 && age <= 45 && !list.some(x => x.actorId === m.actorId && x.spouseOf === m.id)) pool.push("married");
      if (age >= 18 && age <= 42) pool.push("child");
      if (m.status === "missing") pool.push("found", "found");
      if (m.status === "estranged") pool.push("reconcile");
    }
    const kind = pool[Math.floor(random() * pool.length)];
    if (kind === "ill") m.status = "ill";
    if (kind === "recovered" || kind === "found" || kind === "reconcile") { m.status = "alive"; if (kind === "reconcile") m.attitude = Math.max(n0(m.attitude), 0); }
    if (kind === "worse" && random() < 0.35 && opt("families.aging")) { await event(m, "died", lines); m.status = "dead"; continue; }
    if (kind === "moved") m.place = await placeName(random);
    if (kind === "fortune") m.attitude = Math.min(2, n0(m.attitude) + 1);
    if (kind === "child") born.push(newRelative(m.actorId, { name: `${personName(random)} ${String(m.name).split(" ").slice(1).join(" ")}`.trim(), relation: ["son", "daughter", "spouse"].includes(m.relation) ? (random() < 0.5 ? "son" : "daughter") : (random() < 0.5 ? "nephew" : "niece"), born: worldTime(), occupation: "", attitude: 1, notes: t("Family.ChildOf", { name: m.name }) }));
    if (kind === "married") m.notes = `${m.notes ? `${m.notes} ` : ""}${t("Family.MarriedNote")}`.trim();
    await event(m, kind, lines);
  }
  if (born.length) list.push(...born);
  await saveList("families", list);
  return lines;
}

async function placeName(random) {
  try { await loadDefaults(); return roll("place", random); } catch { return ""; }
}

async function event(m, kind, lines) {
  const actor = game.actors.get(m.actorId);
  const text = t(`Family.Event.${kind}`, { name: m.name, rel: t(`Family.Rel.${m.relation}`), actor: actor?.name ?? "" });
  m.lastEvent = text;
  lines.push(text);
  await logActivity("family", text);
  // Carta del pariente (o de un vecino si ha muerto) al personaje
  if (opt("families.letters") && enabled("mail") && actor && !m.hidden) {
    try {
      const { sendSystemLetter } = await import("./mail.js");
      const from = kind === "died" ? t("Family.Neighbour") : m.name;
      await sendSystemLetter({ toActorId: actor.id, fromName: from, fromKind: "family", fromId: m.id, subject: t(`Family.Subject.${kind}`, { name: m.name }), body: t(`Family.Letter.${kind}`, { name: m.name, actor: actor.name, rel: t(`Family.Rel.${m.relation}`) }), days: 1 + Math.floor(Math.random() * 6) });
    } catch (err) { console.warn("Adventure Forge | carta familiar", err); }
  }
}

/* ---------------- Edición (jugadores: solo notas de sus parientes) ---------------- */

registerHandler("familyNote", async ({ id, notes }, user) => {
  const list = getList("families");
  const m = list.find(x => x.id === id);
  const actor = game.actors.get(m?.actorId);
  if (!m || !(user.isGM || actor?.testUserPermission(user, "OWNER"))) throw new Error(t("Errors.NoPermission"));
  m.playerNotes = String(notes ?? "").slice(0, 2000);
  await saveList("families", list);
  return true;
});
export const clientFamilyNote = (id, notes) => call("familyNote", { id, notes });

/* ---------------- Vista ---------------- */

export function familyView(actorId, { isGM = game.user.isGM } = {}) {
  const ters = getList("territories");
  return getFamily(actorId).filter(m => isGM || !m.hidden).map(m => {
    const age = ageOf(m);
    const g = RELATIONS[m.relation]?.[0] ?? 0;
    return {
      ...m, age, gen: g, relLabel: t(`Family.Rel.${m.relation}`), statusLabel: t(`Family.Status.${m.status}`),
      dead: m.status === "dead", alert: ["ill", "missing"].includes(m.status), attitudeLabel: t(`Family.Attitude.${n0(m.attitude)}`),
      where: ters.find(x => x.id === m.territoryId)?.name || m.place || "", secret: isGM ? m.secret : "", canWrite: m.status !== "dead" && m.status !== "missing"
    };
  }).sort((a, b) => a.gen - b.gen || (b.age ?? 0) - (a.age ?? 0));
}

/** Crea o actualiza una red familiar del actor con sus parientes (para verla como árbol). */
export async function familyToNetwork(actor) {
  const { newNetwork, newNode } = await import("./networks.js");
  const nets = getList("networks");
  let net = nets.find(n => n.familyOf === actor.id);
  if (!net) { net = { ...newNetwork("family"), name: t("Family.NetworkName", { name: actor.name }), familyOf: actor.id }; nets.push(net); }
  const members = getFamily(actor.id);
  net.nodes = [newNode({ id: `pc-${actor.id}`, actorUuid: actor.uuid, name: actor.name, img: actor.img, x: 0, y: 0 })];
  net.edges = [];
  const cols = {};
  for (const m of members) {
    const g = RELATIONS[m.relation]?.[0] ?? 0;
    cols[g] = (cols[g] ?? 0) + 1;
    net.nodes.push(newNode({ id: m.id, actorUuid: m.npcUuid || "", name: m.name, img: m.npcUuid ? undefined : "icons/svg/mystery-man.svg", x: (cols[g] * (cols[g] % 2 ? 1 : -1)) * 90, y: g * 140, notes: m.notes ?? "", hidden: !!m.hidden, group: t(`Family.Rel.${m.relation}`) }));
    const type = g < 0 ? "parent" : g > 0 ? "parent" : m.relation === "spouse" ? "spouse" : "sibling";
    net.edges.push(g > 0 ? { id: randomId(), from: `pc-${actor.id}`, to: m.id, type, label: t(`Family.Rel.${m.relation}`), strength: 1, hidden: !!m.hidden }
      : { id: randomId(), from: m.id, to: `pc-${actor.id}`, type, label: t(`Family.Rel.${m.relation}`), strength: 1, hidden: !!m.hidden });
  }
  try { const { layoutFamily } = await import("./networks.js"); layoutFamily(net); } catch { /* posiciones por generación */ }
  await saveList("networks", nets);
  return net;
}

export const familyTags = () => Object.keys(RELATIONS).map(k => ({ value: k, label: t(`Family.Rel.${k}`) }));
