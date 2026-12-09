/* Redes: árboles genealógicos y redes de influencia política vinculadas a Actores */
import { t, randomId, escapeHTML, promptForm } from "../core/utils.js";
import { getList } from "../core/store.js";

export const EDGE_TYPES = {
  parent: { color: "#8a6d3b", directed: true, family: true },
  spouse: { color: "#c0507a", dash: "6 3", family: true },
  sibling: { color: "#6f8fb0", dash: "2 4", family: true },
  ally: { color: "#3f8f4f" },
  rival: { color: "#b23a32", dash: "8 4" },
  vassal: { color: "#7a5fb2", directed: true },
  patron: { color: "#d4a72c", directed: true },
  member: { color: "#8a8a8a" },
  custom: { color: "#5a8a8a" }
};

export function newNetwork(type = "political") {
  return { id: randomId(), name: t(type === "family" ? "Network.NewFamily" : "Network.NewPolitical"), type, visible: false, nodes: [], edges: [] };
}

export function newNode(data = {}) {
  return { id: randomId(), actorUuid: "", name: t("Network.NewNode"), img: "icons/svg/mystery-man.svg", x: 0, y: 0, group: "", notes: "", hidden: false, weight: 1, ...data };
}

/** Nombre e imagen actualizados desde el Actor vinculado. */
export function nodeInfo(node) {
  const actor = node.actorUuid ? fromUuidSync(node.actorUuid) : null;
  return { name: actor?.name ?? node.name, img: actor?.img ?? node.img, actor };
}

export function getNetworks({ forPlayers = false } = {}) {
  return getList("networks").filter(n => !forPlayers || n.visible);
}

export function networksWithActor(actorUuid, opts) {
  return getNetworks(opts).filter(n => n.nodes.some(x => x.actorUuid === actorUuid));
}

/* ---------------- Influencia ---------------- */

/** Influencia de cada nodo según sus lazos (para redes políticas). */
export function influence(net) {
  const inf = Object.fromEntries(net.nodes.map(n => [n.id, Number(n.weight) || 1]));
  for (const e of net.edges) {
    const s = Number(e.strength) || 1;
    if (!(e.from in inf) || !(e.to in inf)) continue;
    switch (e.type) {
      case "ally": inf[e.from] += 0.5 * s; inf[e.to] += 0.5 * s; break;
      case "vassal": inf[e.to] += s; break;
      case "patron": inf[e.from] += s; inf[e.to] += 0.5 * s; break;
      case "member": inf[e.to] += 0.5 * s; break;
      case "rival": inf[e.from] -= 0.3 * s; inf[e.to] -= 0.3 * s; break;
      default: break;
    }
  }
  return inf;
}

/* ---------------- Disposiciones automáticas ---------------- */

/** Árbol genealógico: generaciones por lazos «padre/madre», cónyuges en la misma fila. */
export function layoutFamily(net) {
  const gen = Object.fromEntries(net.nodes.map(n => [n.id, 0]));
  const parents = net.edges.filter(e => e.type === "parent");
  const spouses = net.edges.filter(e => e.type === "spouse" || e.type === "sibling");
  for (let i = 0; i < net.nodes.length + 2; i++) {
    let changed = false;
    for (const e of parents) {
      if (gen[e.to] < gen[e.from] + 1) { gen[e.to] = gen[e.from] + 1; changed = true; }
    }
    for (const e of spouses) {
      const g = Math.max(gen[e.from] ?? 0, gen[e.to] ?? 0);
      if (gen[e.from] !== g || gen[e.to] !== g) { gen[e.from] = g; gen[e.to] = g; changed = true; }
    }
    if (!changed) break;
  }
  const rows = {};
  for (const n of net.nodes) (rows[gen[n.id]] ??= []).push(n);
  const xs = {};
  const levels = Object.keys(rows).map(Number).sort((a, b) => a - b);
  for (const lvl of levels) {
    const row = rows[lvl];
    // Ordenar por la posición media de sus padres para que los hijos queden debajo
    row.sort((a, b) => avgParent(a) - avgParent(b) || a.name.localeCompare(b.name));
    // Juntar cónyuges
    const ordered = [];
    for (const n of row) {
      if (ordered.includes(n)) continue;
      ordered.push(n);
      for (const e of spouses.filter(x => x.type === "spouse" && (x.from === n.id || x.to === n.id))) {
        const other = row.find(m => m.id === (e.from === n.id ? e.to : e.from));
        if (other && !ordered.includes(other)) ordered.push(other);
      }
    }
    const w = 170;
    ordered.forEach((n, i) => {
      n.x = Math.round((i - (ordered.length - 1) / 2) * w);
      n.y = lvl * 170;
      xs[n.id] = n.x;
    });
  }
  function avgParent(n) {
    const ps = parents.filter(e => e.to === n.id).map(e => xs[e.from]).filter(v => v !== undefined);
    return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0;
  }
  return net;
}

