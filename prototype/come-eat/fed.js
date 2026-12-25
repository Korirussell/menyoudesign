import { Plate } from "../why-swat/plate.js";
import { MIDDLE, biteSpot } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";

const FULL = 3, GROW = 0.24, CHEF = { x: 195, y: 250, s: 1.75, r: -3 };

export class Fed extends Plate {
  spoons = {};

  sleeper(person) {
    const el = this.ghost(person);
    el.classList.add("asleep");
    return el;
  }

  async beam(text) {
    const head = this.bringHost(CHEF);
    head.el.classList.add("beaming");
    head.kick({ y: -420 });
    sound.shine();
    const whole = await this.say(this.data.who, text, { x: MIDDLE.x, y: 336 }, head);
    head.el.classList.remove("beaming");
    this.sendHost();
    return whole;
  }

  async feed(who, pause) {
    const slot = this.ate.indexOf(who), head = this.heads[who], bite = this.food.bite(slot), spot = biteSpot(this.food.reach, slot), { side, ...at } = this.spotFor(who);
    const spoons = (this.spoons[who] = (this.spoons[who] || 0) + 1);
    head.layer(12);
    head.mouth(1);
    head.go({ ...at, s: at.s + spoons * GROW });
    await pause(this.eating.has(who) ? 60 : 260);
    this.crumbs.spray(spot, { x: head.now.x, y: head.now.y + 18 }, 9);
    await pause(230);
    bite.to = 1;
    sound.bite();
    navigator.vibrate?.(14);
    this.food.kick(1.3);
    head.kick({ s: 5 });
    this.mess.leave(slot, this.app.people[who].mess, 1, true);
    this.eating.add(who);
    await pause(260);
    if (spoons < FULL) return false;
    this.spoons[who] = 0;
    await pause(200);
    this.crumbs.burst(head.now, 30, 1.6);
    await this.spit(who, pause);
    this.food.kick(2.4);
    return true;
  }
}
