/**
 * Compañeros animales: órdenes, dones, especies de ejemplo, vínculo y niveles.
 * Contenido original. Las órdenes dan una ventaja pequeña mientras están activas (una a la vez);
 * los dones se disparan en momentos señalados. Los textos son genéricos para que sirvan en cualquier sistema.
 */

/** Órdenes: el dueño activa una cada vez. */
export const COMPANION_ABILITIES = [
  "alert", "guard", "track", "scout", "flank", "harry", "carry", "mount", "comfort", "fetch",
  "hunt", "stealth", "intimidate", "swim", "climb", "keenNose", "sturdy", "quick", "warn", "distract"
];

/** Dones: se ganan en los niveles 1, 4, 7 y 10. */
export const COMPANION_PERKS = [
  "bite", "trip", "grapple", "howl", "shield", "pounce", "venom", "rescue", "forage", "loyal",
  "sense", "messenger", "fearless", "regrowth", "pack", "nightEyes"
];

/** Niveles por experiencia y número de órdenes y dones. */
export const COMPANION_XP = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320];
export const PERK_LEVELS = [1, 4, 7, 10];
export const abilitySlots = level => 3 + (level >= 5 ? 1 : 0) + (level >= 9 ? 1 : 0);
export const perkSlots = level => PERK_LEVELS.filter(l => level >= l).length;

/** Vínculo: 0 (receloso) a 5 (inseparable). */
export const BOND_MAX = 5;

/** Especies de ejemplo: icono, órdenes y don característicos. */
export const COMPANION_KINDS = {
  dog: { img: "companions/dog", abilities: ["guard", "keenNose", "fetch"], perk: "loyal" },
  wolf: { img: "companions/wolf", abilities: ["track", "hunt", "flank"], perk: "pack" },
  cat: { img: "companions/cat", abilities: ["stealth", "quick", "climb"], perk: "nightEyes" },
  bigcat: { img: "companions/bigcat", abilities: ["hunt", "intimidate", "stealth"], perk: "pounce" },
  bear: { img: "companions/bear", abilities: ["sturdy", "intimidate", "guard"], perk: "grapple" },
  horse: { img: "companions/horse", abilities: ["mount", "carry", "quick"], perk: "rescue" },
  mule: { img: "companions/mule", abilities: ["carry", "sturdy", "climb"], perk: "forage" },
  hawk: { img: "companions/hawk", abilities: ["scout", "harry", "alert"], perk: "messenger" },
  owl: { img: "companions/owl", abilities: ["warn", "scout", "stealth"], perk: "sense" },
  raven: { img: "companions/raven", abilities: ["distract", "fetch", "scout"], perk: "messenger" },
  snake: { img: "companions/snake", abilities: ["stealth", "climb", "intimidate"], perk: "venom" },
  boar: { img: "companions/boar", abilities: ["sturdy", "keenNose", "flank"], perk: "fearless" },
  ferret: { img: "companions/ferret", abilities: ["fetch", "distract", "quick"], perk: "trip" },
  lizard: { img: "companions/lizard", abilities: ["swim", "climb", "sturdy"], perk: "regrowth" }
};
