import { MIDDLE } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";
import { box } from "./art.js";
import { cookDish, deesDish, onward, clean, sent, lock, nameOf, arrive, ending } from "./shared.js";

const put = (el, x, y, s = 1, r = 0) => { el.style.transform = `translate(${x - 65}px,${y - 60}px) scale(${s}) rotate(${r}deg)`; };

function spot({ missing }) { return { x: parseFloat(missing.style.left) + 32, y: parseFloat(missing.style.top) + 32 }; }

async function pack(dish, name, { pause }) {
  const el = box(name);
  put(el, MIDDLE.x, MIDDLE.y, 0.1);
  dish.stage.append(el);
  el.classList.add("up");
  await pause(40);
  sound.pop();
  put(el, MIDDLE.x, MIDDLE.y - 10, 1.4);
  await pause(300);
  for (let i = 0; i < 3; i++) { await dish.toss({ x: MIDDLE.x, y: MIDDLE.y - 16 }, pause, { x: MIDDLE.x + (i - 1) * 120, y: MIDDLE.y + 90 }); sound.thud(); el.animate([{ scale: 1 }, { scale: "1.08 .9" }, { scale: 1 }], { duration: 150 }); }
  el.classList.remove("up");
  sound.click();
  dish.food.kick(1.6);
  await pause(300);
  return el;
}

async function burst(dish, el, who, { pause }) {
  el.classList.add("shaking");
  await pause(620);
  el.classList.remove("shaking");
  el.classList.add("up");
  const head = dish.seat(who, { x: MIDDLE.x, y: 92, s: 1.7, r: 0 });
  dish.missing?.remove();
  head.jump({ x: MIDDLE.x, y: 92, s: 1.7, r: 0 });
  head.layer(14);
  head.mouth(1);
  sound.thud();
  sound.swat();
  navigator.vibrate?.([50, 30, 80]);
  dish.shout("SURPRISE", { x: MIDDLE.x, y: MIDDLE.y + 120 });
  dish.crumbs.burst(MIDDLE, 46, 2);
  await Promise.all([-70, 60, -10].map((dx, i) => pause(i * 60).then(() => dish.toss({ x: MIDDLE.x + dx, y: 84 }, pause))));
  await dish.splatter(who, pause);
  put(el, MIDDLE.x, 520, 0.6, 30);
  await pause(260);
  el.remove();
  sound.cough(110 + head.person.voice.pitch * 26);
  dish.crumbs.spray({ x: head.now.x, y: head.now.y + 20 }, MIDDLE, 26);
  await pause(420);
  dish.join(who);
  dish.food.bite(dish.ate.indexOf(who));
  dish.count();
  dish.sit(who);
  dish.wipe(who);
  await pause(400);
}

export async function cook(app, turn) {
  const { until, pause } = turn, last = app.set.missing.mine, name = nameOf(app, last);
  const dish = cookDish(app, { munching: app.set.munching.filter((w) => w !== last), sitting: app.set.mine.filter((w) => w !== last && !app.set.munching.includes(w)) }), face = dish.sleeper(app.people[last]);
  face.classList.add("asking");
  dish.line(`${name} missed it`);
  app.tip(`${name} missed it. Tap to pack leftovers`);
  await until(new Promise((yes) => { face.onclick = yes; }));
  app.tip("");
  dish.busy = true;
  const el = await pack(dish, name, turn), to = spot(dish);
  sound.whoosh();
  put(el, to.x + 44, to.y + 10, 0.62, 370);
  await pause(330);
  sound.thud();
  face.classList.remove("asking");
  dish.line(`leftovers for ${name}`);
  sent(app, last, `${app.words.cookName} packed you leftovers`, "Careful opening it");
  await until(app.next(`${name} opens it`));
  put(el, MIDDLE.x, MIDDLE.y + 10, 1.4);
  await burst(dish, el, last, turn);
  await clean(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

async function delivered(app, dish, who, name) {
  dish.sleeper(app.people[who]);
  const el = box(name);
  dish.stage.append(el);
  put(el, MIDDLE.x, MIDDLE.y + 10, 1.4);
  return el;
}

export async function friend(app, turn) {
  const { until } = turn, dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== "you"), after: 13 }), el = await delivered(app, dish, "you", "Kori");
  await lock(app, turn, { hour: dish.data.posted + 13, title: `${dish.host.name} packed you leftovers`, body: "Careful opening it" });
  await arrive(dish, turn);
  dish.busy = true;
  app.tip("Tap to open. It counts as your chomp");
  await until(new Promise((yes) => { el.onclick = yes; dish.onChomp = yes; }));
  dish.onChomp = null;
  app.tip("");
  await burst(dish, el, "you", turn);
  await clean(app, dish, turn);
  await onward(app, turn, "See what the group sees", "group");
}

export async function group(app, turn) {
  const { until } = turn, last = app.set.missing.theirs, name = nameOf(app, last), dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== last), after: 5 });
  dish.line(`leftovers for ${name}`);
  dish.sleeper(app.people[last]);
  await arrive(dish, turn);
  dish.busy = true;
  const el = await pack(dish, name, turn);
  await until(app.next(`${name} opens it`));
  await burst(dish, el, last, turn);
  await clean(app, dish, turn);
  ending(app, app.version.last);
}
