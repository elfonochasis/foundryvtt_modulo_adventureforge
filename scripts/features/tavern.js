/**
 * Juegos de taberna y actuaciones: apuestas con dados, desafíos con tiradas del sistema y actuaciones que dan propinas.
 *  - Huesos: tres dados contra la casa; un trío paga triple.
 *  - Tres coronas: se suman dados hasta plantarse; un 1 lo pierde todo. Cuanto más alto, más paga.
 *  - Pulso, concurso de bebida y faroles: tiradas del sistema (configurables) contra un rival de dificultad elegida.
 *  - Actuar: tirada contra la exigencia del local; las propinas dependen del local y del margen.
 * El dinero lo mueve el GM (socket) con un límite de apuesta configurable.
 * Idea de los juegos de taberna y de los oficios de artista; reglas y textos propios.
 */
import { t, escapeHTML, setting, MODULE_ID } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { opt } from "../core/features.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor } from "./forge.js";

const n0 = v => Number(v) || 0;
const d = (n, f, random = Math.random) => Array.from({ length: n }, () => 1 + Math.floor(random() * f));
const sum = a => a.reduce((x, y) => x + y, 0);

export const TAVERN_GAMES = {
  bones: { icon: "fa-dice", kind: "gambling" },
  crowns: { icon: "fa-crown", kind: "gambling" },
  armwrestle: { icon: "fa-hand-fist", kind: "contests", check: "tavernContestCheck" },
  drinking: { icon: "fa-beer-mug-empty", kind: "contests", check: "tavernEnduranceCheck" },
  bluff: { icon: "fa-masks-theater", kind: "contests", check: "tavernBluffCheck" }
};
export const RIVALS = { easy: 10, average: 13, tough: 16, legendary: 19 };
export const VENUES = { humble: 1, common: 3, fine: 8, noble: 20 };

export const gameOn = key => opt(`tavern.${TAVERN_GAMES[key]?.kind ?? "gambling"}`);
const maxBet = () => Math.max(1, n0(setting("tavernMaxBet")) || 50);
const scale = dc => Math.round(n0(dc) * (Number(setting("dcScale")) || 1) + n0(setting("dcOffset")));

/** El GM paga o cobra: delta positivo gana, negativo pierde. */
registerHandler("tavern", async ({ actorUuid, delta, bet, text }, user) => {
  const actor = await getOwnedActor(actorUuid, user);
  const lim = maxBet();
  if (!user.isGM && (n0(bet) > lim || Math.abs(n0(delta)) > lim * 3 + 1000)) throw new Error(t("Tavern.TooMuch", { n: lim }));
  if (n0(delta) < 0) {
    const funds = adapter().getFunds?.(actor);
    if (funds !== null && funds !== undefined && funds < -n0(delta)) throw new Error(t("Errors.NotEnoughFunds"));
  }
  if (n0(delta)) await adapter().adjustFunds?.(actor, n0(delta));
  await chat(`<i class="fa-solid fa-beer-mug-empty"></i> ${text}`, { actor });
  await logActivity("tavern", text);
  Hooks.callAll(`${MODULE_ID}.tavern`, { actor, delta: n0(delta), bet: n0(bet) });
  return true;
});

const money = v => adapter().formatMoney?.(v) ?? String(v);
const settle = (actor, bet, delta, text) => call("tavern", { actorUuid: actor.uuid, bet, delta, text });

/** Huesos: 3d6 contra 3d6 de la casa. Trío: paga triple. Empate: se devuelve. */
export async function playBones(actor, bet, { random = Math.random } = {}) {
  bet = Math.max(1, Math.min(maxBet(), Math.round(n0(bet))));
  const me = d(3, 6, random), house = d(3, 6, random);
  const triple = me[0] === me[1] && me[1] === me[2];
  const res = triple ? 3 : sum(me) > sum(house) ? 1 : sum(me) < sum(house) ? -1 : 0;
  const delta = res * bet;
  const text = t("Tavern.BonesText", { actor: escapeHTML(actor.name), me: me.join("·"), house: house.join("·") }) + " " + outcome(delta);
  await settle(actor, bet, delta, text);
  return { me, house, delta, triple };
}

