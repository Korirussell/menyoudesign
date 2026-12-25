import { Dish } from "../hot-plate/dish.js";
import { span } from "../hot-plate/words.js";
import { headMarkup } from "../conversation/head.js";
import { MIDDLE, biteSpot } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { tucked, mask, prints } from "./art.js";

const SPIN = 1500, PUFF = 1.46, BACK = 0.55, HOST = { x: 195, y: 214, s: 2.3, r: -3 };

export class Plate extends Dish {
  already(who) {
    super.already(who);
    if (!this.data.bitten) for (const b of this.food.bites) if (b) b.gone = b.to = 0;
  }

  warmth(hours) {
    this.hours = hours;
    this.steam.heat = 0;
    this.el.querySelector(".from").textContent = "homemade";
    this.el.querySelector(".by i").textContent = hours < 0.05 ? "just now" : `${span(hours).replace("an hour", "1 hour")} ago`;
    this.count();
  }

  munch(who) {
    const slot = this.join(who), bite = this.food.bite(slot), { side, ...at } = this.spotFor(who), head = this.seat(who);
    bite.gone = bite.to = 1;
    head.jump(at);
    head.layer(5);
    this.eating.add(who);
    this.crumbs.scatter(6);
    this.mess.leave(slot, this.app.people[who].mess);
    this.count();
  }

  sit(who) {
    super.sit(who);
    if (!this.data.bitten && !this.cleaned && this.ate.includes(who)) this.food.bite(this.ate.indexOf(who)).to = 0;
  }

  async spit(who, pause) {
    const slot = this.ate.indexOf(who), head = this.heads[who], spot = biteSpot(this.food.reach, slot), { x, y } = head.now;
    this.eating.delete(who);
    head.mouth(0);
    head.shake = 5;
    head.go({ s: PUFF, r: 0 });
    await pause(270);
    head.shake = 0;
    head.mouth(1);
    head.go({ s: 1.2, x: x + (head.home.x - x) * BACK, y: y + (head.home.y - y) * BACK, r: spot.side * -14 });
    sound.cough(110 + head.person.voice.pitch * 26);
    this.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, spot, 15);
    await pause(200);
    this.food.bite(slot).to = 0;
    this.food.kick(0.7);
    await pause(130);
    this.sit(who);
  }

  async coughUp(pause) {
    await Promise.all([...this.eating].map((who, i) => pause(i * 130).then(() => this.spit(who, pause))));
    this.food.kick(1.5);
    sound.pop();
  }

  async backToIt(pause) {
    for (const who of this.ate) {
      const { side, ...at } = this.spotFor(who), head = this.heads[who];
      head.layer(5);
      head.go(at);
      await pause(110);
      this.eating.add(who);
      this.food.bite(this.ate.indexOf(who)).to = 1;
      this.crumbs.burst(at, 6, 0.8);
      sound.bite();
    }
    await pause(700);
    for (const who of this.ate) this.sit(who);
    await pause(300);
  }

  mark(who) {
    const { el } = this.heads[who];
    if (!el.querySelector(".tucked")) el.prepend(tucked());
  }

  unmark(who) { this.heads[who].el.querySelector(".tucked")?.remove(); }

  badge(who) { this.heads[who]?.el.append(mask()); }

  async shoo(who, pause, flick) {
    const head = this.heads[who], way = Math.sign(flick?.x ?? head.now.x - MIDDLE.x) || 1;
    if (!flick) { this.hit(head.now, way); await pause(130); }
    this.swatted.add(who);
    sound.swat();
    navigator.vibrate?.(30);
    this.crumbs.burst(head.now, 10, 1);
    this.food.kick(1.6);
    head.kick(flick ? { x: flick.x * 9, y: flick.y * 9, r: way * SPIN } : { r: way * SPIN });
    await this.spit(who, pause);
    this.mark(who);
  }

  unshoo(who) {
    this.swatted.delete(who);
    this.unmark(who);
    this.munch(who);
  }

  async cookSays(text) {
    const head = this.bringHost(HOST);
    sound.pop();
    const whole = await this.say(this.data.who, text, { x: MIDDLE.x, y: 336 }, head);
    this.sendHost();
    return whole;
  }

  async hear(who, text) {
    const head = this.heads[who], { home } = head;
    head.layer(11);
    head.go({ x: home.x + (MIDDLE.x - home.x) * 0.24, y: home.y + (MIDDLE.y - home.y) * 0.24, s: 1.6 });
    sound.pop();
    await this.say(who, text, { x: home.x, y: home.y > MIDDLE.y ? home.y - 104 : home.y + 88 }, head);
    this.sit(who);
  }

  ghost(person) {
    const at = this.homeOf(person.id), el = make(`<button type="button" class="ghost">${headMarkup(person)}</button>`);
    el.style.left = `${at.x - 32}px`;
    el.style.top = `${at.y - 32}px`;
    el.setAttribute("aria-label", person.name);
    this.stage.append(el);
    this.missing = el;
    return el;
  }

  homeOf(who) {
    const head = this.seat(who), { home } = head;
    head.el.remove();
    delete this.heads[who];
    return home;
  }

  async everyone(pause) {
    for (const who of this.friends) if (!this.ate.includes(who)) { await this.chomp(who, pause, { quick: 0.7 }); await pause(120); }
    for (const b of this.food.bites) if (b) b.to = 1;
    await pause(400);
    await this.finish(pause, 0.8);
  }

  print() { this.stage.append(prints(this.swatted.size)); }
  line(text) { this.el.querySelector(".from").textContent = text; }
}
