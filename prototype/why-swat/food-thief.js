import { mine, theirs, arrive, likeIt, swatting, nameOf } from "./table.js";
import { sunday, ending } from "./scenes.js";
import { lock } from "../hot-plate/notes.js";

export async function cook(app, turn) {
  const { until } = turn, dish = mine(app), votes = { ...app.set.votes };
  let first;
  const once = new Promise((yes) => { first = yes; });
  swatting(app, dish, turn, async (who) => {
    votes[who] = (votes[who] || 0) + 1;
    app.toast(`${nameOf(app, who)} has ${votes[who]} shoos this week`);
    await turn.pause(500);
    first();
  });
  await until(once);
  await until(app.next("Skip to Sunday"));
  const thief = await sunday(app, votes, turn);
  await until(app.next("See it on Monday"));
  app.over(document.createElement("div"));
  const monday = mine(app, { munching: [], sitting: [thief], more: { id: "w3", after: 0.2 } });
  monday.onHead = (who) => { if (!monday.busy) turn.aside(monday.hear(who, monday.said[who])); };
  monday.badge(thief);
  app.toast(`${nameOf(app, thief)} wears the mask until next Sunday`);
  await turn.pause(2600);
  await until(app.next("Now be the friend"));
  app.play("friend");
}

export async function friend(app, turn) {
  const { pause, until } = turn, dish = theirs(app);
  await lock(app, turn, { hour: 18, title: "You're the food thief of the week", body: "Shooed 4 times. Tap to see the evidence" });
  await sunday(app, { you: 4, ...Object.fromEntries(Object.entries(app.set.votes).filter(([w]) => w !== "you").map(([w, n]) => [w, Math.min(n, 3)])) }, turn);
  await until(app.next("Back to the table"));
  app.over(document.createElement("div"));
  await likeIt(app, dish, turn);
  dish.badge("you");
  app.toast("The mask follows you onto every plate this week");
  await pause(2600);
  await until(app.next("See what the group sees"));
  app.play("group");
}

export async function group(app, turn) {
  const { pause } = turn, dish = theirs(app, { after: 2 }), thief = app.set.theirs[1];
  dish.badge(thief);
  dish.line(`${nameOf(app, thief)} · food thief of the week`);
  await arrive(dish, turn);
  app.tip("Tap a face to hear them");
  await pause(4200);
  app.tip("");
  await turn.until(app.next("That's all of it"));
  ending(app, "Everyone sees who got shooed the most. With 3 of you, it's nearly the same person every week.");
}
