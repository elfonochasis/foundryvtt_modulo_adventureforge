/**
 * Momentos de la partida: el GM dice en qué fase está la mesa (exploración, viaje, ciudad, entre aventuras,
 * combate, descanso o libre) y cada fase abre o cierra los paneles de los jugadores.
 * La tabla fase × panel se edita en la configuración; el GM nunca tiene paneles cerrados.
 */
import { t, setting, MODULE_ID, refreshApps } from "../core/utils.js";
import { enabled } from "../core/features.js";
import { registerBroadcast, broadcast } from "../core/socket.js";
import { chat } from "../core/events.js";

export const PHASES = ["free", "exploration", "travel", "town", "downtime", "combat", "rest"];
export const PHASE_ICONS = { free: "fa-infinity", exploration: "fa-compass", travel: "fa-route", town: "fa-city", downtime: "fa-mug-hot", combat: "fa-khanda", rest: "fa-campground" };
/** Paneles de los jugadores con la función que los activa. */
export const PANELS = {
  quests: "quests", map: "realms", calendar: "calendar", family: "families", mail: "mail", workshop: null, crafting: "crafting",
  shops: "shops", tavern: "tavern", trade: "trade", bank: "bank", downtime: "downtime", realms: "realms", ships: "ships"
};
export const PANEL_ICONS = {
  quests: "fa-scroll", map: "fa-map", calendar: "fa-calendar-days", family: "fa-people-roof", mail: "fa-envelope", workshop: "fa-screwdriver-wrench",
  crafting: "fa-hammer", shops: "fa-store", tavern: "fa-beer-mug-empty", trade: "fa-handshake", bank: "fa-building-columns", downtime: "fa-mug-hot", realms: "fa-chess-rook", ships: "fa-sailboat"
};

/** Reglas por defecto: lo que tiene sentido en cada momento. */
export const DEFAULT_RULES = {
  free: Object.fromEntries(Object.keys(PANELS).map(p => [p, true])),
  exploration: { quests: true, map: true, calendar: true, family: true, mail: false, workshop: true, crafting: false, shops: false, tavern: false, trade: true, bank: false, downtime: false, realms: true, ships: true },
  travel: { quests: true, map: true, calendar: true, family: true, mail: true, workshop: true, crafting: true, shops: false, tavern: false, trade: true, bank: false, downtime: false, realms: true, ships: true },
  town: { quests: true, map: true, calendar: true, family: true, mail: true, workshop: true, crafting: true, shops: true, tavern: true, trade: true, bank: true, downtime: false, realms: true, ships: true },
  downtime: Object.fromEntries(Object.keys(PANELS).map(p => [p, true])),
  combat: { quests: true, map: false, calendar: false, family: false, mail: false, workshop: false, crafting: false, shops: false, tavern: false, trade: false, bank: false, downtime: false, realms: false, ships: false },
  rest: { quests: true, map: true, calendar: true, family: true, mail: true, workshop: true, crafting: true, shops: false, tavern: false, trade: true, bank: false, downtime: false, realms: true, ships: true }
};

export const currentPhase = () => (enabled("phases") ? setting("phase") || "free" : "free");

export function phaseRules() {
  const custom = setting("phaseRules") ?? {};
  return Object.fromEntries(PHASES.map(ph => [ph, { ...DEFAULT_RULES[ph], ...(custom[ph] ?? {}) }]));
}

/** ¿Puede el usuario usar ahora este panel? El GM siempre puede; con la función apagada, todo abierto. */
export function panelAllowed(panel, { user = game.user, phase = currentPhase() } = {}) {
  if (user?.isGM || !enabled("phases")) return true;
  const ph = PHASES.includes(phase) ? phase : "free";
  return phaseRules()[ph]?.[panel] !== false;
}

/** Aviso estándar cuando un panel está cerrado. Devuelve true si se puede seguir. */
export function guard(panel) {
  if (panelAllowed(panel)) return true;
  ui.notifications.warn(t("Phase.Locked", { phase: t(`Phase.Name.${currentPhase()}`) }));
  return false;
}

export async function setPhase(phase, { announce = true } = {}) {
  if (!game.user.isGM || !PHASES.includes(phase)) return;
  await game.settings.set(MODULE_ID, "phase", phase);
  if (announce) await chat(`<i class="fa-solid ${PHASE_ICONS[phase]}"></i> ${t("Phase.Announce", { phase: t(`Phase.Name.${phase}`) })}`);
  broadcast("phaseChanged", { phase }, { includeSelf: true });
}

registerBroadcast("phaseChanged", () => { refreshApps("phase"); refreshApps("playerHub"); });

export async function setRule(phase, panel, value) {
  const rules = { ...(setting("phaseRules") ?? {}) };
  rules[phase] = { ...(rules[phase] ?? {}), [panel]: !!value };
  await game.settings.set(MODULE_ID, "phaseRules", rules);
}

export function panelsFor(phase = currentPhase()) {
  return Object.entries(PANELS).filter(([, f]) => !f || enabled(f)).map(([p]) => ({ key: p, icon: PANEL_ICONS[p], label: t(`Phase.Panel.${p}`), allowed: panelAllowed(p, { phase }) }));
}
