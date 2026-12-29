/* Comunicación con el GM: los jugadores piden, el GM valida y ejecuta */
import { SOCKET, MODULE_ID, t } from "./utils.js";

const QUERY = `${MODULE_ID}.request`;
/** v14 dice en cada consulta qué usuario la envía; el userId de un mensaje de socket lo escribe el cliente y se puede falsear. */
const trustedSender = () => (game.release?.generation ?? 13) >= 14 && !!CONFIG.queries;

const handlers = {};
const broadcastHandlers = {};
const pending = new Map();
let queue = Promise.resolve();

/** Las operaciones del GM se encolan para evitar condiciones de carrera. */
function enqueue(fn) {
  const p = queue.then(fn, fn);
  queue = p.catch(() => {});
  return p;
}

export function registerHandler(name, fn) { handlers[name] = fn; }
export function registerBroadcast(name, fn) { broadcastHandlers[name] = fn; }

export function isResponsibleGM() {
  return game.users.activeGM?.isSelf ?? game.user.isGM;
}

export function initSocket() {
  if (trustedSender()) {
    CONFIG.queries[QUERY] = async ({ action, payload } = {}, { user } = {}) => {
      if (!(user instanceof foundry.documents.User)) throw new Error(t("Errors.NoPermission"));
      if (!handlers[action]) throw new Error(`Unknown action ${action}`);
      return enqueue(() => handlers[action](payload, user));
    };
  }
  game.socket.on(SOCKET, async msg => {
    if (!msg?.kind) return;
    if (msg.kind === "request") {
      // Con consultas disponibles, la vía del socket queda cerrada: no se sabe quién la envía.
      if (!isResponsibleGM() || trustedSender()) return;
      const user = game.users.get(msg.userId);
      let res;
      try {
        if (!handlers[msg.action]) throw new Error(`Unknown action ${msg.action}`);
        const data = await enqueue(() => handlers[msg.action](msg.payload, user));
        res = { ok: true, data };
      } catch (err) {
        console.warn("Adventure Forge |", err);
        res = { ok: false, error: err.message };
      }
      game.socket.emit(SOCKET, { kind: "response", id: msg.id, userId: msg.userId, ...res });
    } else if (msg.kind === "response" && msg.userId === game.user.id) {
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.ok) p.resolve(msg.data);
      else p.reject(new Error(msg.error));
    } else if (msg.kind === "broadcast") {
      if (msg.userIds && !msg.userIds.includes(game.user.id)) return;
      broadcastHandlers[msg.action]?.(msg.payload, game.users.get(msg.from));
    }
  });
}

/** Ejecuta una acción con permisos de GM (localmente si el usuario es GM). */
export async function requestGM(action, payload) {
  if (!handlers[action]) throw new Error(`Unknown action ${action}`);
  if (game.user.isGM) return enqueue(() => handlers[action](payload, game.user));
  if (!game.users.activeGM) throw new Error(t("Errors.NoGM"));
  if (trustedSender()) return game.users.activeGM.query(QUERY, { action, payload }, { timeout: 30000 });
  // shortcut: en v13 el GM se fía del userId del mensaje (no hay forma de saber el remitente); se cierra al usar v14
  const id = foundry.utils.randomID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(t("Errors.Timeout")));
    }, 30000);
    pending.set(id, { resolve, reject, timer });
    game.socket.emit(SOCKET, { kind: "request", id, action, payload, userId: game.user.id });
  });
}

/** Difunde un mensaje (también se ejecuta localmente si includeSelf). */
export function broadcast(action, payload, { userIds = null, includeSelf = false } = {}) {
  game.socket.emit(SOCKET, { kind: "broadcast", action, payload, userIds, from: game.user.id });
  if (includeSelf && (!userIds || userIds.includes(game.user.id))) broadcastHandlers[action]?.(payload, game.user);
}

/** Igual que requestGM pero mostrando el error como notificación. */
export async function call(action, payload) {
  try { return await requestGM(action, payload); }
  catch (err) { ui.notifications.warn(err.message); return null; }
}
