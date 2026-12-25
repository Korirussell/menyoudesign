import { arrive, lock, sent } from "../eat-more/shared.js";
import { table, crash, toy } from "./race.js";
import { result } from "./result.js";

async function yours(app, dish, turn) {
  const { pause, until } = turn, bite = dish.bitten();
  app.tip("Tap to chomp. Hold to devour, one a day");
  await arrive(dish, turn);
  const how = await until(bite);
  app.tip("");
  if (how === "chomp") {
    await dish.chomp("you", pause);
    return () => {};
  }
  await dish.devour("you", pause);
  dish.button.classList.add("used");
  return () => sent(app, dish.data.who, `${app.words.cookName} devoured your cake`, "You got today's only Devour");
}

export async function friend(app, turn) {
  const { pause, until } = turn, { friend: rest } = app.words.plans, quick = app.version.id === "fast", friends = app.set.theirs, last = rest[0];
  const dish = table(app, "theirs", quick ? { ate: friends.filter((who) => who !== "you" && who !== last), after: 0 } : { ate: friends.filter((who) => who !== "you"), after: 14 });
  if (quick) dish.startClock({ from: 3 });
  await lock(app, turn, { hour: dish.data.posted + dish.hours, title: quick ? `${dish.host.name} put food up` : `One bite left of ${dish.host.name}'s cake`, body: quick ? "Strawberry cake. The clock's running" : "Everybody else ate" });
  const tell = await yours(app, dish, turn);
  toy(app, dish, turn);
  if (quick) await crash(dish, turn, [[last, dish.clock.seconds + 1.4]]);
  else await pause(600);
  dish.busy = true;
  await dish.finish(pause, 0.6);
  await pause(900);
  if (quick) await result(app, dish, turn, `${app.people.ben.name} got the first bite.`);
  tell();
  await until(app.next("Skip to Sunday"));
  app.play("group");
}
