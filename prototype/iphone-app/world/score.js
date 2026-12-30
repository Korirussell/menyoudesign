import { world, changed, friendsDo } from "./world.js";
import { short, tear, unwish } from "./orders.js";

const POSTS_AFTER = 18, PLAIN = /^(the|and|with|way|too|much|from|day|two|this|for)$/;
const words = (text) => text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !PLAIN.test(w));

export function openWishes() {
  const orders = world.tickets.filter((t) => t.who.includes("me") && world.dish(t.dish)).map((t) => ({ key: t.id, ticket: t, dish: world.dish(t.dish), place: null }));
  const places = world.wishes.map((w) => ({ key: w.id, wish: w, dish: world.dish(w.dish), place: w.place }));
  return [...places, ...orders].map((w) => ({ ...w, isWish: true, from: w.dish?.who || null, name: w.place || short(w.dish) }));
}
export const wishBy = (key) => openWishes().find((w) => w.key === key);

export function looksLike({ name, things }) {
  const place = things.find((t) => t.kind === "place")?.name.toLowerCase(), said = words(name);
  return openWishes().find((w) => (place && w.place?.toLowerCase() === place) || (w.dish && !(place && w.place) && said.some((word) => words(w.dish.name).includes(word))));
}

export const worth = (who) => 1 + who.length;
export function finish(key, who = []) {
  const done = wishBy(key), points = worth(who), all = new Set(["me", ...who, ...(done.from ? [done.from] : [])]);
  if (done.ticket) { done.ticket.who = done.ticket.who.filter((id) => id !== "me"); if (!done.ticket.who.length) tear(done.ticket); } else unwish(done.wish);
  for (const id of all) world.score[id] = (world.score[id] || 0) + points;
  changed({ wants: true });
  return { ...done, who, points };
}

export function friendFinishes(dish, who, told) {
  friendsDo.say(POSTS_AFTER, () => { if (!world.dishes.includes(dish) || !world.friends.includes(who)) return; for (const id of ["me", who]) world.score[id] = (world.score[id] || 0) + 1; changed({ wants: true }); told(); });
}
