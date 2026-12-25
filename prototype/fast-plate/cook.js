import { sent, onward } from "../eat-more/shared.js";
import { table, crash, toy, oneSwat, later } from "./race.js";
import { result } from "./result.js";

export async function cook(app, turn) {
  const { pause, until } = turn, { fast, slow } = app.words.plans, dish = table(app, "mine", { asleep: false }), quick = app.version.id === "fast";
  dish.busy = true;
  await until(app.next("Post it"));
  dish.awaiting();
  dish.startClock();
  sent(app, "ben", `${app.words.cookName} put food up`, "Banana croffle. Come and get it");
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
    await app.pass(dish, 1.1, turn);
    await until(app.next("The next morning"));
    await later(app, dish, turn, dish.missing, 15);
    await dish.finish(pause);
    await pause(700);
    app.toast("Still a clean plate. It just doesn't say how long");
    await pause(1500);
  }
  await onward(app, turn, "Now be the friend", "friend");
}
