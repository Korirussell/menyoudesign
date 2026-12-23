export const lockedRecipe = (p) => !!p.recipe && p.who !== "me" && p.source !== "takeout" && !p.reviews.some((r) => r.who === "me");
export const knownRecipe = (p) => (lockedRecipe(p) ? null : p.recipe);
export const recipeText = (r) => (r ? [r.place, r.text].filter(Boolean).join(" · ") : "");
export const wantsRecipe = (p) => p.who === "me" && p.reviews.length > 0 && !p.recipe;
