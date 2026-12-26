/* Registro de adaptadores de sistema */
import { MODULE_ID, setting } from "../core/utils.js";
import { GenericAdapter } from "./generic.js";
import { Dnd5eAdapter } from "./dnd5e.js";
import { Pf2eAdapter } from "./pf2e.js";
import { Pf1Adapter } from "./pf1.js";
import { MarcaAdapter } from "./marca-del-este.js";
import { ViejaEscuelaAdapter } from "./vieja-escuela.js";
import { HitosAdapter } from "./hitos.js";

const registry = new Map();
let current = null;

export function registerAdapter(cls) {
  if (!cls?.id) throw new Error("Adapter without id");
  registry.set(cls.id, cls);
  current = null;
}

for (const cls of [GenericAdapter, Dnd5eAdapter, Pf1Adapter, Pf2eAdapter, MarcaAdapter, ViejaEscuelaAdapter, HitosAdapter]) registerAdapter(cls);

/** Permite a otros módulos registrar adaptadores: Hooks.on("adventure-forge.registerAdapters", ({register, GenericAdapter}) => …) */
export function collectAdapters() {
  Hooks.callAll(`${MODULE_ID}.registerAdapters`, { register: registerAdapter, GenericAdapter });
}

export function adapterChoices() {
  const out = { auto: "AF.Adapters.auto" };
  for (const [id, cls] of registry) out[id] = cls.label;
  return out;
}

/** Adaptador activo (elegido en ajustes o detectado por el id del sistema). */
export function adapter() {
  if (current) return current;
  const chosen = setting("adapter");
  let Cls = chosen && chosen !== "auto" ? registry.get(chosen) : null;
  if (!Cls) Cls = [...registry.values()].find(c => c.systems?.includes(game.system.id)) ?? GenericAdapter;
  current = new Cls();
  return current;
}

export function resetAdapter() { current = null; }

export { GenericAdapter };
