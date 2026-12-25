import { make } from "../conversation/dom.js";
import { plate } from "../conversation/plates.js";
import { Food, biteSpot } from "../conversation/food.js";
import { Head, headMarkup } from "../conversation/head.js";
import { markOf } from "../conversation/marks.js";
import { bite, pop, shine } from "../conversation/sounds.js";
import { races, isClean, counted } from "./counting.js";

const LOOK_MS = 2400, STAGGER_MS = 170, RIM = 164, CENTRE = { x: 195, y: 198 }, BIG_BITE = 2.1;
const SEATS = [-52, 232, 20, 160, -90, 200, 60, 120, -20, 90];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export class Dish {
  constructor(app, data) {
    Object.assign(this, { app, data, heads: {}, done: new Set() });
    const host = app.people[data.who];
    this.el = make(`<article class="post"><header><span class="avatar"><span class="head still">${headMarkup(host)}</span></span><span class="by"><b></b><i></i></span></header><div class="stage">${plate("porcelain")}</div><h2></h2><p class="from" aria-live="polite"></p><div class="acts"><button type="button" class="chomp">${markOf("teeth")}</button></div></article>`);
    this.el.style.setProperty("--cloth", host.cloth);
    this.el.querySelector("b").textContent = data.who === "you" ? "you" : host.name;
    this.el.querySelector("i").textContent = data.at;
    this.el.querySelector("h2").textContent = data.name;
    this.food = new Food(data.photo, app.shapes[data.photo]);
    this.stage = this.el.querySelector(".stage");
    this.stage.append(this.food.el);
    this.button = this.el.querySelector(".chomp");
    this.button.setAttribute("aria-label", `Chomp ${data.name}`);
    this.button.onclick = () => this.mine();
    this.el.querySelector(".acts").hidden = data.who === "you";
    for (const who of data.ate) this.seat(who);
    for (const race of races(app, data).filter(isClean)) this.done.add(race.id || "five");
    this.food.el.classList.toggle("gone", this.done.size > 0);
    this.write();
  }

  seen(who) { return who === "you" || this.app.state.friends.includes(who); }

  seat(who) {
    if (!this.seen(who) || this.heads[who]) return;
    const n = Object.keys(this.heads).length, turn = (SEATS[n % SEATS.length] * Math.PI) / 180, home = { x: CENTRE.x + Math.cos(turn) * RIM, y: CENTRE.y + Math.sin(turn) * RIM, r: Math.cos(turn) * 9, s: 0.92 };
    const head = new Head(this.app.people[who], { ...home, s: 0 });
    head.home = home;
    head.go(home);
    head.layer(7);
    head.el.tabIndex = -1;
    this.heads[who] = head;
    this.stage.append(head.el);
  }

  write() {
    const { app, data } = this, from = this.el.querySelector(".from");
    from.replaceChildren(...counted(app, data).map((line) => Object.assign(document.createElement("span"), { textContent: line })));
    this.el.classList.toggle("done", data.ate.includes("you"));
    this.button.disabled = data.ate.includes("you") || (app.rule === "five" && !races(app, data)[0].left);
  }

  arrive() {
    if (this.here) return;
    this.here = true;
    this.timer = setTimeout(() => this.data.ate.forEach((who, i) => setTimeout(() => this.here && this.eat(who, i), i * STAGGER_MS)), this.data.ate.length ? LOOK_MS : 0);
  }

  leave() {
    if (!this.here) return;
    this.here = false;
    clearTimeout(this.timer);
    if (this.over) return;
    this.food.bites.forEach((b) => { if (b) b.to = 0; });
    for (const head of Object.values(this.heads)) { head.go(head.home); head.mouth(0); }
  }

  async eat(who, slot) {
    const head = this.heads[who], spot = biteSpot(this.food.shape, slot);
    if (head) {
      head.go({ x: spot.x + spot.side * 26, y: spot.y, r: spot.side * -14, s: 1 });
      head.mouth(0.9);
      await wait(190);
      head.mouth(0);
    }
    this.food.bite(slot, BIG_BITE).to = 1;
    this.food.kick(1.6);
    if (head) {
      for (let i = 0; i < 3; i++) { await wait(120); head.mouth(i % 2 ? 0 : 0.35); }
      head.mouth(0);
      if (this.here || this.over) head.go(head.home);
    }
  }

  async take(who) {
    if (this.data.ate.includes(who)) return;
    if (this.app.rule === "five" && !races(this.app, this.data)[0].left) return;
    this.data.ate.push(who);
    this.seat(who);
    this.write();
    bite();
    await this.eat(who, this.data.ate.length - 1);
    await this.check();
  }

  mine() {
    this.here = true;
    clearTimeout(this.timer);
    this.data.ate.forEach((who, i) => { const b = this.food.bite(i, BIG_BITE); b.to = 1; });
    return this.take("you");
  }

  async check() {
    for (const race of races(this.app, this.data)) {
      const id = race.id || "five";
      if (!isClean(race) || this.done.has(id)) continue;
      this.done.add(id);
      await this.clean(race);
    }
  }

  async clean(race) {
    this.over = true;
    const took = this.data.seconds || Math.max(1, Math.round((performance.now() - this.posted) / 1000)), group = this.app.state.groups.find((g) => g.id === race.id), gold = group && took < group.best;
    this.food.el.classList.add("gone");
    this.el.classList.toggle("gold", !!gold);
    for (const head of Object.values(this.heads)) { head.kick({ y: -900 }); head.mouth(0.8); }
    shine();
    const card = make(`<div class="time-card" role="status"><small></small><b>${took}<i>${took === 1 ? "second" : "seconds"}</i></b><p></p></div>`);
    card.querySelector("small").textContent = race.name ? `${race.name} ate it in` : "Five friends ate it in";
    card.querySelector("p").textContent = gold ? `Fastest plate this week. It beat ${group.bestDish} by ${group.best - took}.` : this.app.rule === "five" ? "Anybody else is too late." : "Clean plate.";
    if (gold) Object.assign(group, { best: took, bestDish: `${this.data.who === "you" ? "your" : this.app.people[this.data.who].name + "'s"} ${this.data.name.toLowerCase()}` });
    this.el.querySelector(".time-card")?.remove();
    this.el.append(card);
    await wait(700);
    for (const head of Object.values(this.heads)) head.mouth(0);
    await wait(2600);
    card.remove();
    this.write();
  }

  tick(dt) {
    this.food.tick(dt);
    for (const head of Object.values(this.heads)) head.tick(dt);
  }

  async race(order) {
    this.posted = performance.now();
    this.here = true;
    for (const who of order) {
      await wait(500 + Math.random() * 700);
      if (!this.el.isConnected) return;
      pop();
      await this.take(who);
    }
  }
}
