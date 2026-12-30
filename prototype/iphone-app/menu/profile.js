import { onTap, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, closeSheet } from "../core/sheets.js";
import { world, onChange } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { poke } from "../voice/gibberish.js";
import { handle, standing, menu, friendTaps } from "../friends/person-row.js";
import { menuCard, trim } from "./menu-card.js";
import { kitchenTop } from "../kitchen/kitchen-top.js";
import { rail } from "../kitchen/ticket.js";
import { openTicket } from "../kitchen/ticket-sheet.js";
import { explainScore } from "../wishes/granted.js";
import { want } from "../kitchen/want.js";
import { ticketsOn } from "../world/orders.js";

app.openProfile = (who) => {
  if (who === "me") { closeSheet(true); return app.go("you"); }
  app.hush();
  const page = showPage("visit cloth profile");
  page.style.setProperty("--cloth", world.cloth(who));
  let fresh = null, had = new Set(ticketsOn(who).map((t) => t.id));
  const draw = () => {
    const tickets = ticketsOn(who);
    fresh = tickets.find((t) => !had.has(t.id))?.id || null;
    had = new Set(tickets.map((t) => t.id));
    const at = page.querySelector(".scroll")?.scrollTop || 0, { name } = world.face(who), isFriend = world.standing(who) === "friends";
    page.innerHTML = `${topBar("")}<div class="scroll">${kitchenTop(who, isFriend ? `${handle(who)}${menu(who)}` : `${standing(who)}${menu(who)}`)}${isFriend ? rail(tickets, { fresh, more: tickets.length ? "Ask for something" : `Ask ${name} for something` }) : ""}${menuCard({ title: "MenYou", under: "This week", wants: isFriend, dishes: world.menuOf(who), empty: isFriend ? "Nothing on the menu yet." : `Be friends and ${name}'s food shows up here.` })}</div>`;
    trim(page);
    page.querySelector(".scroll").scrollTop = at;
  };
  const stop = onChange(draw), leave = () => { stop(); dropPage(page); };
  onTap(page, {
    ...friendTaps,
    back: leave,
    score: () => explainScore(who),
    want: ({ dish }, button) => want(world.dish(dish), button, null),
    "menu-card": () => page.querySelector(".menucard").scrollIntoView({ behavior: still() ? "auto" : "smooth", block: "start" }),
    ticket: ({ id }) => openTicket(id),
    pick: ({ dish }) => { leave(); app.showDish(dish); },
    poke: (_, head) => { effect(poke(who)); head.animate([{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 160); }
  });
  draw();
};

app.showDish = (id) => {
  closeSheet(true);
  if (app.isWhole) app.feed.whole.close(id);
  app.dishInFront = id;
  app.go("feed");
};
