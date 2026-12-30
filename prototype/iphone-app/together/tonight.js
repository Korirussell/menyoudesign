import { esc, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { isSheetOpen } from "../core/sheets.js";
import { isPageOpen } from "../core/pages.js";
import { world } from "../world/world.js";
import { wantersOf, wishFor, plan, list } from "../world/orders.js";
import { heads } from "../kitchen/ticket.js";
import { card, showPlan } from "./plan-card.js";
import { times, soonest } from "./times.js";
import { showMatch } from "../wishes/match.js";

const ENOUGH = 2, STAYS = 9000, LOOKS_EVERY = 1000;
const nudged = new Set();
const isCalm = () => !app.isHome && !isSheetOpen() && !isPageOpen() && !document.querySelector("#toast.on, .bubble.on");

export function tonight(place) {
  const wish = wishFor(place), who = wantersOf(place), day = soonest();
  if (!wish || wish.plan || who.length < ENOUGH) return;
  nudged.add(wish.id);
  const { off } = card(`<button type="button" class="open" data-tap="open">${heads(who, 38)}<span><b>${esc(place)}?</b><i>You ${who.length + 1}, ${day.toLowerCase()} ${times(day)[0]}</i></span></button><button type="button" class="tab-pill hot" data-tap="yes">Ask them</button>`, (away) => ({
    yes: () => { away(); if (!wishFor(place)) return; plan(place, day, times(day)[0]); setTimeout(() => showPlan(place), 320); },
    open: () => { away(); if (wishFor(place)) showMatch(place); }
  }));
  setTimeout(off, STAYS);
}

export async function watchTonight() {
  for (;;) {
    await wait(LOOKS_EVERY);
    const held = world.wishes.find((w) => w.place && !w.plan && !nudged.has(w.id) && w.keptAt && Date.now() - w.keptAt > STAYS && wantersOf(w.place).length >= ENOUGH);
    if (held && isCalm()) tonight(held.place);
  }
}
