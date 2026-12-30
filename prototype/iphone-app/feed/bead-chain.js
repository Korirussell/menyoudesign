import { make, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { effect } from "../voice/speaker.js";
import { click } from "../voice/effects.js";
import { PHONE } from "./room.js";
import { tilt } from "./tilt.js";

const COUNT = 9, GAP = 7, GRAVITY = 2300, ANCHOR = 70, PULL = 13, GIVE = 24, REST = (COUNT - 1) * GAP, EDGE = 108;
const GLASS = "M-3.5 -2C-4 4 -9 8 -9 15C-9 23 9 23 9 15C9 8 4 4 3.5 -2Z", WAIST = "M-8.4 12.5Q0 15.5 8.4 12.5";

export class BeadChain {
  constructor(flip) {
    this.flip = flip;
    this.el = make(`<div class="cord" style="top:${PHONE.top + 3}px"><svg viewBox="0 0 140 190" aria-hidden="true"><path class="cap" d="M61 0H79"/><path class="string"/><path class="balls"/><g class="bulb"><path d="${GLASS}"/><path d="${WAIST}" fill="none"/></g></svg><button type="button" aria-label="Lights"></button></div>`);
    [this.string, this.balls, this.bulb, this.knob] = [".string", ".balls", ".bulb", "button"].map((q) => this.el.querySelector(q));
    this.beads = Array.from({ length: COUNT }, (_, i) => ({ x: ANCHOR, y: i * GAP, ox: ANCHOR, oy: i * GAP }));
    this.nudge(5);
    const at = (e) => { const box = this.el.getBoundingClientRect(), k = box.width / 140; return { x: (e.clientX - box.left) / k, y: (e.clientY - box.top) / k }; };
    this.knob.addEventListener("pointerdown", (e) => { this.start = at(e); this.held = { ...this.end }; this.pulled = 0; try { this.knob.setPointerCapture(e.pointerId); } catch { return; } });
    this.knob.addEventListener("pointermove", (e) => {
      if (!this.start) return;
      const p = at(e), dx = p.x - ANCHOR, dy = Math.max(20, p.y - 8), far = Math.hypot(dx, dy), reach = Math.min(far, REST + GIVE * (1 - Math.exp(-Math.max(0, far - REST) / 30)));
      if (Math.hypot(p.x - this.start.x, p.y - this.start.y) < 3) return;
      this.held = { x: ANCHOR + (dx / far) * reach, y: (dy / far) * reach };
      this.pulled = reach - REST;
    });
    this.knob.addEventListener("pointerup", (e) => {
      if (!this.start) return;
      const p = at(e), tapped = Math.hypot(p.x - this.start.x, p.y - this.start.y) < 5;
      this.start = this.held = null;
      if (tapped) this.tug(); else if (this.pulled > PULL) this.toggle();
    });
    this.knob.addEventListener("pointercancel", () => { this.start = this.held = null; });
    this.knob.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.tug(); } });
  }

  get end() { return { x: this.beads[COUNT - 1].x, y: this.beads[COUNT - 1].y }; }
  tug() {
    if (still()) return this.toggle();
    this.held = { x: this.end.x, y: this.end.y + GIVE };
    setTimeout(() => { this.held = null; this.toggle(); }, 110);
  }
  toggle() { effect(click()); this.flip(); this.nudge(3.2); }
  nudge(by) { if (!still()) this.beads.forEach((b, i) => { b.ox -= (by * i) / COUNT; }); }

  tick(dt) {
    const h = Math.min(dt, 1 / 40), gx = tilt.push * GRAVITY * h * h, gy = Math.sqrt(1 - tilt.push ** 2) * GRAVITY * h * h, last = COUNT - 1, before = this.end, { beads, held } = this;
    for (const b of beads) {
      const vx = (b.x - b.ox) * 0.988, vy = (b.y - b.oy) * 0.988;
      [b.ox, b.oy] = [b.x, b.y];
      b.x += vx + gx;
      b.y += vy + gy;
    }
    for (let n = 0; n < 14; n++) {
      Object.assign(beads[0], { x: ANCHOR, y: 0 });
      if (held) Object.assign(beads[last], held);
      for (let i = 1; i <= last; i++) {
        const a = beads[i - 1], b = beads[i], dx = b.x - a.x, dy = b.y - a.y, far = Math.max(0.001, Math.hypot(dx, dy)), long = GAP * (held ? 1.25 : 1);
        if (held && far <= long) continue;
        const off = ((far - long) / far) * 0.5, share = i > 1 ? 1 : 2;
        if (i > 1) { a.x += dx * off; a.y += dy * off; }
        b.x = Math.min(b.x - dx * off * share, EDGE - (i === last ? 11 : 3));
        b.y = Math.max(b.y - dy * off * share, i * 3);
      }
    }
    if (!this.drew || Math.hypot(this.end.x - before.x, this.end.y - before.y) > 0.01) this.draw();
  }
  draw() {
    this.drew = true;
    const { beads, end } = this, up = beads[COUNT - 3];
    this.string.setAttribute("d", "M" + beads.map((b) => `${b.x.toFixed(1)} ${b.y.toFixed(1)}`).join("L"));
    this.balls.setAttribute("d", beads.slice(0, -1).map((b) => `M${(b.x - 2.1).toFixed(1)} ${b.y.toFixed(1)}a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0 -4.2 0`).join(""));
    this.bulb.setAttribute("transform", `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${((Math.atan2(end.y - up.y, end.x - up.x) * 180) / Math.PI - 90).toFixed(1)})`);
    this.knob.style.transform = `translate(${end.x - 24}px,${end.y - 16}px)`;
  }
}
