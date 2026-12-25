import { MIDDLE } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { gag } from "./gag.js";

const around = (dish) => (a, b) => dish.angle(dish.heads[a]) - dish.angle(dish.heads[b]);

async function chain(dish, first, { pause }) {
  const ring = [...dish.ate].sort(around(dish)), at = ring.indexOf(first), order = [...ring.slice(at), ...ring.slice(0, at)], tally = make(`<b class="metres tally"></b>`);
  await dish.stuff(first, pause);
  dish.stuffed[first] = 0;
  dish.stage.append(tally);
  let wait = 330;
  for (const [i, who] of order.entries()) {
    const head = dish.heads[who], next = dish.heads[order[i + 1]], slot = dish.ate.indexOf(who), aim = next ? next.now : MIDDLE;
    dish.eating.delete(who);
    head.layer(14);
    head.shake = 8;
    head.go({ s: 1.6 });
    await pause(wait);
    head.shake = 0;
    head.mouth(1);
    sound.cough(100 + head.person.voice.pitch * 24);
    navigator.vibrate?.(20);
    dish.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, aim, 30);
    dish.food.kick(1.4);
    dish.food.bite(slot).to = 0;
    tally.textContent = i ? `${i + 1} in a row!` : "uh oh";
    await pause(wait * 0.75);
    next?.kick({ x: (next.now.x - head.now.x) * 5, y: (next.now.y - head.now.y) * 5 });
    dish.sit(who);
    wait = Math.max(130, wait * 0.8);
  }
  await pause(700);
  tally.remove();
}

const everyone = (app) => ({ munching: app.set.munching, sitting: app.set.mine.filter((w) => !app.set.munching.includes(w)) });

export const { cook, friend, group } = gag({
  setup: everyone,
  hint: "One bite too many. Tap whoever goes first",
  does: chain,
  next: (name) => `${name} set everybody off`,
  told: (cook, app, dish) => [`You set off ${dish.ate.length - 1} ${dish.ate.length > 2 ? "friends" : "friend"} at ${cook}'s table`, "Tap to watch"],
  theirNote: (cook) => [`You set everybody off at ${cook}'s table`, "Tap to watch"],
  line: "Ben set everybody off"
});
