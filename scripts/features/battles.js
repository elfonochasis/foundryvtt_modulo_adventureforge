/**
 * Motor de batallas por rondas, agnóstico de sistema.
 * Cada bando tiene unidades { name, category, count, attack, defense, health, bonusVs: {categoría: %} }, moral (0-100),
 * bonificación de mando (%) y si defiende. El terreno aporta defensa al defensor y modificadores por categoría.
 *
 * Ronda:
 *   poder de cada unidad = cantidad × ataque × (1 + mando) × (1 + mod. de terreno de su categoría)
 *                          × (0,5 + moral/200) × azar(0,8–1,2) × fortuna del bando(0,65–1,35) × bonificación media contra la composición enemiga
 *   el daño se reparte entre las unidades enemigas según su número;
 *   bajas = daño / (defensa × salud × (1 + defensa del terreno y fortificación si defiende))
 *   la moral baja con las bajas; por debajo de «routAt» el bando huye y sufre bajas de persecución.
 * Termina cuando un bando huye o es aniquilado, o al llegar al máximo de rondas (gana quien conserve más fuerza).
 */

/** Generador pseudoaleatorio con semilla (mulberry32) para simulaciones reproducibles. */
import { STRATAGEMS, BATTLE_EVENTS } from "../data/warfare.js";
import { opt } from "../core/features.js";

export function rng(seed = Date.now()) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const n0 = v => Number(v) || 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Fuerza de un bando (para gráficas y desempates). */
export function sideStrength(side) {
  return side.units.reduce((a, u) => a + u.count * (n0(u.attack) + n0(u.defense)) * Math.max(1, n0(u.health) || 1), 0);
}

function prepare(side) {
  return {
    name: side.name, color: side.color, defender: !!side.defender,
    morale: clamp(n0(side.morale ?? 70), 0, 100), command: n0(side.command) / 100,
    units: side.units.filter(u => n0(u.count) > 0).map(u => ({
      ...u, category: String(u.category || "infantry").toLowerCase(), count: Math.floor(n0(u.count)), start: Math.floor(n0(u.count)),
      attack: Math.max(0, n0(u.attack)), defense: Math.max(0.1, n0(u.defense) || 1), health: Math.max(0.1, n0(u.health) || 1),
      bonusVs: u.bonusVs ?? {}
    })),
    routed: false
  };
}

/**
 * Efectos de las estratagemas elegidas (sides[i].stratagem). Una estratagema sin sus requisitos
 * (papel o categoría de unidad) o anulada por la del enemigo no tiene efecto.
 */
export function stratagemEffects(sides, prepared = sides.map(prepare)) {
  const on = opt("armies.stratagems");
  const keys = sides.map(s => (on && STRATAGEMS[s.stratagem] && s.stratagem !== "none" ? s.stratagem : null));
  const ok = keys.map((k, i) => {
    if (!k) return false;
    const need = STRATAGEMS[k].needs ?? {};
    if (need.role === "defender" && !prepared[i].defender) return false;
    if (need.role === "attacker" && prepared[i].defender) return false;
    if (need.cat && !prepared[i].units.some(u => u.category === need.cat && u.count > 0)) return false;
    return true;
  });
  return keys.map((k, i) => {
    const foe = keys[1 - i];
    const countered = !!k && ok[1 - i] && !!foe && (STRATAGEMS[foe].counters ?? []).includes(k);
    const active = !!k && ok[i] && !countered;
    return { key: k ?? "none", active, countered, unmet: !!k && !ok[i], ...(active ? STRATAGEMS[k] : {}) };
  });
}

/**
 * Simula una batalla.
 * sides: [bandoA, bandoB]; options: { terrain: { defense, mods }, fort, maxRounds, routAt, seed, random }
 * Devuelve { rounds: [...], winner: 0|1|null, sides: [...estado final], reason }
 */
