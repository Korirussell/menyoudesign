import { mine, theirs, arrive, nameOf } from "./table.js";
import { flag } from "../hot-plate/art.js";
import { stack, ending } from "./scenes.js";
import { sent, lock } from "../hot-plate/notes.js";

const BITTEN = { bitten: true };

function plant(dish, name) {
  dish.save(name);
  dish.missing?.classList.add("saved");
}

export async function cook(app, turn) {
  const { pause, until } = turn, last = app.set.mine.at(-1), name = nameOf(app, last), dish = mine(app, { munching: app.set.mine.slice(0, -1), sitting: [], more: { ...BITTEN, after: 4 } });
  const face = dish.ghost(app.people[last]);
  await arrive(dish, turn);
  face.classList.add("asking");
  dish.onHead = (who) => { if (!dish.busy) turn.aside(dish.hear(who, dish.said[who])); };
  dish.line("one bite from clean");
  app.tip(`Only ${name} is missing. Tap to save a bite`);
  await until(new Promise((yes) => { face.onclick = yes; }));
  face.onclick = null;
  app.tip("");
  plant(dish, name);
  app.toast(`Saved the last bite for ${name}`);
  await pause(900);
  sent(app, last, `${app.words.cookName} saved you the last bite`, "The banana croffle is one chomp from clean");
  dish.onHead = null;
  const shows = app.next(`${name} shows up`), never = app.other(`${name} never does`);
  const came = await until(Promise.race([shows.then(() => true), never.then(() => false)]));
  app.unskip();
  await app.pass(dish, came ? 7 : 24, turn);
  if (!came) {
    dish.line("one bite left");
    dish.saved.remove();
    app.toast("The bite just stays there. Nobody gets a reminder");
    await pause(2800);
    return ending(app, `Nobody loses anything, but you don't get the clean plate either. That's the weak spot when a friend like ${name} goes quiet.`);
  }
  dish.busy = true;
  dish.missing.remove();
  await dish.chomp(last, pause);
  await pause(500);
  await dish.finish(pause);
  await pause(1500);
  await stack(app, dish, turn);
  await until(app.next("Now be the friend"));
  app.play("friend");
}

export async function friend(app, turn) {
  const { pause, until } = turn, rest = app.set.theirs.filter((w) => w !== "you"), { posted } = app.words.dishes.theirs;
  const dish = theirs(app, { chomps: rest, after: 4, more: BITTEN });
  await lock(app, turn, { hour: posted + 4, title: `${dish.host.name} saved you the last bite`, body: "The strawberry cake is one chomp from clean" });
  await arrive(dish, turn);
  dish.line("one bite from clean");
  plant(dish, "you");
  app.tip("One tap, same as always");
  await until(new Promise((yes) => { dish.onChomp = yes; }));
  dish.onChomp = null;
  dish.busy = true;
  app.tip("");
  await dish.chomp("you", pause);
  await pause(600);
  await dish.finish(pause);
  await pause(1500);
  await stack(app, dish, turn);
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { pause, until } = turn, last = app.set.theirs.at(-1), dish = theirs(app, { chomps: app.set.theirs.slice(0, -1), after: 5, more: BITTEN }), name = nameOf(app, last);
  dish.ghost(app.people[last]);
  await arrive(dish, turn);
  dish.line("one bite from clean");
  plant(dish, name);
  app.toast(`${dish.host.name} saved the last bite for ${name}`);
  await pause(1600);
  await until(app.next(`${name} shows up`));
  dish.busy = true;
  dish.missing.remove();
  await dish.chomp(last, pause);
  await pause(500);
  await dish.finish(pause);
  await pause(1400);
  await stack(app, dish, turn);
  ending(app, "This one doesn't have any shooing. The cook's tap pulls a friend in instead of pushing one off.");
}
