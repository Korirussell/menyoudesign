import { esc } from "../core/dom.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { icon } from "../core/icons.js";
import { heads } from "../kitchen/ticket.js";
import { world } from "../world/world.js";
import { sayYes, sayNo, addPlate, confirmed, finishOn } from "../world/company.js";
import { looksLike } from "../world/score.js";
import { showGranted } from "../wishes/granted.js";

const MY_PLATE = "taco_salad";

export function wereYouThere(dish) {
  const host = world.name(dish.who), crew = [dish.who, ...confirmed(dish)], picture = `<div class="slipup"><img src="${dish.photo}" alt="">${heads(crew, 44)}</div>`;
  const plate = () => { if (addPlate(dish, "me", MY_PLATE)) app.toast(`Your plate is on ${host}'s post`); }, offer = () => app.hint(`You're on ${host}'s post`, { name: "Add my plate", tap: plate });
  const wish = looksLike(dish);
  let links = !!wish;
  const row = wish ? `<button type="button" class="choice links" data-tap="link" aria-pressed="true"><i class="ticked">${icon("check", 14)}</i><b>Check ${esc(wish.name)} off my list</b></button>` : "";
  showSheet("fitted", `${picture}${title(`${host} says you ate this together`, 32)}<p class="dishname">“${esc(dish.name)}”</p><p class="soft">You only show on the post if you say yes.</p>${row}<div class="stack push"><button type="button" class="pill main" data-tap="yes">I was there</button><button type="button" class="pill clear" data-tap="no">Not me</button></div>`, { name: "Were you there?", taps: {
    link: (_, button) => { links = !links; button.setAttribute("aria-pressed", links); },
    yes: () => {
      closeSheet(true);
      sayYes(dish, "me");
      if (!links) return offer();
      showGranted(finishOn(dish, wish), dish, () => { app.feed.jumpTo(dish.id); offer(); });
    },
    no: () => { closeSheet(); sayNo(dish, "me"); app.toast("You're off the post · nobody is told"); }
  } });
}