export function simulateBattle(sides, options = {}) {
  const random = options.random ?? rng(options.seed);
  const maxRounds = Math.max(1, n0(options.maxRounds) || 8);
  const routAt = n0(options.routAt ?? 20);
  // Letalidad: fracción del poder que se convierte en daño cada ronda (≈10 % de bajas por ronda en igualdad)
  const lethality = n0(options.lethality ?? 0.1) || 0.1;
  const terrainMods = options.terrain?.mods ?? {};
  const defBonus = (n0(options.terrain?.defense) + n0(options.fort) * 15) / 100;
  const S = sides.map(prepare);
  // Estratagemas: cada bando aplica la suya salvo que la del enemigo la anule
  const strat = stratagemEffects(sides, S);
  S.forEach((s, i) => {
    s.morale = clamp(s.morale + n0(strat[i].morale) + n0(strat[1 - i].foeMorale), 0, 100);
    s.command = Math.max(0, s.command * (1 + n0(strat[1 - i].foeCommand) / 100));
  });
  const start = S.map(s => s.units.reduce((a, u) => a + u.count, 0));
  const strength0 = S.map(sideStrength);
  const rounds = [];
  let reason = "rounds";

  for (let round = 1; round <= maxRounds; round++) {
    const damage = [new Map(), new Map()];
    // Sucesos de la ronda (opcional): cada bando tiene una pequeña probabilidad de que le pase algo
    const evts = [null, null];
    if (options.events ?? opt("armies.battleEvents")) {
      for (let i = 0; i < 2; i++) {
        if (random() >= n0(options.eventChance ?? 0.12)) continue;
        const keys = Object.keys(BATTLE_EVENTS);
        const key = keys[Math.floor(random() * keys.length)];
        const fx = BATTLE_EVENTS[key];
        evts[i] = { key, ...fx };
        if (fx.morale) S[i].morale = clamp(S[i].morale + fx.morale, 0, 100);
        if (fx.reinforce) for (const u of S[i].units) if (u.count) u.count += Math.max(1, Math.round(u.start * fx.reinforce));
      }
    }
    // Fortuna del bando en esta ronda (0,65–1,35): da variedad a batallas parejas
    const fortune = [0.65 + random() * 0.7, 0.65 + random() * 0.7];
    for (let i = 0; i < 2; i++) {
      const me = S[i], foe = S[1 - i];
      const foeTotal = foe.units.reduce((a, u) => a + u.count, 0);
      if (!foeTotal) continue;
      const moraleFactor = 0.5 + me.morale / 200;
      for (const u of me.units) {
        if (!u.count) continue;
        // Bonificación media contra la composición enemiga
        let vs = 0;
        for (const e of foe.units) vs += (e.count / foeTotal) * (1 + n0(u.bonusVs[e.category]) / 100);
        const roll = 0.8 + random() * 0.4;
        const st = strat[i];
        const ev = evts[i];
        const atkPct = n0(st.atk) + n0(st.cat?.[u.category]) + (round === 1 ? n0(st.r1) : 0) + n0(u.vetAtk) + n0(ev?.atk) + n0(ev?.cat?.[u.category]);
        const terr = n0(terrainMods[u.category]) * (st.terrainDouble ? 2 : 1);
        const power = lethality * u.count * u.attack * (1 + me.command) * (1 + terr / 100) * Math.max(0.1, 1 + atkPct / 100) * moraleFactor * roll * fortune[i] * vs;
        for (const e of foe.units) {
          if (!e.count) continue;
          damage[1 - i].set(e, (damage[1 - i].get(e) ?? 0) + power * (e.count / foeTotal));
        }
      }
    }
    // Bajas simultáneas
    const info = [];
    for (let i = 0; i < 2; i++) {
      const s = S[i];
      const before = s.units.reduce((a, u) => a + u.count, 0);
      let lost = 0;
      for (const u of s.units) {
        const dmg = damage[i].get(u) ?? 0;
        const tough = u.defense * u.health * (1 + (s.defender ? defBonus * (strat[i].terrainDouble ? 1.5 : 1) : 0)) * Math.max(0.1, 1 + (n0(strat[i].def) + n0(evts[i]?.def)) / 100);
        const exact = dmg / tough;
        let kills = Math.floor(exact);
        if (random() < exact - kills) kills++; // redondeo probabilístico
        kills = Math.min(u.count, kills);
        u.count -= kills;
        lost += kills;
      }
      // Moral: baja con la proporción de bajas y con el cansancio
      const frac = before ? lost / before : 1;
      s.morale = clamp(s.morale - frac * 80 * (0.75 + random() * 0.5) - 2, 0, 100);
      info.push({ lost, remaining: before - lost, morale: Math.round(s.morale), strength: Math.round(sideStrength(s)) });
    }
    rounds.push({ round, sides: info, events: evts.map(e => e?.key ?? null) });
    // Huida o aniquilación
    const alive = S.map(s => s.units.some(u => u.count > 0));
    if (!alive[0] || !alive[1]) { reason = "annihilated"; break; }
    const breaking = S.map((s, i) => s.morale < routAt + n0(strat[i].rout));
    if (breaking[0] || breaking[1]) {
      for (let i = 0; i < 2; i++) {
        if (!breaking[i] || (breaking[0] && breaking[1] && S[i].morale >= S[1 - i].morale)) continue;
        S[i].routed = true;
        // Persecución: el bando que huye pierde un 10 % más
        for (const u of S[i].units) u.count -= Math.min(u.count, Math.ceil(u.count * 0.1));
      }
      reason = "rout";
      break;
    }
  }

  // Ganador
  const rel = S.map((s, i) => (strength0[i] ? sideStrength(s) / strength0[i] : 0));
  let winner = null;
  if (S[0].routed !== S[1].routed) winner = S[0].routed ? 1 : 0;
  else {
    const alive = S.map(s => s.units.some(u => u.count > 0));
    if (alive[0] !== alive[1]) winner = alive[0] ? 0 : 1;
    else if (Math.abs(rel[0] - rel[1]) > 0.1) winner = rel[0] > rel[1] ? 0 : 1;
  }
  return {
    rounds, winner, reason, stratagems: strat.map(x => ({ key: x.key, active: x.active, countered: x.countered })),
    sides: S.map((s, i) => ({
      name: s.name, color: s.color, morale: Math.round(s.morale), routed: s.routed,
      start: start[i], remaining: s.units.reduce((a, u) => a + u.count, 0),
      strengthStart: Math.round(strength0[i]), strengthEnd: Math.round(sideStrength(s)),
      units: s.units.map(u => ({ id: u.id, unitTypeId: u.unitTypeId, armyId: u.armyId, name: u.name, img: u.img, category: u.category, start: u.start, count: u.count, lost: u.start - u.count }))
    }))
  };
}

