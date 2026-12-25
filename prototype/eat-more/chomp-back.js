import { MIDDLE } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";
import { jaws } from "./art.js";
import { gag } from "./gag.js";

const CHEWS = 3;

async function chompBack(dish, who, { pause }) {
  const head = dish.heads[who], el = jaws(dish.data.sauce), at = (x, y, s = 1, r = 0) => { el.style.transform = `translate(${x}px,${y}px) scale(${s}) rotate(${r}deg)`; };
  dish.eating.delete(who);
  at(MIDDLE.x, MIDDLE.y, 0.2);
  dish.stage.append(el);
  await pause(30);
  sound.pop();
  el.classList.add("open");
  at(MIDDLE.x, MIDDLE.y);
  head.mouth(1);
  head.shake = 4;
  await pause(420);
  const { x, y } = head.now, mid = { x: Math.max(70, Math.min(320, x)), y: y - 10 };
  head.layer(13);
  at(mid.x, mid.y, 1.05, (mid.x - MIDDLE.x) / 9);
  await pause(170);
  el.classList.remove("open");
  head.shake = 0;
  head.go({ x: mid.x, y: mid.y + 10, s: 0.6 });
  sound.bite();
  sound.thud();
  navigator.vibrate?.([40, 30, 60]);
  dish.shout("CHOMP", { x: mid.x, y: mid.y - 24 });
  dish.crumbs.burst(mid, 18, 1.4);
  await pause(260);
  head.jump({ x: MIDDLE.x, y: MIDDLE.y });
  head.el.hidden = true;
  at(MIDDLE.x, MIDDLE.y);
  for (let i = 0; i < CHEWS; i++) {
    await pause(120);
    el.classList.add("chew");
    await pause(110);
    el.classList.remove("chew");
    sound.bite();
    dish.food.kick(1.4);
    dish.crumbs.burst(MIDDLE, 8, 1.2);
  }
  await pause(200);
  el.classList.add("open");
  head.el.hidden = false;
  head.el.classList.add("nibbled");
  head.layer(16);
  head.jump({ x: MIDDLE.x, y: MIDDLE.y, s: 0.7, r: 0 });
  head.mouth(1);
  sound.cough(110 + head.person.voice.pitch * 26);
  dish.crumbs.burst(MIDDLE, 30, 1.8);
  head.go({ ...head.home, s: 1.5, r: 360 * (Math.sign(head.home.x - MIDDLE.x) || 1) });
  await pause(330);
  head.jump({ r: 0 });
  at(MIDDLE.x, MIDDLE.y, 0.1);
  dish.sit(who);
  await pause(240);
  el.remove();
}

export const { cook, friend, group } = gag({
  hint: "They chomped you. Tap one to chomp back",
  does: chompBack,
  next: (name) => `${name} is missing a bit of hat`,
  told: (cook) => [`${cook}'s croffle chomped you back`, "Tap to see what's left of your hat"],
  theirNote: (cook) => [`${cook}'s cake chomped you back`, "Tap to see what's left of your hat"],
  line: "Dee's cake chomped Ben back"
});
