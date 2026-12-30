import { make, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { placeOf, wishFor, ticketFor, isWanted, order, takeBack, wish, unwish, wantersOf, friendWants } from "../world/orders.js";
import { showMatch } from "../wishes/match.js";

const FLIES = 620, SOON = 700;

export const wantSlip = (dish) => { const on = isWanted(dish), place = placeOf(dish); return `<button type="button" class="want${on ? " on" : ""}" data-tap="want" data-dish="${dish.id}" aria-pressed="${on}" aria-label="${on ? "Take it back, you want" : "I want"} ${place ? `to go to ${place}` : dish.name}"><span>${on ? "wanted" : "want"}</span></button>`; };

function fly(from, to) {
  if (still() || !from || !to) return;
  const phone = document.getElementById("phone").getBoundingClientRect(), at = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left + r.width / 2 - phone.left) / app.zoom() - 28, y: (r.top + r.height / 2 - phone.top) / app.zoom() - 20 }; };
  const a = at(from), b = at(to), slip = make('<span class="want on flying"><span>want</span></span>');
  document.getElementById("over").append(slip);
  slip.animate([{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(a.y, b.y) - 50}px) rotate(-14deg) scale(1.15)`, offset: 0.45 }, { transform: `translate(${b.x}px, ${b.y}px) rotate(8deg) scale(.35)` }], { duration: FLIES, easing: "cubic-bezier(.4, 0, .3, 1)" }).finished.then(() => {
    slip.remove();
    to.animate([{ transform: "none" }, { transform: "scale(1.25) rotate(-6deg)" }, { transform: "none" }], 220);
  });
}

export function want(dish, from, to) {
  const place = placeOf(dish), cook = world.name(dish.who);
  if (isWanted(dish)) {
    if (place) unwish(wishFor(place)); else if (ticketFor(dish)) takeBack(dish, "me"); else unwish(world.wishes.find((w) => w.dish === dish.id));
    return app.toast(place ? "Off your wish list" : `${cook} won't see it anymore`);
  }
  effect(pop());
  navigator.vibrate?.(10);
  fly(from, place ? document.querySelector(".dock > :last-child .chef") : to);
  if (!place) { order(dish, "me"); return app.toast(`Your ticket is in ${cook}'s kitchen`); }
  wish(place, { dish });
  if (wantersOf(place).length) return setTimeout(() => showMatch(place), SOON);
  app.toast(`${place} is on your wish list`);
  friendWants(place, (who) => app.toast(`${world.name(who)} wants ${place} too`));
}
