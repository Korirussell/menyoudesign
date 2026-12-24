import { Head, HEAD, headMarkup } from "./head.js";
import { Mess } from "./mess.js";
import { Things } from "./things.js";
import { Food, biteSpot, MIDDLE, PLATE } from "./food.js";
import { Crumbs } from "./crumbs.js";
import { plate } from "./plates.js";
import { markOf, ICONS } from "./marks.js";
import { speak, hush } from "./talk.js";
import { tilt, still } from "./tilt.js";
import { cough, pop, swat, bite as biteSound, poke } from "./sounds.js";
import { make } from "./dom.js";

const STAGE = { w: 390, h: 400 };
const SEATS = [-46, 134, 46, -134, 178, 2, -90], HOST_SEAT = { x: 195, y: 318, r: 0, s: 1.55 };
const PRINTS = 14, EDGE = 24;
const RIM = PLATE + 17, MUNCH = 1.2, MOUTH = 0.3, TALKING = 1.7, SPIEL = 2.75;
const SIZES = [["nibble", 0.7, 0], ["chomp", 1, 260], ["devour", 1.5, 800]];
const DOUBLE_TAP = 240, HOLD = 520;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
class Left extends Error {}

function printed(name, size) {
  const el = make(`<div class="print ${size}" aria-hidden="true"></div>`);
  el.append(...Array.from({ length: PRINTS }, () => Object.assign(document.createElement("b"), { textContent: name })));
  return el;
}

export class Post {
  constructor(data, app) {
    Object.assign(this, { data, app, mine: data.who === app.me.id, host: app.people[data.who], phase: "munch", heads: {}, heard: new Set(), swatted: new Set(), run: 0, sway: Math.random() * 9 });
    data.chomps = [...data.chomps];
    this.table = structuredClone(data.table);
    this.build();
  }

  build() {
    const { data, host, app } = this;
    this.el = make(`<article class="post"><header><span class="avatar"><span class="head still"></span></span><span class="by"><b></b><i></i></span></header><div class="stage"></div>
      <h2><span></span></h2><p class="from"></p><div class="acts"><button type="button" class="act say"></button><button type="button" class="chomp" aria-label="Chomp"><span class="size"></span></button><button type="button" class="act hear"></button></div><p class="count" aria-live="polite"></p></article>`);
    const $ = (q) => this.el.querySelector(q);
    $(".avatar .head").innerHTML = headMarkup(host);
    $(".by b").textContent = host.name;
    $(".by i").textContent = data.at;
    $("h2 span").textContent = data.name;
    this.long = data.name.length > 24;
    $("h2").classList.toggle("long", this.long);
    if (app.look.mess) this.layCloth();
    if (app.look.print) this.el.prepend(printed(data.name, $("h2").className));
    $(".from").textContent = [data.homemade && "homemade", data.place].filter(Boolean).join(" · ");
    $(".from").hidden = !$(".from").textContent;
    this.avatar = $(".avatar");
    this.stage = $(".stage");
    this.food = new Food(data.photo, app.shapes[data.photo], app.look);
    this.crumbs = new Crumbs(STAGE.w, STAGE.h);
    this.bubble = make(`<div class="bubble" aria-live="off"></div>`);
    if (app.look.plate !== null) this.stage.append(make(plate(app.look.plate || data.plate)));
    this.stage.append(this.crumbs.plate, this.food.el, this.crumbs.air, this.bubble);
    this.guests.forEach((who) => this.seat(who));
    data.chomps.forEach((who, slot) => { const b = this.food.bite(slot); b.gone = b.to = 1; this.heads[who].jump(this.atBite(slot)); this.heads[who].layer(5); });
    this.crumbs.scatter(Math.min(34, data.chomps.length * 7));
    this.markBox = $(".chomp");
    this.sayButton = $(".say");
    this.hearButton = $(".hear");
    this.wire();
    this.show();
  }

  layCloth() {
    this.el.style.setProperty("--cloth", this.host.cloth);
    this.mess = new Mess(this.data.id, this.data.sauce);
    this.data.chomps.forEach((who, slot) => this.mess.leave(slot, this.app.people[who].mess));
    this.things = new Things(this);
    this.el.prepend(this.mess.el, this.things.el);
  }

