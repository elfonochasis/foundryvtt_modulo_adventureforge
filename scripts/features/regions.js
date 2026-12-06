/* Comportamientos de región de la escena: trampas, abrir tiendas/contenedores y objetivos de misión */
import { MODULE_ID, t, escapeHTML, getSpeaker } from "../core/utils.js";
import { registerHandler, call } from "../core/socket.js";
import { chat, callPost } from "../core/events.js";
import { adapter } from "../adapters/index.js";
import { getOwnedActor } from "./forge.js";
import { checkTriggers } from "./quests.js";

const f = foundry.data.fields;
const RBT = foundry.data.regionBehaviors?.RegionBehaviorType;
const ENTER = () => CONST.REGION_EVENTS.TOKEN_MOVE_IN ?? CONST.REGION_EVENTS.TOKEN_ENTER;

/* ---------------- GM: daño de la trampa de región ---------------- */

registerHandler("regionTrap", async ({ regionUuid, behaviorId, actorUuid, saved }, user) => {
  const region = await fromUuid(regionUuid);
  const behavior = region?.behaviors.get(behaviorId);
  if (!behavior) throw new Error(t("Errors.NotFound"));
  const actor = await getOwnedActor(actorUuid, user);
  const sys = behavior.system;
  if (sys.once) await behavior.update({ disabled: true });
  if (!sys.damage) return;
  const roll = await new Roll(String(sys.damage), actor.getRollData?.() ?? {}).evaluate();
  let dmg = roll.total;
  if (saved) dmg = sys.halfOnSave ? Math.floor(dmg / 2) : 0;
  await roll.toMessage({ speaker: getSpeaker(null), flavor: `<strong>${escapeHTML(sys.name || t("Trap.Default"))}</strong>${saved ? ` (${t("Trap.Saved")})` : ""}` });
  if (dmg > 0 && (await adapter().applyDamage(actor, dmg))) await chat(t("Chat.TrapDamage", { actor: `<strong>${escapeHTML(actor.name)}</strong>`, dmg }), { actor });
  callPost("trapTriggered", { region, actor });
});

registerHandler("regionTrigger", async ({ value }) => {
  await checkTriggers("region", value);
});

function defineBehaviors() {
  if (!RBT) return {};

  class TrapBehavior extends RBT {
    static LOCALIZATION_PREFIXES = ["AF.Behavior.Trap"];
    static defineSchema() {
      return {
        name: new f.StringField({ required: true, blank: true, initial: "" }),
        description: new f.StringField({ required: true, blank: true, initial: "" }),
        saveCheck: new f.StringField({ required: true, blank: true, initial: "" }),
        saveDC: new f.NumberField({ required: true, initial: 13 }),
        damage: new f.StringField({ required: true, blank: true, initial: "2d6" }),
        halfOnSave: new f.BooleanField({ initial: true }),
        once: new f.BooleanField({ initial: true }),
        playersOnly: new f.BooleanField({ initial: true })
      };
    }
    static events = { [ENTER()]: TrapBehavior.#onEnter };

    static async #onEnter(event) {
      if (!event.user.isSelf) return;
      const actor = event.data.token?.actor;
      if (!actor || (this.playersOnly && !actor.hasPlayerOwner)) return;
      const html = `<h3><i class="fa-solid fa-burst"></i> ${escapeHTML(this.name || t("Trap.Default"))}</h3>${this.description ? `<p>${escapeHTML(this.description)}</p>` : ""}`;
      await chat(html);
      let saved = false;
      if (this.saveCheck !== "none") {
        const r = await adapter().rollCheck(actor, this.saveCheck, { dc: this.saveDC, flavor: t("Trap.Save"), purpose: "save" });
        saved = r?.success === true;
      }
      await call("regionTrap", { regionUuid: this.parent.parent.uuid, behaviorId: this.parent.id, actorUuid: actor.uuid, saved });
    }
  }

  class OpenForgeBehavior extends RBT {
    static LOCALIZATION_PREFIXES = ["AF.Behavior.Open"];
    static defineSchema() {
      return { actorUuid: new f.StringField({ required: true, blank: true, initial: "" }) };
    }
    static events = { [ENTER()]: OpenForgeBehavior.#onEnter };

    static async #onEnter(event) {
      if (!event.user.isSelf || !this.actorUuid) return;
      const actor = await fromUuid(this.actorUuid);
      if (actor?.testUserPermission(game.user, "LIMITED")) actor.sheet.render({ force: true });
    }
  }

  class QuestObjectiveBehavior extends RBT {
    static LOCALIZATION_PREFIXES = ["AF.Behavior.Objective"];
    static defineSchema() {
      return { value: new f.StringField({ required: true, blank: true, initial: "" }) };
    }
    static events = { [ENTER()]: QuestObjectiveBehavior.#onEnter };

    static async #onEnter(event) {
      if (!event.user.isSelf) return;
      const actor = event.data.token?.actor;
      if (!actor?.hasPlayerOwner) return;
      await call("regionTrigger", { value: this.value || this.parent.parent.name });
    }
  }

  return { trap: TrapBehavior, openForge: OpenForgeBehavior, questObjective: QuestObjectiveBehavior };
}

export function registerRegionBehaviors() {
  const defs = defineBehaviors();
  const icons = { trap: "fa-solid fa-burst", openForge: "fa-solid fa-store", questObjective: "fa-solid fa-flag-checkered" };
  for (const [key, cls] of Object.entries(defs)) {
    CONFIG.RegionBehavior.dataModels[`${MODULE_ID}.${key}`] = cls;
    CONFIG.RegionBehavior.typeIcons[`${MODULE_ID}.${key}`] = icons[key];
  }
}
