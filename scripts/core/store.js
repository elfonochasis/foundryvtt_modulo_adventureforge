/* Colecciones guardadas en ajustes del mundo (facciones, rumores, recetas…) */
import { MODULE_ID, setting, deepClone, randomId, t } from "./utils.js";

export function getList(key) {
  const v = setting(key);
  return deepClone(Array.isArray(v) ? v : []);
}

export async function saveList(key, list) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  return game.settings.set(MODULE_ID, key, list);
}

export async function patchList(key, id, fn) {
  const list = getList(key);
  const item = list.find(x => x.id === id);
  if (!item) return null;
  fn(item);
  await saveList(key, list);
  return item;
}

export async function addToList(key, item) {
  const list = getList(key);
  item.id ??= randomId();
  list.push(item);
  await saveList(key, list);
  return item;
}

export async function removeFromList(key, id) {
  return saveList(key, getList(key).filter(x => x.id !== id));
}

export function getObject(key) {
  const v = setting(key);
  return deepClone(v && typeof v === "object" && !Array.isArray(v) ? v : {});
}

export async function saveObject(key, value) {
  if (!game.user.isGM) throw new Error(t("Errors.GMOnly"));
  return game.settings.set(MODULE_ID, key, value);
}