  get guests() { return [...new Set([...this.data.chomps, ...this.table.flat().map((l) => l.who)])].filter((who) => who !== this.data.who); }
  get chomped() { return this.data.chomps.includes(this.app.me.id); }
  get spoken() { return this.table.flat().some((l) => l.who === this.app.me.id); }

  seat(who) {
    const spot = SEATS[Object.keys(this.heads).filter((w) => w !== this.data.who).length % SEATS.length];
    const a = (spot * Math.PI) / 180, head = new Head(this.app.people[who], { x: MIDDLE.x + Math.cos(a) * RIM, y: MIDDLE.y + Math.sin(a) * RIM, r: Math.cos(a) * 18, s: 1 });
    head.home = { ...head.now };
    head.homeLayer = Math.sin(a) > 0.2 ? 6 : 1;
    head.layer(head.homeLayer);
    this.heads[who] = head;
    this.stage.append(head.el);
    this.wireHead(head, who);
    return head;
  }

  atBite(slot) {
    const spot = biteSpot(this.food.reach, slot);
    return { x: spot.x + spot.side * 9, y: spot.y - MOUTH * HEAD * MUNCH, r: spot.side * 9, s: MUNCH };
  }

  show() {
    const n = this.data.chomps.length, { markBox } = this;
    markBox.querySelector(".mark")?.remove();
    markBox.append(make(markOf(this.app.mark, this.app.me)));
    markBox.classList.toggle("done", this.mine || this.chomped);
    markBox.setAttribute("aria-label", this.mine ? `${n} chomps` : this.chomped ? "Chomped" : "Chomp. Hold for a bigger bite");
    this.el.querySelector(".count").textContent = n ? (this.mine ? `${n} friend${n === 1 ? "" : "s"} chomped` : `${n} chomp${n === 1 ? "" : "s"}`) : this.mine ? "no chomps yet" : "first chomp's yours";
    this.sayButton.innerHTML = ICONS.mic;
    this.sayButton.setAttribute("aria-label", "Say something");
    this.sayButton.hidden = this.mine;
    this.hearButton.hidden = !this.table.length && !this.data.says;
    this.hearButton.innerHTML = this.talking ? ICONS.stop : ICONS.play;
    this.hearButton.setAttribute("aria-label", this.talking ? "Stop" : "Hear everyone");
    for (const [who, head] of Object.entries(this.heads)) head.el.classList.toggle("unheard", this.phase === "look" && !this.talking && who !== this.data.who && !this.heard.has(who) && this.table.flat().some((l) => l.who === who));
  }

  begin() {
    const mine = ++this.run;
    const step = async (work) => { const out = await work; if (mine !== this.run) throw new Left(); return out; };
    step.live = () => mine === this.run;
    return step;
  }
  safely(work) { work.catch((e) => { if (!(e instanceof Left)) throw e; }); }

  arrive() { if (this.phase === "munch") this.safely(this.coughUp()); }

  async coughUp() {
    const step = this.begin(), { chomps } = this.data;
    this.phase = "cough";
    await step(wait(160));
    const eaters = chomps.filter((who) => !this.mine || this.swatted.has(who) || who === this.app.me.id);
    await step(Promise.all(eaters.map((who, i) => wait(i * 130).then(() => this.phase === "cough" && this.spit(who)))));
    if (eaters.length) { this.food.kick(1.5); pop(); }
    this.phase = "look";
    if (!this.heard.has("host") && this.data.says && !this.mine) {
      await step(wait(eaters.length ? 260 : 120));
      await this.spiel(step);
    }
    this.show();
  }

  async spit(who) {
    const slot = this.data.chomps.indexOf(who), head = this.heads[who], spot = biteSpot(this.food.reach, slot);
    head.mouth(0);
    head.shake = 5;
    head.go({ s: MUNCH * 1.22, r: 0 });
    await wait(270);
    if (this.phase === "munch") return;
    head.shake = 0;
    head.mouth(1);
    head.go({ s: MUNCH, x: head.home.x * 0.55 + spot.x * 0.45, y: head.home.y * 0.55 + spot.y * 0.45, r: spot.side * -14 });
    cough(110 + head.person.voice.pitch * 26);
    this.crumbs.spray({ x: head.now.x, y: head.now.y + 18 }, spot, 15);
    await wait(200);
    if (this.phase === "munch") return;
    this.food.bite(slot).to = 0;
    this.food.kick(0.7);
    await wait(130);
    if (this.phase === "munch") return;
    head.mouth(0);
    this.sit(who);
  }

