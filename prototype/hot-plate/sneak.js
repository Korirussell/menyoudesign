import { make } from "../conversation/dom.js";
import { hush } from "../conversation/talk.js";
import { pop, swat } from "../conversation/sounds.js";

const START = { x: 352, y: 356, r: 34, s: 1.1 }, TAKES = 2.6, WARNING = 420, WATCH = 1200, SLIP = 0.4, MERCY = 2, STEP = 40;

export class Sneak {
  constructor(app, dish, turn, guardAt) { Object.assign(this, { app, dish, turn, guardAt, far: 0, caught: 0, watching: false }); }

  async play() {
    const { app, dish, turn } = this, { pause } = turn, me = dish.heads[app.me.id], cook = app.people[dish.data.who].name;
    this.spot = dish.spotFor(app.me.id);
    this.me = me;
    me.el.hidden = false;
    me.jump({ ...START, x: 470 });
    me.go(START);
    me.layer(12);
    this.guard = dish.bringHost(this.guardAt);
    this.button = make(`<button type="button" class="sneak"><i></i><span>Hold to sneak</span></button>`);
    dish.el.append(this.button);
    dish.button.closest(".acts").hidden = true;
    app.tip(`Go while ${cook} talks. Freeze when it's quiet`);
    this.hold();
    turn.aside(this.keepWatch());
    while (this.far < 1) {
      await pause(STEP);
      if (this.holding && !this.stunned) this.creep();
      this.button.style.setProperty("--far", this.far);
    }
    this.done = true;
    hush();
    app.tip("");
    this.button.remove();
    this.guard.el.classList.remove("watching");
    await dish.chomp(app.me.id, pause, { sneaky: true });
    const { x, y } = this.guardAt;
    this.guard.go({ x, y: y + 10, s: 2.1, r: 0 });
    await turn.until(dish.say(dish.data.who, app.game.after, { x: 195, y: 124 }, this.guard));
    dish.sendHost();
    dish.button.closest(".acts").hidden = false;
  }

  hold() {
    const { button } = this, set = (on) => { this.holding = on; button.classList.toggle("held", on); };
    button.addEventListener("pointerdown", (e) => { button.setPointerCapture(e.pointerId); set(true); });
    for (const kind of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) button.addEventListener(kind, () => set(false));
    button.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set(true); } });
    button.addEventListener("keyup", () => set(false));
    button.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  creep() {
    if (this.watching) return this.catch();
    this.far = Math.min(1, this.far + STEP / 1000 / TAKES);
    this.place();
  }

  place() {
    const { far, spot, me } = this, between = (a, b) => a + (b - a) * far;
    me.go({ x: between(START.x, spot.x + spot.side * 40), y: between(START.y, spot.y + 26) - Math.abs(Math.sin(far * 26)) * 9, r: between(START.r, spot.side * 14) + Math.sin(far * 26) * 6 });
  }

  catch() {
    const { app, dish, turn } = this;
    this.stunned = true;
    this.caught++;
    this.far = Math.max(0, this.far - SLIP);
    swat();
    navigator.vibrate?.(30);
    this.me.kick({ r: 900, y: 500 });
    this.place();
    turn.aside((async () => {
      await turn.until(dish.say(dish.data.who, app.game.caught[(this.caught - 1) % app.game.caught.length], { x: 195, y: 118 }, this.guard));
      this.stunned = false;
    })());
  }

  async keepWatch() {
    const { app, dish, turn, guard, guardAt } = this, { pause, until } = turn;
    for (let i = 0; !this.done; i++) {
      this.look(false);
      guard.go({ ...guardAt, x: guardAt.x - 46, r: -20 });
      await until(dish.say(dish.data.who, app.game.chatter[i % app.game.chatter.length], { x: 160, y: 112 }, guard));
      if (this.done) return;
      if (this.caught >= MERCY) { await pause(120); continue; }
      guard.shake = 4;
      await pause(WARNING);
      guard.shake = 0;
      if (this.done) return;
      this.look(true);
      guard.go({ ...guardAt, y: guardAt.y + 14, r: 8, s: guardAt.s * 1.18 });
      pop();
      await pause(WATCH);
      while (this.stunned) await pause(80);
    }
  }

  look(on) {
    this.watching = on;
    this.guard.el.classList.toggle("watching", on);
    this.button.classList.toggle("stop", on);
    this.button.lastChild.textContent = on ? "Freeze!" : "Hold to sneak";
  }
}
