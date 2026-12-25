import { Dish } from "./dish.js";
import { sent } from "./notes.js";
import { finale } from "./finale.js";
import { make } from "../conversation/dom.js";
import { lower, span } from "./words.js";

const MUNCHING = 7000, BACK_AFTER = 4600;

function setUp(app) {
  const { set, game, picked } = app, plan = set.cook, data = picked.dish === "drink" ? { ...plan.dish, ...game.drink } : plan.dish;
  return { plan, dish: new Dish(app, data, [...plan.waves.flatMap((w) => w.who), plan.last]) };
}

export async function cook(app, turn) {
  const { pause, aside, until } = turn, { plan, dish } = setUp(app), { words } = dish, name = (who) => app.people[who].name, dishName = lower(dish.data.name);
  const returns = new Set();
  app.show(dish);

  const comeBack = (who, wait) => {
    const work = (async () => { await pause(wait); await dish.creep(who, pause); app.toast(`${name(who)} snuck back for one more`); })();
    returns.add(work);
    aside(work.finally(() => returns.delete(work)));
  };
  dish.onHead = async (who, flick) => {
    if (dish.busy || !dish.friends.includes(who)) return;
    if (dish.swatted.has(who)) return app.toast(`One swat each. You already got ${name(who)}`);
    if (!dish.eating.has(who)) return app.toast(`${name(who)} already sat down. Swat while they're eating`);
    app.tip("");
    aside((async () => {
      await dish.swat(who, pause, { flick });
      sent(app, who, `${app.game.cookName} swatted you off the ${dishName}`, "Sneak back?");
    })());
    comeBack(who, BACK_AFTER);
  };

  await pause(700);
  let eaten = 0;
  for (const wave of plan.waves) {
    await app.pass(dish, wave.after, turn);
    for (const who of wave.who) { await dish.chomp(who, pause); aside(pause(MUNCHING).then(() => dish.eating.has(who) && !dish.swatted.has(who) && dish.sit(who))); await pause(420); }
    if (!dish.swatted.size) app.tip(eaten ? "Go on, swat one" : "Tap or flick someone off your plate");
    eaten++;
    const last = wave === plan.waves.at(-1), to = last ? plan.lastAt : plan.waves[eaten].after;
    if (last) aside(offerTheLast(app, dish, plan.last, turn));
    await until(app.next(`${span(to - wave.after)} later`));
    app.tip("");
    await until(Promise.all(returns));
    for (const who of [...dish.eating]) dish.sit(who);
  }
  dish.closing = true;
  dish.el.querySelector(".save")?.remove();
  await app.pass(dish, plan.lastAt, turn);
  if (!dish.saved) { sent(app, plan.last, `One ${words.eat} from clean, and it's you`, `The ${dishName} ${words.gone} in ${span(app.hotFor - dish.hours)}`); await pause(1700); }
  dish.busy = true;
  await dish.chomp(plan.last, pause);
  await pause(700);
  await finale(app, dish, turn, { stack: "your stack", other: "friend" });
}

async function offerTheLast(app, dish, who, { pause }) {
  const { name } = app.people[who];
  await pause(1800);
  if (dish.closing || dish.busy) return;
  const button = make(`<button type="button" class="save"></button>`);
  button.textContent = `Save the last ${dish.words.bite} for ${name}`;
  button.onclick = () => {
    button.remove();
    dish.save(name);
    sent(app, who, `${app.game.cookName} saved you the last ${dish.words.bite}`, `The ${lower(dish.data.name)} is one ${dish.words.eat} from clean`);
  };
  dish.el.append(button);
}

export async function cold(app, dish, turn) {
  const { pause } = turn, { words } = dish;
  dish.busy = true;
  dish.el.querySelectorAll(".save, .sneak").forEach((el) => el.remove());
  dish.button.closest(".acts").hidden = true;
  dish.sendHost();
  for (const who of [...dish.eating]) dish.sit(who);
  await app.pass(dish, app.hotFor, turn);
  await pause(500);
  const el = app.over(make(`<section class="card"><h3></h3><p></p><button type="button" class="big">Play it again</button></section>`));
  el.querySelector("h3").textContent = words.went.toLowerCase();
  el.querySelector("p").textContent = `${dish.ate.length} of ${dish.friends.length} got to it, and every ${words.eat} still counts. Nobody loses anything.`;
  el.querySelector("button").onclick = () => app.play();
}