  sit(who) {
    const head = this.heads[who];
    head.layer(head.homeLayer);
    head.go(head.home);
    this.mess?.show(this.data.chomps.indexOf(who), false);
  }

  async spiel(step = this.begin()) {
    this.heard.add("host");
    this.setTalking(true);
    try {
      const head = this.bringHost();
      head.go({ x: MIDDLE.x, y: MIDDLE.y + 8, s: SPIEL, r: -3 });
      pop();
      await step(wait(330));
      await step(this.line(head, this.data.says, { x: MIDDLE.x, y: 340 }));
      await step(wait(420));
      this.sendHost();
    } finally { if (step.live()) this.setTalking(false); }
  }

  bringHost() {
    let head = this.heads[this.data.who];
    if (!head) {
      head = this.heads[this.data.who] = new Head(this.host, { x: 36, y: -28, s: 0.6, r: 0 });
      this.stage.append(head.el);
    }
    clearTimeout(this.hostTimer);
    head.layer(12);
    head.el.hidden = false;
    this.avatar.classList.add("out");
    return head;
  }

  sendHost() {
    const head = this.heads[this.data.who];
    if (!head) return;
    head.mouth(0);
    head.go({ x: 36, y: -28, s: 0.6, r: 0 });
    clearTimeout(this.hostTimer);
    this.hostTimer = setTimeout(() => { head.el.hidden = true; this.avatar.classList.remove("out"); }, still() ? 0 : 340);
  }

  async line(head, text, at) {
    const { bubble } = this;
    bubble.replaceChildren(...text.split(" ").flatMap((w) => [Object.assign(document.createElement("span"), { textContent: w }), " "]));
    const words = bubble.querySelectorAll("span"), half = bubble.offsetWidth / 2 + 10;
    bubble.style.left = `${Math.max(half + EDGE, Math.min(STAGE.w - half - EDGE, at.x))}px`;
    bubble.style.top = `${at.y}px`;
    bubble.classList.add("on");
    try {
      return await speak(head.person, text, { onWord: (i) => { for (let n = 0; n <= i; n++) words[n].className = "said"; }, onMouth: (loud) => head.mouth(loud) });
    } finally { bubble.classList.remove("on"); }
  }

  async exchange(lines, step) {
    for (const { who, says } of lines) {
      const host = who === this.data.who, head = host ? this.bringHost() : this.heads[who], { home } = head;
      const at = host ? HOST_SEAT : { x: home.x + (MIDDLE.x - home.x) * 0.24, y: home.y + (MIDDLE.y - home.y) * 0.24, s: TALKING, r: home.r * 0.3 };
      head.layer(11);
      head.go(at);
      pop();
      await step(wait(200));
      const low = at.y > MIDDLE.y;
      await step(this.line(head, says, { x: at.x, y: low ? at.y - (host ? 112 : 118) : at.y + 86 }));
      await step(wait(130));
      this.heard.add(who);
      if (host) this.sendHost(); else this.settle(who);
    }
  }

  settle(who) {
    const head = this.heads[who], slot = this.data.chomps.indexOf(who);
    head.mouth(0);
    head.shake = 0;
    if (this.stillEating(who)) { head.layer(5); head.go(this.atBite(slot)); this.mess?.show(slot, true); return; }
    this.sit(who);
  }

  stillEating(who) { return this.data.chomps.includes(who) && (this.phase === "munch" || (this.mine && !this.swatted.has(who))); }

  setTalking(on) { this.talking = on; this.show(); }

  hearEveryone() {
    if (this.talking) return this.stop();
    this.safely(this.play(this.table, !this.heard.has("host") || !this.table.length || this.mine));
  }

  async play(topics, hostFirst) {
    hush();
    const step = this.begin();
    this.finish();
    if (hostFirst && this.data.says) { await this.spiel(step); await step(wait(160)); }
    this.setTalking(true);
    try { for (const lines of topics) { await this.exchange(lines, step); await step(wait(140)); } } finally { if (step.live()) this.setTalking(false); }
  }

