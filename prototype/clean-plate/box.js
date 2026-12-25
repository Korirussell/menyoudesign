import { box } from "../eat-more/art.js";
import { MIDDLE } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";

const TABLE = { x: 306, y: 520 };
const put = (el, x, y, s = 1, r = 0) => { el.style.transform = `translate(${x - 65}px,${y - 60}px) scale(${s}) rotate(${r}deg)`; };

export function onTable(dish, who) {
  const el = box("");
  el.classList.toggle("unnamed", !(who in dish.app.people));
  el.querySelector("b").textContent = who in dish.app.people ? dish.app.people[who].name : who;
  put(el, TABLE.x, TABLE.y, 0.95);
  dish.stage.append(el);
  return el;
}

export async function pack(dish, el, who, { pause }) {
  const bite = dish.food.pieces[who], { left, top } = dish.ghosts[who].style, to = { x: parseFloat(left) + 32, y: parseFloat(top) + 32 };
  el.classList.add("up");
  sound.pop();
  put(el, MIDDLE.x, 420, 1.1);
  await pause(320);
  bite.to = 1;
  dish.food.kick(1.4);
  dish.crumbs.burst(bite, 12, 0.9);
  await dish.toss({ x: MIDDLE.x, y: 404 }, pause, bite);
  sound.thud();
  el.classList.remove("up");
  el.classList.remove("unnamed");
  el.querySelector("b").textContent = dish.app.people[who].name;
  sound.click();
  await pause(420);
  sound.whoosh();
  put(el, to.x + Math.sign(to.x - MIDDLE.x) * -34, to.y + 34, 0.5, 360);
  await pause(330);
  sound.thud();
}

export async function unpack(dish, el, who, { pause }, passing = false) {
  put(el, MIDDLE.x, 300, 1.35);
  await pause(320);
  el.classList.add("shaking");
  sound.buzz();
  await pause(520);
  el.classList.remove("shaking");
  el.classList.add("up");
  sound.pop();
  dish.crumbs.burst({ x: MIDDLE.x, y: 280 }, 16, 1.2);
  const head = dish.wake(who);
  dish.food.pieces[who].to = 1;
  head.layer(14);
  head.mouth(1);
  head.go({ x: MIDDLE.x, y: 120, s: 1.9, r: 0 });
  await pause(260);
  await dish.toss({ x: MIDDLE.x, y: 136 }, pause, { x: MIDDLE.x, y: 270 });
  head.mouth(0);
  head.kick({ s: 7, r: 200 });
  sound.bite();
  navigator.vibrate?.(24);
  dish.crumbs.burst(head.now, 20, 1.2);
  dish.join(who);
  dish.eating.add(who);
  dish.count();
  if (passing) { el.classList.remove("up"); put(el, MIDDLE.x, 420, 0.8); } else put(el, MIDDLE.x, 640, 0.6, 40);
  await pause(700);
  if (!passing) el.remove();
  dish.sit(who);
  await pause(300);
}

export function sendHome(el) {
  sound.whoosh();
  put(el, TABLE.x, TABLE.y, 0.8, 0);
}
