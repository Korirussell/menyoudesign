import { mine, theirs, arrive, likeIt, swatting, nameOf, listed } from "./table.js";
import { askWhy } from "./ask.js";
import { ending } from "./scenes.js";
import { sent, lock } from "../hot-plate/notes.js";

export async function cook(app, turn) {
  const { until } = turn, dish = mine(app);
  let first;
  const done = new Promise((yes) => { first = yes; });
  swatting(app, dish, turn, async (who) => {
    const name = nameOf(app, who);
    let undone = false;
    app.oops(`Shooed ${name} · the chomp still counts`, () => { undone = true; app.closeAsk?.(); dish.unshoo(who); });
    const line = await until(askWhy(app, name));
    app.oops("");
    if (undone || line === null) return;
    if (line) await until(dish.cookSays(line));
    sent(app, who, `${app.words.cookName} shooed you off the banana croffle`, line ? "Tap to hear why" : "No reason given");
    first(who);
  });
  await until(done);
  await until(app.next("Now be the friend"));
  app.play("friend");
}

export async function friend(app, turn) {
  const { pause, until } = turn, dish = theirs(app), { name } = dish.host;
  await likeIt(app, dish, turn);
  await until(app.next("2 hours later"));
  await lock(app, turn, { hour: dish.data.posted + 2.5, title: `${name} shooed you off the strawberry cake`, body: "Tap to hear why" });
  dish.warmth(2.5);
  app.clock(dish.data.posted + 2.5);
  dish.swatted.add("you");
  dish.mark("you");
  dish.busy = true;
  await pause(400);
  await until(dish.cookSays(app.words.shooed.you));
  dish.busy = false;
  app.toast(`${name} shooed you · your chomp still counts`);
  dish.onHead = (who) => { if (!dish.busy) turn.aside(who === "you" ? dish.cookSays(app.words.shooed.you) : dish.hear(who, dish.said[who])); };
  await pause(2400);
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { pause, until } = turn, shooed = app.set.theirs.filter((w) => app.words.shooed[w] && w !== "you"), dish = theirs(app, { after: 3 }), { name } = dish.host;
  for (const who of shooed) { dish.swatted.add(who); dish.mark(who); }
  dish.line(`${name} shooed ${listed(shooed.map((w) => nameOf(app, w)))}`);
  await arrive(dish, turn);
  let heard;
  const first = new Promise((yes) => { heard = yes; });
  dish.onHead = (who) => {
    if (dish.busy) return;
    app.tip("");
    turn.aside((async () => {
      dish.busy = true;
      try { await (dish.swatted.has(who) ? dish.cookSays(app.words.shooed[who]) : dish.hear(who, dish.said[who])); } finally { dish.busy = false; }
      if (dish.swatted.has(who)) heard();
    })());
  };
  app.tip(`Tap a face with a spatula to hear ${name}`);
  await until(first);
  await until(app.next("Later, everyone ate"));
  dish.busy = true;
  await dish.everyone(pause);
  app.toast(`Everyone ate, even the ones ${name} shooed`);
  await pause(2600);
  ending(app, "The person who chomped never has to do anything. They just get talked to.");
}
