import { mine, theirs, arrive, likeIt, nameOf } from "../why-swat/table.js";
import { hush } from "../conversation/talk.js";
import { sent, lock } from "../hot-plate/notes.js";
import { ending } from "../why-swat/scenes.js";
import { Flicked } from "./flicked.js";
import { pill } from "./pill.js";

export const cookDish = (app, more = {}) => mine(app, { ...more, kind: Flicked });
export const deesDish = (app, more = {}) => theirs(app, { ...more, kind: Flicked });
export const picker = (lines) => { let at = 0; return () => lines[at++ % lines.length]; };

export function flicking(app, dish, turn, { hint = "Flick a face to shoo them off your plate", power = (flick) => ({ ...flick, power: 1 }), label, talk, note, after }) {
  const { until, pause, aside } = turn;
  let open = null, first;
  const once = new Promise((yes) => { first = yes; });
  app.tip(hint);
  dish.onHead = (who, flick) => {
    if (dish.busy) return;
    if (!dish.eating.has(who)) return aside(dish.hear(who, dish.said[who]));
    open?.finish();
    app.tip("");
    aside((async () => {
      const how = power(flick), name = nameOf(app, who);
      dish.busy = true;
      const chip = (open = pill(app, dish, label(name, how)));
      let undone = false;
      chip.over.then((out) => { undone = Boolean(out.undone); if (undone) { hush(); dish.sendHost(); } });
      await dish.fly(who, pause, how);
      if (!undone) await until(talk(dish, who, how));
      dish.busy = false;
      chip.wait();
      const out = await until(chip.over);
      if (open === chip) open = null;
      if (out.undone) return dish.unshoo(who);
      if (out.line) { dish.busy = true; await until(dish.cookSays(out.line)); dish.busy = false; }
      sent(app, who, ...note(app.words.cookName, how));
      first(who);
      after?.();
    })());
  };
  return once;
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
  await turn.pause(400);
}

export async function looking(app, turn, { shooed, line, hint, show, last }) {
  const { until, pause, aside } = turn, dish = deesDish(app, { after: 3 });
  dish.swatted.add(shooed);
  dish.mark(shooed);
  dish.line(line);
  await arrive(dish, turn);
  let seen;
  const once = new Promise((yes) => { seen = yes; });
  app.tip(hint);
  dish.onHead = (who) => {
    if (dish.busy) return;
    app.tip("");
    aside((async () => {
      dish.busy = true;
      try { await until(who === shooed ? show(dish) : dish.hear(who, dish.said[who])); } finally { dish.busy = false; }
      if (who === shooed) seen();
    })());
  };
  await until(once);
  await pause(300);
  await until(app.next("That's all of it"));
  dish.onHead = null;
  ending(app, last);
}

export { sent, lock, nameOf, ending };
