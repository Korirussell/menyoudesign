import { Messy } from "../eat-more/messy.js";
import { HEAD } from "../conversation/head.js";
import { MIDDLE } from "../conversation/food.js";
import { span } from "../hot-plate/words.js";
import * as sound from "../conversation/sounds.js";
import { Slices } from "./slices.js";

const MUNCH = 1.2, OFF = 300;

export class Supper extends Messy {
  ghosts = {};

  build() {
    super.build();
    const seats = Object.fromEntries(this.friends.map((who) => { const { x, y } = this.homeOf(who); return [who, (Math.atan2(y - MIDDLE.y, x - MIDDLE.x) * 180) / Math.PI]; }));
    const food = this.dishUp(seats);
    this.food.el.replaceWith(food.el);
    this.food = food;
  }

  dishUp(seats) { return new Slices(this.data.photo, this.app.shapes[this.data.photo], seats, this.ate); }

  get missing() { return this.friends.filter((who) => !this.ate.includes(who)); }
  set missing(_) {}

  spotFor(who) {
    const { x, y, side } = this.food.pieces[who];
    return { x: x + side * 9, y: y - 0.3 * HEAD * MUNCH, r: side * 9, s: MUNCH, side };
  }

  warmth(hours) {
    this.hours = hours;
    const left = this.app.hotFor - hours;
    this.steam.heat = Math.max(0, left / this.app.hotFor) * 0.7;
    this.el.querySelector(".by i").textContent = `${span(hours).replace("an hour", "1 hour")} ago`;
    this.line(left > 0.001 ? `${span(left).replace("an hour", "1 hour")} left to clean it` : "went cold");
    this.el.classList.toggle("close", left > 0.001 && left < 1);
    this.count();
  }

  count() {
    const left = this.friends.length - this.ate.length;
    this.el.querySelector(".count").textContent = left ? `${left} ${left === 1 ? "bite" : "bites"} left` : "every bite gone";
    this.button.classList.toggle("done", this.ate.includes(this.app.me.id));
  }

  awaiting(who = this.missing) {
    for (const one of who) this.ghosts[one] = this.sleeper(this.app.people[one]);
  }

  forget(who) {
    this.ghosts[who]?.remove();
    delete this.ghosts[who];
  }

  async chomp(who, ...how) {
    this.forget(who);
    return super.chomp(who, ...how);
  }

  hit(...at) {
    super.hit(...at);
    const cry = [...this.stage.querySelectorAll(".cry")].at(-1), half = cry.offsetWidth * 0.68 + 12;
    cry.style.left = `${Math.max(half, Math.min(390 - half, parseFloat(cry.style.left)))}px`;
  }

  wake(who) {
    this.forget(who);
    const head = this.seat(who);
    head.kick({ y: -500, s: 4 });
    sound.pop();
    return head;
  }

  async turnsUp(who, pause) {
    this.wake(who);
    await pause(260);
    await this.chomp(who, pause);
    await pause(420);
    this.sit(who);
  }

  async whack(who, pause, flick) {
    const head = this.heads[who], munching = this.eating.has(who), from = Math.sign(head.now.x - MIDDLE.x) || 1;
    await this.swat(who, pause, { flick });
    await pause(420);
    head.jump({ x: MIDDLE.x - from * OFF, y: 330, r: from * 40, s: 1 });
    head.el.hidden = false;
    sound.whoosh();
    await this.chomp(who, pause);
    if (!munching) { await pause(260); this.sit(who); }
  }

  async turnGold(pause) {
    const spin = this.el.querySelector(".plate").animate([{ transform: "none" }, { transform: "rotateY(720deg) scale(1.06)" }, { transform: "rotateY(1080deg)" }], { duration: 1100, easing: "ease-in-out" });
    sound.whoosh();
    this.food.kick(3);
    await pause(560);
    this.data.gold = true;
    this.el.classList.add("gold");
    sound.shine();
    navigator.vibrate?.([20, 40, 60]);
    this.shout("golden!", { x: MIDDLE.x, y: 270 });
    await spin.finished;
  }

  async holdBreath(pause, last = this.missing[0]) {
    const bite = this.food.pieces[last], heads = Object.values(this.heads);
    for (const who of this.ate) this.sit(who);
    for (const head of heads) { head.layer(8); head.go({ x: head.home.x + (bite.x - head.home.x) * 0.3, y: head.home.y + (bite.y - head.home.y) * 0.3, s: 1.15 }); head.shake = 3; }
    await pause(1500);
    for (const head of heads) head.shake = 0;
  }

  async goCold(pause) {
    this.warmth(this.app.hotFor);
    this.food.el.classList.add("cold");
    for (const who of Object.keys(this.ghosts)) this.forget(who);
    sound.thud();
    this.food.kick(-1.6);
    for (const head of Object.values(this.heads)) { head.layer(head.homeLayer); head.go({ ...head.home, y: head.home.y + 12, r: head.home.r * 2.4, s: 0.94 }); }
    await pause(500);
    this.shout("so close", { x: MIDDLE.x, y: MIDDLE.y + 74 });
    await pause(1500);
  }
}
