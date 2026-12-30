import { make, esc, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { isSheetOpen } from "../core/sheets.js";
import { isPageOpen } from "../core/pages.js";
import { world } from "../world/world.js";
import { wantersOf, wishFor } from "../world/orders.js";
import { heads } from "../kitchen/ticket.js";
import { showMatch } from "../wishes/match.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { soonest } from "./times.js";

const ENOUGH = 2, QUIET = 9000, STAYS = 20000, LOOKS_EVERY = 1000;
const nudged = new Set();
const isCalm = () => app.tab === "feed" && !app.isWhole && !app.isHome && !isSheetOpen() && !isPageOpen() && !document.querySelector("#toast.on, .bubble.on");

export function tonight(place) {
  const wish = wishFor(place), who = wantersOf(place);
  if (!wish || wish.plan || who.length < ENOUGH) return;
  nudged.add(wish.id);
  document.querySelector(".tonight")?.remove();
  const el = make(`<button type="button" class="tonight">${heads(who, 27)}<span><b>${soonest()}?</b><i>${esc(place)}</i></span></button>`);
  el.addEventListener("click", () => { el.remove(); if (wishFor(place)) showMatch(place); });
  app.feed.el.querySelector(".door").after(el);
  effect(pop());
  setTimeout(() => el.remove(), STAYS);
}

export async function watchTonight() {
  for (;;) {
    await wait(LOOKS_EVERY);
    const held = world.wishes.find((w) => w.place && !w.plan && !nudged.has(w.id) && w.keptAt && Date.now() - w.keptAt > QUIET && wantersOf(w.place).length >= ENOUGH);
    if (held && isCalm()) tonight(held.place);
  }
}
