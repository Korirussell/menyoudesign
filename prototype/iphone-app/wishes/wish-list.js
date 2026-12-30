import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { openTicket } from "../kitchen/ticket-sheet.js";
import { world, onChange } from "../world/world.js";
import { PLACES } from "../world/places.js";
import { wantersOf, myOrders, wish, unwish, list, sentence } from "../world/orders.js";
import { wishBy } from "../world/score.js";
import { askLocation, forgetLocation, knowsWhere } from "./location.js";
import { placeSheet } from "./place-sheet.js";
import { showMatch } from "./match.js";

const picture = (dish) => (dish ? `<img src="${dish.photo}" alt="">` : `<span class="noshot">${icon("pin", 26)}</span>`);

const postIt = (key) => `<button type="button" class="tab-pill hot" data-tap="post" data-key="${key}">Post it</button>`;

function place(held) {
  const dish = world.dish(held.dish), who = wantersOf(held.place), far = knowsWhere() && PLACES[held.place]?.far, { plan } = held;
  const about = plan ? `${plan.day}${plan.isOn ? ` with ${list(plan.who)}` : ` · waiting on ${list(plan.who)}`}` : who.length ? `${sentence(list(who))} ${who.length > 1 ? "want" : "wants"} it too` : dish ? `from ${world.name(dish.who)}'s post` : "you added it";
  const button = !plan && who.length ? `<button type="button" class="tab-pill hot" data-tap="plan" data-place="${esc(held.place)}">Plan it</button>` : plan?.isOn ? postIt(held.id) : "";
  return `<div class="wish">${picture(dish)}<p><b>${esc(held.place)}</b><span>${esc([far, about].filter(Boolean).join(" · "))}</span></p>${button}<button type="button" class="dotted" data-tap="more" data-key="${held.id}" aria-label="Change ${esc(held.place)}">${icon("more")}</button></div>`;
}
const ready = (held) => { const dish = world.dish(held.dish); return `<div class="wish">${picture(dish)}<p><b>${esc(dish.name)}</b><span>${esc(world.name(dish.who))} made it. Post yours to finish</span></p>${postIt(held.id)}</div>`; };
const meal = (ticket) => { const dish = world.dish(ticket.dish), cook = world.name(dish.who); return `<button type="button" class="wish" data-tap="ticket" data-id="${ticket.id}">${picture(dish)}<p><b>${esc(dish.name)}</b><span>${ticket.isCooking ? `${cook} is cooking it` : `ticket's in ${cook}'s kitchen`}</span></p></button>`; };

app.openWishes = () => {
  app.hush();
  const page = showPage("visit cloth wishes");
  page.style.setProperty("--cloth", "#F4D888");
  const draw = () => {
    const at = page.querySelector(".scroll")?.scrollTop || 0, orders = myOrders(), on = knowsWhere();
    page.innerHTML = `${topBar("")}<div class="scroll">${giantName("wish list", 354)}<h3>Places to go</h3>${world.wishes.filter((w) => w.place).map(place).join("") || '<p class="line">Tap want on a friend\'s post from a place and it lands here.</p>'}<button type="button" class="pill clear addplace" data-tap="add">Add a place</button><h3>Friends' cooking</h3>${world.wishes.filter((w) => !w.place && world.dish(w.dish)).map(ready).join("") + orders.map(meal).join("") || '<p class="line">Tap want on something homemade and your friend gets a ticket.</p>'}<button type="button" class="switch" role="switch" aria-checked="${on}" data-tap="where"><span><b>Show how far places are</b><i>Uses your location. Friends never see it.</i></span><u></u></button></div>`;
    page.querySelector(".scroll").scrollTop = at;
  };
  const stop = onChange(draw), post = (key) => { stop(); dropPage(page); app.openCamera(wishBy(key)); };
  onTap(page, {
    back: () => { stop(); dropPage(page); },
    plan: ({ place: name }) => showMatch(name),
    ticket: ({ id }) => openTicket(id),
    where: () => (knowsWhere() ? forgetLocation() : askLocation(() => {})),
    add: () => placeSheet({ words: "where do you want to go?", done: (name) => { wish(name); if (wantersOf(name).length) showMatch(name); else app.toast(`${name} is on your wish list`); } }),
    post: ({ key }) => post(key),
    more: ({ key }) => { const { wish: held, name } = wishBy(key); choose(name, [{ name: "I ate it, post it", tap: () => post(key) }, { name: "Take it off my list", bad: true, tap: () => unwish(held) }]); }
  });
  draw();
};
