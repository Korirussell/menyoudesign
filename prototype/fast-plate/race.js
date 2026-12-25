import { busily } from "../eat-more/shared.js";
import { Sprint } from "./sprint.js";

export function table(app, whose, { ate = [], after = 0, gold = false, asleep = true } = {}) {
  const dish = new Sprint(app, { ...app.words.dishes[whose], bitten: true, gold, after, chomps: [] }, app.set[whose]);
  dish.el.classList.toggle("gold", gold);
  for (const who of ate) dish.munch(who);
  if (asleep) dish.awaiting();
  app.show(dish);
  return dish;
}

export async function crash(dish, { pause }, plan, rate = 1, ending) {
  const from = dish.clock.seconds;
  await Promise.all(plan.map(async ([who, at, how]) => {
    await pause(Math.max(0, ((at - from) * 1000) / rate));
    if (how === "devour") await dish.devour(who, pause);
    else {
      dish.wake(who);
      await pause(120);
      await dish.chomp(who, pause);
      if (!dish.missing.length && dish.clock.running) dish.clock.stop(ending);
      await pause(380);
      dish.sit(who);
    }
  }));
  if (dish.clock.running && !dish.missing.length) dish.clock.stop(ending);
}

export function toy(app, dish, turn) {
  const flying = new Set();
  dish.busy = false;
  dish.onHead = (who, flick) => {
    if (flying.has(who) || dish.busy || dish.cleaned || who === "you" || !dish.ate.includes(who)) return null;
    flying.add(who);
    return turn.aside(dish.whack(who, turn.pause, flick).finally(() => flying.delete(who)));
  };
}

export function oneSwat(app, dish, turn) {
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

export async function later(app, dish, turn, coming, until) {
  const from = dish.hours;
  for (const [i, who] of coming.entries()) {
    await app.pass(dish, from + ((until - from) * (i + 1)) / (coming.length + 1), turn);
    await dish.turnsUp(who, turn.pause);
  }
}
