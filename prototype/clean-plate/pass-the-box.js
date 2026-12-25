import { arrive, lock, sent, nameOf, onward, ending } from "../eat-more/shared.js";
import { onTable, pack, unpack, sendHome } from "./box.js";
import { table, swats, choose, won, missed } from "./table.js";

const HOP = 2.5;

async function hop(app, dish, turn, el, who) {
  await pack(dish, el, who, turn);
  await app.pass(dish, dish.hours + HOP, turn);
  app.tip("");
  await unpack(dish, el, who, turn, dish.missing.length > 1);
}

async function theRest(app, dish, turn, el) {
  while (dish.missing.length) {
    const from = dish.ate.at(-1), [to] = dish.missing;
    app.tip(`${from === "you" ? "You pass" : `${nameOf(app, from)} passes`} it to ${nameOf(app, to)}`);
    await hop(app, dish, turn, el, to);
  }
  app.tip("");
}

export async function cook(app, turn) {
  const { until } = turn, dish = table(app, "mine", { ate: [], after: 1 }), el = onTable(dish, "leftovers");
  await turn.pause(500);
  const first = await choose(app, dish, turn, app.set.mine.late, "One box goes around. Who's first?");
  await pack(dish, el, first, turn);
  sent(app, first, `${app.words.cookName} passed you leftovers`, "Eat your bite, then pass it on");
  await until(app.next(`${nameOf(app, first)} opens it`));
  await unpack(dish, el, first, turn, true);
  await hop(app, dish, turn, el, dish.missing[0]);
  await swats(app, dish, turn);
  await until(app.next("Keep it going"));
  dish.busy = true;
  await theRest(app, dish, turn, el);
  await won(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { early, late } = app.set.theirs, dish = table(app, "theirs", { ate: early, after: 8 }), el = onTable(dish, "you"), from = early.at(-1);
  dish.button.hidden = true;
  await lock(app, turn, { hour: dish.data.posted + 8, title: `${nameOf(app, from)} passed you leftovers`, body: "Eat your bite, then pass it on" });
  await arrive(dish, turn);
  dish.busy = true;
  app.tip("Your turn. Tap the box");
  await turn.until(new Promise((yes) => { el.onclick = yes; }));
  app.tip("");
  await unpack(dish, el, "you", turn, true);
  const next = await choose(app, dish, turn, late, "Who gets it next?");
  await hop(app, dish, turn, el, next);
  await theRest(app, dish, turn, el);
  dish.button.hidden = false;
  await won(app, dish, turn);
  await onward(app, turn, "See it go cold", "group");
}

export async function group(app, turn) {
  const { friends, late: [stuck] } = app.set.mine, dish = table(app, "mine", { ate: friends.filter((who) => who !== stuck), after: 17 }), el = onTable(dish, "leftovers");
  await arrive(dish, turn);
  dish.busy = true;
  await pack(dish, el, stuck, turn);
  dish.food.pieces[stuck].to = 1;
  await app.pass(dish, 23.8, turn);
  sendHome(el);
  el.querySelector("b").textContent = "1 bite";
  await missed(app, dish, turn);
  ending(app, app.version.last);
}
