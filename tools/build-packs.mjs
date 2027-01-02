/**
 * Compila los compendios del módulo a partir de scripts/data/library.js y lang/tutorials.
 *   node tools/build-packs.mjs [ruta a @foundryvtt/foundryvtt-cli]
 * Crea packs/<nombre> (LevelDB) y escribe la lista de compendios en module.json.
 *  - Objetos y tiendas para cada sistema compatible (solo se ven en ese sistema), en español e inglés.
 *  - Guía (diario con un capítulo por tutorial y misiones de ejemplo), tablas aleatorias y macros, para cualquier sistema.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const cliPath = process.argv[2] ?? "@foundryvtt/foundryvtt-cli";
const { compilePack } = await import(cliPath.startsWith("/") ? pathToFileURL(path.join(cliPath, "index.mjs")).href : cliPath);
const LIB = await import(pathToFileURL(path.join(ROOT, "scripts/data/library.js")).href);
const MODULE_ID = "adventure-forge";
const LANGS = ["es", "en"];
const SYS_LABEL = { dnd5e: "D&D 5e", pf1: "Pathfinder 1e", pf2e: "Pathfinder 2e", "marca-del-este": "La Marca del Este", "vieja-escuela": "Vieja Escuela", hitos: "Hitos" };
const T = {
  es: { items: "Objetos", shops: "Tiendas y cofres", guide: "Guía y misiones", tables: "Tablas", macros: "Macros", folder: "Forja de Aventuras", guideName: "Guía de la Forja", quests: "Misiones de ejemplo", steps: "Pasos", tips: "Consejos" },
  en: { items: "Items", shops: "Shops and chests", guide: "Guide and quests", tables: "Tables", macros: "Macros", folder: "Adventure Forge", guideName: "Forge guide", quests: "Sample quests", steps: "Steps", tips: "Tips" }
};

/** Id estable de 16 caracteres a partir de un texto. */
const id = s => crypto.createHash("sha1").update(s).digest("base64").replace(/[^a-zA-Z0-9]/g, "").slice(0, 16).padEnd(16, "x");
const stats = () => ({ coreVersion: "13.345", systemId: null, systemVersion: null, createdTime: 1735000000000, modifiedTime: 1735000000000, lastModifiedBy: null, compendiumSource: null, duplicateSource: null });
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/`(.+?)`/g, "<code>$1</code>").replace(/\{fa-([a-z0-9-]+)\}/g, '<i class="fa-solid fa-$1"></i>');

const packs = [];
const SRC = path.join(ROOT, "packs-src");
fs.rmSync(SRC, { recursive: true, force: true });
fs.rmSync(path.join(ROOT, "packs"), { recursive: true, force: true });

function writePack(name, docs) {
  const dir = path.join(SRC, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const d of docs) fs.writeFileSync(path.join(dir, `${d._id}.json`), JSON.stringify(d, null, 2));
}

function itemDoc(data, key) {
  const _id = id(key);
  return { _id, _key: `!items!${_id}`, folder: null, sort: 0, ownership: { default: 0 }, effects: [], _stats: stats(), ...data, flags: data.flags ?? {} };
}