/** Tres coronas: estado de una partida en curso. */
export function crownsStart(bet) { return { bet: Math.max(1, Math.min(maxBet(), Math.round(n0(bet)))), rolls: [], total: 0, busted: false, done: false }; }
export function crownsRoll(state, { random = Math.random } = {}) {
  const [r] = d(1, 6, random);
  state.rolls.push(r);
  if (r === 1) { state.busted = true; state.done = true; state.total = 0; } else state.total += r;
  return state;
}
export const crownsMult = total => (total >= 20 ? 3 : total >= 15 ? 2 : total >= 10 ? 1 : -1);
export async function crownsStand(actor, state) {
  state.done = true;
  const mult = state.busted ? -1 : crownsMult(state.total);
  const delta = mult * state.bet;
  const text = t(state.busted ? "Tavern.CrownsBust" : "Tavern.CrownsStand", { actor: escapeHTML(actor.name), rolls: state.rolls.join("·"), total: state.total }) + " " + outcome(delta);
  await settle(actor, state.bet, delta, text);
  return delta;
}

/** Desafíos: una tirada del sistema contra la dificultad del rival. El concurso de bebida sube la dificultad cada ronda. */
export async function playContest(actor, key, bet, rival = "average", { random = Math.random } = {}) {
  const g = TAVERN_GAMES[key];
  bet = Math.max(0, Math.min(maxBet(), Math.round(n0(bet))));
  const base = scale(RIVALS[rival] ?? 13);
  const spec = setting(g.check) || "";
  let won = false, detail = "";
  if (key === "drinking") {
    const rivalRounds = 1 + Math.floor(random() * 3) + Object.keys(RIVALS).indexOf(rival);
    let rounds = 0;
    for (let dc = base - 4; rounds < 10; dc += 2) {
      const r = await adapter().rollCheck(actor, spec, { dc, flavor: t("Tavern.DrinkRound", { n: rounds + 1 }), purpose: "save" });
      if (!r?.success) break;
      rounds++;
    }
    won = rounds > rivalRounds;
    detail = t("Tavern.DrinkDetail", { me: rounds, rival: rivalRounds });
  } else {
    const r = await adapter().rollCheck(actor, spec, { dc: base, flavor: t(`Tavern.Game.${key}`), purpose: key === "bluff" ? "haggle" : "downtime" });
    won = !!r?.success;
    detail = r?.total !== undefined && r?.total !== null ? `${r.total} / ${base}` : "";
  }
  const mult = key === "bluff" ? 1.5 : 1;
  const delta = bet ? (won ? Math.round(bet * mult) : -bet) : 0;
  const text = t(won ? "Tavern.ContestWon" : "Tavern.ContestLost", { actor: escapeHTML(actor.name), game: t(`Tavern.Game.${key}`), rival: t(`Tavern.Rival.${rival}`) }) + (detail ? ` (${detail})` : "") + (bet ? ` ${outcome(delta)}` : "");
  await settle(actor, bet, delta, text);
  return { won, delta };
}

/** Actuar: tirada contra la exigencia del local; propinas = base del local × (1 + margen/5). */
export async function perform(actor, venue = "common") {
  const base = VENUES[venue] ?? 3;
  const dc = scale(8 + Object.keys(VENUES).indexOf(venue) * 3);
  const r = await adapter().rollCheck(actor, setting("tavernPerformCheck") || "", { dc, flavor: t("Tavern.Perform"), purpose: "downtime" });
  if (!r) return null;
  const margin = r.total !== null && r.total !== undefined ? n0(r.total) - dc : (r.success ? 0 : -1);
  let tips = r.success ? Math.round(base * (1 + Math.floor(Math.max(0, margin) / 5))) : 0;
  try { const { partyPerks } = await import("./workplace.js"); if (tips && [...partyPerks()].some(p => p.startsWith("venue:"))) tips = Math.round(tips * 1.5); } catch { /* sin estancias */ }
  const text = t(r.success ? "Tavern.PerformOk" : "Tavern.PerformBad", { actor: escapeHTML(actor.name), venue: t(`Tavern.Venue.${venue}`), money: money(tips) });
  await settle(actor, 0, tips, text);
  return { tips, success: r.success };
}

function outcome(delta) {
  if (delta > 0) return t("Tavern.Wins", { money: money(delta) });
  if (delta < 0) return t("Tavern.Loses", { money: money(-delta) });
  return t("Tavern.Even");
}
