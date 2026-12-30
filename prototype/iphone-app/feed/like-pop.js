import { make, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { heart } from "../core/heart.js";

const POPS = 900, BITES = 330;

export function popHeart(el, e) {
  const edge = el.getBoundingClientRect(), zoom = app.zoom(), x = e.detail ? e.clientX : edge.left + edge.width / 2, y = e.detail ? e.clientY : edge.top + edge.height / 2;
  const pop = make(`<span class="likepop" style="left:${(x - edge.left) / zoom}px;top:${(y - edge.top) / zoom}px">${heart({ eaten: true }, 128)}</span>`);
  el.append(pop);
  setTimeout(() => { pop.innerHTML = heart({ eaten: true, cut: "chomped" }, 128); }, still() ? 0 : BITES);
  setTimeout(() => pop.remove(), POPS);
}
