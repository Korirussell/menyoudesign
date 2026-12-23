import { STARTERS } from "./data.js";

export const MOODS = [["hype", "Hype it"], ["roast", "Roast it"], ["say", "Just say it"]];
const seedOf = (id) => [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) >>> 0;

export function startersFor(post, turn = 0) {
  const own = STARTERS[post.food] || {}, seed = seedOf(post.id) + turn;
  return MOODS.map(([mood, label]) => {
    const lines = [...(own[mood] || []), ...STARTERS.any[mood]];
    return { mood, label, text: lines[(turn < (own[mood] || []).length ? turn : seed) % lines.length] };
  });
}
