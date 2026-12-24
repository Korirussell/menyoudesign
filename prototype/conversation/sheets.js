import { make } from "./dom.js";
import { ICONS } from "./marks.js";
import { headMarkup } from "./head.js";
import starterFor from "./starters.js";
import { holdToTalk } from "./hold.js";

export class Sheets {
  constructor(app, el) {
    this.app = app;
    this.el = el;
    el.addEventListener("click", (e) => { if (e.target === el) this.close(); });
  }

  open(body, name) {
    this.back = document.activeElement;
    this.wasBusy = this.app.busy;
    this.el.replaceChildren(body);
    body.setAttribute("role", "dialog");
    body.setAttribute("aria-label", name);
    this.el.classList.add("on");
    this.el.inert = false;
    this.app.busy = true;
  }

  close() {
    this.el.classList.remove("on");
    this.el.inert = true;
    if (this.wasBusy !== undefined) this.app.busy = this.wasBusy;
    this.wasBusy = undefined;
    this.back?.focus?.({ preventScroll: true });
  }

  say(post) {
    const { app } = this, body = make(`<section class="sheet say-sheet"><div class="me"><span class="head still"></span></div><p class="hint">Hold and say it</p>
      <button type="button" class="talk" aria-label="Hold to talk">${ICONS.mic}</button>
      <div class="lines"></div><form><input id="say-text" maxlength="80" placeholder="or type it" autocomplete="off" aria-label="Type it"><button class="send" aria-label="Send">${ICONS.play}</button></form></section>`);
    const face = body.querySelector(".head");
    face.innerHTML = headMarkup(app.me);
    const send = (says) => { this.close(); app.safelyAdd(post, says); };
    starterFor(app.starters, post.data).forEach((line) => {
      const chip = make(`<button type="button" class="starter"></button>`);
      chip.textContent = line;
      chip.onclick = () => send(line);
      body.querySelector(".lines").append(chip);
    });
    holdToTalk(body.querySelector(".talk"), { face, hint: body.querySelector(".hint"), line: app.nextSample(), done: send });
    body.querySelector("form").onsubmit = (e) => { e.preventDefault(); const says = body.querySelector("input").value.trim(); if (says.length > 1) send(says); };
    this.open(body, "Say something");
    app.reveal(post);
  }

  words(post) {
    const { app } = this, body = make(`<section class="sheet words"><h3>Everything said</h3><ol></ol></section>`), list = body.querySelector("ol");
    const said = [...(post.data.says ? [[{ who: post.data.who, says: post.data.says }]] : []), ...post.table];
    for (const topic of said) topic.forEach(({ who, says }, i) => {
      const row = make(`<li class="${i ? "reply" : ""}"><span class="head still"></span><p><b></b><span></span></p></li>`);
      row.querySelector(".head").innerHTML = headMarkup(app.people[who]);
      row.querySelector("b").textContent = app.people[who].name;
      row.querySelector("p span").textContent = says;
      list.append(row);
    });
    if (!said.length) list.append(make(`<li><p>Nobody's said anything yet</p></li>`));
    this.open(body, "Everything said");
  }

  mine(post) {
    const body = make(`<section class="sheet menu"></section>`), has = post.spoken;
    const add = (label, act) => { const b = make(`<button type="button"></button>`); b.textContent = label; b.onclick = () => { this.close(); act(); }; body.append(b); };
    if (has) add("Hear it", () => post.heads[this.app.me.id].el.click());
    add(has ? "Say it again" : "Say something", () => this.say(post));
    if (has) add("Take it back", () => { post.takeBack(); this.app.toast("Taken back"); });
    this.open(body, "Your review");
  }
}
