import { world, changed, newId, put, friendsDo } from "./world.js";
import { PLACES } from "./places.js";

const COOKS_AFTER = 14;
const names = new Intl.ListFormat("en");
export const list = (who) => names.format(who.map(world.name));
export const sentence = (text) => text[0].toUpperCase() + text.slice(1);
export const short = (dish) => dish.name.split(/,| and /)[0];
export const again = (dish) => `${short(dish)}, again`;

export const placeOf = (dish) => dish.things.find((t) => t.kind === "place" && PLACES[t.name])?.name || null;
export const wantersOf = (place) => (world.wanters[place] || []).filter((who) => world.friends.includes(who) && world.isShown(who));
export const wishFor = (place) => world.wishes.find((w) => w.place === place);
export const ticketFor = (dish) => world.tickets.find((t) => t.dish === dish.id);
export const isWanted = (dish) => { const place = placeOf(dish); return place ? !!wishFor(place) : !!ticketFor(dish)?.who.includes("me") || world.wishes.some((w) => w.dish === dish.id); };

const orderable = (ticket) => world.dish(ticket.dish) && !world.hidden.has(`dish:${ticket.dish}`);
export const ticketsOn = (cook) => world.tickets.filter((t) => orderable(t) && world.dish(t.dish).who === cook && (cook === "me" || t.who.includes("me")));
export const myOrders = () => world.tickets.filter((t) => orderable(t) && t.who.includes("me") && world.isShown(world.dish(t.dish).who));

export function order(dish, who) {
  const ticket = ticketFor(dish);
  if (!ticket) world.tickets.unshift({ id: newId(), dish: dish.id, who: [who], isCooking: false });
  else if (!ticket.who.includes(who)) ticket.who.push(who);
  if (dish.who === "me") world.unseen++;
  changed({ wants: true });
}
export function takeBack(dish, who) {
  const ticket = ticketFor(dish);
  if (!ticket) return;
  ticket.who = ticket.who.filter((id) => id !== who);
  if (!ticket.who.length) tear(ticket);
  changed({ wants: true });
}
export function tear(ticket) { world.tickets = world.tickets.filter((t) => t !== ticket); changed({ wants: true }); }
export function cooking(ticket, isCooking) { ticket.isCooking = isCooking; changed({ wants: true }); }

export function wish(place, { dish = null } = {}) { if (!wishFor(place)) world.wishes.unshift({ id: newId(), place, dish: dish?.id || null, plan: null }); changed({ wants: true }); }
export function unwish(held) { world.wishes = world.wishes.filter((w) => w !== held); changed({ wants: true }); }

export function plan(place, day, answered) {
  const held = wishFor(place), who = wantersOf(place);
  held.plan = { day, who, isOn: false };
  changed({ wants: true });
  friendsDo.say(5, () => { if (!held.plan || wishFor(place) !== held) return; held.plan.isOn = true; changed({ wants: true }); answered(who); });
}

export function friendWants(place, told) {
  const who = world.friends.find((id) => id === "tre" || id === "ben");
  if (!who) return;
  friendsDo.say(COOKS_AFTER, () => { if (!wishFor(place) || wantersOf(place).length) return; world.wanters[place] = [who]; world.unseen++; changed({ wants: true }); told(who); });
}

export function serveOrder(ticket) {
  const old = world.dish(ticket.dish), made = put({ id: newId(), who: old.who, name: again(old), photo: old.food, drink: old.isDrink, course: old.course, homemade: true, says: "you asked, so I made it. come over before it's gone", bites: [], talk: [] });
  made.madeFor = [...ticket.who];
  world.tickets = world.tickets.filter((t) => t !== ticket);
  if (ticket.who.includes("me")) world.wishes.unshift({ id: newId(), place: null, dish: made.id, plan: null });
  friendsDo.race(made, { from: 12, gaps: [7, 14], reviews: 1 });
  changed({ served: made.id, wants: true });
  return made;
}
