import { Fed } from "../come-eat/fed.js";
import { MIDDLE, biteSpot } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { mitt, splat } from "./art.js";

const MOVED = 14, AIM = 0.85, FULL = 3, SWELL = 0.34, FLIGHT = 300, CHEF = { x: 195, y: 262, s: 1.6, r: -4 };

export class Messy extends Fed {
  stuffed = {};
  peek() {}

  throwing(then) {
    let from = null;
    this.stage.classList.add("throwing");
    this.stage.onpointerdown = (e) => { from = e.target.closest(".head, .ghost") ? null : e; };
    this.stage.onpointerup = (e) => {
      if (!from) return;
      const x = e.clientX - from.clientX, y = e.clientY - from.clientY;
      from = null;
      if (Math.hypot(x, y) < MOVED) return;
      const way = Math.atan2(y, x), off = (h) => Math.abs(Math.atan2(Math.sin(way - this.angle(h)), Math.cos(way - this.angle(h))));
      const [who] = Object.keys(this.heads).filter((w) => !this.heads[w].el.hidden).sort((a, b) => off(this.heads[a]) - off(this.heads[b]));
      if (who && off(this.heads[who]) < AIM) then(who);
    };
  }

  angle({ now }) { return Math.atan2(now.y - MIDDLE.y, now.x - MIDDLE.x); }

  shout(text, at) {
    const el = make(`<b class="cry"></b>`);
    el.textContent = text;
    this.stage.append(el);
    const half = el.offsetWidth * 0.68 + 12;
    el.style.cssText = `left:${Math.max(half, Math.min(390 - half, at.x))}px;top:${Math.max(24, at.y - 74)}px`;
    setTimeout(() => el.remove(), 760);
  }

  async toss(to, pause, from = MIDDLE) {
    const el = make(`<i class="chunk"></i>`), high = Math.min(from.y, to.y) - 60;
    el.style.backgroundImage = `url(assets/photos/${this.data.photo}.webp)`;
    this.stage.append(el);
    sound.whoosh();
    const at = (x, y, r, s) => `translate(${x - 23}px,${y - 23}px) rotate(${r}deg) scale(${s})`;
    el.animate([{ transform: at(from.x, from.y, 0, 0.7) }, { transform: at((from.x + to.x) / 2, high, 220, 1.35), easing: "ease-in" }, { transform: at(to.x, to.y, 460, 1) }], { duration: FLIGHT, fill: "forwards" });
    try { await pause(FLIGHT); } finally { el.remove(); }
  }

  async stuff(who, pause) {
    const head = this.heads[who], times = (this.stuffed[who] = (this.stuffed[who] || 0) + 1), munching = this.eating.has(who);
    this.eating.delete(who);
    head.layer(12);
    head.mouth(1);
    this.food.kick(1.2);
    await this.toss({ x: head.now.x, y: head.now.y + 16 }, pause);
    head.mouth(0);
    head.go({ s: 1.2 + times * SWELL });
    head.kick({ s: 7, r: 200 });
    sound.bite();
    navigator.vibrate?.(18);
    this.crumbs.burst(head.now, 10, 1);
    this.shout(["mm!", "MMF", "too much"][times - 1], head.now);
    await pause(360);
    if (times < FULL) { if (munching) this.eating.add(who); return false; }
    this.stuffed[who] = 0;
    await this.heave(who, pause);
    return true;
  }

