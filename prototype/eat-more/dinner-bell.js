import { MIDDLE } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";
import { bell } from "./art.js";
import { cookDish, deesDish, onward, clean, sent, lock, nameOf, arrive, ending } from "./shared.js";

const wake = (dish) => { dish.missing.classList.remove("asleep", "asking"); dish.missing.classList.add("bonked"); };

async function stampede(dish, person, tool, { pause }) {
  const ghost = dish.missing, late = person.id;
  tool?.classList.add("ringing");
  for (let i = 0; i < 3; i++) { sound.clink(); navigator.vibrate?.(25); await pause(230); }
  wake(dish);
  ghost.style.visibility = "hidden";
  const runner = dish.seat(late), crowd = [...dish.ate, late];
  runner.jump(runner.home);
  dish.eating.clear();
  for (const who of crowd) {
    const head = dish.heads[who], side = Math.sign(head.home.x - MIDDLE.x) || 1;
    head.mouth(1);
    head.layer(12);
    head.go({ x: MIDDLE.x + side * 250, y: head.home.y, r: side * 40, s: 1.2 });
  }
  sound.whoosh();
  await pause(480);
  crowd.forEach((who, i) => {
    const a = (i / crowd.length) * 6.28;
    dish.heads[who].go({ x: MIDDLE.x + Math.cos(a) * 44, y: MIDDLE.y - 6 + Math.sin(a) * 38, r: Math.cos(a) * -40, s: 1.35 });
  });
  await pause(200);
  sound.thud();
  sound.swat();
  navigator.vibrate?.([50, 30, 80]);
  dish.shout("CRASH", { x: MIDDLE.x, y: MIDDLE.y + 30 });
  dish.food.kick(3.6);
  dish.crumbs.burst(MIDDLE, 50, 2);
  dish.stage.animate([{ transform: "none" }, { transform: "translate(8px,-7px) rotate(1.4deg)" }, { transform: "translate(-7px,5px) rotate(-1.2deg)" }, { transform: "none" }], { duration: 300 });
  for (let i = 0; i < 5; i++) { await pause(130); sound.bite(); for (const who of crowd) dish.heads[who].kick({ x: (Math.random() - 0.5) * 700, y: (Math.random() - 0.5) * 500, r: (Math.random() - 0.5) * 500 }); dish.crumbs.burst(MIDDLE, 9, 1.3); }
  for (const who of crowd) { const head = dish.heads[who]; sound.cough(100 + head.person.voice.pitch * 24); dish.crumbs.spray(head.now, MIDDLE, 9); head.go(head.home); head.layer(head.homeLayer); await pause(70); }
  for (const b of dish.food.bites) if (b) b.to = 0;
  await pause(320);
  for (const who of crowd) dish.heads[who].mouth(0);
  tool?.classList.remove("ringing");
  ghost.remove();
}

const ready = (app, dish, who) => dish.sleeper(app.people[who]);

export async function cook(app, turn) {
  const { until } = turn, last = app.set.missing.mine, name = nameOf(app, last);
  const dish = cookDish(app, { munching: app.set.munching.filter((w) => w !== last), sitting: app.set.mine.filter((w) => w !== last && !app.set.munching.includes(w)) }), tool = bell();
  ready(app, dish, last);
  dish.el.append(tool);
  dish.line(`${name} hasn't eaten`);
  app.tip("Ring the bell");
  dish.onHead = (who) => { if (!dish.busy) app.tip(`${nameOf(app, who)} is already eating. Ring the bell`); };
  await until(new Promise((yes) => { tool.onclick = yes; }));
  tool.onclick = null;
  app.tip("");
  dish.busy = true;
  await stampede(dish, app.people[last], tool, turn);
  sent(app, last, `${app.words.cookName} rang the dinner bell`, "Everybody ran but you. One chomp left");
  await until(app.next(`${name} chomps it`));
  tool.remove();
  await clean(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until } = turn, dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== "you"), after: 4 }), { name } = dish.host;
  ready(app, dish, "you");
  await lock(app, turn, { hour: dish.data.posted + 4, title: `${name} rang the dinner bell`, body: "Everybody ran but you. One chomp left" });
  await arrive(dish, turn);
  dish.busy = true;
  await stampede(dish, app.me, null, turn);
  app.tip("One tap to chomp");
  await until(new Promise((yes) => { dish.onChomp = yes; }));
  dish.onChomp = null;
  app.tip("");
  await clean(app, dish, turn);
  await onward(app, turn, "See what the group sees", "group");
}

export async function group(app, turn) {
  const { until } = turn, last = app.set.missing.theirs, name = nameOf(app, last), dish = deesDish(app, { chomps: app.set.theirs.filter((w) => w !== last), after: 5 });
  ready(app, dish, last);
  await arrive(dish, turn);
  dish.busy = true;
  await stampede(dish, app.people[last], null, turn);
  dish.line("Dee rang the bell");
  await until(app.next(`${name} chomps it`));
  await clean(app, dish, turn);
  ending(app, app.version.last);
}
