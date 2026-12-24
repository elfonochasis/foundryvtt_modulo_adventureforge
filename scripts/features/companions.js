/**
 * Compañeros animales: criaturas ligadas a un personaje con órdenes, dones, vínculo y niveles.
 *  - Órdenes: el dueño activa una cada vez (una pequeña ventaja narrada en el chat).
 *  - Interponerse: el compañero recibe un golpe por su dueño y queda herido hasta que lo curen.
 *  - Adiestrar: una tirada (la del compañero, configurable) contra 10 + nivel; el éxito da experiencia y vínculo
 *    y, si hay hueco, enseña una orden nueva. Cuesta días de juego y dinero opcional.
 *  - Niveles por experiencia: más órdenes y dones en los niveles 1, 4, 7 y 10.
 * Inspirado en revisiones de compañeros animales y guías de adiestramiento; contenido propio.
 */
import { t, escapeHTML, randomId, setting, MODULE_ID } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, logActivity } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { opt } from "../core/features.js";
import { getOwnedActor } from "./forge.js";
import { scaleDC, ICON } from "./professions.js";
import { COMPANION_ABILITIES, COMPANION_PERKS, COMPANION_KINDS, COMPANION_XP, PERK_LEVELS, BOND_MAX, abilitySlots, perkSlots } from "../data/companions.js";

const n0 = v => Number(v) || 0;
export const getCompanions = () => getList("companions");

export function newCompanion(data = {}) {
  const kind = COMPANION_KINDS[data.kind] ? data.kind : "dog";
  const k = COMPANION_KINDS[kind];
  return {
    id: randomId(), name: t(`Companion.Kind.${kind}`), img: ICON(k.img), kind, ownerId: "", actorId: "",
    xp: 0, bond: 1, abilities: [...k.abilities], perks: [k.perk], active: "", status: "ok",
    check: "", quirk: "", notes: "", trainedAt: null, ...data
  };
}

/** Nivel y progreso por experiencia. */
export function companionLevel(c) {
  const xp = n0(c?.xp);
  let level = 1;
  for (let i = 0; i < COMPANION_XP.length; i++) if (xp >= COMPANION_XP[i]) level = i + 1;
  const next = COMPANION_XP[level] ?? null;
  const prev = COMPANION_XP[level - 1] ?? 0;
  return { level, xp, next, pct: next ? Math.round(100 * (xp - prev) / (next - prev)) : 100, max: next === null };
}

async function patch(id, fn) {
  const list = getCompanions();
  const c = list.find(x => x.id === id);
  if (!c) throw new Error(t("Errors.NotFound"));
  const r = await fn(c);
  await saveList("companions", list);
  return r ?? c;
}

/** El dueño (o el GM) puede mandar sobre el compañero. */
async function ownerOf(c, user) {
  const owner = game.actors.get(c.ownerId);
  if (!owner) throw new Error(t("Companion.NoOwner"));
  return getOwnedActor(owner.uuid, user);
}

const ownerName = c => game.actors.get(c.ownerId)?.name ?? "";

registerHandler("companion", async ({ id, op, value, total, success }, user) => {
  const c = getCompanions().find(x => x.id === id);
  if (!c) throw new Error(t("Errors.NotFound"));
  const owner = await ownerOf(c, user);
  const who = `<strong>${escapeHTML(c.name)}</strong>`;
  switch (op) {
    case "command": {
      if (value && !c.abilities.includes(value)) throw new Error(t("Errors.NotFound"));
      if (c.status === "hurt" && value) throw new Error(t("Companion.Hurt"));
      await patch(id, x => { x.active = value || ""; });
      if (value) await chat(t("Companion.CommandChat", { name: who, order: escapeHTML(t(`Companion.Ability.${value}`)), effect: escapeHTML(t(`Companion.AbilityHint.${value}`)) }), { actor: owner });
      return true;
    }
    case "sacrifice": {
      if (!opt("companions.sacrifice")) throw new Error(t("Errors.Disabled"));
      if (c.status === "hurt") throw new Error(t("Companion.Hurt"));
      await patch(id, x => { x.status = "hurt"; x.active = ""; x.bond = Math.min(BOND_MAX, n0(x.bond) + (n0(x.bond) < 3 ? 1 : 0)); });
      await chat(t("Companion.SacrificeChat", { name: who, owner: escapeHTML(owner.name) }), { actor: owner });
      return true;
    }
    case "heal": {
      await patch(id, x => { x.status = "ok"; });
      await chat(t("Companion.HealChat", { name: who }), { actor: owner });
      return true;
    }
    case "train": {
      const lv = companionLevel(c).level;
      const ok = total === null || total === undefined ? !!success : n0(total) >= scaleDC(10 + lv);
      const days = Math.max(0, n0(setting("companionTrainDays")));
      const cost = opt("companions.trainCost") ? Math.max(0, n0(setting("companionTrainCost"))) * lv : 0;
      if (cost) {
        const funds = adapter().getFunds?.(owner) ?? null;
        if (funds !== null && funds < cost) throw new Error(t("Errors.NotEnoughFunds"));
        await adapter().adjustFunds?.(owner, -cost);
      }
      let learned = "";
      const before = companionLevel(c).level;
      await patch(id, x => {
        x.trainedAt = game.time.worldTime;
        if (!ok) { x.xp = n0(x.xp) + 1; return; }
        x.xp = n0(x.xp) + 5;
        x.bond = Math.min(BOND_MAX, n0(x.bond) + 1);
        if (value && COMPANION_ABILITIES.includes(value) && !x.abilities.includes(value) && x.abilities.length < abilitySlots(companionLevel(x).level)) {
          x.abilities.push(value); learned = value;
        }
      });
      if (days) await game.time.advance(days * 86400);
      const after = companionLevel(getCompanions().find(x => x.id === id)).level;
      let text = t(ok ? "Companion.TrainOk" : "Companion.TrainFail", { name: who });
      if (learned) text += ` ${t("Companion.Learned", { order: escapeHTML(t(`Companion.Ability.${learned}`)) })}`;
      if (after > before) text += ` ${t("Companion.LevelUp", { level: after })}`;
      await chat(text, { actor: owner });
      await logActivity("companion", `${escapeHTML(c.name)}: ${ok ? "+" : "−"}`);
      Hooks.callAll(`${MODULE_ID}.companionTrained`, { companion: getCompanions().find(x => x.id === id), owner, success: ok, learned });
      return { ok, learned, level: after };
    }
    case "perk": {
      const lv = companionLevel(c).level;
      if (!COMPANION_PERKS.includes(value) || c.perks.includes(value)) throw new Error(t("Errors.NotFound"));
      if (c.perks.length >= perkSlots(lv)) throw new Error(t("Companion.NoPerkSlot"));
      await patch(id, x => { x.perks.push(value); });
      return true;
    }
    case "perkUse": {
      if (!c.perks.includes(value)) throw new Error(t("Errors.NotFound"));
      await chat(t("Companion.PerkChat", { name: who, perk: escapeHTML(t(`Companion.Perk.${value}`)), effect: escapeHTML(t(`Companion.PerkHint.${value}`)) }), { actor: owner });
      return true;
    }
  }
  throw new Error(t("Errors.NotFound"));
});

