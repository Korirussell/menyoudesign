import { still } from "../core/dom.js";
import { MIDDLE } from "./room.js";
import { pageOf, outline, eatenHoles } from "./bites.js";

const SCALE = 2.4, INK = "#1A1A1A", CHUNKS = 5;
const pictures = {};

export function picture(src) {
  if (!pictures[src]) { pictures[src] = new Image(); pictures[src].src = src; }
  return pictures[src];
}

const sheet = (w, h) => { const el = document.createElement("canvas"); el.width = w * SCALE; el.height = h * SCALE; const pen = el.getContext("2d"); pen.setTransform(SCALE, 0, 0, SCALE, 0, 0); return { el, pen }; };

export class Food {
  constructor(dish) {
    this.dish = dish;
    this.size = pageOf(dish);
    Object.assign(this, sheet(this.size.w, this.size.h));
    this.el.className = `food${dish.isCut ? "" : " whole"}`;
    this.el.style.cssText = `width:${this.size.w}px;height:${this.size.h}px;left:${MIDDLE.x - this.size.w / 2}px;top:${MIDDLE.y - this.size.h / 2}px`;
    this.image = picture(dish.photo);
    this.image.addEventListener("load", () => this.draw(true));
    this.mouthfuls = {};
    [this.bounce, this.speed, this.table, this.glassSharers, this.pace] = [0, 0, 0, 0, 0];
    this.draw(true);
  }

  get isServed() { return this.image.complete && this.image.naturalWidth > 0; }
  mark(who, bite) { this.mouthfuls[who] = { gone: 0, goal: 0, ...this.mouthfuls[who], bite }; }
  eat(who, eaten, now) {
    const m = this.mouthfuls[who];
    if (!m) return;
    m.goal = eaten ? 1 : 0;
    if (now) m.gone = m.goal;
  }
  isMissing(who) { return this.mouthfuls[who]?.goal === 1; }
  get left() { return Object.keys(this.mouthfuls).filter((who) => !this.mouthfuls[who].goal); }
  keep(eaters) { for (const who in this.mouthfuls) if (!eaters.includes(who)) delete this.mouthfuls[who]; }
  kick(by) { this.speed += by; }

  tick(dt) {
    for (const m of Object.values(this.mouthfuls)) {
      if (m.gone === m.goal) continue;
      const next = m.gone + (m.goal - m.gone) * Math.min(1, dt * (this.pace || (m.goal ? (m.bite.isShare ? 11 : 26) : 13)));
      m.gone = still() || Math.abs(next - m.goal) < 0.02 ? m.goal : next;
    }
    if (this.bounce || this.speed) {
      this.speed += (-this.bounce * 420 - this.speed * 15) * dt;
      this.bounce += this.speed * dt;
      if (Math.abs(this.bounce) < 0.0005 && Math.abs(this.speed) < 0.01) this.bounce = this.speed = 0;
      this.el.style.transform = still() ? "" : `scale(${(1 + this.bounce).toFixed(4)},${(1 - this.bounce * 0.8).toFixed(4)})`;
    }
    this.draw();
  }

  place(pen) {
    const { w, h } = this.size, { naturalWidth: iw, naturalHeight: ih } = this.image, fit = (this.dish.isCut ? Math.min : Math.max)(w / iw, h / ih);
    pen.drawImage(this.image, (w - iw * fit) / 2, (h - ih * fit) / 2, iw * fit, ih * fit);
  }

  draw(again) {
    const eaten = Object.keys(this.mouthfuls).sort().map((who) => this.mouthfuls[who]), state = eaten.map((m) => m.gone.toFixed(3)).join() + this.glassSharers + this.table;
    if (!this.isServed || (!again && state === this.drawn)) return;
    this.drawn = state;
    const { pen, size } = this;
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, size.w, size.h);
    if (this.glassSharers) return this.drink(Math.min(1, eaten.filter((m) => m.bite.isShare).reduce((sum, m) => sum + m.gone, 0) / this.glassSharers));
    if (this.table && eaten.filter((m) => m.bite.isShare && m.gone === 1).length === this.table) return;
    this.place(pen);
    const holes = eaten.flatMap((m) => (m.gone > 0 ? eatenHoles(m.bite, m.gone) : []));
    if (!holes.length) return;
    pen.globalCompositeOperation = "source-atop";
    pen.strokeStyle = INK;
    pen.lineWidth = 5;
    for (const { x, y, r } of holes) { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.stroke(); }
    pen.globalCompositeOperation = "destination-out";
    for (const { x, y, r } of holes) { pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); }
  }

  drink(gone) {
    const { pen, size } = this, { brim, box } = outline(this.dish), top = brim[2] * size.h, floor = (box[1] + box[3]) * size.h, level = top + (floor * 0.94 - top) * gone;
    if (!gone) return this.place(pen);
    pen.globalAlpha = 0.3;
    this.place(pen);
    pen.globalAlpha = 1;
    pen.save();
    pen.beginPath();
    pen.rect(0, 0, size.w, top * 0.95);
    pen.rect(0, level, size.w, size.h);
    pen.clip();
    this.place(pen);
    pen.restore();
  }

  chunks(who, box) {
    const bite = this.mouthfuls[who]?.bite;
    if (!bite || !this.isServed) return [];
    const holes = bite.holes.filter((h) => h.x + h.r > box.x && h.y + h.r > box.y && h.x - h.r < box.x + box.w && h.y - h.r < box.y + box.h).sort((a, b) => a.y - b.y), many = Math.max(1, Math.ceil(holes.length / CHUNKS)), out = [];
    for (let i = 0; i < holes.length; i += many) {
      const part = holes.slice(i, i + many), x0 = Math.max(box.x, Math.min(...part.map((h) => h.x - h.r))), y0 = Math.max(box.y, Math.min(...part.map((h) => h.y - h.r)));
      const x1 = Math.min(box.x + box.w, Math.max(...part.map((h) => h.x + h.r))), y1 = Math.min(box.y + box.h, Math.max(...part.map((h) => h.y + h.r)));
      if (x1 - x0 < 1 || y1 - y0 < 1) continue;
      const { el, pen } = sheet(x1 - x0, y1 - y0);
      pen.translate(-x0, -y0);
      pen.beginPath();
      for (const h of part) { pen.moveTo(h.x + h.r, h.y); pen.arc(h.x, h.y, h.r, 0, 7); }
      pen.clip();
      this.place(pen);
      out.push({ el, x: x0 + MIDDLE.x - this.size.w / 2, y: y0 + MIDDLE.y - this.size.h / 2, w: x1 - x0, h: y1 - y0 });
    }
    return out;
  }
}
