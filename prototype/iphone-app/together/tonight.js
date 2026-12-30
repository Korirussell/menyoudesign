import { make, esc, onTap, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { isSheetOpen } from "../core/sheets.js";
import { isPageOpen } from "../core/pages.js";
import { world } from "../world/world.js";
import { wantersOf, wishFor, list, sentence } from "../world/orders.js";
import { heads } from "../kitchen/ticket.js";
import { showMatch } from "../wishes/match.js";

const ENOUGH = 2, STAYS = 9000, LOOKS_EVERY = 1000;
const nudged = new Set();
const isCalm = () => !app.isHome && !isSheetOpen() && !isPageOpen() && !document.querySelector("#toast.on, .bubble.on");

export function tonight(place) {
  const wish = wishFor(place), who = wantersOf(place);
  if (!wish || wish.plan || who.length < ENOUGH) return;
  nudged.add(wish.id);
  document.querySelector(".tonight")?.remove();
  const el = make(`<div class="tonight" role="status"><button type="button" data-tap="open">${heads(who, 40)}<span><b>${esc(place)} tonight?</b><i>${esc(sentence(list(["me", ...who])))} all want it</i></span></button></div>`);
  const off = () => { el.classList.remove("on"); setTimeout(() => el.remove(), 300); };
  onTap(el, { open: () => { off(); if (wishFor(place)) showMatch(place); } });
  let from = null;
  el.addEventListener("pointerdown", (e) => { from = e.clientY; });
  el.addEventListener("pointermove", (e) => { if (from !== null && e.clientY < from - 14) { from = null; off(); } });
  document.getElementById("over").append(el);
  el.offsetWidth;
  el.classList.add("on");
  setTimeout(off, STAYS);
}

export async function watchTonight() {
  for (;;) {
    await wait(LOOKS_EVERY);
    const held = world.wishes.find((w) => w.place && !w.plan && !nudged.has(w.id) && w.keptAt && Date.now() - w.keptAt > STAYS && wantersOf(w.place).length >= ENOUGH);
    if (held && isCalm()) tonight(held.place);
  }
}
