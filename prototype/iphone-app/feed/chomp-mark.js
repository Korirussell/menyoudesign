import { make, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { world } from "../world/world.js";
import { heart, heartBeat, liquid, LEAVES, BEATS } from "../core/heart.js";
import * as sounds from "../voice/effects.js";
import { effect } from "../voice/speaker.js";

const WAKES = 0.15, OPENS = 0.48, MOST = 0.6;

export class ChompMark {
  constructor(dish) {
    this.dish = dish;
    this.el = make('<button type="button" class="chomp"><span class="beat"></span></button>');
    this.beat = this.el.firstElementChild;
    this.known = dish.bites.includes("me");
    this.el.addEventListener("pointerdown", (e) => {
      if (this.mine || this.chomped) return;
      this.since = performance.now();
      try { this.el.setPointerCapture(e.pointerId); } catch { return; }
      this.run();
    });
    this.el.addEventListener("pointerup", () => {
      if (!this.since) return;
      const held = this.held;
      this.let();
      this.pressed = performance.now();
      app.chomp(this.dish, held >= OPENS ? "devour" : "chomp");
    });
    this.el.addEventListener("pointercancel", () => this.let());
    this.el.addEventListener("click", () => { if (performance.now() - (this.pressed || -999) > 400) app.chomp(this.dish); });
    this.el.addEventListener("contextmenu", (e) => e.preventDefault());
    this.update();
    if (dish.isDrink && !still()) this.run();
  }

  get mine() { return this.dish.who === "me"; }
  get chomped() { return this.dish.bites.includes("me"); }
  get size() { return this.dish.sizes.me || "chomp"; }
  get held() { return this.since ? (performance.now() - this.since) / 1000 : 0; }
  let() { this.since = 0; this.beat.style.transform = ""; this.el.querySelector(".size")?.remove(); }

  update() {
    this.el.classList.toggle("mine", this.mine);
    this.el.setAttribute("aria-label", this.dish.isDrink ? (this.chomped ? "Sipped" : "Sip") : this.chomped ? "Chomped" : world.devourLeft ? "Chomp. Hold to devour" : "Chomp");
    if (this.chomped && !this.known && !still()) { this.known = true; this.began = performance.now(); return this.run(); }
    this.known = this.chomped;
    if (this.began) return;
    const taken = this.chomped ? this.size : null;
    this.beat.innerHTML = heart({ drink: this.dish.isDrink, eaten: !!taken, cut: taken ? (taken === "devour" ? "devoured" : "chomped") : "none", level: taken ? LEAVES[taken] : undefined });
  }

  stop() { cancelAnimationFrame(this.frame); this.isRunning = false; }
  run() { if (this.isRunning) return; this.isRunning = true; this.step(); }

  step() {
    const now = performance.now();
    if (this.began) {
      const done = Math.min(1, (now - this.began) / 1000 / BEATS), { html, scale } = heartBeat(done, { size: this.size, drink: this.dish.isDrink }, now / 1000);
      this.beat.innerHTML = html;
      this.beat.style.transform = `scale(${scale.toFixed(3)})`;
      if (done >= 1) { this.began = 0; this.beat.style.transform = ""; this.update(); }
    } else if (this.since) this.grow();
    if (this.dish.isDrink && !this.chomped) this.beat.querySelector(".liquid")?.setAttribute("d", liquid(14, 0, now / 1000));
    if (!this.began && !this.since && (!this.dish.isDrink || this.chomped)) return this.stop();
    this.frame = requestAnimationFrame(() => this.step());
  }

  grow() {
    const { held } = this;
    if (!world.devourLeft || held < WAKES) return;
    const grown = Math.min(1, (held - WAKES) / (OPENS - WAKES)) * MOST;
    this.beat.style.transform = `scale(${1 + grown}) rotate(${still() ? 0 : ((Math.sin(held * 48) * 5 * grown) / MOST).toFixed(1)}deg)`;
    if (held >= OPENS && !this.el.querySelector(".size")) { this.el.append(make(`<span class="size">${this.dish.isDrink ? "chug" : "devour"}</span>`)); effect(sounds.click()); }
  }
}
