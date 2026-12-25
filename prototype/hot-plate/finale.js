import { make } from "../conversation/dom.js";
import { clink, thud, pop } from "../conversation/sounds.js";
import { tilt } from "../conversation/tilt.js";
import { Dish } from "./dish.js";
import { span, lower } from "./words.js";

const TALL = 21, MOST = 18, FAST = 0.62;

export async function finale(app, dish, turn, { stack, other }) {
  const { pause, until } = turn;
  await dish.finish(pause);
  await pause(1700);
  let again = true;
  while (again) again = (await until(replay(app, dish, turn))) === "again";
  await pile(app, dish, turn, stack);
  const el = app.over.current;
  el.querySelector(".other").onclick = () => app.play(other);
  el.querySelector(".same").onclick = () => app.play();
  el.querySelector(".other").textContent = other === "cook" ? "Now be the cook" : "Now be the friend";
}

async function replay(app, dish, turn) {
  const { pause, until } = turn, { data, friends, words } = dish;
  const film = new Dish(app, { ...data, chomps: [], after: 0 }, friends, { replay: true });
  const el = make(`<section class="film"><div class="bar"><i></i></div><p class="line"></p><div class="ends"><button type="button" class="big share">Send the video</button><div><button type="button" class="again">Watch again</button><button type="button" class="on">Put it on the stack</button></div></div></section>`);
  el.style.setProperty("--cloth", film.host.cloth);
  el.prepend(film.el);
  app.over(el);
  app.also(film);
  const line = el.querySelector(".line"), bar = el.querySelector(".bar i"), log = dish.log, name = (who) => (who === app.me.id ? "you" : app.people[who].name.toLowerCase());
  try {
    line.textContent = `${dish.mine ? "your" : `${film.host.name.toLowerCase()}'s`} plate, served hot`;
    await pause(700);
    for (const [i, { kind, who }] of log.entries()) {
      bar.style.transform = `scaleX(${(i + 1) / (log.length + 1)})`;
      line.textContent = { chomp: name(who), swat: `${name(who)} got swatted`, sneak: `${name(who)} snuck back` }[kind];
      if (kind === "swat") { if (!film.eating.has(who)) film.eating.add(who); await film.swat(who, pause, { quick: 0.7 }); } else { await film.chomp(who, pause, { sneaky: kind === "sneak", quick: FAST }); await pause(130); const eaters = [...film.eating]; if (eaters.length > 2 && log[i + 1]?.who !== eaters[0]) film.sit(eaters[0]); }
    }
    line.textContent = "everybody";
    await film.finish(pause, 0.75);
    bar.style.transform = "scaleX(1)";
    line.textContent = `${words.clean === "all gone" ? "all gone" : "gone"} in ${span(dish.hours)}`;
    await pause(500);
    el.classList.add("over");
    el.querySelector(".share").onclick = () => app.toast("The app opens your share sheet here");
    return await until(new Promise((done) => { el.querySelector(".again").onclick = () => done("again"); el.querySelector(".on").onclick = () => done("on"); }));
  } finally { app.drop(film); }
}

const plateSide = (cloth, i) => `<i style="--rim:${cloth};--shift:${Math.round(Math.sin(i * 2.7) * 7)}px;bottom:${i * TALL}px;z-index:${MOST - i}"></i>`;

async function pile(app, dish, { pause }, title) {
  const had = Math.min(MOST, app.set.stack + (app.set.won || 0)), cloths = Object.values(app.people).map((p) => p.cloth);
  app.set.won = (app.set.won || 0) + 1;
  const total = app.set.stack + app.set.won;
  const el = make(`<section class="pile"><h3></h3><b class="sum">${total - 1}</b><p></p><div class="plates">${Array.from({ length: had }, (_, i) => plateSide(cloths[(i * 3 + 1) % cloths.length], i)).join("")}</div><div class="ends"><button type="button" class="big other"></button><button type="button" class="same">Play this side again</button></div></section>`);
  el.querySelector("h3").textContent = title;
  el.querySelector("p").textContent = `${dish.data.drink ? "glasses and plates" : "clean plates"} with ${app.set.group}. Everyone who ate gets one`;
  el.style.setProperty("--cloth", dish.host.cloth);
  app.over(el);
  app.over.current = el;
  const plates = el.querySelector(".plates"), sway = () => { if (!el.isConnected) return; plates.style.setProperty("--lean", `${tilt.turn * 0.12}deg`); requestAnimationFrame(sway); };
  sway();
  await pause(550);
  const top = make(plateSide(dish.host.cloth, had));
  top.className = "new";
  top.title = lower(dish.data.name);
  plates.append(top);
  await pause(330);
  clink();
  thud();
  navigator.vibrate?.(25);
  plates.classList.add("wobble");
  el.querySelector(".sum").textContent = total;
  el.querySelector(".sum").classList.add("up");
  await pause(500);
  pop();
  el.classList.add("over");
}
