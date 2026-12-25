import { Supper } from "../clean-plate/supper.js";
import { MIDDLE } from "../conversation/food.js";
import { make } from "../conversation/dom.js";
import * as sound from "../conversation/sounds.js";
import { Clock } from "./clock.js";

const HOLD = 480;

export class Sprint extends Supper {
  warmth(hours) {
    super.warmth(hours);
    this.steam.heat = Math.max(0.15, 0.8 - hours / 20);
    if (hours < 0.02) this.el.querySelector(".by i").textContent = "just now";
    this.line("homemade");
  }

  count() {
    const { length } = this.friends;
    this.el.querySelector(".count").textContent = this.ate.length < length ? `${this.ate.length} of ${length} ate` : "everybody ate";
    this.button.classList.toggle("done", this.ate.includes(this.app.me.id));
  }

  startClock(how) {
    const el = make(`<b class="race-clock" role="timer" aria-live="off"></b>`);
    this.el.append(el);
    this.clock = new Clock(el, how);
  }

  tick(dt, now) {
    super.tick(dt, now);
    this.clock?.tick();
  }

  async devour(who, pause) {
    this.wake(who);
    const head = this.heads[who], { side, ...at } = this.spotFor(who);
    head.layer(14);
    head.mouth(1);
    sound.whoosh();
    head.go({ x: MIDDLE.x, y: MIDDLE.y - 96, s: 3.1, r: side * -8 });
    await pause(330);
    head.go({ x: (at.x + MIDDLE.x) / 2, y: (at.y + MIDDLE.y) / 2, s: 2.7, r: side * 14 });
    await pause(120);
    head.mouth(0);
    this.join(who);
    this.food.pieces[who].to = 1;
    this.eating.add(who);
    this.count();
    sound.bite();
    sound.thud();
    navigator.vibrate?.([30, 20, 60]);
    this.shout("DEVOUR", { x: MIDDLE.x, y: MIDDLE.y + 120 });
    this.food.kick(3.6);
    this.crumbs.burst(this.food.pieces[who], 44, 1.9);
    this.stage.animate([{ transform: "none" }, { transform: "translateY(10px) scale(1.03)" }, { transform: "translateY(-5px)" }, { transform: "none" }], { duration: 260 });
    await pause(520);
    head.go(at);
    head.layer(5);
    await pause(420);
    this.sit(who);
  }

  bitten() {
    const { button } = this;
    return new Promise((done) => {
      let timer;
      const letGo = () => { clearTimeout(timer); button.classList.remove("holding"); };
      const end = (how) => { letGo(); this.onChomp = button.onpointerdown = button.onpointerup = button.onpointercancel = button.onpointerleave = null; done(how); };
      button.oncontextmenu = (e) => e.preventDefault();
      button.onpointerdown = () => { button.classList.add("holding"); timer = setTimeout(() => end("devour"), HOLD); };
      button.onpointerup = button.onpointercancel = button.onpointerleave = letGo;
      this.onChomp = () => end("chomp");
    });
  }
}
