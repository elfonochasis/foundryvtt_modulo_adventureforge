/* Editor interactivo de redes (árboles genealógicos e influencia política) sobre SVG */
import { t, tpl, escapeHTML, getDragData, confirm, editImage, promptForm } from "../core/utils.js";
import { getList, saveList } from "../core/store.js";
import {
  EDGE_TYPES, newNode, nodeInfo, influence, layoutFamily, layoutForce, edgeDialog, nodeDialog, networksWithActor
} from "../features/networks.js";
import { AFMixin } from "./base.js";

const { HandlebarsApplicationMixin, ApplicationV2 } = foundry.applications.api;

export class NetworkEditor extends AFMixin(HandlebarsApplicationMixin(ApplicationV2)) {
  static refreshOn = ["networks"];

  static DEFAULT_OPTIONS = {
    classes: ["adventure-forge", "af-network"],
    position: { width: 1000, height: 720 },
    window: { icon: "fa-solid fa-diagram-project", resizable: true },
    actions: {
      addNode: NetworkEditor.#addNode,
      connect: NetworkEditor.#connect,
      layoutFamily: NetworkEditor.#layoutFamily,
      layoutForce: NetworkEditor.#layoutForce,
      fit: NetworkEditor.#fit,
      editNode: NetworkEditor.#editNode,
      nodeImage: NetworkEditor.#nodeImage,
      deleteNode: NetworkEditor.#deleteNode,
      openActor: NetworkEditor.#openActor,
      toggleLabels: NetworkEditor.#toggleLabels,
      toggleInfluence: NetworkEditor.#toggleInfluence,
      editEdge: NetworkEditor.#editEdge,
      deleteEdge: NetworkEditor.#deleteEdge,
      selectNode: NetworkEditor.#selectNodeAction
    }
  };

  static PARTS = { main: { template: tpl("network-editor") } };

  /** Abre la red (o elige entre varias) que contienen al actor. */
  static async openFor(actor) {
    const nets = networksWithActor(actor.uuid, { forPlayers: !game.user.isGM });
    if (!nets.length) return ui.notifications.info(t("Network.NoneForActor", { name: actor.name }));
    const node = n => n.nodes.find(x => x.actorUuid === actor.uuid)?.id;
    if (nets.length === 1) return new NetworkEditor({ networkId: nets[0].id, focus: node(nets[0]) }).render({ force: true });
    const res = await promptForm(t("Network.Title"), `<select name="id">${nets.map(n => `<option value="${n.id}">${escapeHTML(n.name)}</option>`).join("")}</select>`);
    const net = nets.find(n => n.id === res?.id);
    if (net) new NetworkEditor({ networkId: net.id, focus: node(net) }).render({ force: true });
  }

  constructor(options = {}) {
    super({ ...options, id: `af-network-${options.networkId}` });
    this.networkId = options.networkId;
    this._selected = options.focus ?? null;
    this._selectedEdge = null;
    this._connectFrom = null;
    this._connecting = false;
    this._labels = true;
    this._influence = true;
    this._view = null;
  }

  get editable() { return game.user.isGM; }
  get net() { return getList("networks").find(n => n.id === this.networkId); }
  get title() { return this.net?.name ?? t("Network.Title"); }

  async _prepareContext() {
    const net = this.net;
    if (!net) return { missing: true };
    const sel = net.nodes.find(n => n.id === this._selected);
    const info = sel ? nodeInfo(sel) : null;
    const links = sel ? net.edges.filter(e => (e.from === sel.id || e.to === sel.id) && (this.editable || !e.hidden)).map(e => {
      const other = net.nodes.find(n => n.id === (e.from === sel.id ? e.to : e.from));
      return { id: e.id, type: t(`Network.Edge.${e.type}`), label: e.label, other: other ? nodeInfo(other).name : "?", outgoing: e.from === sel.id, color: EDGE_TYPES[e.type]?.color };
    }) : [];
    return {
      net, editable: this.editable, connecting: this._connecting, labels: this._labels, showInfluence: this._influence,
      selected: sel ? { ...sel, ...info, hasActor: !!info.actor, links } : null,
      legend: Object.entries(EDGE_TYPES).filter(([k, v]) => net.type === "family" ? v.family || k === "custom" : !v.family).map(([k, v]) => ({ label: t(`Network.Edge.${k}`), color: v.color, dash: v.dash }))
    };
  }

