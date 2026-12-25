import { mine, theirs, arrive, likeIt, nameOf } from "../why-swat/table.js";
import { stack, ending } from "../why-swat/scenes.js";
import { sent, lock } from "../hot-plate/notes.js";
import { Messy } from "./messy.js";

export const cookDish = (app, more = {}) => mine(app, { ...more, kind: Messy });
export const deesDish = (app, more = {}) => theirs(app, { ...more, kind: Messy });

export async function busily(dish, work) {
  dish.busy = true;
  try { return await work(); } finally { dish.busy = false; }
}

export function aimed(app, dish, turn, { hint, does }) {
  return new Promise((first) => {
    const go = (who) => {
      if (dish.busy || !dish.ate.includes(who)) return;
      app.tip("");
      turn.aside(busily(dish, () => does(who)).then((over) => { if (over !== false) first(who); }));
    };
    app.tip(hint);
    dish.onHead = go;
    dish.throwing(go);
  });
}

export async function onward(app, turn, label, side) {
  await turn.until(app.next(label));
  app.play(side);
}

export async function noted(app, turn, dish, title, body) {
  await likeIt(app, dish, turn);
  await turn.until(app.next("2 hours later"));
  await lock(app, turn, { hour: dish.data.posted + 2.5, title, body });
  dish.warmth(2.5);
  app.clock(dish.data.posted + 2.5);
  dish.busy = true;
  await turn.pause(500);
}

export async function watching(app, turn, { line, hint, show, set = () => {} }) {
  const dish = deesDish(app, { after: 3 });
  dish.line(line);
  await arrive(dish, turn);
  set(dish);
  app.tip(hint);
  await turn.until(new Promise((seen) => {
    dish.onHead = (who) => {
      if (dish.busy) return;
      app.tip("");
      turn.aside(busily(dish, () => (who === "ben" ? show(dish) : dish.hear(who, dish.said[who]))).then(() => { if (who === "ben") seen(); }));
    };
  }));
  await turn.until(app.next("That's all of it"));
  dish.onHead = null;
  ending(app, app.version.last);
}

export async function clean(app, dish, turn) {
  dish.busy = true;
  await dish.everyone(turn.pause);
  await turn.pause(1500);
  await stack(app, dish, turn);
}

export { sent, lock, nameOf, arrive, ending };
