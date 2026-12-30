import { make, esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { PHONE } from "../feed/room.js";
import { world } from "../world/world.js";
import { ticketsOn, wantersOf } from "../world/orders.js";
import { openWishes } from "../world/score.js";
import { menuCard, trim } from "../menu/menu-card.js";
import { kitchenTop } from "../kitchen/kitchen-top.js";
import { rail } from "../kitchen/ticket.js";
import { openTicket } from "../kitchen/ticket-sheet.js";
import { explainScore } from "../wishes/granted.js";
import { effect } from "../voice/speaker.js";
import { poke } from "../voice/gibberish.js";
import { row } from "./settings.js";

export class You {
  constructor() {
    this.el = make(`<section class="screen tab cloth kitchen" hidden><div class="scroll" style="padding-top:${PHONE.top + 16}px"></div><button type="button" class="round gear" data-tap="settings" aria-label="Settings" style="top:${PHONE.top + 8}px">${icon("sliders")}</button></section>`);
    onTap(this.el, {
      score: () => explainScore("me"),
      poke: (_, head) => { effect(poke("me")); head.animate([{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 160); },
      pick: ({ dish }) => app.showDish(dish), ticket: ({ id }) => openTicket(id),
      wishes: () => app.openWishes(), settings: () => app.openSettings(), week: () => app.openTheWeek()
    });
  }

  draw() {
    const box = this.el.querySelector(".scroll"), at = box.scrollTop, along = box.querySelector(".hung")?.scrollLeft || 0, wishes = openWishes().map((w) => w.name), match = world.wishes.filter((w) => !w.plan && wantersOf(w.place).length).length;
    this.el.style.setProperty("--cloth", world.cloth("me"));
    box.innerHTML = `${kitchenTop("me", `@${esc(world.people.me.username)}`)}
      ${rail(ticketsOn("me"), { empty: "When a friend wants your cooking, their ticket hangs here." })}
      <button type="button" class="wishrow" data-tap="wishes">${icon("star", 24)}<b>Wish list</b><span>${wishes.length ? `${wishes.length} ${wishes.length > 1 ? "things" : "thing"} you want` : "Places and food you want"}</span>${match ? `<i>${match} ${match > 1 ? "matches" : "match"}</i>` : icon("next", 18)}</button>
      ${world.isSunday ? row("Golden plate of the week", "Watch", "week") : ""}
      ${menuCard({ title: "Your MenYou", under: "This week", dishes: world.menuOf("me"), empty: "Nothing on your menu yet. Post something and it lands here." })}`;
    trim(box);
    box.scrollTop = at;
    box.querySelector(".hung").scrollLeft = along;
  }
}
