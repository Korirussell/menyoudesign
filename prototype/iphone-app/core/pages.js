import { make } from "./dom.js";

const layer = () => document.getElementById("full");

export function showPage(name, { white = false } = {}) {
  const el = make(`<section class="fullpage ${name}${white ? " night" : ""}"></section>`);
  layer().append(el);
  paint();
  return el;
}
export function dropPage(el) { el.remove(); paint(); }
export const isPageOpen = () => layer().childElementCount > 0;
export function paint() {
  const last = layer().lastElementChild;
  document.getElementById("statusbar").classList.toggle("white", !!last?.classList.contains("night"));
}
