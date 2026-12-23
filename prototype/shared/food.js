import { SOURCES } from "./data.js";
import { LATER } from "./flags.js";

const VERB = { cooked: "making", dorm: "making" };
export const ateOut = (source) => SOURCES.some((x) => x.id === source && x.eatenOut);
export const hasCard = (source) => LATER || ateOut(source);
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

export const sourceView = (id) => ({ id, name: (SOURCES.find((x) => x.id === id) || { name: "" }).name, homemade: LATER && id === "cooked", plain: hasCard(id) && id !== "cooked" });

export function timesMade(posts, post) {
  const at = posts.indexOf(post);
  return 1 + posts.filter((p, i) => p.who === post.who && p.food === post.food && (p.mins > post.mins || (p.mins === post.mins && i > at))).length;
}

export const timesLine = (n, { food, source }) => (n === 1 ? "First" : ordinal(n)) + " time " + (VERB[source] || "having") + " " + food;

export function foodCounts(posts) {
  const counts = {};
  for (const p of posts) counts[p.food] = (counts[p.food] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

export function foodNamed(dish, posts, guess) {
  const known = foodCounts(posts).map(([food]) => food).sort((a, b) => b.length - a.length);
  return known.find((food) => dish.toLowerCase().includes(food.replace(/s$/, ""))) || guess;
}

const ASK = { cooked: "How did you make it?", dorm: "What's the hack?", takeout: "Where's it from?", dining: "Which dining hall?" };
export const recipeQuestion = (source) => ASK[source];

const ASK_FRIEND = { cooked: "Ask how they made it", dorm: "Ask for the hack", takeout: "Ask where it's from", dining: "Ask which dining hall" };
export const askFriend = (source) => ASK_FRIEND[source];

const AGAIN = { takeout: "Order again", dining: "Get it again" };
export const verdictsFor = (source) => [["again", AGAIN[source] || AGAIN.takeout], ["skip", "Skip"]];
export const verdictName = (id, source) => (verdictsFor(source).find((v) => v[0] === id) || [null, ""])[1];

export const cardName = (source) => ({ takeout: "Order card", dining: "Dining hall card" }[source] || "Recipe card");

export const agoText = (ago) => (["now", "yesterday", "just for you"].includes(ago) ? ago : ago + " ago");

export const spotKey = (place) => place.trim().toLowerCase().replace(/^the /, "").replace(/\s+/g, " ");
