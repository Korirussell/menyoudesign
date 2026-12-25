import { cookDish, deesDish, flicking, onward, sent, lock, nameOf, ending } from "./shared.js";
import { stack } from "../why-swat/scenes.js";
import { byPower } from "./hard-flick.js";

async function clean(app, dish, turn, last) {
  dish.busy = true;
  await dish.fetched(last, turn.pause);
  await dish.finish(turn.pause);
  await turn.pause(1500);
  await stack(app, dish, turn);
}

export async function cook(app, turn) {
  const { until, pause, aside } = turn, last = app.set.missing.mine, name = nameOf(app, last);
  const dish = cookDish(app, { sitting: app.set.mine.filter((w) => w !== last && !app.set.munching.includes(w)), munching: app.set.munching.filter((w) => w !== last) });
  dish.sleeper(app.people[last]).classList.add("asking");
  dish.line(`only ${name} is missing`);
  const hint = `Flick somebody at ${name}`;
  const refill = () => {
    if (dish.busy) return;
    if (!dish.eating.size) for (const who of [...dish.swatted]) dish.unshoo(who);
    app.tip(hint);
  };
  flicking(app, dish, turn, { hint, ...byPower(app, dish), after: refill });
  const usual = dish.onHead;
  await until(new Promise((hit) => {
    dish.missing.onclick = () => app.tip(`${name} hasn't eaten. Flick somebody over there`);
    dish.onHead = (who, flick) => {
      if (dish.busy) return;
      if (!dish.eating.has(who) || !dish.aims(who, flick)) return usual(who, flick);
      app.tip("");
      dish.busy = true;
      aside(dish.crash(who, pause).then(() => hit(who)));
    };
  }));
  await until(dish.cookSays(`go get ${name}!`));
  const [by] = [...dish.swatted].slice(-1);
  dish.line(`${nameOf(app, by)} is getting ${name}`);
  sent(app, last, `${nameOf(app, by)} just landed on you`, `${app.words.cookName}'s banana croffle is one chomp from clean`);
  await until(app.next(`${name} shows up`));
  dish.line(`${nameOf(app, by)} got ${name}`);
  await clean(app, dish, turn, last);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until, pause } = turn, rest = app.set.theirs.filter((w) => w !== "you"), dish = deesDish(app, { chomps: rest, after: 4 }), { name } = dish.host;
  dish.sleeper(app.me);
  await lock(app, turn, { hour: dish.data.posted + 4, title: "Ben just landed on you", body: `${name}'s strawberry cake is one chomp from clean` });
  dish.busy = true;
  await pause(500);
  await dish.crash("ben", pause);
  await until(dish.cookSays("go get Kori!"));
  await dish.coughUp(pause);
  dish.line("one bite from clean");
  app.tip("One tap to chomp, same as always");
  await until(new Promise((yes) => { dish.onChomp = yes; }));
  dish.onChomp = null;
  app.tip("");
  await clean(app, dish, turn, "you");
  await onward(app, turn, "See what the group sees", "group");
}

export async function group(app, turn) {
  const { until, pause } = turn, last = app.set.missing.theirs, by = last === "ben" ? "you" : "ben", dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== last), after: 5 }), name = nameOf(app, last);
  dish.sleeper(app.people[last]);
  await pause(900);
  dish.busy = true;
  await dish.crash(by, pause);
  await until(dish.cookSays(`go get ${name}!`));
  await dish.coughUp(pause);
  dish.line(`${nameOf(app, by)} ${by === "you" ? "are" : "is"} getting ${name}`);
  await until(app.next(`${name} shows up`));
  await clean(app, dish, turn, last);
  ending(app, app.version.last);
}

