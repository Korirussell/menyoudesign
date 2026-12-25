import { ending } from "../eat-more/shared.js";
import { make } from "../conversation/dom.js";
import { headMarkup } from "../conversation/head.js";
import { pop, shine } from "../conversation/sounds.js";
import { table, crash } from "./race.js";
import { timeCard } from "./result.js";

const FASTER = 1.6;

function awards(app) {
  const el = make(`<section class="awards"><h3>and also</h3><div class="winners"></div></section>`), row = el.querySelector(".winners");
  for (const { who, title, why } of app.words.awards) {
    const one = make(`<div class="winner"><span class="head still">${headMarkup(app.people[who])}</span><div><h4></h4><p></p></div></div>`);
    one.querySelector("h4").textContent = title;
    one.querySelector("p").textContent = why;
    one.style.setProperty("--cloth", app.people[who].cloth);
    row.append(one);
  }
  return el;
}

function yours(app) {
  const { stats } = app.words, el = make(`<section class="stats"><h3>your stats</h3><p class="secret">Only you see this</p><dl></dl><p class="tipoff"></p></section>`), list = el.querySelector("dl");
  for (const { name, value, more } of stats.list) {
    const one = make(`<div><dt></dt><dd></dd><small></small></div>`);
    one.querySelector("dt").textContent = name;
    one.querySelector("dd").textContent = value;
    one.querySelector("small").textContent = more;
    list.append(one);
  }
  el.querySelector(".tipoff").textContent = stats.hint;
  return el;
}

export async function group(app, turn) {
  const { pause, until } = turn, dish = table(app, "mine", { gold: true, asleep: false });
  dish.busy = true;
  dish.el.classList.add("sunday-replay");
  dish.el.append(make(`<h3 class="of-the-week">golden plate of the week</h3>`));
  await pause(1100);
  dish.awaiting();
  dish.startClock({ rate: FASTER });
  await crash(dish, turn, app.words.plans.fast, FASTER, app.words.record);
  await dish.finish(pause, 0.5);
  await pause(300);
  timeCard(dish, "banana croffle, eaten in", app.words.record, "Kori cooked it. Nobody beat it all week.");
  await pause(1400);
  await until(app.next("More awards"));

  const more = app.over(awards(app));
  for (const one of more.querySelectorAll(".winner")) { await pause(420); one.classList.add("in"); pop(); }
  await until(app.next("Your stats"));
  app.over(yours(app));
  shine();
  await pause(1200);
  await until(app.next("That's all of it"));
  ending(app, app.version.last);
}
