/**
 * Datos de guerra: estratagemas, fortificaciones, máquinas de asedio, tácticas de asedio y edictos del reino.
 * Contenido original. Los valores son porcentajes o multiplicadores abstractos, sin depender de ningún sistema.
 */

/**
 * Estratagemas que cada bando elige antes de la batalla.
 *  atk / def: % al ataque o a la resistencia durante toda la batalla
 *  r1: % al ataque sólo en la primera ronda
 *  morale: moral inicial
 *  rout: cambia el umbral de huida (negativo = aguanta más)
 *  cat: % al ataque de una categoría de unidad
 *  needs: { role: "attacker" | "defender", cat: categoría que debe estar presente }
 *  counters: estratagemas enemigas que anula
 */
export const STRATAGEMS = {
  none: { icon: "fa-minus" },
  ambush: { icon: "fa-eye-slash", r1: 45, morale: 5, needs: { role: "attacker" }, counters: [] },
  envelopment: { icon: "fa-arrows-to-circle", atk: 12, def: -8, counters: ["oblique"] },
  spearhead: { icon: "fa-arrow-up-long", atk: 15, def: -10, cat: { cavalry: 10, infantry: 5 }, counters: ["shieldWall"] },
  charge: { icon: "fa-horse-head", r1: 35, def: -5, cat: { cavalry: 25 }, needs: { cat: "cavalry" }, counters: [] },
  decapitation: { icon: "fa-crosshairs", atk: 5, foeCommand: -50, counters: [] },
  hammerAnvil: { icon: "fa-hammer", atk: 10, cat: { cavalry: 15 }, needs: { cat: "cavalry" }, counters: ["spearhead"] },
  oblique: { icon: "fa-slash", atk: 8, def: 4, counters: ["shieldWall"] },
  skirmish: { icon: "fa-person-running", atk: -5, def: 15, cat: { ranged: 20 }, needs: { cat: "ranged" }, counters: ["charge"] },
  recon: { icon: "fa-binoculars", atk: 3, def: 3, counters: ["ambush", "deception"] },
  depth: { icon: "fa-layer-group", def: 15, rout: -8, needs: { role: "defender" }, counters: ["spearhead", "charge"] },
  shieldWall: { icon: "fa-shield", atk: -10, def: 25, rout: -5, counters: ["charge"] },
  terrain: { icon: "fa-mountain", def: 10, terrainDouble: true, needs: { role: "defender" }, counters: ["envelopment"] },
  deception: { icon: "fa-masks-theater", atk: 10, foeMorale: -10, counters: [] },
  fury: { icon: "fa-fire", atk: 25, def: -20, morale: 10, rout: 5, counters: [] }
};

/** Material de las murallas: puntos por nivel de fortificación y umbral de daño. */
export const WALL_MATERIALS = {
  palisade: { hp: 120, threshold: 2, mine: 4 },
  wood: { hp: 200, threshold: 4, mine: 6 },
  stone: { hp: 450, threshold: 8, mine: 12 },
  reinforced: { hp: 650, threshold: 12, mine: 16 },
  iron: { hp: 850, threshold: 16, mine: 20 },
  arcane: { hp: 1000, threshold: 20, mine: 24 }
};

/**
 * Máquinas de asedio: daño diario a la muralla y a la puerta, dotación y días de construcción.
 * tower reduce el bono de fortificación en el asalto; mine hace avanzar la zapa.
 */
export const SIEGE_ENGINES = {
  ram: { icon: "fa-gavel", wall: 0, gate: 40, crew: 10, build: 2 },
  ballista: { icon: "fa-crosshairs", wall: 6, gate: 6, crew: 4, build: 2, troops: 1 },
  mangonel: { icon: "fa-volcano", wall: 18, gate: 10, crew: 6, build: 3 },
  trebuchet: { icon: "fa-meteor", wall: 40, gate: 20, crew: 12, build: 6 },
  cannon: { icon: "fa-bomb", wall: 55, gate: 30, crew: 8, build: 4 },
  tower: { icon: "fa-tower-observation", wall: 0, gate: 0, crew: 20, build: 5, fortReduce: 1 },
  mine: { icon: "fa-person-digging", wall: 0, gate: 0, crew: 15, build: 1, mine: 1 }
};

/** Tácticas de asedio. */
export const SIEGE_TACTICS = {
  bombard: { icon: "fa-meteor" },
  starvation: { icon: "fa-bowl-food" },
  subterfuge: { icon: "fa-user-secret" },
  undermining: { icon: "fa-person-digging" }
};

/**
 * Edictos del reino. Cada nivel aplica: yield (% producción), stab (estabilidad), def (% defensa),
 * growth (crecimiento), unrest (malestar por turno).
 */
export const EDICTS = {
  taxation: {
    icon: "fa-coins", def: 2,
    levels: [
      { yield: -20, unrest: -1 }, { yield: -10 }, {}, { yield: 15, unrest: 1 }, { yield: 30, unrest: 2, stab: -1 }
    ]
  },
  festivals: {
    icon: "fa-masks-theater", def: 1,
    levels: [
      { stab: -1, unrest: 1 }, {}, { stab: 1, yield: -5 }, { stab: 2, yield: -10, unrest: -1 }
    ]
  },
  levy: {
    icon: "fa-people-group", def: 1,
    levels: [
      { growth: 0.3, def: -10 }, {}, { def: 10, growth: -0.3 }, { def: 20, growth: -0.6, unrest: 1 }
    ]
  }
};

/**
 * Experiencia de las tropas: batallas superadas → rango, % de ataque y moral.
 * Una unidad que recibe reemplazos diluye su experiencia en proporción.
 */
export const VETERANCY = [
  { key: "green", xp: 0, atk: -5, morale: -5 },
  { key: "trained", xp: 1, atk: 0, morale: 0 },
  { key: "disciplined", xp: 3, atk: 4, morale: 5 },
  { key: "proven", xp: 6, atk: 8, morale: 8 },
  { key: "veteran", xp: 10, atk: 12, morale: 12 },
  { key: "crack", xp: 15, atk: 16, morale: 15 },
  { key: "elite", xp: 21, atk: 20, morale: 20 }
];
export const veterancyOf = xp => [...VETERANCY].reverse().find(v => (Number(xp) || 0) >= v.xp) ?? VETERANCY[0];

/** Sucesos que pueden ocurrir en una ronda de batalla. */
export const BATTLE_EVENTS = {
  fatigue: { atk: -10 },
  rain: { cat: { ranged: -25, cavalry: -10 } },
  reinforcements: { reinforce: 0.08 },
  rally: { morale: 12 },
  panic: { morale: -12 },
  champion: { atk: 15 },
  confusion: { def: -10 }
};
