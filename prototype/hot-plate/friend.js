import { Dish } from "./dish.js";
import { lock } from "./notes.js";
import { Sneak } from "./sneak.js";
import { finale } from "./finale.js";
import { thud } from "../conversation/sounds.js";
import { lower, span } from "./words.js";

const GUARD = { x: 195, y: 24, s: 1.75, r: -4 };

const others = (app) => { const { cook } = app.set; return [...cook.waves.flatMap((w) => w.who), cook.last]; };
const guestsOf = (app, who) => ["you", ...others(app).filter((w) => w !== who)];

async function intoTheGlass(app, dish, { pause }) {
  const me = dish.heads[app.me.id];
  dish.eating.delete(app.me.id);
  dish.out.add(app.me.id);
  dish.swatted.add(app.me.id);
  dish.log.push({ kind: "swat", who: app.me.id });
  dish.mess.show(dish.ate.indexOf(app.me.id), false);
  me.layer(16);
  me.mouth(1);
  me.go({ x: 195, y: 250, s: 5, r: 352 });
  await pause(330);
  thud();
  navigator.vibrate?.(40);
  app.phone.classList.add("smacked");
  setTimeout(() => app.phone.classList.remove("smacked"), 260);
  await pause(420);
  for (let i = 0; i < 16; i++) { me.go({ y: 250 + i * i * 3.4 }); await pause(38); }
  me.el.hidden = true;
  me.mouth(0);
  me.jump({ s: 1, r: 0 });
}

export async function friend(app, turn) {
  const { pause, until } = turn, { set, game, picked } = app, plan = set.friend;
  const data = picked.dish === "drink" ? { ...plan.swat, ...game.drink } : plan.swat, dish = new Dish(app, data, guestsOf(app, data.who)), { words } = dish, cook = app.people[data.who].name;
  const tapped = new Promise((done) => { dish.onChomp = done; });
  app.show(dish);
  await pause(300);
  app.tip(`${cook} made this. Tap to ${words.eat}`);
  await until(tapped);
  dish.onChomp = null;
  app.tip("");
  dish.busy = true;
  await dish.chomp(app.me.id, pause);
  await pause(1300);

  const guard = dish.bringHost(GUARD);
  await pause(330);
  await until(dish.say(data.who, game.swats[0], { x: 195, y: 118 }, guard));
  dish.hit(dish.heads[app.me.id].now, 1);
  await pause(150);
  await intoTheGlass(app, dish, turn);
  app.toast(`Your ${words.eat} still counts`);
  dish.sendHost();
  await pause(1500);

  await lock(app, turn, { hour: data.posted + data.after + 0.4, title: `${cook} swatted you off the ${lower(data.name)}`, body: "Sneak back?" });
  dish.warmth(data.after + 0.4);
  app.clock(data.posted + dish.hours);
  await new Sneak(app, dish, turn, GUARD).play();
  await pause(900);
  dish.sit(app.me.id);
  app.toast("Snuck it. One swat and one sneak per dish");
  await until(app.next("The next day"));

  const last = plan.last, cake = new Dish(app, last, guestsOf(app, last.who)), maker = app.people[last.who].name;
  app.show(cake);
  await lock(app, turn, { hour: last.posted + last.after, title: `One ${cake.words.eat} from clean, and it's you`, body: `${maker}'s ${lower(last.name)} ${cake.words.gone} in ${span(app.hotFor - last.after)}` });
  const crowd = cake.ate.slice(0, 2);
  let ready = false;
  const chomped = new Promise((done) => { cake.onChomp = () => { ready = true; done(); }; });
  app.tip("Finish it");
  turn.aside((async () => {
    for (const [i, who] of crowd.entries()) {
      await pause(500);
      if (ready) return;
      const { home } = cake.heads[who];
      cake.heads[who].layer(11);
      cake.heads[who].go({ x: home.x * 0.8 + 39, y: home.y * 0.8 + 40, s: 1.6 });
      await until(cake.say(who, game.cheer[i], { x: home.x, y: home.y > 200 ? home.y - 92 : home.y + 92 }));
      if (!ready) cake.sit(who);
    }
  })());
  await until(chomped);
  app.tip("");
  cake.busy = true;
  await cake.chomp(app.me.id, pause);
  await pause(700);
  await finale(app, cake, turn, { stack: "your stack", other: "cook" });
}
