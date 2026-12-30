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
  const plate = () => { closeSheet(); if (addPlate(dish, "me", MY_PLATE)) app.toast(`Your plate is on ${host}'s post`); };
  const then = () => {
    const wish = looksLike(dish);
    showSheet("fitted", `${picture}${title(wish ? "This was on your wish list" : "You're on the post", 32)}<p class="soft">${wish ? `${host}'s post can finish it. You don't have to post again.` : "Want your own plate on it too?"}</p><div class="stack push">${wish ? '<button type="button" class="pill main" data-tap="finish">Finish my wish</button>' : ""}<button type="button" class="pill ${wish ? "clear" : "main"}" data-tap="plate">Add my plate</button>${wish ? "" : '<button type="button" class="pill clear" data-tap="close">Done</button>'}</div>`, { name: "You're on the post", taps: { finish: () => { closeSheet(true); showGranted(finishOn(dish, wish), dish, () => app.feed.jumpTo(dish.id)); }, plate } });
  };
  showSheet("fitted", `${picture}${title(`${host} says you ate this together`, 32)}<p class="soft">${esc(dish.name)}. You only show on the post if you say yes.</p><div class="stack push"><button type="button" class="pill main" data-tap="yes">I was there</button><button type="button" class="pill clear" data-tap="no">Not me</button></div>`, { name: "Were you there?", taps: { yes: () => { closeSheet(true); sayYes(dish, "me"); then(); }, no: () => { closeSheet(); sayNo(dish, "me"); app.toast("You're off the post · nobody is told"); } } });
}
