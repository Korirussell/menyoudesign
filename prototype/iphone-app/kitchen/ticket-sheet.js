import { esc } from "../core/dom.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { world } from "../world/world.js";
import { list, short, sentence, cooking, tear, takeBack } from "../world/orders.js";
import { wishBy } from "../world/score.js";
import { days } from "../together/times.js";
import { heads } from "./ticket.js";

const SOON = "Soon";

export function openTicket(id) {
  const ticket = world.tickets.find((t) => t.id === id), dish = world.dish(ticket?.dish);
  if (!dish) return;
  const { who, isCooking } = ticket, mine = dish.who === "me", they = list(who), cook = world.name(dish.who);
  const top = `<div class="slipup"><img src="${dish.photo}" alt="">${heads(who, 44)}</div>`;
  const show = (words, note, buttons, taps) => showSheet("fitted", `${top}${title(words, 32)}<p class="soft">${esc(note)}</p><div class="stack push">${buttons}</div>`, { name: words, taps });
  const button = (kind, tap, words) => `<button type="button" class="pill ${kind}" data-tap="${tap}">${words}</button>`;

  if (!mine) return show(isCooking ? `${cook} is cooking it` : `${cook} knows you want this`, isCooking ? ticket.day ? `Planned for ${ticket.day.toLowerCase()}.` : "It shows up in your feed when it's ready." : `If ${cook} makes ${short(dish)} again, you'll be the first to know.`, button("main", "post", "I got some, post it") + button("clear", "back", "Never mind"), { post: () => { closeSheet(true); app.openCamera(wishBy(id)); }, back: () => { closeSheet(); takeBack(dish, "me"); app.toast(`${cook} won't see it anymore`); } });

  if (isCooking) return show("Is it ready?", `Snap it and ${they} will know it's ready.`, button("main", "ready", "Order up") + button("clear", "stop", "Can't make it after all"), {
    ready: () => { closeSheet(true); app.openCamera(ticket); },
    stop: () => { closeSheet(); cooking(ticket, false); }
  });

  const picks = [...days().slice(0, 3), SOON], dayPicks = `<div class="when" role="group" aria-label="When">${picks.map((name) => `<button type="button" data-tap="day" data-day="${name}" aria-pressed="${name === SOON}">${name}</button>`).join("")}</div>`;
  let day = null;
  show(`${sentence(they)} ${who.length > 1 ? "want" : "wants"} this again`, "No rush. They only hear from you if you say yes.", dayPicks + button("main", "cook", "I'll make it") + button("clear", "no", "Not this one"), {
    day: ({ day: name }, button) => { day = name === SOON ? null : name; for (const other of button.parentElement.children) other.setAttribute("aria-pressed", other === button); },
    cook: () => { closeSheet(); cooking(ticket, true, day); },
    no: () => { closeSheet(); tear(ticket); app.toast("Put away · nobody is told"); }
  });
}
