import { cookDish, deesDish, flicking, picker, onward, noted, looking, nameOf } from "./shared.js";

export async function cook(app, turn) {
  const dish = cookDish(app), line = picker(app.words.auto);
  await turn.until(flicking(app, dish, turn, {
    label: (name) => `Shooed ${name}`,
    talk: () => dish.cookSays(line()),
    note: (cook) => [`${cook} shooed you off the banana croffle`, "Tap to hear it"]
  }));
  if (dish.eating.size) app.tip("Flick another. It's a new line every time");
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const dish = deesDish(app), { name } = dish.host, { you } = app.words.shooed;
  await noted(app, turn, dish, `${name} shooed you off the strawberry cake`, "Tap to hear it");
  dish.swatted.add("you");
  dish.mark("you");
  await turn.until(dish.cookSays(you));
  dish.busy = false;
  dish.onHead = (who) => { if (!dish.busy) turn.aside(who === "you" ? dish.cookSays(you) : dish.hear(who, dish.said[who])); };
  app.toast(`${name} shooed you · your chomp still counts`);
  await turn.pause(2000);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => looking(app, turn, {
  shooed: "ben",
  line: `Dee shooed ${nameOf(app, "ben")}`,
  hint: "Tap Ben to hear it",
  show: (dish) => dish.cookSays(app.words.shooed.ben),
  last: app.version.last
});
