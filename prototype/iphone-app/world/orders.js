import { world, changed, newId, put, friendsDo } from "./world.js";
import { times } from "../together/times.js";
import { PLACES } from "./places.js";

const COOKS_AFTER = 14, FIRST_IN = 4, APART = 6, YES = ["I'm in!", "yes, starving", "say less"], REPLIES = ["ok bet", "got you", "see you there"];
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
export function cooking(ticket, isCooking, day = null) { Object.assign(ticket, { isCooking, day }); changed({ wants: true }); }

export function wish(place, { dish = null } = {}) { if (!wishFor(place)) world.wishes.unshift({ id: newId(), place, dish: dish?.id || null, plan: null }); changed({ wants: true }); }
export function unwish(held) { world.wishes = world.wishes.filter((w) => w !== held); changed({ wants: true }); }

export function plan(place, day, time, answered) {
  const held = wishFor(place), who = wantersOf(place);
  held.plan = { day, who, time, askedAt: Date.now(), nudged: [], lines: [], came: [], get isOn() { return this.came.length === this.who.length; } };
  changed({ wants: true });
  who.forEach((friend, i) => friendsDo.say(FIRST_IN + i * APART, () => { if (!held.plan || wishFor(place) !== held) return; held.plan.came.push(friend); held.plan.lines.push({ who: friend, words: YES[i % YES.length] }); changed({ wants: true }); answered?.(friend); }));
}

export function friendWants(place, told) {
  const who = world.friends.find((id) => id === "tre" || id === "ben");
  if (!who) return;
  friendsDo.say(COOKS_AFTER, () => { if (!wishFor(place) || wantersOf(place).length) return; world.wanters[place] = [who]; world.unseen++; changed({ wants: true }); told(who); });
}

export const hang = (dish) => dish.things.push({ kind: "order", who: dish.madeFor, x: 0.48, y: 0.42, turn: 7 });

export function serveOrder(ticket) {
  const old = world.dish(ticket.dish), made = put({ id: newId(), who: old.who, name: again(old), photo: old.food, drink: old.isDrink, course: old.course, homemade: true, says: "you asked, so I made it. come over before it's gone", bites: [], talk: [] });
  made.madeFor = [...ticket.who];
  hang(made);
  world.tickets = world.tickets.filter((t) => t !== ticket);
  if (ticket.who.includes("me")) world.wishes.unshift({ id: newId(), place: null, dish: made.id, plan: null });
  friendsDo.race(made, { from: 12, gaps: [7, 14], reviews: 1 });
  changed({ served: made.id, wants: true });
  return made;
}

export function callOff(held) { held.plan = null; changed({ wants: true }); }
export function planTime(held, time) { held.plan.time = time; changed({ wants: true }); }
export function nudge(held, who) { held.plan.nudged.push(who); changed({ wants: true }); }
export function tellThem(held, words) {
  const { plan: now } = held, sent = now.lines.filter((line) => line.who === "me").length;
  now.lines.push({ who: "me", words });
  changed({ wants: true });
  const from = now.came[sent % now.came.length];
  if (from) friendsDo.say(3, () => { if (held.plan !== now) return; now.lines.push({ who: from, words: REPLIES[sent % REPLIES.length] }); changed({ wants: true }); });
}

export function planAtHome(dish) {
  const held = world.wishes.find((w) => w.dish === dish.id && !w.place) || { id: newId(), place: null, dish: dish.id };
  held.plan ||= { day: "Tonight", who: [dish.who, ...dish.madeFor.filter((who) => who !== "me")], time: null, nudged: [], lines: [{ who: dish.who, words: "door's open!" }], came: [dish.who], isOn: true };
  return held;
}
