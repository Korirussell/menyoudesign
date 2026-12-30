import { make, esc, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { world, friendsDo } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { placeOf, wishFor, ticketFor, isWanted, order, takeBack, wish, unwish, wantersOf, friendWants, planAtHome } from "../world/orders.js";
import { confirmed, finishOn } from "../world/company.js";
import { looksLike } from "../world/score.js";
import { showGranted } from "../wishes/granted.js";
import { showMatch } from "../wishes/match.js";

const FLIES = 620, SOON = 700, ANSWERS = 4;

function wording(dish) {
  const cook = esc(world.name(dish.who)), place = placeOf(dish);
  if (dish.finishedBy?.includes("me")) return { big: "ate it", small: "off your list", isDone: true };
  if (confirmed(dish).includes("me") && looksLike(dish)) return { big: "ate it", small: "", isHot: true };
  if (dish.madeFor?.includes("me")) return dish.isComing ? { big: "coming", small: `${cook} knows`, isOn: true } : { big: "I'm coming", small: "", isHot: true };
  if (isWanted(dish)) return { big: "wanted", small: place ? "on your list" : `${cook} knows`, isOn: true };
  return place ? { big: "want to go", small: "save it" } : { big: "want this", small: `ask ${cook}` };
}

export function wantSlip(dish) {
  const { big, small, isOn, isDone, isHot } = wording(dish);
  return `<button type="button" class="want${isOn ? " on" : ""}${isDone ? " done" : ""}${isHot ? " hot" : ""}" data-tap="want" data-dish="${dish.id}" aria-pressed="${!!isOn}" ${isDone ? "disabled" : ""} aria-label="${big}, ${small}: ${esc(dish.name)}"><span><b>${big}</b>${small ? `<i>${small}</i>` : ""}</span></button>`;
}

function fly(from, to, slip) {
  if (still() || !from?.isConnected || !to) return;
  const phone = document.getElementById("phone").getBoundingClientRect(), at = (box) => ({ x: (box.left + box.width / 2 - phone.left) / app.zoom() - 38, y: (box.top + box.height / 2 - phone.top) / app.zoom() - 24 });
  const a = at(from.getBoundingClientRect()), b = at(to.getBoundingClientRect()), el = make(slip);
  el.classList.add("flying");
  document.getElementById("over").append(el);
  el.animate([{ transform: `translate(${a.x}px, ${a.y}px)` }, { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(a.y, b.y) - 50}px) rotate(-14deg) scale(1.15)`, offset: 0.45 }, { transform: `translate(${b.x}px, ${b.y}px) rotate(8deg) scale(.35)` }], { duration: FLIES, easing: "cubic-bezier(.4, 0, .3, 1)" }).finished.then(() => {
    el.remove();
    to.animate([{ transform: "none" }, { transform: "scale(1.25) rotate(-6deg)" }, { transform: "none" }], 220);
  });
}

export function want(dish, from, to) {
  const place = placeOf(dish), cook = world.name(dish.who);
  const eaten = confirmed(dish).includes("me") && looksLike(dish);
  if (eaten) return showGranted(finishOn(dish, eaten), dish, () => app.feed.jumpTo(dish.id));
  if (dish.madeFor?.includes("me")) {
    if (dish.isComing) return app.openPlan(planAtHome(dish));
    dish.isComing = true;
    effect(pop());
    app.redraw(dish.id);
    friendsDo.say(ANSWERS, () => world.comeback(dish, "me", { who: dish.who, words: "door's open!" }));
    return app.openPlan(planAtHome(dish));
  }
  if (isWanted(dish)) {
    if (place) unwish(wishFor(place)); else if (ticketFor(dish)) takeBack(dish, "me"); else unwish(world.wishes.find((w) => w.dish === dish.id));
    return app.hint(place ? "Off your wish list" : `${cook} won't see it anymore`);
  }
  effect(pop());
  navigator.vibrate?.(10);
  fly(from, place ? document.querySelector(".dock > :last-child .chef") : to, wantSlip(dish));
  if (!place) { order(dish, "me"); return to && app.hint(`${cook} got your ticket`, { name: "See it", tap: () => app.openProfile(dish.who) }); }
  wish(place, { dish });
  if (wantersOf(place).length) return setTimeout(() => showMatch(place), SOON);
  app.hint("It's on your wish list", { name: "See it", tap: () => app.openWishes() });
  friendWants(place, (who) => app.toast(`${world.name(who)} wants ${place} too`));
}
