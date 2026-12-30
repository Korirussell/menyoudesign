import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { openTicket } from "../kitchen/ticket-sheet.js";
import { world, onChange } from "../world/world.js";
import { PLACES } from "../world/places.js";
import { placeOf, wishFor, wantersOf, myOrders, wish, unwish, list, friendWants } from "../world/orders.js";
import { wishBy } from "../world/score.js";
import { askLocation, forgetLocation, knowsWhere } from "./location.js";
import { placeSheet } from "./place-sheet.js";
import { heads } from "../kitchen/ticket.js";
import { want } from "../kitchen/want.js";
import { showMatch } from "./match.js";
import { seats } from "../together/seats.js";

const picture = (dish) => (dish ? `<img src="${dish.photo}" alt="">` : `<span class="noshot">${icon("pin", 26)}</span>`);

const postIt = (key) => `<button type="button" class="tab-pill hot" data-tap="post" data-key="${key}">Post it</button>`;

function place(held) {
  const dish = world.dish(held.dish), who = wantersOf(held.place), far = knowsWhere() && PLACES[held.place]?.far, { plan } = held;
  const about = plan ? `${plan.day} ${plan.time}` : who.length ? `want${who.length > 1 ? "" : "s"} it too` : dish ? `${world.name(dish.who)}'s post` : "you added it";
  const button = !plan && who.length ? `<button type="button" class="tab-pill hot" data-tap="plan" data-place="${esc(held.place)}">Plan it</button>` : plan ? `<button type="button" class="tab-pill" data-tap="planned" data-place="${esc(held.place)}">See plan</button>` : `<button type="button" class="tab-pill" data-tap="around" data-place="${esc(held.place)}">Ask friends</button>`;
  return `<div class="wish"><button type="button" class="open" data-tap="more" data-key="${held.id}" aria-label="Change ${esc(held.place)}">${picture(dish)}<p><b>${esc(held.place)}</b><span class="too">${plan ? seats(plan, 26) : who.length ? heads(who, 26) : ""}${esc([far, about].filter(Boolean).join(" · "))}</span></p></button>${button}</div>`;
}
const ready = (held) => { const dish = world.dish(held.dish); return `<div class="wish">${picture(dish)}<p><b>${esc(dish.name)}</b><span>${esc(world.name(dish.who))} made it. Post yours to check it off</span></p>${postIt(held.id)}</div>`; };
const ideas = () => world.feed.filter((dish) => dish.who !== "me" && placeOf(dish) && !wishFor(placeOf(dish)) && !dish.finishedBy?.includes("me")).slice(0, 3);
const idea = (dish) => `<div class="wish">${picture(dish)}<p><b>${esc(placeOf(dish))}</b><span>${esc(dish.name)}, ${esc(world.name(dish.who))}</span></p><button type="button" class="round" data-tap="want" data-dish="${dish.id}" aria-label="Want ${esc(placeOf(dish))}">${icon("add", 22)}</button></div>`;
const meal = (ticket) => { const dish = world.dish(ticket.dish), cook = world.name(dish.who); return `<button type="button" class="wish" data-tap="ticket" data-id="${ticket.id}">${picture(dish)}<p><b>${esc(dish.name)}</b><span>${ticket.isCooking ? `${cook} is cooking it` : `${cook} knows you want it`}</span></p><u class="see">${icon("next", 22)}</u></button>`; };

app.openWishes = () => {
  app.hush();
  const page = showPage("visit cloth wishes");
  page.style.setProperty("--cloth", "#F4D888");
  const draw = () => {
    const at = page.querySelector(".scroll")?.scrollTop || 0, orders = myOrders(), on = knowsWhere();
    page.innerHTML = `${topBar("")}<button type="button" class="round adder" data-tap="add" aria-label="Add a place">${icon("add", 24)}</button><div class="scroll">${giantName("wish list", 300)}<h3 class="withmore">Places to go<button type="button" data-tap="where" aria-pressed="${on}" aria-label="${on ? "Hide how far they are" : "Show how far they are"}">${icon("pin", 19)}Nearest</button></h3>${world.wishes.filter((w) => w.place).map(place).join("") || '<p class="line">Tap want on a friend\'s post from a place and it lands here.</p>'}<h3>Friends' cooking</h3>${world.wishes.filter((w) => !w.place && world.dish(w.dish)).map(ready).join("") + orders.map(meal).join("") || '<p class="line">Tap want on something homemade and your friend finds out.</p>'}${ideas().length ? `<h3 class="ideas">Ideas from friends</h3>${ideas().map(idea).join("")}` : ""}</div>`;
    page.querySelector(".scroll").scrollTop = at;
  };
  const stop = onChange(draw), post = (key) => { stop(); dropPage(page); app.openCamera(wishBy(key)); };
  const someone = (name) => friendWants(name, (who) => app.toast(`${world.name(who)} wants ${name} too`));
  onTap(page, {
    back: () => { stop(); dropPage(page); },
    want: ({ dish }) => want(world.dish(dish), null, null),
    around: ({ place: name }) => { app.toast(`Asked your friends about ${name}`); someone(name); },
    planned: ({ place: name }) => app.openPlan(name),
    plan: ({ place: name }) => showMatch(name),
    ticket: ({ id }) => openTicket(id),
    where: () => (knowsWhere() ? forgetLocation() : askLocation(() => {})),
    add: () => placeSheet({ words: "where do you want to go?", done: (name) => { wish(name); if (wantersOf(name).length) showMatch(name); else app.toast(`${name} is on your wish list`); } }),
    post: ({ key }) => post(key),
    more: ({ key }) => { const { wish: held, name } = wishBy(key); choose(name, [{ name: "I ate it, post it", tap: () => post(key) }, { name: "Take it off my list", bad: true, tap: () => unwish(held) }]); }
  });
  draw();
};
