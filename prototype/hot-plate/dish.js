import { Head, HEAD, headMarkup } from "../conversation/head.js";
import { Food, biteSpot, MIDDLE, PLATE } from "../conversation/food.js";
import { Crumbs } from "../conversation/crumbs.js";
import { Mess } from "../conversation/mess.js";
import { plate } from "../conversation/plates.js";
import { markOf } from "../conversation/marks.js";
import { speak } from "../conversation/talk.js";
import { tilt, still } from "../conversation/tilt.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { Steam } from "./steam.js";
import { Glass, Straws, BRIM } from "./glass.js";
import { spatula, sparkles, flag, cupMark } from "./art.js";
import { wordsFor, span } from "./words.js";

const SEATS = [-46, 134, 46, -134, 178, 2], RIM = PLATE + 17, MUNCH = 1.2, MOUTH = 0.3, SNEAKY = 1.6, FLICK = 14;
const CRIES = ["swat!", "shoo!", "off!"];
const rad = (d) => (d * Math.PI) / 180;

export class Dish {
  constructor(app, data, friends, { replay = false } = {}) {
    Object.assign(this, { app, data, friends, replay, words: wordsFor(data), heads: {}, eating: new Set(), out: new Set(), swatted: new Set(), snuck: new Set(), ate: [], log: [] });
    this.host = app.people[data.who];
    this.mine = data.who === app.me.id;
    this.build();
    for (const who of data.chomps || []) this.already(who);
    this.warmth(data.after ?? 0);
  }

  build() {
    const { data, host, app } = this;
    this.el = make(`<article class="post hot"><header><span class="avatar"><span class="head still">${headMarkup(host)}</span></span><span class="by"><b></b><i></i></span></header><div class="stage">${plate("porcelain")}</div><h2><span></span></h2><p class="from"></p><p class="count" aria-live="polite"></p><div class="acts"><button type="button" class="chomp"></button></div></article>`);
    const $ = (q) => this.el.querySelector(q);
    $(".by b").textContent = host.name;
    $("h2 span").textContent = data.name;
    $("h2").classList.toggle("long", data.name.length > 24);
    this.el.style.setProperty("--cloth", host.cloth);
    this.el.classList.toggle("replay", this.replay);
    this.stage = $(".stage");
    this.food = data.drink ? new Glass(data.photo, this.friends.length) : new Food(data.photo, app.shapes[data.photo]);
    this.steam = new Steam(data.drink ? 0 : MIDDLE.y - this.food.reach.halfHeight * 236, data.drink);
    this.crumbs = new Crumbs(390, 400);
    this.mess = new Mess(data.id, data.sauce);
    this.straws = data.drink ? new Straws() : null;
    this.bubble = make(`<div class="bubble" aria-live="off"></div>`);
    this.stage.append(this.crumbs.plate, this.food.el, this.steam.el, this.crumbs.air, this.bubble);
    if (this.straws) this.stage.append(this.straws.el);
    this.el.prepend(this.mess.el);
    this.button = $(".chomp");
    this.button.innerHTML = data.drink ? cupMark() : markOf("teeth", app.me);
    this.button.setAttribute("aria-label", this.words.eat);
    this.button.onclick = () => this.onChomp?.();
    $(".acts").hidden = this.mine || this.replay;
    $(".plate").addEventListener("click", () => this.peek());
  }

  already(who) {
    const slot = this.join(who), b = this.food.bite(slot);
    b.gone = b.to = 1;
    this.seat(who);
    this.crumbs.scatter(6);
  }

  join(who) { if (!this.ate.includes(who)) { this.ate.push(who); this.log.push({ kind: "chomp", who }); } return this.ate.indexOf(who); }