/** Disposición por fuerzas (Fruchterman-Reingold simplificado). */
export function layoutForce(net, iterations = 300) {
  const nodes = net.nodes;
  if (!nodes.length) return net;
  const area = 900 * 700, k = Math.sqrt(area / nodes.length);
  nodes.forEach((n, i) => {
    if (!Number.isFinite(n.x) || !Number.isFinite(n.y) || (n.x === 0 && n.y === 0)) {
      n.x = Math.cos((i / nodes.length) * 2 * Math.PI) * 300;
      n.y = Math.sin((i / nodes.length) * 2 * Math.PI) * 300;
    }
  });
  let temp = 120;
  for (let it = 0; it < iterations; it++) {
    const disp = Object.fromEntries(nodes.map(n => [n.id, { x: 0, y: 0 }]));
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        let dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.max(1, Math.hypot(dx, dy));
        const f = (k * k) / d;
        dx /= d; dy /= d;
        disp[a.id].x += dx * f; disp[a.id].y += dy * f;
        disp[b.id].x -= dx * f; disp[b.id].y -= dy * f;
      }
    }
    for (const e of net.edges) {
      const a = nodes.find(n => n.id === e.from), b = nodes.find(n => n.id === e.to);
      if (!a || !b) continue;
      let dx = a.x - b.x, dy = a.y - b.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const f = ((d * d) / k) * (e.type === "rival" ? 0.4 : 1);
      dx /= d; dy /= d;
      disp[a.id].x -= dx * f; disp[a.id].y -= dy * f;
      disp[b.id].x += dx * f; disp[b.id].y += dy * f;
    }
    for (const n of nodes) {
      const d = disp[n.id];
      const len = Math.max(1, Math.hypot(d.x, d.y));
      n.x += (d.x / len) * Math.min(len, temp);
      n.y += (d.y / len) * Math.min(len, temp);
    }
    temp = Math.max(1, temp * 0.97);
  }
  for (const n of nodes) { n.x = Math.round(n.x); n.y = Math.round(n.y); }
  return net;
}

/* ---------------- Diálogos ---------------- */

export async function edgeDialog(edge = {}) {
  const opts = Object.keys(EDGE_TYPES).map(k => `<option value="${k}" ${k === edge.type ? "selected" : ""}>${t(`Network.Edge.${k}`)}</option>`).join("");
  return promptForm(t("Network.EdgeTitle"), `
    <div class="form-group"><label>${t("Common.Type")}</label><select name="type">${opts}</select></div>
    <div class="form-group"><label>${t("Network.Label")}</label><input type="text" name="label" value="${escapeHTML(edge.label ?? "")}"></div>
    <div class="form-group"><label>${t("Network.Strength")}</label><input type="number" name="strength" min="1" max="5" value="${edge.strength ?? 1}"></div>
    <div class="form-group"><label class="af-check"><input type="checkbox" name="hidden" ${edge.hidden ? "checked" : ""}> ${t("Common.HiddenFromPlayers")}</label></div>`);
}

export async function nodeDialog(node = {}) {
  return promptForm(t("Network.NodeTitle"), `
    <div class="form-group"><label>${t("Common.Name")}</label><input type="text" name="name" value="${escapeHTML(node.name ?? "")}"></div>
    <div class="form-group"><label>${t("Network.Group")}</label><input type="text" name="group" value="${escapeHTML(node.group ?? "")}"></div>
    <div class="form-group"><label>${t("Network.Weight")}</label><input type="number" name="weight" min="0" step="0.5" value="${node.weight ?? 1}"></div>
    <div class="form-group"><label>${t("Network.Notes")}</label><textarea name="notes" rows="3">${escapeHTML(node.notes ?? "")}</textarea></div>
    <div class="form-group"><label class="af-check"><input type="checkbox" name="hidden" ${node.hidden ? "checked" : ""}> ${t("Common.HiddenFromPlayers")}</label></div>`);
}
