import { Plate } from "./plate.js";

export function mine(app, { munching = app.set.munching, sitting = app.set.mine.filter((w) => !app.set.munching.includes(w)).slice(0, 1), more = {}, kind: Kind = Plate } = {}) {
  const dish = new Kind(app, { ...app.words.dishes.mine, after: 0.6, chomps: sitting, ...more }, app.set.mine);
  munching.forEach((who) => dish.munch(who));
  dish.said = app.words.said;
  app.show(dish);
  return dish;
}

export function theirs(app, { chomps = app.set.theirs.filter((w) => w !== "you").slice(0, 3), after = 0.5, more = {}, kind: Kind = Plate } = {}) {
  const dish = new Kind(app, { ...app.words.dishes.theirs, after, chomps: [], ...more }, app.set.theirs);
  chomps.forEach((who) => dish.munch(who));
  dish.onHead = (who) => { if (!dish.busy && who !== "you" && dish.said[who]) app.safely(dish.hear(who, dish.said[who])); };
  dish.said = app.words.said;
  app.show(dish);
  return dish;
}

export async function arrive(dish, { pause }) {
  dish.busy = true;
  await pause(650);
  await dish.coughUp(pause);
  await pause(350);
  if (dish.data.bitten) await dish.backToIt(pause);
  dish.busy = false;
}

export async function likeIt(app, dish, turn) {
  const { pause, until } = turn;
  await arrive(dish, turn);
  const cook = dish.host.name, tapped = new Promise((done) => { dish.onChomp = done; });
  app.tip(`${cook} made this. One tap to chomp`);
  await until(tapped);
  dish.onChomp = null;
  app.tip("");
  await dish.chomp(app.me.id, pause);
  await pause(1000);
  dish.sit(app.me.id);
  await pause(500);
}

export function swatting(app, dish, turn, then) {
  const { pause, aside } = turn;
  app.tip("Flick a face to shoo them off your plate");
  dish.onHead = (who, flick) => {
    if (dish.busy) return;
    if (!dish.eating.has(who)) return aside(dish.hear(who, dish.said[who]));
    app.tip("");
    aside((async () => {
      dish.busy = true;
      try {
        await dish.shoo(who, pause, flick);
        await then(who);
      } finally { dish.busy = false; }
    })());
  };
}

export const nameOf = (app, who) => app.people[who].name;
export const listed = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]);
export const shoosOf = (app, dish) => listed([...dish.swatted].map((w) => (w === "you" ? "you" : nameOf(app, w))));
