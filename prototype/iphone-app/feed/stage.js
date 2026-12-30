import { make, wait, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { cleanSvg } from "../core/plates.js";
import { HATS } from "../core/hats.js";
import { world } from "../world/world.js";
import { effect, say, hushSound, speechFor, loudAt, saidBy } from "../voice/speaker.js";
import { poke as pokeSound } from "../voice/gibberish.js";
import * as sounds from "../voice/effects.js";
import { MIDDLE, STAGE, room } from "./room.js";
import { seat, LEAN, RIM, halfWide } from "./seating.js";
import { biteFor, foodBox, outline, pageOf, shares, BIG } from "./bites.js";
import { underDish } from "./under-dish.js";
import { Food } from "./food.js";
import { Head, WIDE } from "./head.js";
import { Crumbs } from "./crumbs.js";
import { Thrown } from "./thrown.js";
import { Straws, sipAt, turnsFor } from "./straws.js";
import { Mess } from "./mess.js";
import { isFrench } from "../core/look.js";
import { Bubble } from "./bubble.js";
import { tilt } from "./tilt.js";

const DOOR = { x: 36, y: -28, r: 0, s: 0.6 }, HOST_SEAT = { x: 195, y: 318, r: 0, s: 1.55 };
const FLUNG = 330, TALKING = 1.7, SPIEL = 2.75, WINGS = 70, MUNCHING = 1.2, MOUTH_AT = 0.3;
const ADMIRED = 1300, TAUGHT = 2200, SAVOURS = 2500, AFTER_STORY = 700, SLOWEST = 500, TOGETHER = 1900, CHEWS = 7, SIPS = 4, UNHURRIED = 3.6;
const LAP = 5600, STRIDE = 150, JOINING = 0.16, LINGERS = 3400, IN_TURN = 340, RETURNING = 720;
const LEFT = Symbol("left");
const smooth = (t) => t * t * (3 - 2 * t);
const storyLine = (dish) => `${dish.id} story`, reviewLine = (dish, review) => `${dish.id} ${review.id}`, cleanLine = (dish, heat) => `clean ${dish.id} ${heat.group}`;

export class Stage {
  constructor(dish, page, { replayed } = {}) {
    Object.assign(this, { dish, page, replayed, isReplay: !!replayed, phase: "wait", heads: {}, eaten: new Set(), eating: new Set(), flying: new Set(), run: 0, visit: 0, owed: 0, lap: null, seats: {}, shined: false, isTalking: false });
    this.scale = room.scale(dish);
    const at = `left:${room.middle.x - MIDDLE.x}px;top:${room.middle.y - MIDDLE.y}px;transform:scale(${this.scale});transform-origin:${MIDDLE.x}px ${MIDDLE.y}px`;
    this.world = make(`<div class="stage world${dish.isDrink ? " drink" : ""}" style="${at}">${underDish(dish)}<div class="garnish"></div><div class="clean" hidden></div></div>`);
    this.people = make(`<div class="stage people" style="${at}"></div>`);
    [this.garnish, this.clean] = [this.world.querySelector(".garnish"), this.world.querySelector(".clean")];
    this.food = new Food(dish);
    this.crumbs = new Crumbs(dish.isDrink ? outline(dish).sauce : null);
    this.straws = new Straws();
    this.thrown = new Thrown(this.people);
    this.mess = new Mess(dish);
    this.bubble = new Bubble();
    this.world.querySelector(".plate").after(this.crumbs.plate, this.food.el);
    this.people.append(this.crumbs.air, this.straws.el, this.bubble.el);
    this.serve();
  }

  get mine() { return this.dish.who === "me"; }
  get isClean() { return this.isReplay || world.isClean(this.dish); }
  pauser() { const run = this.run; return async (ms) => { await wait(ms); if (run !== this.run) throw LEFT; }; }
  begin(work) { this.run++; const pause = this.pauser(); return work(pause).catch((e) => { if (e !== LEFT) throw e; }); }

  serve() {
    const { dish } = this, before = this.known || { bites: [], cleans: 0 }, isServed = !!this.known;
    this.layFood();
    this.reseat(isServed);
    this.food.keep(dish.bites);
    for (const who of this.eaten) if (!dish.bites.includes(who)) this.eaten.delete(who);
    if (this.shined && !this.isClean) this.wipeClean();
    const guests = world.guests(dish);
    for (const who in this.heads) if (who !== dish.who && !guests.includes(who)) { this.heads[who].el.remove(); delete this.heads[who]; }
    for (const head of Object.values(this.heads)) head.wear();
    this.dressPlate();
    const hungry = dish.bites.filter((who) => !before.bites.includes(who)), cleans = world.heats(dish).filter((h) => h.clean).length;
    this.known = { bites: [...dish.bites], cleans };
    if (isServed) {
      this.crashIn(this.phase === "look" ? hungry : hungry.filter((who) => who === "me"));
      if (cleans > before.cleans) this.shined ? this.celebrate() : this.shine();
    }
    this.showUnheard();
  }

  layFood() {
    const { dish } = this, cut = this.phase === "feast" ? shares(dish.bites, world.chair, 1) : shares(world.sharers(dish), world.chair), many = Object.keys(cut).length;
    this.food.table = dish.isDrink ? 0 : many;
    this.food.glassSharers = dish.isDrink ? many : 0;
    if (!dish.isDrink || many) dish.bites.forEach((who, slot) => this.food.mark(who, biteFor(dish, who, slot, cut[who])));
  }

  dressPlate() {
    const look = this.dish.stickers.map((s) => `${s.id}${s.x}${s.y}${s.turn}`).join();
    if (look === this.garnished) return;
    this.garnished = look;
    this.garnish.innerHTML = this.dish.stickers.map((s) => `<img src="assets/stickers/${s.id}.svg" alt="" style="left:${MIDDLE.x + (s.x + 25 - 179) * 1.17}px;top:${MIDDLE.y + (s.y + 25 - 146) * 1.17}px;transform:translate(-50%,-50%) rotate(${s.turn}deg)">`).join("");
  }

  reseat(isServed) {
    const guests = world.guests(this.dish).map((who) => ({ who, chair: world.chair(who) })).sort((a, b) => a.chair - b.chair), plan = guests.map((g) => g.who + g.chair).join();
    if (plan === this.plan) return;
    this.plan = plan;
    const found = seat(guests, this.dish, this.seats);
    for (const who in found) {
      const s = found[who], home = { x: MIDDLE.x + s.x, y: MIDDLE.y + s.y, r: (s.x / RIM) * LEAN, s: s.size }, head = this.heads[who];
      if (head) {
        const resting = head.goal.x === head.home.x && head.goal.y === head.home.y;
        head.home = home;
        if (resting) head.go(home);
      } else {
        const one = new Head(who, home);
        this.heads[who] = one;
        this.people.append(one.el);
        this.wire(one);
        if (isServed) { one.jump({ ...home, s: 0.3 }); one.go(home); }
      }
      this.heads[who].lookIn(s.x);
    }
    this.seats = found;
  }

  slot(who) { return Math.max(0, this.dish.bites.indexOf(who)); }
  sip(who) {
    const slot = this.slot(who), turns = turnsFor(this.dish.bites.length), usual = sipAt(this.dish, Math.floor(slot / turns) % 4, slot % turns);
    const others = Object.values(this.heads).filter((h) => h.who !== who).map((h) => h.goal), space = (s) => Math.min(62, ...others.map((o) => Math.hypot(o.x - s.head.x, o.y - s.head.y)));
    return [0, 1, 2, 3].map((k) => sipAt(this.dish, k, slot % turns)).reduce((best, s) => (space(s) > space(best) ? s : best), usual);
  }
  spot(who) {
    if (this.dish.isDrink) { const s = this.sip(who); return { at: s.rim, side: s.side }; }
    const bite = this.food.mouthfuls[who]?.bite || biteFor(this.dish, who, this.slot(who)), page = pageOf(this.dish);
    return { at: { x: bite.spot.x + MIDDLE.x - page.w / 2, y: bite.spot.y + MIDDLE.y - page.h / 2 }, side: bite.side };
  }
  atBite(who) {
    if (this.dish.isDrink) return this.sip(who).head;
    const { at, side } = this.spot(who);
    return { x: at.x + side * 9, y: at.y - MOUTH_AT * WIDE * MUNCHING, r: side * 9, s: MUNCHING };
  }
  dip(who) { const s = this.sip(who); this.straws.dip(who, s.rim, s.side, HATS[world.face(who).hat].colour); }

  arrive() {
    if (this.phase === "look") return this.shine();
    if (this.phase !== "wait" || !this.food.isServed) return;
    this.phase = "full";
    this.begin(async (pause) => {
      const talks = this.dish.story && !this.mine && !world.heard.has(storyLine(this.dish));
      this.showUnheard();
      this.page.hint?.show();
      await pause(!talks ? 260 : this.page.hint?.isNeeded ? TAUGHT : ADMIRED);
      if (talks) this.page.hint?.hide();
      if (talks) await this.spiel(pause);
      await this.feastAfterALook(pause, talks ? AFTER_STORY : SAVOURS);
    });
  }

  replay() {
    if (this.isTalking) return this.stop();
    if (this.phase === "feast" || this.eating.size) return;
    app.hush();
    this.wipeClean();
    this.eaten.clear();
    for (const who of this.dish.bites) this.food.eat(who, false);
    this.food.kick(1.2);
    this.phase = "full";
    this.begin(async (pause) => {
      await pause(this.dish.story ? ADMIRED : 320);
      if (this.dish.story) await this.spiel(pause);
      await this.feastAfterALook(pause, this.dish.story ? AFTER_STORY : SAVOURS);
    });
  }

  async spiel(pause) {
    world.heard.add(storyLine(this.dish));
    this.setTalking(true);
    const head = this.bringHost();
    head.go({ x: MIDDLE.x, y: MIDDLE.y - 14, r: -3, s: SPIEL });
    effect(sounds.pop());
    await pause(330);
    await this.say(this.dish.story, head, { x: MIDDLE.x, y: 325 }, pause);
    await pause(420);
    this.sendHost();
    this.setTalking(false);
  }

  bringHost() {
    const { who } = this.dish;
    if (!this.heads[who]) { this.heads[who] = new Head(who, DOOR); this.people.append(this.heads[who].el); this.wire(this.heads[who]); }
    const host = this.heads[who];
    clearTimeout(this.hostAway);
    host.stack(12);
    host.hide(false);
    this.page.hostOut?.(true);
    return host;
  }
  sendHost() {
    const host = this.heads[this.dish.who];
    if (!host || host.isAway) return;
    host.mouth(0);
    host.go(DOOR);
    clearTimeout(this.hostAway);
    this.hostAway = setTimeout(() => { host.hide(true); this.page.hostOut?.(false); }, still() ? 0 : 340);
  }

  async say(line, head, near, pause) {
    const speech = speechFor(line);
    this.bubble.fill(speech.words);
    const faces = Object.values(this.heads).filter((h) => h !== head && !h.isAway && h.who !== this.dish.who).map((h) => h.goal);
    const printed = isFrench && line === this.dish.story && this.page.el.querySelector(".tale span");
    if (printed) this.bubble.readFrom(printed); else this.bubble.place(this.dish, this.nameTop, faces, head.goal, near);
    this.bubble.appear();
    this.saying = { speech, head, began: performance.now() };
    say(speech.mix, { rate: speech.rate });
    try { await pause(speech.ms); } finally { this.hushBubble(); }
    if (line.who !== "me") app.heardSomeone();
  }
  get nameTop() { return (this.page.nameTop - room.middle.y) / this.scale + MIDDLE.y; }
  hushBubble() {
    this.saying?.head.mouth(0);
    this.saying?.head.react(null);
    this.saying = null;
    this.bubble.vanish();
  }

  async exchange(review, pause, only) {
    for (const line of only ? [only] : [review, ...review.comebacks]) {
      const host = line.who === this.dish.who, head = host ? this.bringHost() : this.heads[line.who];
      if (!head) continue;
      const { home } = head, at = host ? HOST_SEAT : { x: home.x + (MIDDLE.x - home.x) * 0.24, y: home.y + (MIDDLE.y - home.y) * 0.24, r: home.r * 0.3, s: TALKING };
      head.stack(11);
      head.go(at);
      effect(sounds.pop());
      await pause(200);
      await this.say(line, head, { x: at.x, y: at.y > MIDDLE.y ? at.y - (host ? 112 : 118) : at.y + 86 }, pause);
      await pause(130);
      host ? this.sendHost() : this.settle(line.who);
    }
    world.heard.add(reviewLine(this.dish, review));
  }

  hearEveryone() {
    if (this.isTalking) return this.stop();
    this.play(this.dish.reviews, this.mine || !this.dish.reviews.length || !world.heard.has(storyLine(this.dish)));
  }
  sayMine(line, review) { this.speak(async (pause) => { this.setTalking(true); await this.exchange(review, pause, line); this.setTalking(false); }); }
  play(reviews, storyFirst = false) {
    app.hush();
    this.finish();
    this.speak(async (pause) => {
      this.setTalking(true);
      if (storyFirst && this.dish.story) { await this.spiel(pause); await pause(160); this.setTalking(true); }
      for (const review of reviews) { await this.exchange(review, pause); await pause(140); }
      this.setTalking(false);
    });
  }
  speak(words) {
    if (this.phase === "wait") this.phase = "full";
    this.begin(async (pause) => { await words(pause); if (this.phase === "full") await this.feastAfterALook(pause); });
  }

  stop() {
    this.run++;
    hushSound();
    this.hushBubble();
    this.finish();
    if (this.phase === "full") this.phase = "wait";
    this.setTalking(false);
  }
  finish() {
    if (this.phase === "feast") {
      for (const who of this.dish.bites) { this.eaten.add(who); this.food.eat(who, this.isClean); }
      this.eating.clear();
      this.thrown.sweep();
      this.lap = null;
      this.food.pace = 0;
      this.phase = "look";
      this.layFood();
    }
    for (const who in this.heads) if (!this.eating.has(who) && !this.flying.has(who)) who === this.dish.who ? this.sendHost() : this.settle(who);
  }
  setTalking(on) {
    this.isTalking = on;
    this.page.talking?.(on);
    this.showUnheard();
    if (!on) this.shine();
  }
  showUnheard() {
    for (const [who, head] of Object.entries(this.heads)) head.unheard = this.phase !== "feast" && !this.isTalking && who !== this.dish.who && who !== "me" && this.dish.reviews.some((r) => r.who === who && !world.heard.has(reviewLine(this.dish, r)));
  }
  settle(who) {
    const head = this.heads[who];
    if (!head) return;
    head.mouth(0);
    this.mess.clear(who);
    this.straws.lift(who);
    head.stack(6);
    head.go(head.home);
  }

  leave() {
    this.page.hint?.hide();
    if (this.phase === "full" || this.phase === "feast" || (this.phase === "look" && this.isTalking)) this.stop();
  }
  clearAway() {
    if (this.phase === "wait" && !this.eaten.size) return;
    this.leave();
    this.run++;
    this.visit++;
    this.eaten.clear(); this.eating.clear(); this.flying.clear();
    this.lap = null;
    this.food.pace = 0;
    this.phase = "wait";
    this.wipeClean();
    this.crumbs.sweep();
    this.thrown.sweep();
    for (const who of this.dish.bites) this.food.eat(who, false, true);
    for (const who in this.heads) if (who !== this.dish.who) { this.settle(who); this.heads[who].jump(this.heads[who].home); }
  }

  get hungry() { return this.dish.bites.filter((who) => !this.eaten.has(who)); }

  async feastAfterALook(pause, look = SAVOURS) {
    if (this.hungry.length) await pause(look);
    if (this.hungry.length) {
      this.phase = "feast";
      this.page.hint?.hide();
      this.showUnheard();
      this.layFood();
      if (still()) await this.fadeAway(pause); else await this.feast(pause);
    }
    this.phase = "look";
    this.layFood();
    this.showUnheard();
    this.crashIn(this.hungry);
    this.shine();
    this.returnSoon();
    this.page.hint?.show();
  }
  async fadeAway(pause) {
    for (const who of this.dish.bites) { this.food.eat(who, true, true); this.eaten.add(who); }
    if (this.isClean) return pause(900);
    await pause(LAP * 0.6);
    for (const who of this.dish.bites) this.food.eat(who, false, true);
    await pause(900);
  }
  async feast(pause) {
    const gap = Math.min(SLOWEST, TOGETHER / Math.max(1, this.hungry.length - 1)), all = [];
    this.food.pace = UNHURRIED;
    while (this.hungry.length || this.eating.size) {
      const who = this.hungry.find((id) => !this.flying.has(id));
      if (!who) { await pause(40); continue; }
      this.eating.add(who);
      this.eaten.add(who);
      all.push(this.eatShare(who, pause));
      all.at(-1).catch(() => {});
      await pause(gap);
    }
    await Promise.all(all);
    for (const who of this.dish.bites) this.food.eat(who, true);
    await pause(420);
    if (!this.isClean) {
      await this.circle(pause);
      await this.returnPolitely(this.dish.bites, pause);
    }
    this.food.pace = 0;
  }
  async eatShare(who, pause) {
    const head = this.heads[who];
    if (head) {
      if (this.dish.isDrink) await this.sipShare(who, head, pause);
      else if (this.dish.sizes[who] === "devour") await this.devour(who, head, pause, true);
      else await this.biteShare(who, head, pause);
    }
    this.food.eat(who, true);
    this.eating.delete(who);
    this.settle(who);
  }

  async circle(pause) {
    const walkers = Object.values(this.heads).filter((h) => h.who !== this.dish.who && !this.flying.has(h.who)).map((head) => {
      const x = head.home.x - MIDDLE.x, y = head.home.y - MIDDLE.y;
      return { head, far: Math.hypot(x, y), from: (Math.atan2(y, x) * 180) / Math.PI };
    }).sort((a, b) => a.from - b.from);
    if (!walkers.length) return pause(LAP * 0.5);
    const apart = 360 / walkers.length, turn = walkers.reduce((sum, w, i) => sum + w.from - i * apart, 0) / walkers.length;
    walkers.forEach((w, i) => { w.even = turn + i * apart; w.head.stack(7); });
    this.lap = { walkers, began: performance.now() };
    for (let chewed = 0; chewed < LAP; chewed += 200) {
      if (chewed < LAP * 0.45) walkers.forEach(({ head }, i) => head.mouth((chewed / 200 + i) % 2 ? 0.35 : 0));
      await pause(200);
    }
    this.lap = null;
    for (const { head } of walkers) this.settle(head.who);
    await pause(300);
  }
  walk() {
    const t = Math.min(1, (performance.now() - this.lap.began) / LAP), joined = smooth(Math.min(1, t / JOINING, (1 - t) / JOINING)), wide = Math.min(STRIDE, halfWide(this.dish) - 36);
    this.lap.walkers.forEach(({ head, far, from, even }, i) => {
      const angle = ((from + (even - from) * joined + smooth(t) * 360) * Math.PI) / 180, step = t * 34 + i * 1.7;
      head.go({ x: MIDDLE.x + Math.cos(angle) * (far + (wide - far) * joined), y: MIDDLE.y + Math.sin(angle) * (far + (STRIDE - far) * joined) - Math.abs(Math.sin(step)) * 7 * joined, r: Math.sin(step) * 7 * joined, s: 1 });
    });
  }

  async biteShare(who, head, pause) {
    head.stack(12);
    head.mouth(1);
    head.go(this.atBite(who));
    await pause(190);
    this.food.eat(who, true);
    this.food.kick(1.1);
    this.mess.eat(who);
    for (let i = 0; i < CHEWS; i++) {
      const { at } = this.spot(who), deeper = i / CHEWS, bite = { x: at.x + (MIDDLE.x - at.x) * deeper, y: at.y + (MIDDLE.y - at.y) * deeper }, home = this.atBite(who);
      head.go({ ...home, x: home.x + bite.x - at.x, y: home.y + bite.y - at.y });
      head.mouth(0);
      if (i % 2 === 0) { effect(sounds.crunch()); this.crumbs.burst(bite, 4, 0.7); this.mess.bite(who); }
      await pause(85);
      head.mouth(0.7);
      await pause(85);
    }
    head.mouth(0);
  }
  async sipShare(who, head, pause) {
    head.stack(12);
    head.go(this.atBite(who));
    this.dip(who);
    await pause(230);
    this.food.eat(who, true);
    this.mess.eat(who);
    effect(sounds.slurp(SIPS));
    for (let i = 0; i < SIPS; i++) {
      head.suck(true);
      this.food.kick(0.5);
      await pause(130);
      head.suck(false);
      await pause(70);
    }
  }

  async returnPolitely(eaters, pause) {
    const all = [];
    for (const who of eaters) {
      if (!this.food.isMissing(who) || this.isClean) continue;
      all.push(this.giveBack(who, pause));
      all.at(-1).catch(() => {});
      await pause(IN_TURN);
    }
    await Promise.all(all);
  }
  async giveBack(who, pause) {
    const head = this.heads[who];
    if (still() || !head) return this.food.eat(who, false, true);
    this.eating.add(who);
    if (this.dish.isDrink) {
      head.go(this.atBite(who));
      this.dip(who);
      await pause(300);
      effect(sounds.ahem(who));
      this.food.eat(who, false);
      await pause(RETURNING);
    } else {
      const { at, side } = this.spot(who), { home } = head;
      head.stack(8);
      head.go({ x: home.x + (at.x - home.x) * 0.32, y: home.y + (at.y - home.y) * 0.32, r: side * -8, s: 1 });
      await pause(240);
      effect(sounds.ahem(who));
      head.mouth(0.4);
      this.thrown.give(who, this.food.chunks(who, foodBox(this.dish)));
      await pause(180);
      head.mouth(0);
      await pause(RETURNING);
    }
    this.eating.delete(who);
    this.settle(who);
  }
  async returnSoon() {
    const mine = ++this.owed, pause = this.visiting();
    try {
      await pause(LINGERS);
      while (mine === this.owed && (this.eating.size || this.isTalking || this.phase !== "look")) await pause(200);
      if (mine !== this.owed || this.isClean) return;
      await this.returnPolitely(this.dish.bites, pause);
      this.shine();
    } catch (e) { if (e !== LEFT) throw e; }
  }

  crashIn(hungry) {
    hungry.forEach((who) => this.eating.add(who));
    hungry.forEach((who, i) => (i ? setTimeout(() => this.takeBite(who), i * 380) : this.takeBite(who)));
  }
  visiting() { const { visit } = this; return async (ms) => { await wait(ms); if (visit !== this.visit) throw LEFT; }; }

  async takeBite(who) {
    const head = this.heads[who], isMe = who === "me", { dish } = this;
    if (!head || !dish.bites.includes(who)) { this.food.eat(who, this.isClean); this.eaten.add(who); this.eating.delete(who); return; }
    const pause = this.visiting(), scale = BIG[dish.sizes[who]] || 1, at = this.atBite(who), { at: spot, side } = this.spot(who), big = 0.75 + scale * 0.45;
    if ((isMe && this.isTalking) || this.saying?.head === head) this.stop();
    this.eating.add(who);
    this.eaten.add(who);
    if (isMe) { const left = head.home.x < MIDDLE.x; head.jump({ x: left ? -WINGS : STAGE.w + WINGS, y: at.y + 30, r: left ? -20 : 20, s: 0.8 }); }
    head.stack(12);
    try {
      if (dish.isDrink) await this.takeSip(who, head, pause);
      else if (dish.sizes[who] === "devour") await this.devour(who, head, pause);
      else {
        head.mouth(1);
        head.go({ x: at.x + side * 60, y: at.y - 22, r: side * 24, s: at.s * big });
        await pause(250);
        head.go({ x: at.x, y: at.y, r: side * -10, s: at.s * big });
        await pause(130);
        head.mouth(0);
        this.food.eat(who, true);
        this.mess.eat(who);
        effect(sounds.crunch());
        this.food.kick(1.9 * scale);
        if (!still()) this.crumbs.burst(spot, Math.floor(16 * scale), 0.8 + scale * 0.35);
        for (let i = 0; i < 3; i++) {
          await pause(105);
          head.mouth(0.6);
          await pause(95);
          head.mouth(0);
          this.mess.bite(who);
          if (!still()) this.crumbs.drop(spot, 2);
        }
      }
      this.eating.delete(who);
      this.settle(who);
      this.showUnheard();
      this.shine();
      this.returnSoon();
    } catch (e) { if (e !== LEFT) throw e; }
  }

  async takeSip(who, head, pause) {
    const s = this.sip(who), devours = this.dish.sizes[who] === "devour", pulls = devours ? 6 : 2;
    head.go({ x: s.head.x + s.side * 40, y: s.head.y - 16, r: s.side * 18, s: s.head.s });
    await pause(230);
    this.dip(who);
    head.go(s.head);
    await pause(190);
    this.mess.eat(who);
    this.food.eat(who, true);
    effect(sounds.slurp(pulls));
    for (let i = 0; i < pulls; i++) {
      head.suck(true);
      this.food.kick(0.5);
      if (i === 2 && devours) this.shout("chug");
      await pause(125);
      head.suck(false);
      this.mess.bite(who);
      if (!still()) this.crumbs.drop(head.lips);
      await pause(65);
    }
    this.straws.lift(who);
    if (!still()) this.crumbs.burst(head.lips, 4, 0.45);
    await pause(120);
  }

  async devour(who, head, pause, quickly = false) {
    const low = MIDDLE.y + 18;
    head.stack(30);
    head.mouth(1);
    head.go({ x: MIDDLE.x, y: low - 74, r: -8, s: 2.9 });
    await pause(quickly ? 260 : 400);
    head.go({ x: MIDDLE.x, y: low, r: 5, s: 2.5 });
    await pause(110);
    head.mouth(0);
    this.food.eat(who, true);
    this.mess.eat(who);
    this.food.kick(4);
    effect(sounds.thud());
    effect(sounds.crunch());
    this.shout("devour");
    if (!still()) { this.crumbs.burst(MIDDLE, 40, 1.5); this.quake(); }
    for (let i = 0; i < (quickly ? 1 : 2); i++) {
      await pause(170);
      head.mouth(0.6);
      await pause(110);
      head.mouth(0);
      this.mess.bite(who);
    }
  }
  shout(word, golden = false) {
    const sign = make(`<span class="shout giant${golden ? " golden" : ""}" aria-hidden="true">${word}</span>`);
    this.people.append(sign);
    setTimeout(() => sign.remove(), 1100);
  }
  quake() { for (const part of [this.world, this.people]) part.animate([[0, 0], [-9, 6], [8, -5], [-6, -4], [4, 3], [0, 0]].map(([x, y]) => ({ translate: `${x}px ${y}px` })), { duration: 280 }); }

  canSwat(who) { return this.phase !== "feast" && who !== this.dish.who && who !== "me" && !this.flying.has(who) && !this.eating.has(who) && this.saying?.head.who !== who; }
  async swat(who, way) {
    if (!this.canSwat(who)) return;
    const head = this.heads[who], side = way ?? (head.now.x < MIDDLE.x ? -1 : 1), pause = this.visiting();
    this.flying.add(who);
    effect(sounds.swat());
    this.food.kick(1.2);
    head.stack(14);
    head.go({ x: head.now.x + side * FLUNG, y: head.now.y - 90, r: side * 560, s: 1 });
    if (!still()) this.crumbs.burst(head.now, 9);
    try {
      await pause(440);
      head.jump({ x: MIDDLE.x - side * FLUNG, y: 330, r: 0, s: 1 });
      effect(sounds.pop());
      if (this.eaten.has(who) && !this.shined && this.phase === "look") await this.biteAgain(head, pause);
      this.flying.delete(who);
      this.settle(who);
    } catch (e) { if (e !== LEFT) throw e; }
  }
  async biteAgain(head, pause) {
    const drink = this.dish.isDrink;
    head.mouth(drink ? 0 : 1);
    head.go(this.atBite(head.who));
    if (drink) this.dip(head.who);
    await pause(300);
    head.mouth(0);
    if (drink) head.suck(true);
    effect(drink ? sounds.slurp(1) : sounds.crunch());
    this.food.kick(0.9);
    if (!still() && !drink) this.crumbs.burst(this.spot(head.who).at, 8, 0.8);
    await pause(260);
    head.suck(false);
  }

  poke(who) {
    if (who === this.dish.who) return this.stop();
    if (this.phase === "feast") return;
    const own = this.dish.reviews.filter((r) => r.who === who), topics = own.length ? own : this.dish.reviews.filter((r) => r.comebacks.some((c) => c.who === who)).slice(0, 1);
    if (topics.length) return this.play(topics);
    if (this.canSwat(who)) return this.swat(who);
    if (this.isTalking || this.flying.has(who) || this.eating.has(who)) return;
    this.heads[who]?.kick({ r: 160, s: 9 });
    effect(pokeSound(who));
    app.toast(`${who === "me" ? "You" : world.name(who)} ${this.dish.isDrink ? "sipped" : "chomped"} this one`);
  }

  wire(head) {
    const { el, who } = head;
    let start = null, held = 0, done = false;
    el.addEventListener("pointerdown", (e) => {
      start = { x: e.clientX, y: e.clientY };
      done = false;
      clearTimeout(held);
      held = setTimeout(() => { done = true; start = null; who === "me" ? app.openMine(this.dish) : app.openComments(this.dish); }, 520);
    });
    el.addEventListener("pointermove", (e) => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx, dy) > 8) clearTimeout(held);
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) { start = null; done = true; this.swat(who, dx < 0 ? -1 : 1); }
    });
    for (const kind of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(kind, () => { clearTimeout(held); start = null; });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
    el.addEventListener("click", (e) => { e.stopPropagation(); if (!done) this.poke(who); });
  }

  async finishTogether() {
    const { left } = this.food, pause = this.visiting();
    if (this.finishing) return;
    this.finishing = true;
    left.forEach((who) => this.eating.add(who));
    try {
      left.forEach(async (who, i) => {
        try {
          await pause(i * 50);
          const head = this.heads[who];
          head?.stack(12);
          if (head && !this.flying.has(who)) await this.biteAgain(head, pause);
          this.food.eat(who, true);
        } catch (e) { if (e !== LEFT) throw e; }
      });
      await pause(700 + left.length * 50);
      for (const who of left) { this.eating.delete(who); if (!this.flying.has(who)) this.settle(who); }
      this.finishing = false;
      this.shine();
    } catch (e) { this.finishing = false; if (e !== LEFT) throw e; }
  }

  shine() {
    if (this.shined || this.phase !== "look" || this.isTalking || this.eating.size || !this.isClean || !this.page.isFront()) return;
    if (this.food.left.length) return this.finishTogether();
    this.shined = true;
    this.clean.innerHTML = cleanSvg({ gold: this.hasTurnedGold, dregs: this.dish.isDrink ? outline(this.dish).sauce : null }) + '<i class="glint"></i>';
    this.clean.hidden = false;
    this.world.classList.add("washed");
    for (const who in this.heads) if (who !== this.dish.who && !this.flying.has(who)) this.settle(who);
    this.celebrate();
  }
  wipeClean() {
    if (!this.shined) return;
    this.shined = false;
    this.page.card?.(null);
    this.world.classList.remove("washed");
    this.clean.hidden = true;
  }

  isGold(heat) { return world.gold(heat.group)?.dish === this.dish; }
  get hasTurnedGold() { return !this.isReplay && world.heats(this.dish).some((h) => h.clean && this.isGold(h) && world.heard.has(cleanLine(this.dish, h))); }
  get justFinished() { return world.heats(this.dish).find((h) => h.clean && !world.heard.has(cleanLine(this.dish, h))); }

  async celebrate() {
    if (this.celebrating || (!this.isReplay && !this.justFinished)) return;
    this.celebrating = true;
    const pause = this.visiting();
    try {
      await pause(850);
      if (this.isReplay) { if (this.shined) { await this.gild(pause); this.replayed(); } return; }
      while (this.shined && this.justFinished) {
        const heat = this.justFinished;
        if (this.isGold(heat) && !this.hasTurnedGold) await this.gild(pause);
        if (!this.shined) return;
        world.heard.add(cleanLine(this.dish, heat));
        this.page.card?.(heat);
        this.page.show?.();
        if (this.justFinished) await pause(5500);
      }
    } catch (e) { if (e !== LEFT) throw e; } finally { this.celebrating = false; }
  }
  async gild(pause) {
    effect(sounds.chime());
    this.clean.classList.add("spin");
    this.world.classList.add("spinning");
    await pause(still() ? 0 : 560);
    this.clean.innerHTML = cleanSvg({ gold: true });
    this.shout("golden!", true);
    if (!still()) this.crumbs.gild();
    await pause(540);
    this.clean.classList.remove("spin");
    this.world.classList.remove("spinning");
  }

  kept(head, lean, sway) {
    const hat = Math.sin(((head.now.r + lean) * Math.PI) / 180) * 37, space = halfWide(this.dish), x = head.now.x - MIDDLE.x + sway;
    const right = space - Math.max(32, 25 + hat) * head.now.s, left = Math.max(32, 25 - hat) * head.now.s - space;
    return sway + Math.max(left, Math.min(right, x)) - x;
  }

  tick(dt, now) {
    this.thrown.tick(dt, (who) => this.heads[who]?.lips, (who) => this.food.eat(who, false, true));
    if (this.lap) this.walk();
    this.food.tick(dt);
    this.mess.tick(dt);
    if (this.saying) {
      const { speech, head, began } = this.saying, ms = performance.now() - began;
      const loud = loudAt(speech, ms);
      if (loud !== this.loud) head.mouth((this.loud = loud));
      this.bubble.show(saidBy(speech, ms));
      if (!still()) head.react(speech.reactions.findLast((r) => ms >= r.at && ms < r.at + 1700)?.name || null);
    }
    for (const [who, head] of Object.entries(this.heads)) {
      if (head.isAway) continue;
      const lean = still() ? 0 : tilt.turn * 0.85 + Math.sin(now * 2.1 + head.beat) * 2.4;
      head.tick(dt, lean, who === this.dish.who || this.flying.has(who) ? 0 : this.kept(head, lean, still() ? 0 : tilt.push * 26));
    }
    this.straws.tick(dt, this.heads);
    this.crumbs.tick(dt, this.dish.isDrink || this.eating.size > 0);
  }
}
