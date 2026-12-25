import { make } from "../conversation/dom.js";
import { headMarkup } from "../conversation/head.js";
import { ICONS } from "../conversation/marks.js";
import { holdToTalk } from "../conversation/hold.js";
import { cookDish, deesDish, flicking, onward, noted, looking } from "./shared.js";

function record(app) {
  const el = make(`<div class="ask"><p class="hint">what's your shoo?</p><p class="once">Say it once. Your chef uses it on every flick, and you can change it whenever.</p><div class="row"><span class="head still">${headMarkup(app.me)}</span><button type="button" class="talk" aria-label="Hold to talk">${ICONS.mic}</button></div><button type="button" class="quiet-one">Use a ready-made one</button></div>`);
  app.over(el);
  return new Promise((done) => {
    const end = (line) => { el.classList.add("gone"); setTimeout(() => el.remove(), 260); done(line); };
    holdToTalk(el.querySelector(".talk"), { face: el.querySelector(".head"), hint: el.querySelector(".hint"), line: app.words.yours, done: end });
    el.querySelector(".quiet-one").onclick = () => end(app.words.house);
  });
}

export async function cook(app, turn) {
  const dish = cookDish(app), line = await turn.until(record(app));
  await turn.until(flicking(app, dish, turn, {
    label: (name) => `Shooed ${name}`,
    talk: () => dish.cookSays(line),
    note: (cook) => [`${cook} shooed you off the banana croffle`, "Tap to hear it"]
  }));
  if (dish.eating.size) app.tip("Flick another. Same shoo, nothing to say");
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const dish = deesDish(app), { name } = dish.host, line = app.words.hers;
  await noted(app, turn, dish, `${name} shooed you off the strawberry cake`, "Tap to hear it");
  dish.swatted.add("you");
  dish.mark("you");
  await turn.until(dish.cookSays(line));
  dish.busy = false;
  dish.onHead = (who) => { if (!dish.busy) turn.aside(who === "you" ? dish.cookSays(line) : dish.hear(who, dish.said[who])); };
  app.toast(`That's what ${name} always says`);
  await turn.pause(2000);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => looking(app, turn, {
  shooed: "ben",
  line: "Dee shooed Ben",
  hint: "Tap Ben to hear Dee's shoo",
  show: (dish) => dish.cookSays(app.words.hers),
  last: app.version.last
});