  seat(who, from) {
    if (this.heads[who]) return this.heads[who];
    const a = rad(SEATS[this.friends.indexOf(who) % SEATS.length]), home = { x: MIDDLE.x + Math.cos(a) * RIM, y: MIDDLE.y + Math.sin(a) * RIM, r: Math.cos(a) * 18, s: 1 };
    const head = (this.heads[who] = new Head(this.app.people[who], from || home));
    head.home = home;
    head.homeLayer = Math.sin(a) > 0.2 ? 6 : 1;
    head.layer(head.homeLayer);
    this.stage.append(head.el);
    this.wire(head, who);
    return head;
  }

  wire(head, who) {
    let from;
    head.el.addEventListener("pointerdown", (e) => { from = e; head.el.setPointerCapture(e.pointerId); });
    head.el.addEventListener("pointerup", (e) => {
      const dx = from ? e.clientX - from.clientX : 0, dy = from ? e.clientY - from.clientY : 0;
      head.flick = Math.hypot(dx, dy) > FLICK ? { x: dx, y: dy } : null;
      if (head.flick) { head.flicked = true; this.onHead?.(who, head.flick); setTimeout(() => { head.flicked = false; }, 60); }
    });
    head.el.addEventListener("click", () => { if (!head.flicked) this.onHead?.(who, null); });
  }

  warmth(hours) {
    this.hours = hours;
    const left = this.app.hotFor - hours;
    this.steam.heat = Math.max(0, left / this.app.hotFor);
    this.el.querySelector(".from").textContent = left > 0 ? `${this.words.stays} for ${span(left)}` : `${this.words.went.toLowerCase()}`;
    this.el.querySelector(".by i").textContent = hours < 0.05 ? "just now" : `${span(hours).replace("an hour", "1 hour")} ago`;
    this.count();
  }

  count() {
    this.el.querySelector(".count").textContent = `${this.ate.length} of ${this.friends.length} ${this.words.ate}`;
    this.button.classList.toggle("done", this.ate.includes(this.app.me.id));
  }

  spotFor(who) {
    const slot = this.ate.indexOf(who);
    if (this.data.drink) {
      const side = slot % 2 ? -1 : 1, far = slot % 4 > 1;
      return { x: BRIM.x + side * (far ? 118 : 66), y: BRIM.y - (far ? 2 : 34), r: side * 6, s: 1, side };
    }
    const spot = biteSpot(this.food.reach, slot);
    return { x: spot.x + spot.side * 9, y: spot.y - MOUTH * HEAD * MUNCH, r: spot.side * 9, s: MUNCH, side: spot.side };
  }

  async chomp(who, pause, { sneaky = false, quick = 1 } = {}) {
    const fresh = !this.heads[who], slot = this.join(who), bite = this.food.bite(slot), spot = this.spotFor(who), { side, ...at } = spot;
    const head = this.seat(who, { x: MIDDLE.x + side * 260, y: 300, s: 0.7, r: side * 30 });
    if (sneaky) { this.snuck.add(who); this.log.push({ kind: "sneak", who }); bite.size = SNEAKY; }
    this.out.delete(who);
    head.el.hidden = false;
    if (fresh) head.jump({ x: MIDDLE.x + side * 260, y: 330 });
    head.layer(12);
    head.mouth(1);
    head.go({ ...at, x: at.x + side * 55, y: at.y - 22, s: at.s * (sneaky ? 1.4 : 1.15), r: side * 24 });
    this.button.classList.toggle("biting", who === this.app.me.id);
    await pause(230 * quick);
    head.go({ ...at, s: at.s * (sneaky ? 1.4 : 1.1), r: side * -10 });
    await pause(120 * quick);
    head.mouth(0);
    bite.to = 1;
    this.data.drink ? sound.slurp() : sound.bite();
    if (who === this.app.me.id) navigator.vibrate?.(18);
    this.food.kick(sneaky ? 2.6 : 1.9);
    this.crumbs.burst(this.data.drink ? BRIM : bite, this.data.drink ? 5 : sneaky ? 24 : 15, sneaky ? 1.3 : 1);
    this.mess.leave(slot, this.app.people[who].mess, sneaky ? SNEAKY : 1, true);
    this.count();
    this.eating.add(who);
    await pause(160 * quick);
    head.go(at);
    head.layer(5);
    this.button.classList.remove("biting");
  }