  finish() {
    this.phase = "look";
    this.data.chomps.forEach((who, slot) => { if (!this.stillEating(who) && !(who === this.app.me.id && this.fresh)) this.food.bite(slot).to = 0; });
    for (const who in this.heads) who === this.data.who ? this.sendHost() : this.settle(who);
  }

  stop() { this.run++; hush(); this.finish(); this.setTalking(false); }

  leave() {
    if (this.phase === "munch") return;
    const wasTalking = this.talking;
    this.run++;
    if (wasTalking) hush();
    this.talking = false;
    this.fresh = false;
    this.phase = "munch";
    this.sendHost();
    for (const who in this.heads) if (who !== this.data.who && !this.data.chomps.includes(who)) this.settle(who);
    this.data.chomps.forEach((who, slot) => {
      this.swatted.delete(who);
      setTimeout(() => {
        if (this.phase !== "munch") return;
        this.settle(who);
        setTimeout(() => { if (this.phase === "munch") { this.food.bite(slot).to = 1; this.crumbs.burst(this.food.bite(slot), 6, 0.6); } }, 190);
      }, slot * 70);
    });
    this.show();
  }

  chomp(size = SIZES[1]) {
    if (this.mine) return this.app.toast("That's your own food. Go eat it!");
    if (this.eating) return;
    const { me } = this.app, first = !this.chomped;
    if (this.talking || this.phase !== "look") this.stop();
    this.safely(this.takeBite(me.id, size[1], first));
  }

  async takeBite(who, size, first) {
    this.eating = true;
    const { chomps } = this.data;
    if (first) chomps.push(who);
    const slot = chomps.indexOf(who), isMe = who === this.app.me.id, bite = this.food.bite(slot, size), head = this.heads[who] || this.seat(who);
    bite.size = size;
    const at = this.atBite(slot), big = 0.75 + size * 0.45;
    if (first && isMe) { head.jump({ x: 195, y: STAGE.h + 90, s: 0.5, r: 0 }); this.fresh = true; }
    head.layer(12);
    head.mouth(1);
    head.go({ ...at, x: at.x + bite.side * 60, y: at.y - 22, s: at.s * big, r: bite.side * 24 });
    this.markBox.classList.add("biting");
    await wait(first ? 250 : 120);
    head.go({ ...at, s: at.s * big, r: bite.side * -10 });
    await wait(130);
    head.mouth(0);
    bite.to = 1;
    biteSound();
    navigator.vibrate?.(18);
    this.food.kick(1.9 * size);
    this.crumbs.burst(bite, Math.round(16 * size), 0.8 + size * 0.35);
    this.mess?.leave(slot, this.app.people[who].mess, size, true);
    this.show();
    for (let i = 0; i < 3; i++) { await wait(105); head.mouth(0.6); await wait(95); head.mouth(0); this.crumbs.drop(bite, 2); }
    this.markBox.classList.remove("biting");
    await wait(160);
    head.layer(head.homeLayer);
    if (this.phase === "munch" || (this.mine && !isMe)) this.settle(who); else this.sit(who);
    this.eating = false;
    this.show();
    if (isMe && first && !this.spoken) { this.sayButton.classList.add("full"); setTimeout(() => this.sayButton.classList.remove("full"), 3200); }
  }

  shoo(who) {
    const head = this.heads[who];
    this.swatted.add(who);
    swat();
    navigator.vibrate?.(30);
    this.food.kick(1.2);
    this.safely(this.spit(who));
    head.kick({ r: 1500 * Math.sign(head.now.x - MIDDLE.x || 1) });
  }

  add(line, topic) {
    const { who } = line;
    if (who !== this.data.who && !this.heads[who]) this.seat(who);
    this.table = this.table.map((t) => t.filter((l) => l.who !== who || who !== this.app.me.id)).filter((t) => t.length);
    if (topic) topic.push(line); else this.table.push([line]);
    this.heard.add(who);
    this.show();
    return this.play([[line]], false);
  }

  takeBack() {
    const me = this.app.me.id;
    this.table = this.table.map((t) => t.filter((l) => l.who !== me)).filter((t) => t.length);
    if (!this.chomped) { const head = this.heads[me]; head.go({ s: 0 }); setTimeout(() => { head.el.remove(); delete this.heads[me]; }, 300); }
    this.show();
  }