export const companionAction = (c, op, extra = {}) => call("companion", { id: c.id, op, ...extra });

/** Adiestrar desde el cliente: el dueño hace la tirada del compañero. */
export async function clientTrain(c, value = "") {
  const owner = game.actors.get(c.ownerId);
  if (!owner) return ui.notifications.warn(t("Companion.NoOwner"));
  const lv = companionLevel(c).level;
  const r = await adapter().rollCheck(owner, c.check || setting("companionCheck") || "", { dc: scaleDC(10 + lv), flavor: t("Companion.TrainFlavor", { name: c.name }), purpose: "craft" });
  if (!r) return null;
  return companionAction(c, "train", { value, total: r.total, success: r.success });
}

/** Vista para la interfaz. */
export function companionView(c, { isGM = game.user.isGM } = {}) {
  const lv = companionLevel(c);
  const owner = game.actors.get(c.ownerId);
  const slots = abilitySlots(lv.level);
  const pslots = perkSlots(lv.level);
  return {
    ...c, ...lv, ownerName: owner?.name ?? "", ownerImg: owner?.img ?? "",
    canCommand: isGM || !!owner?.isOwner,
    hurt: c.status === "hurt", canSacrifice: opt("companions.sacrifice"),
    kindLabel: t(`Companion.Kind.${c.kind}`),
    bondLabel: t(`Companion.Bond.${Math.max(0, Math.min(BOND_MAX, n0(c.bond)))}`),
    bondPips: Array.from({ length: BOND_MAX }, (_, i) => ({ on: i < n0(c.bond) })),
    abilityList: c.abilities.map(k => ({ key: k, label: t(`Companion.Ability.${k}`), hint: t(`Companion.AbilityHint.${k}`), active: c.active === k })),
    perkList: c.perks.map(k => ({ key: k, label: t(`Companion.Perk.${k}`), hint: t(`Companion.PerkHint.${k}`) })),
    slots, freeSlots: Math.max(0, slots - c.abilities.length),
    learnable: COMPANION_ABILITIES.filter(k => !c.abilities.includes(k)).map(k => ({ value: k, label: t(`Companion.Ability.${k}`) })),
    perkFree: Math.max(0, pslots - c.perks.length),
    perkChoices: COMPANION_PERKS.filter(k => !c.perks.includes(k)).map(k => ({ value: k, label: t(`Companion.Perk.${k}`) })),
    trainDC: scaleDC(10 + lv.level),
    nextPerkAt: PERK_LEVELS.find(l => l > lv.level) ?? null
  };
}

export const companionKinds = () => Object.keys(COMPANION_KINDS).map(k => ({ value: k, label: t(`Companion.Kind.${k}`), img: ICON(COMPANION_KINDS[k].img) }));

export async function addCompanion(data = {}) {
  const list = getCompanions();
  const c = newCompanion(data);
  list.push(c);
  await saveList("companions", list);
  return c;
}
export const deleteCompanion = id => saveList("companions", getCompanions().filter(c => c.id !== id));
export const updateCompanion = (id, data) => patch(id, c => { Object.assign(c, data); });