  sit(who) {
    if (this.out.has(who) || !this.heads[who]) return;
    const head = this.heads[who];
    this.eating.delete(who);
    head.mouth(0);
    head.layer(head.homeLayer);
    head.go(head.home);
    this.mess.show(this.ate.indexOf(who), false);
  }

  hit(at, by = -1) {
    const tool = spatula(), cry = make(`<b class="cry"></b>`), turn = by * -58;
    cry.textContent = CRIES[this.swatted.size % CRIES.length];
    cry.style.cssText = `left:${Math.max(70, Math.min(320, at.x))}px;top:${at.y - 74}px`;
    tool.style.left = `${at.x - 45}px`;
    tool.style.top = `${at.y - 52}px`;
    this.stage.append(tool, cry);
    tool.animate([{ transform: `rotate(${turn}deg) translateY(30px)` }, { transform: "rotate(0deg)", offset: 0.28 }, { transform: `rotate(${turn * -0.25}deg)`, offset: 0.45 }, { transform: `translate(${by * -60}px,260px) rotate(${turn * 0.5}deg)`, opacity: 1 }], { duration: 560, easing: "ease-out" }).finished.then(() => tool.remove(), () => tool.remove());
    setTimeout(() => cry.remove(), 760);
  }

  async swat(who, pause, { flick = null, quick = 1 } = {}) {
    const head = this.heads[who], away = flick || { x: head.now.x - MIDDLE.x || 1, y: head.now.y - MIDDLE.y - 60 }, far = 520 / Math.hypot(away.x, away.y), by = Math.sign(away.x) || 1;
    this.swatted.add(who);
    this.out.add(who);
    this.eating.delete(who);
    this.log.push({ kind: "swat", who });
    if (!flick) { this.hit(head.now, by); await pause(140 * quick); }
    sound.swat();
    sound.whoosh();
    navigator.vibrate?.(30);
    head.layer(14);
    head.mouth(1);
    head.go({ x: MIDDLE.x + away.x * far, y: MIDDLE.y + away.y * far, r: by * 1100, s: 1.5 });
    this.food.kick(1.6);
    this.crumbs.burst(head.now, 12, 1.2);
    this.mess.show(this.ate.indexOf(who), false);
    await pause(520 * quick);
    head.el.hidden = true;
    head.mouth(0);
    head.jump({ r: 0, s: 1 });
  }

  async creep(who, pause) {
    const head = this.heads[who], side = head.home.x < MIDDLE.x ? -1 : 1;
    head.el.hidden = false;
    head.jump({ x: MIDDLE.x + side * 240, y: 352, s: 1, r: side * -34 });
    head.layer(7);
    for (const [x, ms] of [[164, 620], [150, 420], [166, 380], [120, 420]]) { head.go({ x: MIDDLE.x + side * x, y: 350 - (166 - x) * 0.9 }); await pause(ms); }
    sound.pop();
    await this.chomp(who, pause, { sneaky: true });
    await pause(1500);
    this.sit(who);
  }

  async say(who, text, at = { x: MIDDLE.x, y: 92 }, head = this.heads[who]) {
    const { bubble } = this;
    bubble.replaceChildren(...text.split(" ").flatMap((w) => [Object.assign(document.createElement("span"), { textContent: w }), " "]));
    const words = bubble.querySelectorAll("span"), half = bubble.offsetWidth / 2 + 34;
    bubble.style.left = `${Math.max(half, Math.min(390 - half, at.x))}px`;
    bubble.style.top = `${at.y}px`;
    bubble.classList.add("on");
    try { return await speak(this.app.people[who], text, { onWord: (i) => { for (let n = 0; n <= i; n++) words[n].className = "said"; }, onMouth: (loud) => head.mouth(loud) }); } finally { bubble.classList.remove("on"); }
  }