  wire() {
    let tapped = 0, held;
    this.stage.addEventListener("pointerdown", (e) => { if (e.target.closest(".head")) return; clearTimeout(held); held = setTimeout(() => { held = null; this.app.words(this); }, HOLD); });
    for (const kind of ["pointerup", "pointercancel", "pointerleave"]) this.stage.addEventListener(kind, () => { if (held) clearTimeout(held); });
    this.stage.addEventListener("click", (e) => {
      if (e.target.closest(".head") || held === null) { held = undefined; return; }
      clearTimeout(tapped);
      if (e.detail > 1) { tapped = 0; return this.chomp(); }
      tapped = setTimeout(() => {
        if (this.talking) return this.stop();
        if (this.data.says) this.safely(this.play([], true));
      }, DOUBLE_TAP);
    });
    this.hearButton.addEventListener("click", () => this.hearEveryone());
    this.sayButton.addEventListener("click", () => { if (this.talking) this.stop(); this.app.say(this); });
    this.wireChomp();
  }

  wireChomp() {
    const box = this.markBox, name = box.querySelector(".size");
    let since = 0, ticking;
    const size = () => SIZES.findLast(([, , after]) => performance.now() - since >= after);
    const over = () => { clearInterval(ticking); since = 0; box.classList.remove("held"); box.style.removeProperty("--grow"); name.textContent = ""; };
    box.addEventListener("pointerdown", (e) => {
      if (this.mine || this.chomped) return;
      box.setPointerCapture(e.pointerId);
      since = performance.now();
      ticking = setInterval(() => {
        const t = performance.now() - since;
        if (t < 200) return;
        box.classList.add("held");
        box.style.setProperty("--grow", 1 + Math.min(0.6, t / 1700));
        name.textContent = size()[0];
      }, 40);
    });
    box.addEventListener("pointerup", () => { if (!since) return; const picked = performance.now() - since < 200 ? SIZES[1] : size(); over(); this.held = true; this.chomp(picked); });
    box.addEventListener("pointercancel", over);
    box.addEventListener("click", () => { if (this.held) { this.held = false; return; } this.chomp(); });
    box.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  wireHead(head, who) {
    let held;
    const mine = who === this.app.me.id;
    head.el.addEventListener("pointerdown", () => { head.kept = false; if (mine) held = setTimeout(() => { head.kept = true; this.app.mineMenu(this); }, HOLD); });
    for (const kind of ["pointerup", "pointercancel", "pointerleave"]) head.el.addEventListener(kind, () => clearTimeout(held));
    head.el.addEventListener("contextmenu", (e) => e.preventDefault());
    head.el.addEventListener("click", () => {
      if (head.kept) return;
      if (this.phase !== "look") return;
      if (this.mine && this.stillEating(who)) return this.shoo(who);
      const topics = this.table.filter((t) => t[0].who === who), any = topics.length ? topics : this.table.filter((t) => t.some((l) => l.who === who)).slice(0, 1);
      if (any.length) return this.safely(this.play(any, false));
      if (this.talking) return;
      head.kick({ s: 9, r: 160 });
      poke({ who, f0: 120 + (head.person.voice.pitch - 1) * 22 });
      this.app.toast(mine ? "You chomped this one" : `${head.person.name} chomped, no words yet`);
    });
  }

  tick(dt, now) {
    const munching = this.phase === "munch";
    this.food.tick(dt);
    for (const who in this.heads) {
      const head = this.heads[who], eats = (munching || this.phase === "look") && this.stillEating(who) && !this.talking && !(this.eating && who === this.app.me.id);
      if (eats) {
        const beat = Math.sin(now * 14 + head.beat);
        head.mouth(beat > 0 ? 0.4 + beat * 0.4 : 0);
        if (!still() && Math.random() < dt * 2.2) this.crumbs.drop({ x: head.now.x, y: head.now.y + 20 });
      }
      const loose = still() ? 0 : 1, wobble = eats ? Math.sin(now * 14 + head.beat) * 3 : Math.sin(now * 2.1 + head.beat) * 2.4;
      if (!head.el.hidden) head.tick(dt, (tilt.turn * 0.85 + wobble) * loose, tilt.x * 26 * loose);
    }
    this.crumbs.tick(dt);
  }
}
