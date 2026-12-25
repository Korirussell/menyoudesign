import { Plate } from "../why-swat/plate.js";
import { MIDDLE, biteSpot } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";

const MOVED = 14, TRAIL = 90, SOFT = 0.5, HARD = 1.2, FAR = 540, AIM = 0.9, METRES = 1.9, MOST = 9.9;
const TALKERS = [{ x: 104, y: 232, s: 1.9, r: -4 }, { x: 288, y: 232, s: 1.9, r: 4 }];

export const TAP = { x: 0, y: 0, power: 1, metres: 1.2, tapped: true };

export class Flicked extends Plate {
  wire(head, who) {
    let from = null, trail = [];
    const { el } = head, scale = () => this.stage.getBoundingClientRect().width / this.stage.offsetWidth;
    const back = () => { from = null; if (this.eating.has(who)) { const { side, ...at } = this.spotFor(who); head.go(at); } };
    el.addEventListener("pointerdown", (e) => { from = { x: e.clientX, y: e.clientY, head: { ...head.now } }; trail = [{ x: e.clientX, y: e.clientY, t: e.timeStamp }]; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", (e) => {
      if (!from || this.busy || !this.eating.has(who)) return;
      trail = [...trail.filter((p) => e.timeStamp - p.t < TRAIL), { x: e.clientX, y: e.clientY, t: e.timeStamp }];
      head.jump({ x: from.head.x + (e.clientX - from.x) / scale(), y: from.head.y + (e.clientY - from.y) / scale() });
    });
    el.addEventListener("pointercancel", back);
    el.addEventListener("pointerup", (e) => {
      if (!from) return;
      const far = Math.hypot(e.clientX - from.x, e.clientY - from.y) / scale(), [start] = trail, k = scale() * Math.max(16, e.timeStamp - start.t);
      const v = { x: (e.clientX - start.x) / k, y: (e.clientY - start.y) / k }, speed = Math.hypot(v.x, v.y);
      head.flicked = far > MOVED;
      if (!head.flicked) return back();
      if (speed < 0.05) Object.assign(v, { x: e.clientX - from.x, y: e.clientY - from.y });
      from = null;
      setTimeout(() => { head.flicked = false; }, 60);
      if (this.busy) return back();
      this.onHead?.(who, { ...v, power: speed < SOFT ? 0 : speed < HARD ? 1 : 2, metres: Math.min(MOST, Math.max(0.2, speed * METRES)) });
    });
    el.addEventListener("click", () => { if (!head.flicked) this.onHead?.(who, TAP); });
  }

  way(who, { x, y }) {
    const { now } = this.heads[who], away = x || y ? { x, y } : { x: now.x - MIDDLE.x || 1, y: now.y - MIDDLE.y }, long = Math.hypot(away.x, away.y);
    return { x: away.x / long, y: away.y / long };
  }

  async fly(who, pause, flick) {
    if (flick.power === 2) return this.launch(who, pause, flick);
    const head = this.heads[who], { x, y } = this.way(who, flick), turn = Math.sign(x) || 1;
    if (flick.tapped) { this.hit(head.now, turn); await pause(130); }
    this.swatted.add(who);
    flick.power ? sound.swat() : sound.pop();
    navigator.vibrate?.(flick.power ? 30 : 10);
    this.food.kick(flick.power ? 1.6 : 0.6);
    head.kick(flick.power ? { x: x * 900, y: y * 900, r: turn * 1500 } : { x: x * 160, y: y * 160 });
    await this.spit(who, pause);
    this.mark(who);
  }

  async launch(who, pause, flick) {
    const head = this.heads[who], { x, y } = this.way(who, flick), turn = Math.sign(x) || 1, slot = this.ate.indexOf(who);
    this.swatted.add(who);
    this.eating.delete(who);
    sound.swat();
    sound.whoosh();
    navigator.vibrate?.([40, 30, 60]);
    this.crumbs.burst(head.now, 26, 1.7);
    this.food.kick(3);
    this.jolt();
    head.layer(14);
    head.mouth(1);
    head.go({ x: head.now.x + x * FAR, y: head.now.y + y * FAR, r: turn * 1080, s: 1.7 });
    await pause(110);
    sound.cough(110 + head.person.voice.pitch * 26);
    this.crumbs.spray({ ...head.now }, biteSpot(this.food.reach, slot), 22);
    await pause(560);
    this.food.bite(slot).to = 0;
    head.jump({ x: head.home.x, y: -480, r: turn * -540, s: 1 });
    this.mark(who);
    await pause(240);
    head.go(head.home);
    await pause(200);
    sound.thud();
    this.jolt();
    this.sit(who);
    head.kick({ r: turn * 900 });
    await pause(260);
  }

  aims(who, flick) {
    if (flick.tapped) return true;
    const { now } = this.heads[who], to = { x: this.spot.x - now.x, y: this.spot.y - now.y }, way = this.way(who, flick), gap = Math.atan2(to.y, to.x) - Math.atan2(way.y, way.x);
    return Math.abs(Math.atan2(Math.sin(gap), Math.cos(gap))) < AIM;
  }

  sleeper(person) {
    const el = this.ghost(person);
    this.spot = { x: parseFloat(el.style.left) + 32, y: parseFloat(el.style.top) + 32 };
    el.classList.add("asleep");
    return el;
  }

  async crash(who, pause) {
    const head = this.heads[who], { x, y } = this.spot, inward = x < MIDDLE.x ? 1 : -1, slot = this.ate.indexOf(who);
    this.swatted.add(who);
    this.eating.delete(who);
    sound.swat();
    sound.whoosh();
    this.food.kick(2.4);
    this.crumbs.burst(head.now, 18, 1.4);
    head.layer(14);
    head.mouth(1);
    head.go({ x: x + inward * 34, y, s: 1.25, r: -inward * 380 });
    await pause(250);
    sound.thud();
    sound.cough(110 + head.person.voice.pitch * 26);
    navigator.vibrate?.([40, 30, 60]);
    this.crumbs.spray({ ...head.now }, biteSpot(this.food.reach, slot), 18);
    this.crumbs.burst(this.spot, 14, 1.2);
    this.jolt();
    this.missing.classList.remove("asleep", "asking");
    this.missing.classList.add("bonked");
    await pause(200);
    this.food.bite(slot).to = 0;
    head.home = { x: x + inward * 62, y: y + 12, r: -inward * 16, s: 1 };
    this.sit(who);
    this.mark(who);
    await pause(420);
  }

  async fetched(who, pause) {
    this.missing.remove();
    await this.chomp(who, pause);
    await pause(500);
  }

  async bicker(who, lines) {
    const cook = this.bringHost(TALKERS[0]), friend = this.heads[who];
    friend.layer(12);
    friend.go(TALKERS[1]);
    sound.pop();
    let whole = true;
    for (const [i, line] of lines.entries()) {
      const mine = i % 2 === 0;
      (mine ? cook : friend).kick({ y: -260 });
      whole = await this.say(mine ? this.data.who : who, line, { x: mine ? 130 : 262, y: 326 }, mine ? cook : friend);
      if (!whole) break;
    }
    this.sendHost();
    this.sit(who);
    return whole;
  }

  jolt() { this.stage.animate([{ transform: "none" }, { transform: "translate(7px,-6px) rotate(1.2deg)" }, { transform: "translate(-6px,4px) rotate(-1deg)" }, { transform: "none" }], { duration: 240 }); }

  measure(metres) {
    const el = make(`<b class="metres"></b>`);
    el.textContent = `${metres.toFixed(1)} m!`;
    this.stage.append(el);
    setTimeout(() => el.remove(), 1500);
  }
}
