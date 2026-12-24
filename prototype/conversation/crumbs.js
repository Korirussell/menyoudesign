import { tilt } from "./tilt.js";
import { MIDDLE, PLATE } from "./food.js";

const COLOURS = ["#D9A05B", "#C98B45", "#E6BC7E", "#B97A3C"], INK = "#1A1A1A";
const MOST = 54, ROOM = PLATE - 9, SCALE = 2;
const any = (from, to) => from + Math.random() * (to - from);

export class Crumbs {
  constructor(width, height) {
    [this.plate, this.air] = ["crumbs", "crumbs air"].map((name) => {
      const el = document.createElement("canvas");
      el.className = name;
      el.width = width * SCALE;
      el.height = height * SCALE;
      return el;
    });
    this.lying = [];
    this.flying = [];
    this.stale = true;
  }

  scatter(count) {
    for (let i = 0; i < count && this.lying.length < MOST; i++) {
      const a = any(0, 7), far = any(ROOM * 0.72, ROOM);
      this.lie(MIDDLE.x + Math.cos(a) * far, MIDDLE.y + Math.sin(a) * far, any(2, 4.4));
    }
  }

  lie(x, y, r) {
    if (this.lying.length >= MOST) this.lying.shift();
    this.lying.push({ x, y, vx: 0, vy: 0, r, turn: any(0, 3), colour: COLOURS[Math.floor(any(0, 4))], slip: any(0.7, 1.3) });
    this.stale = true;
  }

  drop(from, count = 1) {
    for (let i = 0; i < count; i++) this.flying.push({ x: from.x + any(-12, 12), y: from.y + any(-4, 8), vx: any(-26, 26), vy: any(-30, 20), r: any(2, 4.6), life: any(0.45, 0.9), colour: COLOURS[i % 4], lands: true });
  }

  burst(from, count, power = 1) {
    for (let i = 0; i < count; i++) {
      const a = any(0, 6.3), v = any(60, 260) * power;
      this.flying.push({ x: from.x, y: from.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90 * power, r: any(2, 6), life: any(0.5, 0.95), colour: COLOURS[i % 4], lands: i % 2 === 0 });
    }
  }

  spray(from, to, count) {
    for (let i = 0; i < count; i++) {
      const wait = i * 0.014, time = any(0.22, 0.36), end = { x: to.x + any(-20, 20), y: to.y + any(-20, 20) };
      this.flying.push({ x: from.x, y: from.y, from: { ...from }, end, bow: any(-34, 34), age: -wait, time, r: any(3, 8.5), colour: COLOURS[i % 4] });
    }
  }

  tick(dt) {
    if (this.lying.length) {
      const push = tilt.x * 1500;
      let moved = this.stale;
      for (const c of this.lying) {
        const hold = 95;
        if (Math.abs(push) > hold || Math.hypot(c.vx, c.vy) > 4) {
          c.vx += push * c.slip * dt;
          c.vy += Math.abs(push) * 0.35 * dt;
          const drag = Math.exp(-3.2 * dt);
          c.vx *= drag; c.vy *= drag;
          c.x += c.vx * dt; c.y += c.vy * dt;
          c.turn += c.vx * dt * 0.05;
          const dx = c.x - MIDDLE.x, dy = c.y - MIDDLE.y, far = Math.hypot(dx, dy);
          if (far > ROOM) {
            const nx = dx / far, ny = dy / far, out = c.vx * nx + c.vy * ny;
            c.x = MIDDLE.x + nx * ROOM; c.y = MIDDLE.y + ny * ROOM;
            if (out > 0) { c.vx -= out * nx * 1.25; c.vy -= out * ny * 1.25; }
          }
          moved = true;
        }
      }
      if (moved) this.drawLying();
    }
    if (this.flying.length || this.wet) this.drawFlying(dt);
  }

  drawLying() {
    this.stale = false;
    const pen = this.plate.getContext("2d");
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, this.plate.width, this.plate.height);
    for (const c of this.lying) crumb(pen, c, c.turn);
  }

  drawFlying(dt) {
    const pen = this.air.getContext("2d");
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, this.air.width, this.air.height);
    this.flying = this.flying.filter((c) => {
      if (c.end) {
        c.age += dt;
        const t = Math.max(0, c.age / c.time);
        if (t >= 1) return false;
        if (t > 0) crumb(pen, { ...c, x: c.from.x + (c.end.x - c.from.x) * t, y: c.from.y + (c.end.y - c.from.y) * t - Math.sin(t * 3.14) * Math.abs(c.bow) }, t * 5);
        return true;
      }
      c.life -= dt;
      c.vx += tilt.x * 700 * dt;
      c.vy += 620 * dt;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.life > 0) { crumb(pen, c, c.x * 0.1); return true; }
      if (c.lands && Math.hypot(c.x - MIDDLE.x, c.y - MIDDLE.y) < ROOM) this.lie(c.x, c.y, Math.min(c.r, 4.2));
      return false;
    });
    this.wet = this.flying.length > 0;
  }
}

function crumb(pen, c, turn) {
  pen.save();
  pen.translate(c.x, c.y);
  pen.rotate(turn);
  pen.beginPath();
  pen.ellipse(0, 0, c.r, c.r * 0.76, 0, 0, 7);
  pen.fillStyle = c.colour;
  pen.fill();
  pen.strokeStyle = INK;
  pen.lineWidth = 0.9;
  pen.stroke();
  pen.restore();
}
