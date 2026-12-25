import { mine, theirs, arrive, likeIt, swatting, nameOf, shoosOf } from "./table.js";
import { stack, ending } from "./scenes.js";

async function clean(app, dish, { pause }) {
  dish.busy = true;
  await dish.everyone(pause);
  dish.print();
  dish.line("fought-over plate");
  await pause(1900);
}

export async function cook(app, turn) {
  const { until } = turn, dish = mine(app);
  let first;
  const once = new Promise((yes) => { first = yes; });
  swatting(app, dish, turn, async (who) => {
    app.toast(`${nameOf(app, who)} leaves a mark on the plate`);
    await turn.pause(500);
    first();
  });
  await until(once);
  await until(app.next("Later, everyone ate"));
  await clean(app, dish, turn);
  await stack(app, dish, turn, { fought: true });
  await until(app.next("Now be the friend"));
  app.play("friend");
}

export async function friend(app, turn) {
  const { pause, until } = turn, dish = theirs(app);
  await likeIt(app, dish, turn);
  await until(app.next("Later, everyone ate"));
  dish.swatted.add("you");
  dish.mark("you");
  app.toast(`${dish.host.name} shooed you while you were away`);
  await pause(1300);
  await clean(app, dish, turn);
  await stack(app, dish, turn, { fought: true });
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { pause, until } = turn, dish = theirs(app, { after: 6 });
  for (const who of app.set.theirs.filter((w) => app.words.shooed[w] && w !== "you")) { dish.swatted.add(who); dish.mark(who); }
  await arrive(dish, turn);
  app.toast(`${dish.host.name} shooed ${shoosOf(app, dish)}`);
  await pause(1800);
  await until(app.next("Later, everyone ate"));
  await clean(app, dish, turn);
  await stack(app, dish, turn, { fought: true });
  ending(app, "The payoff comes at the end, and only if everybody eats. One missing friend and there's nothing to see.");
}
