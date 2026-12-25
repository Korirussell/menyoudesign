import { make } from "../conversation/dom.js";
import { took } from "./clock.js";

export function timeCard(dish, top, seconds, more) {
  const [number, unit] = took(seconds).split(" "), el = make(`<section class="time-card"><small></small><b></b><p></p></section>`);
  el.querySelector("small").textContent = top;
  el.querySelector("b").append(number, Object.assign(document.createElement("i"), { textContent: unit }));
  el.querySelector("p").textContent = more;
  dish.el.append(el);
}

export async function result(app, dish, { pause }, first) {
  const { best } = app.words, time = dish.clock.final, gold = time < best;
  if (gold) await dish.turnGold(pause);
  timeCard(dish, gold ? "fastest plate this week" : "eaten in", time, gold ? `The old best was ${took(best)}. It stays gold until somebody beats it.` : `This week's gold is ${took(best)}. ${first}`);
  await pause(1600);
}
