import { mine, theirs, arrive, likeIt, nameOf } from "../why-swat/table.js";
import { stack, ending } from "../why-swat/scenes.js";
import { sent, lock } from "../hot-plate/notes.js";
import { Fed } from "./fed.js";

const SETTLED = 1500;

async function clean(app, dish, turn, last) {
  dish.busy = true;
  dish.missing?.remove();
  if (last) { await dish.chomp(last, turn.pause); await turn.pause(300); await turn.until(dish.beam(app.words.last)); }
  await dish.everyone(turn.pause);
  await turn.pause(1500);
  await stack(app, dish, turn);
}

export async function cook(app, turn) {
  const { until, pause, aside } = turn, { words, set } = app, last = set.missing.mine, name = nameOf(app, last), live = set.munching.filter((w) => w !== last).at(-1);
  const dish = mine(app, { kind: Fed, munching: set.munching.filter((w) => w !== last && w !== live), sitting: set.mine.filter((w) => w !== last && !set.munching.includes(w)) });
  const face = dish.sleeper(app.people[last]), told = new Set();
  let lines = 0, waiting, fed;
  const once = new Promise((yes) => { fed = yes; });
  dish.busy = true;
  await pause(900);
  await dish.chomp(live, pause);
  await pause(250);
  await until(dish.beam(words.glad));
  dish.busy = false;
  app.tip("Tap somebody to give them seconds");
  dish.onHead = (who) => {
    if (dish.busy) return;
    clearTimeout(waiting);
    app.tip("");
    dish.busy = true;
    aside((async () => {
      const full = await dish.feed(who, pause);
      if (full || dish.spoons[who] === 1) await until(dish.beam(full ? words.full : words.more[lines++ % words.more.length]));
      dish.busy = false;
      app.tip(full ? `${nameOf(app, who)} is full. Now tap ${name}` : `Keep feeding ${nameOf(app, who)}, or tap ${name}`);
      waiting = setTimeout(() => {
        if (!turn.live() || told.has(who)) return;
        told.add(who);
        sent(app, who, `${words.cookName} gave you seconds`, "Tap to watch yourself eat");
      }, SETTLED);
      face.classList.add("asking");
      fed();
    })());
  };
  await until(once);
  await until(new Promise((yes) => { face.onclick = () => { if (!dish.busy) yes(); }; }));
  clearTimeout(waiting);
  face.onclick = null;
  dish.busy = true;
  app.tip("");
  face.classList.remove("asleep", "asking");
  face.classList.add("bonked");
  await until(dish.beam(`${name}! come eat!`));
  sent(app, last, `${words.cookName} saved you some banana croffle`, `Everybody's eating but you`);
  dish.line(`saving some for ${name}`);
  await until(app.next(`${name} shows up`));
  await clean(app, dish, turn, last);
  await until(app.next("Now be the friend"));
  app.play("friend");
}

async function stuffed(dish, turn, who, words) {
  for (let full = false; !full;) { full = await dish.feed(who, turn.pause); await turn.pause(260); }
  await turn.until(dish.beam(words.full));
}

export async function friend(app, turn) {
  const { until, pause } = turn, { words } = app, dish = theirs(app, { kind: Fed }), { name } = dish.host;
  await likeIt(app, dish, turn);
  dish.busy = true;
  await until(dish.beam(words.glad));
  dish.busy = false;
  app.toast(`You see how happy ${name} is right away`);
  await pause(1500);
  await until(app.next("2 hours later"));
  await lock(app, turn, { hour: dish.data.posted + 2.5, title: `${name} gave you seconds`, body: "Tap to watch yourself eat" });
  dish.warmth(2.5);
  app.clock(dish.data.posted + 2.5);
  dish.busy = true;
  await pause(500);
  await stuffed(dish, turn, "you", words);
  dish.line("you had seconds");
  app.toast("You didn't have to do anything");
  await pause(1800);
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { until, pause, aside } = turn, { words } = app, dish = theirs(app, { kind: Fed, after: 3 });
  dish.line("Ben had seconds");
  await arrive(dish, turn);
  let seen;
  const once = new Promise((yes) => { seen = yes; });
  app.tip("Tap Ben to watch");
  dish.onHead = (who) => {
    if (dish.busy) return;
    app.tip("");
    dish.busy = true;
    aside((async () => {
      await until(who === "ben" ? stuffed(dish, turn, who, words) : dish.hear(who, dish.said[who]));
      dish.busy = false;
      if (who === "ben") seen();
    })());
  };
  await until(once);
  await until(app.next("Later, everyone ate"));
  await clean(app, dish, turn);
  await pause(300);
  ending(app, app.version.last);
}
