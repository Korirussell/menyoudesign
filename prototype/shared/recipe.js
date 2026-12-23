export const recipeText = (r) => (r ? [r.place, r.text].filter(Boolean).join(" · ") : "");
export const wantsRecipe = (p) => p.who === "me" && !p.recipe && p.reviews.length + p.askedBy.length > 0;

const sentence = (t) => t[0].toUpperCase() + t.slice(1);
export const stepsFrom = (text) => text.split(/[.!?]+\s+|[.!?]+$|,?\s+then\s+|\n+/).map((t) => t.trim()).filter(Boolean).map(sentence);

const same = (a, b) => a.t.trim().toLowerCase() === b.t.trim().toLowerCase();
export const mergeParts = (known, heard) => [
  ...known.map((k) => { const h = heard.find((x) => same(x, k)); return h && h.amount ? { ...k, amount: h.amount } : k; }),
  ...heard.filter((h) => !known.some((k) => same(k, h)))
];

export const written = (parts) => parts.filter((x) => x.t.trim());

export function shoppingList(parts, { ticked = [], removed = [], added = [] } = {}) {
  const list = [...written(parts), ...added].filter((x, i, all) => !removed.includes(x.t) && all.findIndex((y) => same(x, y)) === i);
  return list.map((x) => ({ t: x.t, amount: x.amount, got: ticked.includes(x.t) }));
}
