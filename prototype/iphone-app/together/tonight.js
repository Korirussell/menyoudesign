import { esc, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { isSheetOpen } from "../core/sheets.js";
import { isPageOpen } from "../core/pages.js";
import { world } from "../world/world.js";
import { wantersOf, wishFor, plan, list } from "../world/orders.js";
import { heads } from "../kitchen/ticket.js";
import { card, showPlan } from "./plan-card.js";
import { showMatch } from "../wishes/match.js";

const ENOUGH = 2, STAYS = 9000, LOOKS_EVERY = 1000;
const nudged = new Set();
const isCalm = () => !app.isHome && !isSheetOpen() && !isPageOpen() && !document.querySelector("#toast.on, .bubble.on");

export function tonight(place) {
  const wish = wishFor(place), who = wantersOf(place);
  if (!wish || wish.plan || who.length < ENOUGH) return;
  nudged.add(wish.id);
  const { off } = card(`<button type="button" class="open" data-tap="open">${heads(who, 46)}<span><b>${esc(place)} tonight?</b><i>${esc(list(["me", ...who]).replace(/^you/, "You"))} all want it</i></span></button><div class="answers"><button type="button" class="pill clear" data-tap="no">Not tonight</button><button type="button" class="pill main" data-tap="yes">Ask them</button></div>`, (away) => ({
    no: away,
    yes: () => { away(); if (!wishFor(place)) return; plan(place, "Tonight"); setTimeout(() => showPlan(place), 320); },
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
