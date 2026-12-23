export const LEVELS = new URLSearchParams(location.search).has("levels");
export const AI_RECIPES = new URLSearchParams(location.search).has("ai");
export const LATER = AI_RECIPES || new URLSearchParams(location.search).has("later");
