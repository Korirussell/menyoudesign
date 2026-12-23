export const HATS = [["classic", "#FFFFFF"], ["tomato", "#F4B9B3"], ["mango", "#F7DA92"], ["matcha", "#C6E0BE"], ["blueberry", "#86B3DE"], ["pepper", "#5A5A5A"]];
export const hatColor = (id) => (HATS.find((h) => h[0] === id) || HATS[0])[1];
