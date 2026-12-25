import { make } from "../conversation/dom.js";
import { ICONS } from "../conversation/marks.js";
import { holdToTalk } from "../conversation/hold.js";

const WAIT = 3400;

export function pill(app, dish, text) {
  const el = make(`<div class="pill"><span></span><button type="button" class="say" aria-label="Hold to say it yourself">${ICONS.mic}</button><button type="button" class="undo">Undo</button></div>`);
  el.querySelector("span").textContent = text;
  document.querySelector("#sent").replaceChildren();
  app.over(el);
  let end, timer;
  const over = new Promise((done) => { end = (out) => { clearTimeout(timer); el.remove(); done(out); }; });
  const say = el.querySelector(".say");
  holdToTalk(say, { face: dish.el.querySelector(".avatar .head"), hint: el.querySelector("span"), line: app.words.spoken, done: (line) => end({ line }) });
  say.addEventListener("pointerdown", () => clearTimeout(timer));
  say.addEventListener("keydown", () => clearTimeout(timer));
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => end({}), WAIT); };
  say.addEventListener("pointerup", wait);
  say.addEventListener("keyup", wait);
  el.querySelector(".undo").onclick = () => end({ undone: true });
  return { over, wait, finish: () => end({}) };
}
