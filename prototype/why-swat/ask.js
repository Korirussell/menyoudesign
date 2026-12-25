import { make } from "../conversation/dom.js";
import { headMarkup } from "../conversation/head.js";
import { ICONS } from "../conversation/marks.js";
import { holdToTalk } from "../conversation/hold.js";

export function askWhy(app, name) {
  const { words } = app, el = make(`<div class="ask"><p class="hint"></p><div class="row"><span class="head still">${headMarkup(app.me)}</span><button type="button" class="talk" aria-label="Hold to talk">${ICONS.mic}</button></div><div class="picks"></div><form><input maxlength="60" aria-label="Type a line" placeholder="or type it" autocomplete="off"><button class="send" aria-label="Send">${ICONS.play}</button></form><button type="button" class="quiet-one">Just shoo</button></div>`);
  const hint = el.querySelector(".hint"), input = el.querySelector("input");
  hint.textContent = `tell ${name} why? (or don't)`;
  for (const line of words.shooLines) { const b = make(`<button type="button"></button>`); b.textContent = line; b.dataset.line = line; el.querySelector(".picks").append(b); }
  app.over(el);
  return new Promise((done) => {
    const end = (line) => { el.classList.add("gone"); setTimeout(() => el.remove(), 260); done(line); };
    app.closeAsk = () => end(null);
    holdToTalk(el.querySelector(".talk"), { face: el.querySelector(".head"), hint, line: words.spoken, done: end });
    for (const b of el.querySelectorAll("[data-line]")) b.onclick = () => end(b.dataset.line);
    el.querySelector("form").onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) end(input.value.trim()); };
    el.querySelector(".quiet-one").onclick = () => end("");
  });
}