  bringHost(at) {
    const id = this.data.who, head = (this.heads[id] ||= new Head(this.host, { x: 36, y: -28, s: 0.6, r: 0 }));
    if (!head.el.isConnected) this.stage.append(head.el);
    head.el.hidden = false;
    head.layer(12);
    head.go(at);
    this.el.querySelector(".avatar").classList.add("out");
    return head;
  }

  sendHost() {
    const head = this.heads[this.data.who];
    if (!head) return;
    head.mouth(0);
    head.go({ x: 36, y: -28, s: 0.6, r: 0 });
    setTimeout(() => { head.el.hidden = true; this.el.querySelector(".avatar").classList.remove("out"); }, still() ? 0 : 340);
  }

  save(name) {
    this.saved = flag(name);
    this.saved.style.left = `${MIDDLE.x}px`;
    this.saved.style.top = `${MIDDLE.y - 58}px`;
    this.stage.append(this.saved);
    sound.pop();
  }

  peek() {
    if (this.cleaned || this.peeking || this.busy || !this.ate.length) return;
    this.peeking = true;
    for (const b of this.food.bites) if (b) b.to = 0;
    sound.pop();
    setTimeout(() => { this.peeking = false; for (const b of this.food.bites) if (b) b.to = 1; }, 1300);
  }

  async finish(pause, quick = 1) {
    this.busy = true;
    this.saved?.remove();
    this.steam.heat = 0;
    for (const who of this.ate) if (this.heads[who]) { this.out.delete(who); const { side, ...at } = this.spotFor(who), head = this.heads[who]; head.el.hidden = false; head.layer(5); head.go({ ...at, s: 1.05 }); this.eating.add(who); this.mess.show(this.ate.indexOf(who), true); }
    for (let i = 0; i < 6; i++) {
      await pause(170 * quick);
      this.data.drink ? i % 3 || sound.slurp() : sound.bite();
      this.food.kick(1.4);
      this.crumbs.burst({ x: MIDDLE.x + (Math.random() - 0.5) * 120, y: MIDDLE.y + (Math.random() - 0.5) * 100 }, 10, 1.1);
      for (const b of this.food.bites) if (b) b.size = Math.min(4.6, b.size + 0.6);
    }
    this.cleaned = true;
    this.food.empty = true;
    if (!this.data.drink) this.food.el.style.opacity = 0;
    for (const who of this.ate) this.sit(who);
    this.stage.append(sparkles(this.words.clean));
    this.stage.classList.toggle("with-glass", Boolean(this.data.drink));
    this.el.querySelector(".from").textContent = this.words.clean;
    sound.shine();
    navigator.vibrate?.([20, 40, 20]);
  }

  tick(dt, now) {
    this.food.tick(dt);
    this.steam.tick(now);
    const loose = still() ? 0 : 1, sippers = [];
    for (const who in this.heads) {
      const head = this.heads[who], eats = this.eating.has(who);
      if (eats) {
        const beat = Math.sin(now * 14 + head.beat);
        head.mouth(this.data.drink ? 0 : beat > 0 ? 0.4 + beat * 0.4 : 0);
        if (this.data.drink) sippers.push({ now: head.now, person: head.person, side: this.spotFor(who).side });
        else if (loose && Math.random() < dt * 2.2) this.crumbs.drop({ x: head.now.x, y: head.now.y + 20 });
      }
      const wobble = eats ? Math.sin(now * 14 + head.beat) * 3 : Math.sin(now * 2.1 + head.beat) * 2.4;
      if (!head.el.hidden) head.tick(dt, (tilt.turn * 0.85 + wobble) * loose, tilt.x * 26 * loose);
    }
    this.straws?.tick(sippers);
    this.crumbs.tick(dt);
  }
}
