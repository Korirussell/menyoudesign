import { headMarkup } from "../conversation/head.js";
import { make } from "../conversation/dom.js";

export const nameOf = (app, who) => (who === "you" ? "you" : app.people[who].name);
export const listed = (names) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.at(-1) : names[0]);
export const knownTo = (app, who) => who === "you" || app.state.friends.includes(who);

export function headOf(app, who, hidden = !knownTo(app, who)) {
  if (hidden) return make(`<span class="head still"><img src="assets/art/chef_closed.svg" alt=""></span>`);
  return make(`<span class="head still">${headMarkup(app.people[who])}</span>`);
}

export function row(app, who, line, ...doing) {
  const el = make(`<div class="person"><span class="face"></span><p><b></b><small></small></p></div>`);
  el.querySelector(".face").append(headOf(app, who));
  el.querySelector("b").textContent = app.people[who].name;
  el.querySelector("small").textContent = line;
  el.append(...doing);
  return el;
}

export function button(text, tap, look = "", label) {
  const el = make(`<button type="button" class="${look}"></button>`);
  el.textContent = text;
  if (label) el.setAttribute("aria-label", label);
  el.onclick = tap;
  return el;
}

export function screen(app, { title, cloth, back, look = "" }) {
  const el = make(`<section class="room ${look}"><div class="scroller"><button type="button" class="back" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><h3></h3><div class="body"></div></div></section>`);
  el.style.setProperty("--cloth", cloth);
  el.querySelector("h3").textContent = title;
  el.querySelector(".back").onclick = back;
  return el;
}

export const head = (text) => Object.assign(document.createElement("h4"), { textContent: text });
export const line = (text, look = "say") => Object.assign(document.createElement("p"), { textContent: text, className: look });
