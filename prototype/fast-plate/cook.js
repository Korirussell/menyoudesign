import { sent, onward } from "../eat-more/shared.js";
import { table, crash, toy, oneSwat, later } from "./race.js";
import { result } from "./result.js";

export async function cook(app, turn) {
  const { pause, until } = turn, { fast, slow } = app.words.plans, dish = table(app, "mine", { asleep: false }), quick = app.version.id === "fast";
  dish.busy = true;
  app.tip("Ready? The clock starts when you post");
  await until(app.next("Post it"));
  app.tip("");
  dish.awaiting();
  dish.startClock();
  sent(app, "ben", `${app.words.cookName} put food up`, "Banana croffle. The clock's running");
  toy(app, dish, turn);

  if (quick) {
    await crash(dish, turn, fast);
    await pause(200);
    dish.busy = true;
    await dish.finish(pause, 0.6);
    await pause(900);
    await result(app, dish, turn);
  } else {
    await crash(dish, turn, slow);
    await pause(900);
    await oneSwat(app, dish, turn);
    await until(app.next("An hour later"));
    dish.busy = true;
    dish.clock.hide();
    await app.pass(dish, 1.1, turn);
    app.toast("After an hour the clock goes away");
    await until(app.next("The next morning"));
    await later(app, dish, turn, dish.missing, 15);
    await dish.finish(pause);
    await pause(700);
    app.toast("Still a clean plate. Nobody sees how long it took");
    await pause(1500);
  }
  await onward(app, turn, "Now be the friend", "friend");
}