  _onFirstRender(context, options) {
    super._onFirstRender(context, options);
    this.element.addEventListener("dragover", ev => ev.preventDefault());
    this.element.addEventListener("drop", ev => this.#onDrop(ev));
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const svg = this.element.querySelector("svg.af-net-svg");
    if (!svg) return;
    this.#draw(svg);
    if (!this._view) this.#fitView(svg);
    this.#bind(svg);
  }

  /* ---------------- Dibujo ---------------- */

  #visible(net) {
    const nodes = net.nodes.filter(n => this.editable || !n.hidden);
    const ids = new Set(nodes.map(n => n.id));
    const edges = net.edges.filter(e => ids.has(e.from) && ids.has(e.to) && (this.editable || !e.hidden));
    return { nodes, edges };
  }

  #draw(svg, net = this.net) {
    if (!net) return;
    const { nodes, edges } = this.#visible(net);
    const inf = influence(net);
    const vals = Object.values(inf);
    const min = Math.min(...vals, 1), max = Math.max(...vals, 1);
    const radius = n => (this._influence && net.type !== "family" ? 22 + 22 * ((inf[n.id] - min) / (max - min || 1)) : 30);
    const pos = Object.fromEntries(nodes.map(n => [n.id, n]));
    let defs = "";
    for (const [k, v] of Object.entries(EDGE_TYPES)) {
      defs += `<marker id="af-arrow-${k}-${this.networkId}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${v.color}"/></marker>`;
    }
    let body = "";
    for (const e of edges) {
      const a = pos[e.from], b = pos[e.to];
      const st = EDGE_TYPES[e.type] ?? EDGE_TYPES.custom;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.max(1, Math.hypot(dx, dy));
      const ra = radius(a) + 2, rb = radius(b) + 4;
      const x1 = a.x + (dx / d) * ra, y1 = a.y + (dy / d) * ra, x2 = b.x - (dx / d) * rb, y2 = b.y - (dy / d) * rb;
      const w = 1.5 + (Number(e.strength) || 1) * 0.6;
      body += `<g class="af-edge ${e.hidden ? "is-hidden" : ""} ${e.id === this._selectedEdge ? "selected" : ""}" data-edge-id="${e.id}">
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="af-edge-hit"/>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${st.color}" stroke-width="${w}" ${st.dash ? `stroke-dasharray="${st.dash}"` : ""} ${st.directed ? `marker-end="url(#af-arrow-${e.type}-${this.networkId})"` : ""}/>
        ${this._labels && e.label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" class="af-edge-label">${escapeHTML(e.label)}</text>` : ""}
      </g>`;
    }
    for (const n of nodes) {
      const info = nodeInfo(n);
      const r = radius(n);
      const clip = `af-clip-${this.networkId}-${n.id}`;
      defs += `<clipPath id="${clip}"><circle cx="0" cy="0" r="${r}"/></clipPath>`;
      body += `<g class="af-node ${n.hidden ? "is-hidden" : ""} ${n.id === this._selected ? "selected" : ""} ${n.id === this._connectFrom ? "connecting" : ""} ${info.actor ? "linked" : ""}" data-node-id="${n.id}" transform="translate(${n.x},${n.y})">
        <circle r="${r + 3}" class="af-node-ring"/>
        <image href="${escapeHTML(info.img)}" x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" clip-path="url(#${clip})" preserveAspectRatio="xMidYMid slice"/>
        <text y="${r + 16}" class="af-node-label">${escapeHTML(info.name)}</text>
        ${n.group ? `<text y="${r + 30}" class="af-node-group">${escapeHTML(n.group)}</text>` : ""}
        ${this._influence && net.type !== "family" ? `<text y="${-r - 8}" class="af-node-inf">${inf[n.id].toFixed(1)}</text>` : ""}
      </g>`;
    }
    const v = this._view ?? { x: -500, y: -350, w: 1000, h: 700 };
    svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
    svg.innerHTML = `<defs>${defs}</defs><g class="af-net-root">${body}</g>`;
  }

  #fitView(svg) {
    const { nodes } = this.#visible(this.net ?? { nodes: [], edges: [] });
    const rect = svg.getBoundingClientRect();
    const ratio = rect.width && rect.height ? rect.height / rect.width : 0.7;
    if (!nodes.length) { this._view = { x: -500, y: -500 * ratio, w: 1000, h: 1000 * ratio }; }
    else {
      const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
      const minX = Math.min(...xs) - 90, maxX = Math.max(...xs) + 90, minY = Math.min(...ys) - 90, maxY = Math.max(...ys) + 110;
      let w = Math.max(400, maxX - minX), h = Math.max(300, maxY - minY);
      if (h / w > ratio) w = h / ratio; else h = w * ratio;
      this._view = { x: (minX + maxX) / 2 - w / 2, y: (minY + maxY) / 2 - h / 2, w, h };
    }
    svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);
  }

  #toSvg(svg, clientX, clientY) {
    const pt = svg.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  /* ---------------- Interacción ---------------- */

  #bind(svg) {
    if (svg.dataset.bound) return;
    svg.dataset.bound = "1";
    let drag = null;

    svg.addEventListener("pointerdown", ev => {
      const nodeEl = ev.target.closest("[data-node-id]");
      const edgeEl = ev.target.closest("[data-edge-id]");
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      svg.setPointerCapture(ev.pointerId);
      if (nodeEl) {
        const n = this.net.nodes.find(x => x.id === nodeEl.dataset.nodeId);
        drag = { kind: "node", id: n.id, dx: p.x - n.x, dy: p.y - n.y, moved: false, node: n, net: this.net };
      } else if (edgeEl) {
        drag = { kind: "edge", id: edgeEl.dataset.edgeId, moved: false };
      } else {
        drag = { kind: "pan", sx: ev.clientX, sy: ev.clientY, view: { ...this._view }, moved: false };
      }
    });

    svg.addEventListener("pointermove", ev => {
      if (!drag) return;
      if (drag.kind === "node" && this.editable) {
        const p = this.#toSvg(svg, ev.clientX, ev.clientY);
        const n = drag.net.nodes.find(x => x.id === drag.id);
        n.x = Math.round(p.x - drag.dx);
        n.y = Math.round(p.y - drag.dy);
        drag.moved = true;
        this.#draw(svg, drag.net);
      } else if (drag.kind === "pan") {
        const rect = svg.getBoundingClientRect();
        const sx = drag.view.w / rect.width, sy = drag.view.h / rect.height;
        const dx = (ev.clientX - drag.sx) * sx, dy = (ev.clientY - drag.sy) * sy;
        if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
        this._view = { ...drag.view, x: drag.view.x - dx, y: drag.view.y - dy };
        svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);
      }
    });

    svg.addEventListener("pointerup", async ev => {
      const d = drag;
      drag = null;
      if (!d) return;
      if (d.kind === "node") {
        if (d.moved && this.editable) return this.#saveNet(d.net);
        return this.#clickNode(d.id);
      }
      if (d.kind === "edge" && !d.moved) {
        this._selectedEdge = d.id;
        if (this.editable) return NetworkEditor.#editEdge.call(this);
        return;
      }
      if (d.kind === "pan" && !d.moved) {
        this._selected = null;
        this._selectedEdge = null;
        this._connectFrom = null;
        this.render();
      }
    });

    svg.addEventListener("wheel", ev => {
      ev.preventDefault();
      const p = this.#toSvg(svg, ev.clientX, ev.clientY);
      const k = ev.deltaY > 0 ? 1.12 : 1 / 1.12;
      const v = this._view;
      this._view = { x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k, w: v.w * k, h: v.h * k };
      svg.setAttribute("viewBox", `${this._view.x} ${this._view.y} ${this._view.w} ${this._view.h}`);
    }, { passive: false });
  }

  async #clickNode(id) {
    // Doble clic (dos clics seguidos en el mismo nodo): abrir la ficha del actor
    const now = Date.now();
    if (this._lastClick?.id === id && now - this._lastClick.t < 400 && !this._connecting) {
      this._lastClick = null;
      const n = this.net.nodes.find(x => x.id === id);
      const actor = n?.actorUuid ? fromUuidSync(n.actorUuid) : null;
      if (actor?.testUserPermission?.(game.user, "LIMITED")) actor.sheet.render({ force: true });
      return;
    }
    this._lastClick = { id, t: now };
    if (this._connecting && this.editable) {
      if (!this._connectFrom) { this._connectFrom = id; return this.render(); }
      if (this._connectFrom !== id) {
        const res = await edgeDialog({ type: this.net.type === "family" ? "parent" : "ally" });
        if (res) {
          const net = this.net;
          net.edges.push({ id: foundry.utils.randomID(), from: this._connectFrom, to: id, type: res.type, label: res.label ?? "", strength: Number(res.strength) || 1, hidden: !!res.hidden });
          await this.#saveNet(net);
        }
      }
      this._connectFrom = null;
      return this.render();
    }
    this._selected = id;
    this._selectedEdge = null;
    this.render();
  }

  async #saveNet(net) {
    const list = getList("networks");
    const i = list.findIndex(n => n.id === net.id);
    if (i < 0) return;
    list[i] = net;
    await saveList("networks", list);
  }

  async #onDrop(event) {
    if (!this.editable) return;
    const data = getDragData(event);
    if (data?.type !== "Actor" || !data.uuid) return;
    const actor = await fromUuid(data.uuid);
    if (!actor) return;
    const net = this.net;
    if (net.nodes.some(n => n.actorUuid === actor.uuid)) return ui.notifications.info(t("Network.AlreadyIn", { name: actor.name }));
    const svg = this.element.querySelector("svg.af-net-svg");
    const p = this.#toSvg(svg, event.clientX, event.clientY);
    net.nodes.push(newNode({ actorUuid: actor.uuid, name: actor.name, img: actor.img, x: Math.round(p.x), y: Math.round(p.y) }));
    await this.#saveNet(net);
  }

  /* ---------------- Acciones ---------------- */

  static async #addNode() {
    const res = await nodeDialog({ name: t("Network.NewNode") });
    if (!res) return;
    const net = this.net;
    const v = this._view ?? { x: 0, y: 0, w: 0, h: 0 };
    net.nodes.push(newNode({ ...res, weight: Number(res.weight) || 1, x: Math.round(v.x + v.w / 2), y: Math.round(v.y + v.h / 2) }));
    await this.#saveNet(net);
  }

  static #connect() {
    this._connecting = !this._connecting;
    this._connectFrom = this._connecting ? this._selected : null;
    this.render();
  }

  static async #layoutFamily() { await this.#saveNet(layoutFamily(this.net)); this._view = null; }
  static async #layoutForce() { await this.#saveNet(layoutForce(this.net)); this._view = null; }

  static #fit() {
    const svg = this.element.querySelector("svg.af-net-svg");
    this._view = null;
    this.#fitView(svg);
  }

  static #selectNodeAction(event, target) { this.#clickNode(target.closest("[data-select-node]").dataset.selectNode); }

  static async #editNode() {
    const net = this.net;
    const n = net.nodes.find(x => x.id === this._selected);
    if (!n) return;
    const res = await nodeDialog(n);
    if (!res) return;
    Object.assign(n, { name: res.name, group: res.group, notes: res.notes, hidden: !!res.hidden, weight: Number(res.weight) || 0 });
    await this.#saveNet(net);
  }

  static #nodeImage() {
    const net = this.net;
    const n = net.nodes.find(x => x.id === this._selected);
    if (n) editImage(n.img, async path => { n.img = path; await this.#saveNet(net); });
  }

  static async #deleteNode() {
    const net = this.net;
    const n = net.nodes.find(x => x.id === this._selected);
    if (!n || !(await confirm(t("Common.Delete"), t("Common.ConfirmDelete")))) return;
    net.nodes = net.nodes.filter(x => x.id !== n.id);
    net.edges = net.edges.filter(e => e.from !== n.id && e.to !== n.id);
    this._selected = null;
    await this.#saveNet(net);
  }

  static #openActor() {
    const n = this.net.nodes.find(x => x.id === this._selected);
    const actor = n?.actorUuid ? fromUuidSync(n.actorUuid) : null;
    actor?.sheet.render({ force: true });
  }

  static #toggleLabels() { this._labels = !this._labels; this.render(); }
  static #toggleInfluence() { this._influence = !this._influence; this.render(); }

  static async #editEdge(event, target) {
    const id = target?.closest?.("[data-link-id]")?.dataset.linkId ?? this._selectedEdge;
    const net = this.net;
    const e = net.edges.find(x => x.id === id);
    if (!e) return;
    const res = await edgeDialog(e);
    if (!res) return;
    Object.assign(e, { type: res.type, label: res.label ?? "", strength: Number(res.strength) || 1, hidden: !!res.hidden });
    await this.#saveNet(net);
  }

  static async #deleteEdge(event, target) {
    const id = target.closest("[data-link-id]").dataset.linkId;
    const net = this.net;
    net.edges = net.edges.filter(e => e.id !== id);
    await this.#saveNet(net);
  }
}

