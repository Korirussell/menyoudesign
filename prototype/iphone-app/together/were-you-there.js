import { esc } from "../core/dom.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { heads } from "../kitchen/ticket.js";
import { world } from "../world/world.js";
import { sayYes, sayNo, addPlate, confirmed, finishOn } from "../world/company.js";
import { looksLike } from "../world/score.js";
import { showGranted } from "../wishes/granted.js";

const MY_PLATE = "taco_salad";

export function wereYouThere(dish) {
  const host = world.name(dish.who), crew = [dish.who, ...confirmed(dish)], picture = `<div class="slipup"><img src="${dish.photo}" alt="">${heads(crew, 44)}</div>`;
  const plate = () => { if (addPlate(dish, "me", MY_PLATE)) app.toast(`Your plate is on ${host}'s post`); }, offer = () => app.hint(`You're on ${host}'s post`, { name: "Add my plate", tap: plate });
  const then = () => {
    const wish = looksLike(dish);
    if (!wish) return offer();
    showSheet("fitted", `${picture}${title("This was on your wish list", 32)}<p class="soft">${host}'s post counts, so there's nothing to post. +1 for eating it, and +1 for each friend who was there.</p><div class="stack push"><button type="button" class="pill main" data-tap="finish">Check it off</button><button type="button" class="pill clear" data-tap="later">Keep it on my list</button></div>`, { name: "This was on your wish list", taps: { finish: () => { closeSheet(true); showGranted(finishOn(dish, wish), dish, () => { app.feed.jumpTo(dish.id); offer(); }); }, later: () => { closeSheet(); offer(); } } });
  };
  showSheet("fitted", `${picture}${title(`${host} says you ate this together`, 32)}<p class="soft">${esc(dish.name)}. You only show on the post if you say yes.</p><div class="stack push"><button type="button" class="pill main" data-tap="yes">I was there</button><button type="button" class="pill clear" data-tap="no">Not me</button></div>`, { name: "Were you there?", taps: { yes: () => { closeSheet(true); sayYes(dish, "me"); then(); }, no: () => { closeSheet(); sayNo(dish, "me"); app.toast("You're off the post · nobody is told"); } } });
}
