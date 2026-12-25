import { make } from "../conversation/dom.js";
import { markOf } from "../conversation/marks.js";
import { headMarkup } from "../conversation/head.js";
import { buzz } from "../conversation/sounds.js";
import { clockAt } from "./words.js";

const card = (app, title, body, tag = "span") => {
  const el = make(`<${tag} class="note"><span class="badge">${markOf("teeth", app.me)}</span><span class="text"><small>MenYou<i>now</i></small><b></b><span></span></span></${tag}>`);
  el.querySelector("b").textContent = title;
  el.querySelector(".text > span").textContent = body;
  return el;
};

export function sent(app, who, title, body) {
  document.querySelector("#sent").replaceChildren();
  const el = make(`<div class="sent"><span class="head still">${headMarkup(app.people[who])}</span><p></p></div>`);
  el.querySelector("p").textContent = `${app.people[who].name} gets this`;
  el.append(card(app, title, body));
  document.querySelector("#sent").append(el);
  setTimeout(() => el.remove(), 4600);
}

export async function lock(app, { until, pause }, { hour, title, body }) {
  const el = make(`<section class="lock"><time></time><p>Tap the note</p></section>`), note = card(app, title, body, "button");
  el.querySelector("time").textContent = clockAt(hour).replace(/ [AP]M/, "");
  el.append(note);
  app.over(el);
  await pause(700);
  note.classList.add("in");
  buzz();
  navigator.vibrate?.([30, 60, 30]);
  await until(new Promise((done) => { note.onclick = done; }));
  el.classList.add("off");
  setTimeout(() => el.remove(), 320);
}
