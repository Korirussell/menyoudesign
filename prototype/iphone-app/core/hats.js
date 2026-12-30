export const HATS = {
  classic: { name: "Classic", colour: "#FFFFFF", cloths: ["#EFE3CF", "#DDD0E8"] },
  tomato: { name: "Tomato", colour: "#F4B9B3", cloths: ["#F0B4CB", "#F0B09A"] },
  mango: { name: "Mango", colour: "#F7DA92", cloths: ["#F4D888", "#EFC27E"] },
  matcha: { name: "Matcha", colour: "#C6E0BE", cloths: ["#C5D5A8", "#DADB9E"] },
  blueberry: { name: "Blueberry", colour: "#86B3DE", cloths: ["#AFCFE8", "#A8D3CE"] },
  plum: { name: "Plum", colour: "#C3A6DC", cloths: ["#D5C4E6", "#CBB6DC"] },
  pepper: { name: "Pepper", colour: "#8A8A8A", cloths: ["#CBC6C0", "#BCC4CE"] }
};
export const PLAIN = "#EFE3CF", GOLD = "#F4D888";

const PUFF = "M8.5 25C2.5 24.5 1 15.5 6 12.2C4.6 5.6 12.4 2 17 5.6C19.2 0.8 27.6 0.6 28.6 5.8C33.6 3 40.4 8 36.4 14C40 18.6 36.6 25 31.5 25Z";
const FOLDS = "M14.5 24C13.4 19 14.2 14 16.6 10.6M25.5 24C26.6 19 25.8 14 23.4 10.6";
const BAND = "M8.5 23.5H31.5L30.6 32.6Q20 35 9.4 32.6Z";

export const hatSvg = (hat) => `<svg class="hat" viewBox="0 0 40 36" fill="none" stroke="#1A1A1A" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${PUFF}" fill="${(HATS[hat] || HATS.classic).colour}"/><path d="${FOLDS}" stroke-width="1"/><path d="${BAND}" fill="#FFF"/></svg>`;
