import { cookDish, deesDish, onward, clean, sent, lock, nameOf, arrive, ending } from "./shared.js";

export async function cook(app, turn) {
  const { until, pause } = turn, last = app.set.missing.mine, name = nameOf(app, last);
  const dish = cookDish(app, { munching: app.set.munching.filter((w) => w !== last), sitting: app.set.mine.filter((w) => w !== last && !app.set.munching.includes(w)) });
  const face = dish.sleeper(app.people[last]);
  face.classList.add("asking");
  dish.line(`only ${name} hasn't eaten`);
  app.tip(`${name} hasn't eaten. Tap to dunk`);
  dish.onHead = (who) => { if (!dish.busy) app.tip(`${nameOf(app, who)} is eating. Get ${name}`); };
  await until(new Promise((yes) => { face.onclick = yes; }));
  app.tip("");
  dish.busy = true;
  await dish.dunk(app.people[last], pause);
  dish.line(`${name} got dunked`);
  sent(app, last, `${app.words.cookName} dunked your face in banana croffle`, "Now chomp it for real");
  await until(app.next(`${name} chomps it`));
  await clean(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until, pause } = turn, dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== "you"), after: 4 }), { name } = dish.host;
  dish.sleeper(app.me);
  await lock(app, turn, { hour: dish.data.posted + 4, title: `${name} dunked your face in strawberry cake`, body: "Now chomp it for real" });
  await arrive(dish, turn);
  dish.busy = true;
  await dish.dunk(app.me, pause);
  app.tip("One tap to chomp it for real");
  await until(new Promise((yes) => { dish.onChomp = yes; }));
  dish.onChomp = null;
  app.tip("");
  await clean(app, dish, turn);
  await onward(app, turn, "See what the group sees", "group");
}

export async function group(app, turn) {
  const { until, pause } = turn, last = app.set.missing.theirs, name = nameOf(app, last), dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== last), after: 5 });
  dish.sleeper(app.people[last]);
  await arrive(dish, turn);
  dish.busy = true;
  await dish.dunk(app.people[last], pause);
  dish.line(`Dee dunked ${name}`);
  await until(app.next(`${name} chomps it`));
  await clean(app, dish, turn);
  ending(app, app.version.last);
}
