import { Supper } from "./supper.js";
import { busily } from "../eat-more/shared.js";
import { shelf } from "./shelf.js";

export function table(app, whose, { ate, after, gold = false }) {
  const dish = new Supper(app, { ...app.words.dishes[whose], bitten: true, gold, after, chomps: [] }, app.set[whose].friends);
  dish.el.classList.toggle("gold", gold);
  for (const who of ate) dish.munch(who);
  dish.awaiting();
  app.show(dish);
  return dish;
}

export function swats(app, dish, turn) {
  dish.busy = false;
  app.tip("Swat anybody. It does nothing");
  return new Promise((first) => {
    dish.onHead = (who, flick) => {
      if (dish.busy || who === "you" || !dish.ate.includes(who)) return;
      app.tip("");
      turn.aside(busily(dish, () => dish.whack(who, turn.pause, flick)).then(first));
    };
  });
}

export async function evening(app, dish, turn, coming, until) {
  dish.busy = true;
  const from = dish.hours;
  for (const [i, who] of coming.entries()) {
    await app.pass(dish, from + ((until - from) * (i + 1)) / (coming.length + 1), turn);
    await dish.turnsUp(who, turn.pause);
  }
  await app.pass(dish, until, turn);
}

export async function choose(app, dish, turn, who, tip) {
  dish.busy = true;
  app.tip(tip);
  for (const one of who) dish.ghosts[one].classList.add("asking");
  const picked = await turn.until(new Promise((yes) => { for (const one of who) dish.ghosts[one].onclick = () => yes(one); }));
  app.tip("");
  for (const one of who) dish.ghosts[one].classList.remove("asking");
  return picked;
}

export async function won(app, dish, { pause }) {
  await dish.finish(pause);
  await pause(1700);
  await shelf(app, dish, { pause });
}

export async function missed(app, dish, turn, until = 23.8) {
  dish.busy = true;
  await app.pass(dish, until, turn);
  await dish.holdBreath(turn.pause);
  await dish.goCold(turn.pause);
}
