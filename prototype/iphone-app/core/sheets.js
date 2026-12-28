import { make, esc, onTap, still } from "./dom.js";
import { app } from "./app.js";

const layer = () => document.getElementById("sheets");
let open = null;

export function showSheet(kind, content, { closed, taps = {}, name = "" } = {}) {
  closeSheet(true);
  document.getElementById("toast").classList.remove("on");
  const el = make(`<div class="sheet ${kind}"><button type="button" class="shade" aria-label="Close"></button><section role="dialog" aria-modal="true" aria-label="${esc(name)}"><i class="grab"></i><div class="inside"></div></section></div>`);
  const panel = el.querySelector("section"), inside = el.querySelector(".inside");
  if (typeof content === "string") inside.innerHTML = content; else inside.append(content);
  el.querySelector(".shade").addEventListener("click", () => closeSheet());
  onTap(inside, { close: () => closeSheet(), ...taps });
  let start = null;
  el.querySelector(".grab").addEventListener("pointerdown", (e) => { start = e.clientY; e.target.setPointerCapture(e.pointerId); panel.style.transition = "none"; });
  el.querySelector(".grab").addEventListener("pointermove", (e) => { if (start !== null) panel.style.transform = `translateY(${Math.max(0, (e.clientY - start) / app.zoom())}px)`; });
  el.querySelector(".grab").addEventListener("pointerup", (e) => { const far = start === null ? 0 : e.clientY - start; start = null; panel.style.transition = panel.style.transform = ""; if (far > 90) closeSheet(); });
  layer().append(el);
  open = { el, closed, kind };
  el.offsetWidth;
  el.classList.add("up");
  return { el, inside, redraw: (html) => { inside.innerHTML = html; } };
}

export function closeSheet(now = false) {
  if (!open) return;
  const { el, closed } = open;
  open = null;
  el.classList.remove("up");
  el.inert = true;
  setTimeout(() => el.remove(), now || still() ? 0 : 280);
  closed?.();
}
export const isSheetOpen = () => !!open || !!document.querySelector(".choices.up");

export function choose(title, options) {
  const el = make(`<div class="choices"><button type="button" class="shade" aria-label="Cancel"></button><div role="dialog" aria-label="${esc(title)}"><div class="list"><p>${esc(title)}</p>${options.map((o, i) => `<button type="button" data-tap="pick" data-i="${i}" class="${o.bad ? "bad" : ""}">${esc(o.name)}</button>`).join("")}</div><button type="button" class="cancel" data-tap="off">Cancel</button></div></div>`);
  const off = () => { el.classList.remove("up"); setTimeout(() => el.remove(), 220); };
  el.querySelector(".shade").addEventListener("click", off);
  onTap(el, { off, pick: ({ i }) => { off(); options[+i].tap(); } });
  document.getElementById("over").append(el);
  el.offsetWidth;
  el.classList.add("up");
}

export const title = (words, size = 34) => `<h2 class="sheettitle" style="font-size:${size}px">${esc(words)}</h2>`;
export const topBar = (name, note = "") => `<div class="topbar"><button type="button" class="round" data-tap="back" aria-label="Back">${'<svg class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5L8 12L15 19"/></svg>'}</button><b>${esc(name)}</b><span>${esc(note)}</span></div>`;

addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const choices = document.querySelector(".choices.up .shade");
  if (choices) choices.click(); else if (open) closeSheet();
});
