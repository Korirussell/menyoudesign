import { make, esc, onTap } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { app } from "../core/app.js";
import { onChange } from "../world/world.js";
import { wishFor } from "../world/orders.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { answers, seats } from "./seats.js";

const LINGERS = 4500;

export function card(html, taps, gone) {
  document.querySelector(".tonight")?.remove();
  const el = make(`<div class="tonight" role="status">${html}</div>`);
  const off = () => { if (!el.classList.contains("on")) return; el.classList.remove("on"); gone?.(); setTimeout(() => el.remove(), 300); };
  onTap(el, taps(off));
  let from = null;
  el.addEventListener("pointerdown", (e) => { from = e.clientY; });
  el.addEventListener("pointermove", (e) => { if (from !== null && e.clientY > from + 14) { from = null; off(); } });
  document.getElementById("over").append(el);
  el.offsetWidth;
  el.classList.add("on");
  return { el, off };
}

export function showPlan(place) {
  const held = wishFor(place);
  if (!held?.plan) return;
  const { plan } = held, inside = () => `<button type="button" class="open" data-tap="open">${seats(plan, 38)}<span><b>${esc(place)}, ${plan.day.toLowerCase()} ${plan.time}</b><i>${esc(answers(plan))}</i></span>${icon("next", 22)}</button>`;
  let came = 0, stop = () => {};
  const { el, off } = card(inside(), (away) => ({ open: () => { away(); app.openPlan(place); } }), () => stop());
  stop = onChange(() => {
    if (held.plan !== plan) return off();
    if (plan.came.length === came) return;
    came = plan.came.length;
    effect(pop());
    el.innerHTML = inside();
    if (plan.isOn) setTimeout(off, LINGERS);
  });
}