  async heave(who, pause) {
    const head = this.heads[who], slot = this.ate.indexOf(who);
    head.shake = 9;
    await pause(420);
    head.shake = 0;
    head.mouth(1);
    for (let i = 0; i < 4; i++) {
      sound.cough(100 + head.person.voice.pitch * 24);
      this.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, biteSpot(this.food.reach, slot), 26);
      this.crumbs.burst(head.now, 9, 1.5);
      head.go({ s: 2.1 - i * 0.3 });
      await pause(130);
    }
    this.food.kick(2.6);
    this.food.bite(slot).to = 0;
    await pause(160);
    this.sit(who);
  }

  async slap(who, pause) {
    const head = this.heads[who], slot = this.ate.indexOf(who), away = Math.sign(head.now.x - MIDDLE.x) || 1, tool = mitt(), { x, y } = head.now;
    this.eating.delete(who);
    head.layer(12);
    tool.style.left = `${x + away * 30 - 42}px`;
    tool.style.top = `${y - 60}px`;
    this.stage.append(tool);
    const turn = away * 30, far = away * 120;
    tool.animate([{ transform: `translateX(${far}px) rotate(${turn + away * 50}deg)` }, { transform: `rotate(${turn - away * 40}deg)`, offset: 0.35 }, { transform: `translateX(${away * 14}px) rotate(${turn - away * 20}deg)`, offset: 0.6 }, { transform: `translateX(${far * 1.6}px) rotate(${turn + away * 40}deg)`, opacity: 0 }], { duration: 620, easing: "ease-out" }).finished.then(() => tool.remove(), () => tool.remove());
    await pause(190);
    sound.thud();
    sound.swat();
    navigator.vibrate?.(35);
    this.shout("SMACK!", { x, y });
    head.mouth(1);
    head.kick({ x: -away * 1300, y: -260, r: -away * 700 });
    await pause(110);
    sound.cough(110 + head.person.voice.pitch * 26);
    this.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, biteSpot(this.food.reach, slot), 24);
    this.food.bite(slot).to = 0;
    this.food.kick(2);
    await pause(620);
    await this.chomp(who, pause, { sneaky: true });
    await pause(260);
  }

  async splatter(who, pause, from = MIDDLE) {
    const head = this.heads[who], { x, y, s } = head.now;
    await this.toss({ x, y: y - 24 * s }, pause, from);
    head.el.querySelector(".splat")?.remove();
    head.el.append(splat(this.data.sauce));
    head.mouth(1);
    head.kick({ x: (x - from.x) * 5, y: (y - from.y) * 5, r: 500 });
    sound.thud();
    sound.bite();
    navigator.vibrate?.(30);
    this.crumbs.burst({ x, y: y - 24 }, 22, 1.4);
    this.shout("splat!", { x, y });
    await pause(420);
    if (!this.eating.has(who)) head.mouth(0);
  }

  wipe(who) {
    const el = this.heads[who].el.querySelector(".splat");
    el?.classList.add("off");
    setTimeout(() => el?.remove(), 420);
  }

  duck() {
    const head = this.bringHost(CHEF);
    sound.pop();
    return head;
  }

  async dunk(person, pause) {
    const who = person.id, start = { x: parseFloat(this.missing.style.left) + 32, y: parseFloat(this.missing.style.top) + 32, s: 1, r: 0 }, top = MIDDLE.y - this.food.reach.halfHeight * 236;
    this.missing.remove();
    const head = this.seat(who, start);
    head.jump(start);
    head.layer(14);
    head.mouth(1);
    sound.whoosh();
    head.go({ x: MIDDLE.x, y: 34, s: 1.7, r: 340 });
    await pause(430);
    head.jump({ r: -20 });
    head.go({ x: MIDDLE.x, y: top + 34, s: 1.45, r: 8 });
    await pause(130);
    head.layer(3);
    sound.thud();
    navigator.vibrate?.([40, 30, 60]);
    this.shout("SPLOOSH", { x: MIDDLE.x, y: MIDDLE.y + 50 });
    this.food.kick(3.4);
    this.stage.animate([{ transform: "none" }, { transform: "translateY(9px) scale(1.02)" }, { transform: "translateY(-4px)" }, { transform: "none" }], { duration: 260 });
    this.crumbs.burst({ x: MIDDLE.x, y: top + 20 }, 40, 1.7);
    head.shake = 7;
    for (let i = 0; i < 5; i++) { await pause(190); sound.bite(); this.crumbs.burst({ x: MIDDLE.x, y: top + 24 }, 7, 1); this.food.kick(0.8); }
    head.shake = 0;
    head.layer(14);
    head.mouth(1);
    head.go({ y: top - 40, s: 1.6, r: 0 });
    sound.pop();
    await pause(330);
    sound.cough(110 + head.person.voice.pitch * 26);
    this.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, MIDDLE, 26);
    await pause(420);
    head.mouth(0);
    head.go(head.home);
    head.layer(head.homeLayer);
    await pause(300);
  }
}
