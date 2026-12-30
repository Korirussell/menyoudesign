import { esc } from "../core/dom.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { world } from "../world/world.js";
import { list, short, sentence, cooking, tear, takeBack } from "../world/orders.js";
import { wishBy } from "../world/score.js";
import { heads } from "./ticket.js";

export function openTicket(id) {
  const ticket = world.tickets.find((t) => t.id === id), dish = world.dish(ticket?.dish);
  if (!dish) return;
  const { who, isCooking } = ticket, mine = dish.who === "me", they = list(who), cook = world.name(dish.who);
  const top = `<div class="slipup"><img src="${dish.photo}" alt="">${heads(who, 44)}</div>`;
  const show = (words, note, buttons, taps) => showSheet("fitted", `${top}${title(words, 32)}<p class="soft">${esc(note)}</p><div class="stack push">${buttons}</div>`, { name: words, taps });
  const button = (kind, tap, words) => `<button type="button" class="pill ${kind}" data-tap="${tap}">${words}</button>`;

  if (!mine) return show(isCooking ? `${cook} is cooking it` : `Your ticket is in ${cook}'s kitchen`, isCooking ? "It shows up in your feed when it's ready." : `If ${cook} makes ${short(dish)} again, you'll be the first to know.`, button("main", "post", "I got some, post it") + button("clear", "back", "Take it back"), { post: () => { closeSheet(true); app.openCamera(wishBy(id)); }, back: () => { closeSheet(); takeBack(dish, "me"); app.toast("Ticket taken back"); } });

  if (isCooking) return show("Is it ready?", `Snap it and ${they} will know it's ready.`, button("main", "ready", "Order up") + button("clear", "stop", "Not today after all"), {
    ready: () => { closeSheet(true); app.openCamera(ticket); },
    stop: () => { closeSheet(); cooking(ticket, false); }
  });

  show(`${sentence(they)} ${who.length > 1 ? "want" : "wants"} this again`, "Make it whenever you feel like it. They only hear from you if you say yes.", button("main", "cook", "I'll make it") + button("clear", "no", "Not this one"), {
    cook: () => { closeSheet(); cooking(ticket, true); app.toast(`${sentence(they)} ${who.length > 1 ? "know" : "knows"} it's coming`); },
    no: () => { closeSheet(); tear(ticket); app.toast("Ticket put away · nobody is told"); }
  });
}
