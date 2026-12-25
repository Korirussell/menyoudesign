import { mine, theirs, arrive, likeIt, swatting, nameOf, listed } from "./table.js";
import { ending } from "./scenes.js";

export async function cook(app, turn) {
  const { until } = turn, dish = mine(app);
  let first;
  const once = new Promise((yes) => { first = yes; });
  swatting(app, dish, turn, async (who) => {
    app.toast(`Caught ${nameOf(app, who)} · the chomp still counts`);
    await turn.pause(500);
    first();
  });
  await until(once);
  await turn.pause(1800);
  app.tip("That's it. No note goes out");
  await until(app.next("Now be the friend"));
  app.play("friend");
}

export async function friend(app, turn) {
  const { pause, until } = turn, dish = theirs(app), { name } = dish.host;
  await likeIt(app, dish, turn);
  await until(app.next("The next day"));
  await app.pass(dish, 19, turn);
  dish.swatted.add("you");
  dish.mark("you");
  dish.heads.you.kick({ y: -500, r: 400 });
  dish.line(`${name} caught you`);
  app.tip("You only see this if you scroll back here");
  await pause(3200);
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { pause } = turn, dish = theirs(app, { after: 3 }), caught = app.set.theirs.filter((w) => app.words.shooed[w] && w !== "you");
  for (const who of caught) { dish.swatted.add(who); dish.mark(who); }
  dish.line(`${dish.host.name} caught ${listed(caught.map((w) => nameOf(app, w)))}`);
  await arrive(dish, turn);
  await pause(2000);
  await turn.until(app.next("That's all of it"));
  ending(app, "The smallest one to build. It's a nice little joke, but it doesn't bring anybody back.");
}
