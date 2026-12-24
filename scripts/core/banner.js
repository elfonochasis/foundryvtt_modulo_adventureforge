/**
 * Avisos temáticos en pantalla (v2.18): cuando pasa algo importante (una batalla, una obra terminada, una fiesta,
 * una misión cumplida, un nacimiento…) aparece una tarjeta con el emblema del tipo de suceso, al estilo de los
 * avisos de los juegos de estrategia. Se apilan, se cierran solos o con un clic, y se pueden apagar o limitar al GM.
 */
import { MODULE_ID, SIM, setting, t, escapeHTML, playSound } from "./utils.js";
import { registerBroadcast, broadcast } from "./socket.js";

/** Temas: icono y color del emblema. */
export const BANNER_KINDS = {
  war: { icon: "fa-khanda", color: "#8a2a24" },
  realm: { icon: "fa-crown", color: "#6a3d8a" },
  build: { icon: "fa-trowel-bricks", color: "#9a6a1e" },
  quest: { icon: "fa-scroll", color: "#8a6a1a" },
  festival: { icon: "fa-masks-theater", color: "#1e7a72" },
  family: { icon: "fa-people-roof", color: "#3e7a3a" },
  threat: { icon: "fa-skull", color: "#5a1e1e" },
  economy: { icon: "fa-scale-balanced", color: "#8a7a1e" },
  mail: { icon: "fa-envelope", color: "#2a5a8a" },
  discovery: { icon: "fa-map-location-dot", color: "#2a6a7a" },
  achievement: { icon: "fa-trophy", color: "#a07a1a" },
  time: { icon: "fa-hourglass-half", color: "#4a4a6a" },
  disaster: { icon: "fa-volcano", color: "#7a3a1a" }
};
/** Tipo de actividad → tema y público («all»: todos; «gm»: sólo el director). */
const ACTIVITY = {
  realm: ["realm", "gm"], army: ["war", "gm"], siege: ["war", "gm"], quest: ["quest", "all"], festival: ["festival", "all"], family: ["family", "all"],
  achievement: ["achievement", "all"], building: ["build", "gm"], economy: ["economy", "gm"], mail: ["mail", "all"], injury: ["war", "gm"], clock: ["threat", "gm"],
  travel: ["discovery", "all"], catastrophe: ["disaster", "all"], event: ["discovery", "gm"]
};

const enabledKinds = () => new Set(String(setting("bannerKinds") || Object.keys(BANNER_KINDS).join(",")).split(",").map(s => s.trim()).filter(Boolean));

function host() {
  let el = document.getElementById("af-banners");
  if (!el) {
    el = document.createElement("div");
    el.id = "af-banners";
    el.className = "adventure-forge af-banners";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.append(el);
  }
  return el;
}

let recent = new Map();

/** Muestra un aviso en esta pantalla. */
export function showBanner({ kind = "time", title = "", text = "", img = "", duration = null } = {}) {
  if (SIM.dry || typeof document === "undefined") return null;
  const mode = setting("banners") ?? "all";
  if (mode === "off" || (mode === "gm" && !game.user?.isGM)) return null;
  if (!enabledKinds().has(kind)) return null;
  const theme = BANNER_KINDS[kind] ?? BANNER_KINDS.time;
  const box = host();
  // Mismo tipo en poco tiempo: se suma al aviso que ya está en pantalla
  const prev = recent.get(kind);
  if (prev && prev.el.isConnected && Date.now() - prev.at < 2500) {
    prev.count++;
    prev.at = Date.now();
    const more = prev.el.querySelector(".af-banner-more");
    if (more) { more.textContent = t("Banner.More", { n: prev.count - 1 }); more.hidden = false; }
    return prev.el;
  }
  const el = document.createElement("div");
  el.className = `af-banner af-banner-${kind}`;
  el.style.setProperty("--af-banner", theme.color);
  el.innerHTML = `<div class="af-banner-emblem">${img ? `<img src="${escapeHTML(img)}" alt="">` : `<i class="fa-solid ${theme.icon}" aria-hidden="true"></i>`}</div>
    <div class="af-banner-body"><span class="af-banner-kind">${escapeHTML(t(`Banner.Kind.${kind}`))}</span><strong>${escapeHTML(title || t(`Banner.Kind.${kind}`))}</strong>${text ? `<p>${escapeHTML(String(text).replace(/<[^>]+>/g, ""))}</p>` : ""}<small class="af-banner-more" hidden></small></div>
    <button type="button" class="af-banner-close" aria-label="${escapeHTML(t("Common.Close"))}"><i class="fa-solid fa-xmark"></i></button>`;
  const close = () => { el.classList.add("leaving"); setTimeout(() => el.remove(), 260); };
  el.querySelector(".af-banner-close").addEventListener("click", close);
  el.addEventListener("click", ev => { if (!ev.target.closest(".af-banner-close")) close(); });
  box.prepend(el);
  while (box.children.length > Math.max(1, Number(setting("bannerMax")) || 4)) box.lastElementChild.remove();
  requestAnimationFrame?.(() => el.classList.add("shown"));
  const secs = duration ?? (Number(setting("bannerDuration")) || 7);
  if (secs > 0) setTimeout(close, secs * 1000);
  recent.set(kind, { el, at: Date.now(), count: 1 });
  if (setting("bannerSound") && setting("sounds") !== false) { try { playSound(setting("bannerSoundFile") || "sounds/notify.wav"); } catch { /* sin sonido */ } }
  return el;
}

registerBroadcast("banner", data => showBanner(data));

/** Muestra un aviso al público indicado («all» o «gm»). */
export function banner(data, audience = "gm") {
  if (SIM.dry) return;
  const userIds = audience === "all" ? null : game.users?.filter(u => u.isGM).map(u => u.id);
  try { broadcast("banner", data, { userIds, includeSelf: true }); } catch { showBanner(data); }
}

/** Desde el registro de actividad: sólo los tipos importantes. */
export function activityBanner(type, text) {
  const m = ACTIVITY[type];
  if (!m || SIM.dry) return;
  if ((setting("banners") ?? "all") === "off") return;
  banner({ kind: m[0], title: t(`Banner.Kind.${m[0]}`), text }, m[1]);
}

/** Al terminar un turno de simulación: resumen con las categorías con más sucesos. */
export function turnBanner(days, sections) {
  if (SIM.dry || !sections?.length) return;
  const n = sections.reduce((a, s) => a + s.lines.length, 0);
  const top = [...sections].sort((a, b) => b.lines.length - a.lines.length).slice(0, 3).map(s => t(`Turn.Cat.${s.cat}`)).join(" · ");
  banner({ kind: "time", title: t("Banner.Turn", { days, n }), text: top }, "gm");
}

export const _test = { ACTIVITY, MODULE_ID };
