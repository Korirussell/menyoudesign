import { app } from "../core/app.js";
import { choose, closeSheet } from "../core/sheets.js";
import { world, changed } from "../world/world.js";

const NAMES = { dish: "dish", review: "review", comeback: "reply", story: "story" };

export function remove({ kind, dish, line, review }) {
  if (kind === "dish") { closeSheet(); app.hush(); world.dishes = world.dishes.filter((d) => d !== dish); app.toast("Dish deleted"); changed({ feed: true }); return; }
  if (kind === "review") { dish.reviews = dish.reviews.filter((r) => r !== line); app.toast("Taken back"); } else { review.comebacks = review.comebacks.filter((c) => c !== line); app.toast("Reply deleted"); }
  changed({ dish: dish.id });
}

function hide(thing, words) {
  const { kind, dish, line, review } = thing;
  if (kind === "dish") { closeSheet(); app.hush(); world.hidden.add(`dish:${dish.id}`); app.toast(words); changed({ feed: true }); return; }
  if (kind === "review") dish.reviews = dish.reviews.filter((r) => r !== line); else review.comebacks = review.comebacks.filter((c) => c !== line);
  app.toast(words);
  changed({ dish: dish.id });
}

export function hideChef(who) {
  closeSheet();
  app.hush();
  world.hidden.add(`chef:${who}`);
  app.toast(`${world.name(who)} is hidden · bring them back in You`);
  changed({ feed: true });
}

export function moreMenu(thing) {
  const { kind, dish, line } = thing, who = line ? line.who : dish.who, name = NAMES[kind], maker = world.name(who);
  if (who === "me") {
    if (kind === "dish") return choose("Your dish", [
      { name: dish.stickers.length ? "Change stickers" : "Add stickers", tap: () => app.openStickers(dish) },
      { name: "Delete this dish and its reviews", bad: true, tap: () => remove(thing) }
    ]);
    return choose(kind === "review" ? "Delete your review? The replies under it go too." : "Delete your reply?", [{ name: "Delete it", bad: true, tap: () => remove(thing) }]);
  }
  choose("Reports go to Kori. Nobody else is told.", [
    { name: `Report this ${name}`, bad: true, tap: () => hide(thing, "Reported and hidden · Kori will look") },
    { name: `Hide this ${name}`, tap: () => hide(thing, "Hidden · nobody is told") },
    { name: `Report ${maker}`, bad: true, tap: () => app.toast(`Reported · you can hide ${maker} too`) },
    { name: `Hide ${maker}`, tap: () => hideChef(who) }
  ]);
}