for (const lang of LANGS) {
  for (const sys of LIB.LIBRARY_SYSTEMS) {
    // Objetos del sistema
    const defs = LIB.itemDefs(sys);
    const items = defs.map(d => ({ key: d.key, doc: itemDoc(LIB.buildItem(d, sys, lang, { moduleId: MODULE_ID }), `${lang}-${sys}-${d.key}`) }));
    const itemsName = `items-${sys}-${lang}`;
    writePack(itemsName, items.map(i => i.doc));
    packs.push({ name: itemsName, label: `${T[lang].items} · ${SYS_LABEL[sys]} (${lang.toUpperCase()})`, type: "Item", system: sys, lang });
    // Tiendas y cofres (actores propios del módulo, con los objetos de este sistema dentro)
    const byKey = new Map(items.map(i => [i.key, i.doc]));
    const entry = (k, qty) => {
      const d = byKey.get(k);
      const clean = { name: d.name, type: d.type, img: d.img, system: d.system, flags: d.flags };
      const price = sys === "dnd5e" ? d.system.price?.value : sys === "pf1" ? d.system.price : sys === "pf2e" ? d.system.price?.value?.gp : sys === "marca-del-este" ? d.system.cost : sys === "vieja-escuela" ? parseFloat(d.system.precio) : d.system.precioNum;
      return { id: id(`${lang}-${sys}-e-${k}-${qty}`).slice(0, 16), uuid: `Compendium.${MODULE_ID}.${itemsName}.Item.${d._id}`, kind: "item", name: d.name, img: d.img, type: d.type, price: Number(price) || 0, qty, hidden: false, data: clean, rarity: "", orderDays: 0, description: "" };
    };
    const actors = [];
    for (const [key, name, icon, stock, keeper, mult, funds] of LIB.SHOPS) {
      const _id = id(`${lang}-${sys}-shop-${key}`);
      actors.push({
        _id, _key: `!actors!${_id}`, name: LIB.pickLang(lang, name), type: `${MODULE_ID}.forge`, img: `modules/${MODULE_ID}/assets/icons/${icon}`, system: {}, items: [], effects: [], folder: null, sort: 0, ownership: { default: 1 }, _stats: stats(),
        prototypeToken: { name: LIB.pickLang(lang, name), actorLink: true, texture: { src: `modules/${MODULE_ID}/assets/icons/${icon}` }, disposition: 0, displayName: 30, lockRotation: true },
        flags: { core: { sheetClass: `${MODULE_ID}.ForgeActorSheet` }, [MODULE_ID]: { kind: "shop", shop: { keeper: LIB.pickLang(lang, keeper), priceMultiplier: mult, funds, open: true, entries: stock.map(([k, q]) => entry(k, q)) } } }
      });
    }
    for (const [key, name, content, coins] of LIB.CONTAINERS) {
      const _id = id(`${lang}-${sys}-box-${key}`);
      actors.push({
        _id, _key: `!actors!${_id}`, name: LIB.pickLang(lang, name), type: `${MODULE_ID}.forge`, img: `modules/${MODULE_ID}/assets/icons/presets/chest.svg`, system: {}, items: [], effects: [], folder: null, sort: 0, ownership: { default: 1 }, _stats: stats(),
        prototypeToken: { name: LIB.pickLang(lang, name), actorLink: true, texture: { src: `modules/${MODULE_ID}/assets/icons/presets/chest.svg` }, disposition: 0, displayName: 30, lockRotation: true },
        flags: { core: { sheetClass: `${MODULE_ID}.ForgeActorSheet` }, [MODULE_ID]: { kind: "container", container: { currency: coins, entries: content.map(([k, q]) => entry(k, q)) } } }
      });
    }
    const shopsName = `shops-${sys}-${lang}`;
    writePack(shopsName, actors);
    packs.push({ name: shopsName, label: `${T[lang].shops} · ${SYS_LABEL[sys]} (${lang.toUpperCase()})`, type: "Actor", system: sys, lang });
  }

  // Guía: un diario con un capítulo por tutorial + misiones de ejemplo (páginas de misión del módulo)
  const tut = JSON.parse(fs.readFileSync(path.join(ROOT, `lang/tutorials/${lang}.json`), "utf8"));
  const gid = id(`${lang}-guide`);
  const pages = tut.topics.map((tp, n) => {
    const pid = id(`${lang}-guide-${tp.id}`);
    const html = `<p>${md(tp.intro ?? "")}</p><h2>${T[lang].steps}</h2><ol>${(tp.steps ?? []).map(s => `<li><strong>${md(s.title)}</strong>. ${md(s.text)}</li>`).join("")}</ol>${tp.tips?.length ? `<h2>${T[lang].tips}</h2><ul>${tp.tips.map(x => `<li>${md(x)}</li>`).join("")}</ul>` : ""}`;
    return { _id: pid, _key: `!journal.pages!${gid}.${pid}`, name: tp.title, type: "text", title: { show: true, level: 1 }, text: { format: 1, content: html }, sort: (n + 1) * 1000, ownership: { default: -1 }, flags: {}, _stats: stats() };
  });
  const qid = id(`${lang}-quests`);
  const qpages = LIB.QUESTS.map((q, n) => {
    const pid = id(`${lang}-quest-${q.key}`);
    return {
      _id: pid, _key: `!journal.pages!${qid}.${pid}`, name: LIB.pickLang(lang, q.title), type: `${MODULE_ID}.quest`, sort: (n + 1) * 1000, ownership: { default: -1 }, flags: {}, _stats: stats(),
      system: { status: "available", type: q.type, description: `<p>${esc(LIB.pickLang(lang, q.desc))}</p>`, objectives: q.objectives.map(([text, type, value, target], i) => ({ id: id(`${pid}-o${i}`), text: LIB.pickLang(lang, text), done: false, hidden: false, current: 0, target, trigger: { type, value: LIB.pickLang(lang, value) } })), rewards: { items: [], currency: q.currency, xp: q.xp, other: "" } }
    };
  });
  writePack(`guide-${lang}`, [
    { _id: gid, _key: `!journal!${gid}`, name: T[lang].guideName, pages, folder: null, sort: 0, ownership: { default: 2 }, flags: {}, _stats: stats() },
    { _id: qid, _key: `!journal!${qid}`, name: T[lang].quests, pages: qpages, folder: null, sort: 1, ownership: { default: 2 }, flags: { [MODULE_ID]: { questJournal: false } }, _stats: stats() }
  ]);
  packs.push({ name: `guide-${lang}`, label: `${T[lang].guide} (${lang.toUpperCase()})`, type: "JournalEntry", lang });

  // Tablas
  const tables = LIB.TABLES.map(([key, name, formula, rows]) => {
    const tid = id(`${lang}-table-${key}`);
    let lo = 1;
    const results = rows.map(([w, txt], i) => { const rid = id(`${tid}-r${i}`); const r = { _id: rid, _key: `!tables.results!${tid}.${rid}`, type: "text", name: LIB.pickLang(lang, txt), description: LIB.pickLang(lang, txt), img: "icons/svg/d20-black.svg", weight: w, range: [lo, lo + w - 1], drawn: false, flags: {}, _stats: stats() }; lo += w; return r; });
    return { _id: tid, _key: `!tables!${tid}`, name: LIB.pickLang(lang, name), img: "icons/svg/d20-grey.svg", description: "", formula, replacement: true, displayRoll: true, results, folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: stats() };
  });
  writePack(`tables-${lang}`, tables);
  packs.push({ name: `tables-${lang}`, label: `${T[lang].tables} (${lang.toUpperCase()})`, type: "RollTable", lang });

  // Macros
  const macros = LIB.MACROS.map(([key, name, img, command]) => { const mid = id(`${lang}-macro-${key}`); return { _id: mid, _key: `!macros!${mid}`, name: LIB.pickLang(lang, name), type: "script", img, command, scope: "global", author: null, folder: null, sort: 0, ownership: { default: 0 }, flags: {}, _stats: stats() }; });
  writePack(`macros-${lang}`, macros);
  packs.push({ name: `macros-${lang}`, label: `${T[lang].macros} (${lang.toUpperCase()})`, type: "Macro", lang });
}

// Compilar
for (const p of packs) await compilePack(path.join(SRC, p.name), path.join(ROOT, "packs", p.name), { log: false });
fs.rmSync(SRC, { recursive: true, force: true });

// module.json: compendios y carpetas
const mj = JSON.parse(fs.readFileSync(path.join(ROOT, "module.json"), "utf8"));
mj.packs = packs.map(p => ({ name: p.name, label: p.label, path: `packs/${p.name}`, type: p.type, ...(p.system ? { system: LIB.systemId(p.system) } : {}), ownership: { PLAYER: "OBSERVER", ASSISTANT: "OWNER" }, flags: {} }));
mj.packFolders = LANGS.map(lang => ({ name: `${T[lang].folder} (${lang.toUpperCase()})`, sorting: "a", color: "#3b2a1a", packs: packs.filter(p => p.lang === lang).map(p => p.name) }));
fs.writeFileSync(path.join(ROOT, "module.json"), JSON.stringify(mj, null, 2) + "\n");
console.log(`packs: ${packs.length}`);
