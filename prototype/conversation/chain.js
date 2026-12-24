import { tilt, still } from "./tilt.js";
import { click } from "./sounds.js";

const BEADS = 15, GAP = 7, GRAVITY = 2300, SCALE = 2, ANCHOR = { x: 70, y: 0 }, PULL = 13, GIVE = 24;

export class Chain {
  constructor(box, { flip, scale }) {
    this.flip = flip;
    this.canvas = box.querySelector("canvas");
    this.knob = box.querySelector("button");
    this.canvas.width = 140 * SCALE;
    this.canvas.height = 190 * SCALE;
    this.beads = Array.from({ length: BEADS }, (_, i) => ({ x: ANCHOR.x, y: i * GAP, px: ANCHOR.x, py: i * GAP }));
    let start = null;
    const at = (e) => { const r = this.canvas.getBoundingClientRect(), k = scale(); return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
    this.knob.addEventListener("pointerdown", (e) => { start = at(e); this.held = { x: this.end.x, y: this.end.y }; this.knob.setPointerCapture(e.pointerId); });
    this.knob.addEventListener("pointermove", (e) => {
      if (!start) return;
      const p = at(e), rest = BEADS * GAP - GAP, dx = p.x - ANCHOR.x, dy = Math.max(20, p.y - 8), far = Math.hypot(dx, dy), reach = Math.min(far, rest + GIVE * (1 - Math.exp(-Math.max(0, far - rest) / 30)));
      this.held = { x: ANCHOR.x + (dx / far) * reach, y: (dy / far) * reach };
      this.pulled = reach - rest;
    });
    const drop = (e) => {
      if (!start) return;
      const p = at(e), tapped = Math.hypot(p.x - start.x, p.y - start.y) < 5;
      start = null;
      this.held = null;
      if (tapped) this.tug(); else if (this.pulled > PULL) this.toggle();
      this.pulled = 0;
    };
    this.knob.addEventListener("pointerup", drop);
    this.knob.addEventListener("pointercancel", () => { start = null; this.held = null; this.pulled = 0; });
    this.knob.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); this.tug(); } });
  }

  get end() { return this.beads[BEADS - 1]; }

  tug() {
    if (still()) return this.toggle();
    this.held = { x: this.end.x, y: this.end.y + GIVE };
    setTimeout(() => { this.held = null; this.toggle(); }, 110);
  }

  toggle() { click(); this.flip(); this.nudge(3.2); }

  nudge(by) { if (!still()) for (const [i, b] of this.beads.entries()) b.px -= (by * i) / BEADS; }

  tick(dt) {
    const h = Math.min(dt, 1 / 40), gx = tilt.x * GRAVITY, gy = Math.sqrt(1 - tilt.x ** 2) * GRAVITY, stretch = this.held ? 1.25 : 1;
    for (const b of this.beads) {
      const vx = (b.x - b.px) * 0.988, vy = (b.y - b.py) * 0.988;
      b.px = b.x; b.py = b.y;
      b.x += vx + gx * h * h; b.y += vy + gy * h * h;
    }
    for (let n = 0; n < 14; n++) {
      Object.assign(this.beads[0], ANCHOR);
      if (this.held) Object.assign(this.end, this.held);
      for (let i = 1; i < BEADS; i++) {
        const a = this.beads[i - 1], b = this.beads[i], dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy) || 1, most = GAP * stretch;
        if (far <= most && this.held) continue;
        const off = ((far - GAP * (this.held ? stretch : 1)) / far) * 0.5;
        if (i > 1) { a.x += dx * off; a.y += dy * off; }
        b.x -= dx * off * (i > 1 ? 1 : 2); b.y -= dy * off * (i > 1 ? 1 : 2);
      }
    }
    this.draw();
  }

  draw() {
    const pen = this.canvas.getContext("2d"), ink = getComputedStyle(this.canvas).color, { x, y } = this.end, before = this.beads[BEADS - 3];
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, 140, 190);
    pen.strokeStyle = ink;
    pen.lineWidth = 1;
    pen.beginPath();
    this.beads.forEach((b, i) => (i ? pen.lineTo(b.x, b.y) : pen.moveTo(b.x, b.y)));
    pen.stroke();
    pen.fillStyle = ink;
    for (const b of this.beads.slice(0, -1)) { pen.beginPath(); pen.arc(b.x, b.y, 2.1, 0, 7); pen.fill(); }
    pen.save();
    pen.translate(x, y);
    pen.rotate(Math.atan2(y - before.y, x - before.x) - Math.PI / 2);
    pen.lineWidth = 1.5;
    pen.strokeStyle = "#1A1A1A";
    pen.fillStyle = "#F7DA92";
    pen.beginPath();
    pen.moveTo(-3.5, -2);
    pen.bezierCurveTo(-4, 4, -9, 8, -9, 15);
    pen.bezierCurveTo(-9, 23, 9, 23, 9, 15);
    pen.bezierCurveTo(9, 8, 4, 4, 3.5, -2);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.beginPath();
    pen.moveTo(-8.4, 12.5);
    pen.quadraticCurveTo(0, 15.5, 8.4, 12.5);
    pen.stroke();
    pen.restore();
    this.knob.style.transform = `translate(${x - 24}px,${y - 16}px)`;
  }
}