/** Repite la batalla muchas veces y devuelve las probabilidades de victoria y las bajas medias. */
export function battleOdds(sides, options = {}, runs = 300) {
  const base = n0(options.seed) || 12345;
  const wins = [0, 0];
  let draws = 0;
  const losses = [0, 0];
  for (let k = 0; k < runs; k++) {
    const r = simulateBattle(sides, { ...options, seed: base + k * 7919, random: undefined });
    if (r.winner === null) draws++; else wins[r.winner]++;
    for (let i = 0; i < 2; i++) losses[i] += r.sides[i].start - r.sides[i].remaining;
  }
  return {
    runs, win: wins.map(w => Math.round((w / runs) * 100)), draw: Math.round((draws / runs) * 100),
    avgLosses: losses.map(l => Math.round(l / runs))
  };
}

/** Gráfica SVG de la fuerza de cada bando por ronda. */
export function battleChart(result, { w = 420, h = 120 } = {}) {
  const pts = [result.sides.map(s => s.strengthStart), ...result.rounds.map(r => r.sides.map(s => s.strength))];
  const max = Math.max(1, ...pts.flat());
  const x = i => (pts.length > 1 ? (i / (pts.length - 1)) * (w - 20) + 10 : w / 2);
  const y = v => h - 14 - (v / max) * (h - 28);
  const lines = [0, 1].map(s => {
    const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[s]).toFixed(1)}`).join(" ");
    const c = result.sides[s].color || (s ? "#d0524a" : "#4a86d8");
    return `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round"/>${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p[s]).toFixed(1)}" r="3" fill="${c}"/>`).join("")}`;
  }).join("");
  const ticks = pts.map((p, i) => `<text x="${x(i).toFixed(1)}" y="${h - 2}" text-anchor="middle" class="af-bs-tick">${i}</text>`).join("");
  return `<svg class="af-bs-chart" viewBox="0 0 ${w} ${h}" width="100%" role="img"><line x1="10" y1="${h - 14}" x2="${w - 10}" y2="${h - 14}" class="af-bs-axis"/>${lines}${ticks}</svg>`;
}
