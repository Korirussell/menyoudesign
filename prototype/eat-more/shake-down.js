import { MIDDLE } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { gag } from "./gag.js";

const SPOTS = [[84, 306], [300, 312], [66, 150], [322, 158], [196, 352]];

async function shake(dish, who, { pause }, app) {
  const head = dish.heads[who], ate = app.words.week;
  dish.stage.querySelectorAll(".ate").forEach((el) => el.remove());
  dish.eating.delete(who);
  head.layer(14);
  head.mouth(1);
  sound.pop();
  head.go({ x: MIDDLE.x, y: MIDDLE.y - 24, s: 1.9, r: 0 });
  await pause(320);
  for (const [i, { photo, name }] of ate.entries()) {
    const side = i % 2 ? 1 : -1, [x, y] = SPOTS[i], el = make(`<span class="ate"><img alt=""><small></small></span>`);
    head.kick({ x: side * 2300, r: side * 1500 });
    sound.whoosh();
    await pause(150);
    el.firstChild.src = `assets/photos/${photo}.webp`;
    el.lastChild.textContent = name;
    dish.stage.append(el);
    const put = (px, py, r, s) => `translate(${px - 42}px,${py - 42}px) rotate(${r}deg) scale(${s})`;
    el.style.transform = put(x, y, side * 14, 1);
    el.animate([{ transform: put(head.now.x, head.now.y + 40, 0, 0.2) }, { transform: put((head.now.x + x) / 2, Math.min(head.now.y, y) - 30, side * 180, 1.1) }, { transform: put(x, y, side * 374, 1) }], { duration: 380, easing: "ease-in" });
    sound.cough(110 + head.person.voice.pitch * 26);
    navigator.vibrate?.(20);
    dish.crumbs.burst({ x: head.now.x, y: head.now.y + 30 }, 8, 1);
    await pause(330);
    sound.thud();
  }
  dish.line(`${who === app.me.id ? "you" : app.people[who].name} ate ${ate.length} things this week`);
  await pause(300);
  head.mouth(0);
  if (dish.ate.includes(who)) dish.food.bite(dish.ate.indexOf(who)).to = 0;
  dish.sit(who);
  await pause(1300);
}

export const { cook, friend, group } = gag({
  hint: "Tap somebody to shake it all out",
  does: shake,
  next: (name) => `That's everything ${name} ate this week`,
  told: (cook) => [`${cook} shook 5 dishes out of you`, "Tap to see your week"],
  theirNote: (cook) => [`${cook} shook 5 dishes out of you`, "Tap to see your week"],
  line: "Dee shook Ben down",
  again: "Tap your face to shake again"
});
