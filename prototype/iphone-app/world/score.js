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

const ATE = 0, CAME = 1, IDEAS = 2, COOKED = 3;
const gain = (who, kind, points = 1) => { (world.tally[who] ||= [0, 0, 0, 0])[kind] += points; };
export const scoreOf = (who) => (world.tally[who] || []).reduce((sum, points) => sum + points, 0);
export const ranked = () => ["me", ...world.friends].map((who) => ({ who, score: scoreOf(who) })).sort((a, b) => b.score - a.score || (a.who === "me") - (b.who === "me"));
export function chasing(who) {
  const table = ranked(), at = table.findIndex((row) => row.who === who), next = table[at - 1], behind = next && next.score - table[at].score;
  return !next ? "Top of your friends" : behind ? `${behind} behind ${world.name(next.who)}` : `Tied with ${world.name(next.who)}`;
}
export function cameAlong(who, crew) { gain(who, CAME, crew.length); for (const id of crew) gain(id, CAME); }

export function finish(key, who = []) {
  const done = wishBy(key), points = 1 + who.length;
  if (done.ticket) { done.ticket.who = done.ticket.who.filter((id) => id !== "me"); if (!done.ticket.who.length) tear(done.ticket); } else unwish(done.wish);
  gain("me", ATE);
  if (who.length) cameAlong("me", who);
  if (done.from) gain(done.from, IDEAS);
  if (done.dish) done.dish.finishedBy = [...(done.dish.finishedBy || []), "me"];
  changed({ wants: true });
  return { ...done, who, points };
}

export function friendFinishes(dish, who, told) {
  friendsDo.say(POSTS_AFTER, () => { if (!world.dishes.includes(dish) || !world.friends.includes(who)) return; gain("me", COOKED); gain(who, ATE); changed({ wants: true }); told(); });
}
