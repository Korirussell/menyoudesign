import { make } from "../conversation/dom.js";
import { headMarkup } from "../conversation/head.js";
import { cookDish, deesDish, flicking, picker, onward, noted, looking } from "./shared.js";

export async function cook(app, turn) {
  const dish = cookDish(app), round = picker(app.words.rounds);
  await turn.until(flicking(app, dish, turn, {
    hint: "Flick a face to start something",
    label: (name) => `You and ${name} are bickering`,
    talk: (_, who) => dish.bicker(who, round()),
    note: (cook) => [`${cook} started something over the croffle`, "Tap to hear you two go at it"]
  }));
  if (dish.eating.size) app.tip("Flick another. They all talk back");
  await onward(app, turn, "Now be the friend", "friend");
}

function keepGoing(app) {
  const el = make(`<button type="button" class="keep"><span class="head still">${headMarkup(app.me)}</span>Say something back</button>`);
  app.over(el);
  return new Promise((done) => { el.onclick = () => { el.remove(); done(); }; });
}

export async function friend(app, turn) {
  const { until, aside } = turn, dish = deesDish(app), { name } = dish.host, [first, ...more] = app.words.hersToYou;
  await noted(app, turn, dish, `${name} started something over the strawberry cake`, "Tap to hear you two go at it");
  dish.swatted.add("you");
  dish.mark("you");
  await until(dish.bicker("you", first));
  dish.busy = false;
  aside((async () => {
    for (const round of more) {
      await until(keepGoing(app));
      dish.busy = true;
      await until(dish.bicker("you", round));
      dish.busy = false;
    }
    app.toast(`${name} gets one note that you said something back`);
  })());
  await turn.pause(2000);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => looking(app, turn, {
  shooed: "ben",
  line: "Dee and Ben are bickering",
  hint: "Tap Ben to hear them",
  show: (dish) => dish.bicker("ben", app.words.hersToBen),
  last: app.version.last
});
