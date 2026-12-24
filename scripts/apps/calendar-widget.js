/* Indicador flotante de fecha: día, hora, estación y lunas. Se puede arrastrar; el GM tiene botones para avanzar el tiempo. */
import { MODULE_ID, t, setting, setSetting, escapeHTML, worldTime, secondsPerDay, formatGameDate } from "../core/utils.js";
import { enabled } from "../core/features.js";
import { activeCalendar, decompose, formatTime, seasonOf, moonPhase, moonSVG } from "../features/calendar.js";
import { pinnedResources } from "../features/resources.js";

let el = null;

function hourSeconds() {
  const cal = activeCalendar();
  return cal ? (Number(cal.minutesPerHour) || 60) * (Number(cal.secondsPerMinute) || 60) : 3600;
}

function content() {
  const cal = activeCalendar();
  const now = worldTime();
  let time = "", extra = "";
  if (cal) {
    const d = decompose(cal, now);
    time = formatTime(cal, now);
    const season = seasonOf(cal, d.month);
    if (season) extra += `<span class="af-cw-season" style="--af-season: ${escapeHTML(season.color)}">${escapeHTML(season.name)}</span>`;
    extra += (cal.moons ?? []).map(m => moonSVG(m, moonPhase(m, d.totalDays), 14)).join("");
  } else {
    const c = game.time?.components;
    if (c && Number.isFinite(c.hour)) time = `${String(c.hour).padStart(2, "0")}:${String(c.minute ?? 0).padStart(2, "0")}`;
  }
  const gm = game.user.isGM ? `<span class="af-cw-gm">
      <a data-step="-1" data-unit="h" data-tooltip="${t("Calendar.Widget.BackHour")}"><i class="fa-solid fa-backward-step"></i></a>
      <a data-step="1" data-unit="h" data-tooltip="${t("Calendar.Widget.Hour")}">+1h</a>
      <a data-step="1" data-unit="d" data-tooltip="${t("Calendar.Widget.Day")}">+1d</a>
    </span>` : "";
  const res = pinnedResources().map(r => `<span class="af-cw-res" style="--af-res: ${escapeHTML(r.color)}" data-tooltip="${escapeHTML(r.name)}"><img src="${escapeHTML(r.img)}" alt="${escapeHTML(r.name)}"> ${escapeHTML(r.text)}</span>`).join("");
  const date = enabled("calendar")
    ? `<a class="af-cw-date" data-open data-tooltip="${t("Calendar.Title")}"><i class="fa-solid fa-calendar-days"></i> ${escapeHTML(formatGameDate(now))}</a>
    ${time ? `<span class="af-cw-time">${escapeHTML(time)}</span>` : ""}${extra}${gm}`
    : "";
  return `<i class="fa-solid fa-grip-vertical af-cw-grip" data-tooltip="${t("Calendar.Widget.Drag")}"></i>${date}${res ? `<span class="af-cw-resources">${res}</span>` : ""}`;
}

export function renderCalendarWidget() {
  const show = setting("calendarWidget") && (enabled("calendar") || pinnedResources().length > 0);
  if (!show) { el?.remove(); el = null; return; }
  if (!el) {
    el = document.createElement("div");
    el.id = "af-calendar-widget";
    el.className = "adventure-forge af-cw";
    document.body.append(el);
    const pos = setting("calendarWidgetPos");
    if (pos?.left !== undefined) Object.assign(el.style, { left: `${pos.left}px`, top: `${pos.top}px`, transform: "none" });
    el.addEventListener("click", onClick);
    el.addEventListener("pointerdown", onDrag);
  }
  el.innerHTML = content();
}

async function onClick(ev) {
  const step = ev.target.closest("[data-step]");
  if (step && game.user.isGM) {
    const unit = step.dataset.unit === "d" ? secondsPerDay() : hourSeconds();
    await game.time.advance(Number(step.dataset.step) * unit);
    return;
  }
  if (ev.target.closest("[data-open]")) (await import("./calendar-view.js")).CalendarView.open();
}

function onDrag(ev) {
  if (!ev.target.closest(".af-cw-grip")) return;
  ev.preventDefault();
  const r = el.getBoundingClientRect();
  const dx = ev.clientX - r.left, dy = ev.clientY - r.top;
  const move = e => Object.assign(el.style, {
    left: `${Math.max(0, Math.min(window.innerWidth - r.width, e.clientX - dx))}px`,
    top: `${Math.max(0, Math.min(window.innerHeight - r.height, e.clientY - dy))}px`, transform: "none"
  });
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    setSetting("calendarWidgetPos", { left: parseInt(el.style.left), top: parseInt(el.style.top) });
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}
