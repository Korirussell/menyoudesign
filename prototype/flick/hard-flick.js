import { cookDish, deesDish, flicking, picker, onward, noted, looking } from "./shared.js";

const REPLAY = { x: -0.5, y: -1, power: 2, metres: 4.2 };

export function byPower(app, dish) {
  const { nudge, auto, launch } = app.words, lines = [nudge, auto, launch].map(picker);
  return {
    power: (flick) => flick,
    label: (name, { power, metres }) => [`Nudged ${name}`, `Shooed ${name}`, `${name} flew ${metres.toFixed(1)} m`][power],
    talk: (_, who, { power, metres }) => { if (power === 2) dish.measure(metres); return dish.cookSays(lines[power]()); },
    note: (cook, { power, metres }) => power === 2 ? [`${cook} flicked you ${metres.toFixed(1)} m off the banana croffle`, "Tap to watch it"] : [`${cook} ${power ? "shooed" : "nudged"} you off the banana croffle`, "Tap to hear it"]
  };
}

export async function replay(dish, turn, who, line) {
  if (!dish.eating.has(who)) dish.munch(who);
  await turn.pause(650);
  await dish.fly(who, turn.pause, REPLAY);
  dish.measure(REPLAY.metres);
  await turn.until(dish.cookSays(line));
}

export async function cook(app, turn) {
  const dish = cookDish(app);
  await turn.until(flicking(app, dish, turn, { hint: "Flick a face. Try soft, then really hard", ...byPower(app, dish) }));
  if (dish.eating.size) app.tip("Now flick one harder");
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const dish = deesDish(app), { name } = dish.host, line = app.words.launch[0];
  await noted(app, turn, dish, `${name} flicked you 4.2 m off the strawberry cake`, "Tap to watch it");
  await replay(dish, turn, "you", line);
  dish.busy = false;
  dish.onHead = (who) => {
    if (dish.busy) return;
    turn.aside((async () => { dish.busy = true; try { await (who === "you" ? replay(dish, turn, "you", line) : dish.hear(who, dish.said[who])); } finally { dish.busy = false; } })());
  };
  app.toast("Tap your face to watch it again");
  await turn.pause(2000);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => looking(app, turn, {
  shooed: "ben",
  line: "Dee flicked Ben 4.2 m",
  hint: "Tap Ben to watch it",
  show: (dish) => replay(dish, turn, "ben", app.words.launch[0]),
  last: app.version.last
});
