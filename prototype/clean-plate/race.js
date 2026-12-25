import { arrive, sent, lock, onward, ending } from "../eat-more/shared.js";
import { onTable, pack, unpack } from "./box.js";
import { table, swats, evening, choose, won, missed } from "./table.js";

const MORNING = 15, LATE = 21, LAST = 23.8;

async function boxed(app, dish, turn) {
  const { late } = app.set.mine, el = onTable(dish, "leftovers"), lucky = await choose(app, dish, turn, late, "Two haven't eaten. You get one box");
  await pack(dish, el, lucky, turn);
  sent(app, lucky, `${app.words.cookName} saved you a bite`, "Eat it before the plate goes cold");
  await turn.until(app.next("Wait and see"));
  return { el, lucky, other: late.find((who) => who !== lucky) };
}

export async function cook(app, turn) {
  const { early, late } = app.set.mine, dish = table(app, "mine", { ate: early, after: 1.5 });
  await arrive(dish, turn);
  await swats(app, dish, turn);
  await turn.until(app.next("The next morning"));
  await evening(app, dish, turn, dish.missing.filter((who) => !late.includes(who)), MORNING);
  const { el, lucky, other } = await boxed(app, dish, turn);
  await evening(app, dish, turn, [other], LATE);
  await app.pass(dish, LAST, turn);
  dish.shout("last bite", { x: 195, y: 290 });
  await turn.pause(900);
  await unpack(dish, el, lucky, turn);
  await won(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until } = turn, { friends } = app.set.theirs, dish = table(app, "theirs", { ate: friends.filter((who) => who !== "you"), after: LATE });
  const el = onTable(dish, "you");
  dish.button.hidden = true;
  await lock(app, turn, { hour: dish.data.posted + LATE, title: `${dish.host.name} saved you a bite`, body: "Everybody else ate. 3 hours left" });
  await arrive(dish, turn);
  dish.busy = true;
  app.tip("It's all on you. Tap your box");
  await until(new Promise((yes) => { el.onclick = yes; }));
  app.tip("");
  await unpack(dish, el, "you", turn);
  dish.button.hidden = false;
  await won(app, dish, turn);
  await onward(app, turn, "See it go cold", "group");
}

export async function group(app, turn) {
  const { friends, late } = app.set.mine, dish = table(app, "mine", { ate: friends.filter((who) => !late.includes(who)), after: MORNING });
  await arrive(dish, turn);
  const { el, lucky } = await boxed(app, dish, turn);
  await app.pass(dish, LATE, turn);
  await unpack(dish, el, lucky, turn);
  await missed(app, dish, turn, LAST);
  ending(app, app.version.last);
}
