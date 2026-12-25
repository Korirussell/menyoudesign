import { arrive, lock, sent, nameOf, onward, ending } from "../eat-more/shared.js";
import { likeIt } from "../why-swat/table.js";
import * as sound from "../conversation/sounds.js";
import { onTable, pack, unpack } from "./box.js";
import { table, swats, evening, choose, won, missed } from "./table.js";

async function turnsGold(dish, { pause }) {
  const plate = dish.el.querySelector(".plate"), spin = plate.animate([{ transform: "none" }, { transform: "rotateY(720deg) scale(1.06)" }, { transform: "rotateY(1080deg)" }], { duration: 1100, easing: "ease-in-out" });
  sound.whoosh();
  dish.food.kick(3);
  await pause(560);
  dish.data.gold = true;
  dish.el.classList.add("gold");
  sound.shine();
  navigator.vibrate?.([20, 40, 60]);
  dish.shout("golden!", { x: 195, y: 270 });
  await spin.finished;
}

export async function cook(app, turn) {
  const { until, pause } = turn, { early, late: [sleepy, busy], friends } = app.set.mine, dish = table(app, "mine", { ate: [], after: 0.02 }), [sender] = early;
  dish.busy = true;
  app.tip("You just posted this");
  await pause(1700);
  app.tip("");
  await turnsGold(dish, turn);
  await pause(500);
  sent(app, sender, `${app.words.cookName} got the golden plate`, "Everybody eats or it's gone");
  await until(app.next("Dinner time"));
  await evening(app, dish, turn, early, 2);
  await swats(app, dish, turn);
  await until(app.next("The next morning"));
  await evening(app, dish, turn, friends.filter((who) => !early.includes(who) && who !== sleepy && who !== busy), 15);
  app.tip(`${nameOf(app, sender)} sends ${nameOf(app, sleepy)} leftovers`);
  const el = onTable(dish, "leftovers");
  await pause(900);
  await pack(dish, el, sleepy, turn);
  await pause(900);
  app.tip("");
  await evening(app, dish, turn, [busy], 21);
  await unpack(dish, el, sleepy, turn);
  await won(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until } = turn, { early, late, friends } = app.set.theirs, dish = table(app, "theirs", { ate: early, after: 3, gold: true });
  await lock(app, turn, { hour: dish.data.posted + 3, title: `${dish.host.name} got the golden plate`, body: "Everybody eats or it's gone" });
  await likeIt(app, dish, turn);
  const el = onTable(dish, "leftovers");
  dish.button.hidden = true;
  const lucky = await choose(app, dish, turn, late, "You ate, so you get a box to send"), rest = friends.filter((who) => !dish.ate.includes(who) && who !== lucky);
  await pack(dish, el, lucky, turn);
  sent(app, lucky, "Kori saved you a bite", `It's on ${dish.host.name}'s golden plate`);
  await until(app.next("Wait and see"));
  dish.button.hidden = false;
  await evening(app, dish, turn, rest, 20);
  await unpack(dish, el, lucky, turn);
  await won(app, dish, turn);
  await onward(app, turn, "See it go cold", "group");
}

export async function group(app, turn) {
  const { friends, late } = app.set.theirs, dish = table(app, "theirs", { ate: friends.filter((who) => who !== late[0]), after: 20, gold: true });
  await arrive(dish, turn);
  await missed(app, dish, turn);
  dish.el.classList.remove("gold");
  sound.thud();
  dish.line("the gold is gone till next week");
  await turn.pause(1300);
  ending(app, app.version.last);
}
