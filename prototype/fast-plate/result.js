import { make } from "../conversation/dom.js";
import { shown } from "./clock.js";

const ago = (seconds) => (seconds < 1.5 ? "1 second" : `${Math.round(seconds)} seconds`);

export async function result(app, dish, { pause }, first) {
  const { best } = app.words, time = dish.clock.final, gold = time < best;
  if (gold) await dish.turnGold(pause);
  const el = make(`<section class="time-card"><small></small><b></b><p></p></section>`);
  el.querySelector("small").textContent = gold ? "fastest plate this week" : "clean plate";
  el.querySelector("b").textContent = shown(time, true);
  el.querySelector("p").textContent = gold ? `The old best was ${shown(best)}. It stays gold until somebody beats it.` : `${ago(time - best)} off this week's gold. ${first}`;
  dish.clock.hide();
  dish.el.append(el);
  await pause(1600);
}
