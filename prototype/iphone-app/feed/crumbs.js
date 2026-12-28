import { any, pick } from "../core/dom.js";
import { MIDDLE, STAGE } from "./room.js";
import { insidePlate } from "./thrown.js";
import { tilt } from "./tilt.js";

const DRY = ["#D9A15C", "#C98C45", "#E6BD7D", "#BA7A3D"], GOLD = ["#F5C445"], MOST = 54, SPACE = 141, SCALE = 2, STAYS = 3, THINS = 0.7;
const sheet = (name) => { const el = document.createElement("canvas"); el.className = `crumbs ${name}`; el.width = STAGE.w * SCALE; el.height = STAGE.h * SCALE; return el; };

function clear(el) {
  const pen = el.getContext("2d");
  pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  pen.clearRect(0, 0, STAGE.w, STAGE.h);
  return pen;
}

function speck(pen, { x, y, r, turn = 0, colour, wet }) {
  pen.save();
  pen.translate(x, y);
  pen.beginPath();
  if (wet) {
    pen.globalAlpha *= 0.85;
    pen.arc(0, 0, r * 0.9, 0, 7);
    pen.fillStyle = colour;
    pen.fill();
    pen.beginPath();
    pen.arc(-r * 0.25, -r * 0.35, r * 0.25, 0, 7);
    pen.fillStyle = "rgba(255,255,255,.75)";
    pen.fill();
  } else {
    pen.rotate(turn);
    pen.ellipse(0, 0, r, r * 0.76, 0, 0, 7);
    pen.fillStyle = colour;
    pen.fill();
    pen.strokeStyle = "#1A1A1A";
    pen.lineWidth = r * 0.24;
    pen.stroke();
  }
  pen.restore();
}

export class Crumbs {
  constructor(sauce) {
    [this.plate, this.air] = [sheet("lying"), sheet("flying")];
    this.colours = sauce ? [sauce] : DRY;
    this.wet = !!sauce;
    this.sweep();
  }

  sweep() { [this.lying, this.flying, this.drops, this.shown, this.laid] = [[], [], [], 1, 0]; this.stale = this.drew = true; }
  one(more) { return { colour: pick(this.colours), wet: this.wet, turn: any(0, 3), ...more }; }

  lie(x, y, r) {
    if (this.lying.length >= MOST) this.lying.shift();
    this.lying.push(this.one({ x, y, r, vx: 0, vy: 0, slip: any(0.7, 1.3), number: this.laid++ }));
    this.stale = true;
  }
  drop(at, count = 1) { for (let i = 0; i < count; i++) this.flying.push(this.one({ x: at.x + any(-12, 12), y: at.y + any(-4, 8), r: any(2, 4.6), vx: any(-26, 26), vy: any(-30, 20), life: any(0.45, 0.9), lands: true })); }
  burst(at, count, power = 1, { lands = true, colours } = {}) {
    for (let i = 0; i < count; i++) {
      const a = any(0, 6.3), v = any(60, 260) * power, crumb = this.one({ x: at.x, y: at.y, r: any(2, 6), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * power, life: any(0.5, 0.95), lands: lands && i % 2 === 0 });
      this.flying.push(colours ? { ...crumb, colour: pick(colours), wet: false } : crumb);
    }
  }
  gild() { this.burst(MIDDLE, 34, 1.6, { lands: false, colours: GOLD }); }
  pourBack(from, glass, count) {
    for (let i = 0; i < count; i++) this.drops.push(this.one({ from, to: { x: any(glass.x, glass.x + glass.w), y: any(glass.y, glass.y + glass.h) }, r: any(3, 7.5), bow: any(14, 34), time: any(0.24, 0.34), age: -i * 0.014 }));
  }

  tick(dt, eating) {
    const goal = eating ? 1 : 0;
    if (this.shown !== goal) { this.shown = goal ? Math.min(1, this.shown + dt / THINS) : Math.max(0, this.shown - dt / THINS); this.stale = true; }
    this.slide(dt, tilt.push * 1500);
    if (this.stale) {
      this.stale = false;
      const pen = clear(this.plate);
      for (const c of this.lying) { pen.globalAlpha = c.number % STAYS ? this.shown : 1; if (pen.globalAlpha) speck(pen, c); }
      pen.globalAlpha = 1;
    }
    if (!this.flying.length && !this.drops.length && !this.drew) return;
    const pen = clear(this.air);
    this.drops = this.drops.filter((c) => {
      c.age += dt;
      const t = Math.max(0, c.age / c.time);
      if (t >= 1) return false;
      if (t > 0) speck(pen, { ...c, ...insidePlate({ x: c.from.x + (c.to.x - c.from.x) * t, y: c.from.y + (c.to.y - c.from.y) * t * t - Math.sin(t * Math.PI) * c.bow }, c.r, c.to) });
      return true;
    });
    this.flying = this.flying.filter((c) => {
      c.life -= dt;
      c.vx += tilt.push * 700 * dt;
      c.vy += 620 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.life > 0) { speck(pen, c); return true; }
      if (c.lands && Math.hypot(c.x - MIDDLE.x, c.y - MIDDLE.y) < SPACE) this.lie(c.x, c.y, Math.min(c.r, 4.2));
      return false;
    });
    this.drew = this.flying.length + this.drops.length > 0;
  }

  slide(dt, push) {
    for (const c of this.lying) {
      if (Math.abs(push) <= 95 && Math.hypot(c.vx, c.vy) <= 4) continue;
      const drag = Math.exp(-3.2 * dt);
      c.vx = (c.vx + push * c.slip * dt) * drag;
      c.vy = (c.vy + Math.abs(push) * 0.35 * dt) * drag;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.turn += c.vx * dt * 0.05;
      const dx = c.x - MIDDLE.x, dy = c.y - MIDDLE.y, far = Math.hypot(dx, dy);
      if (far > SPACE) {
        const nx = dx / far, ny = dy / far, out = c.vx * nx + c.vy * ny;
        c.x = MIDDLE.x + nx * SPACE;
        c.y = MIDDLE.y + ny * SPACE;
        if (out > 0) { c.vx -= out * nx * 1.25; c.vy -= out * ny * 1.25; }
      }
      this.stale = true;
    }
  }
}
