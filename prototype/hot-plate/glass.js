import { FOOD, MIDDLE } from "../conversation/food.js";

const SCALE = 2, TALL = 236, WIDE = 117, RIM = 0.16, FLOOR = 0.93, GHOST = 0.3, INK = "#1A1A1A", STRAW = 8;
export const BRIM = { x: MIDDLE.x - 8, y: MIDDLE.y - TALL / 2 + TALL * RIM };

export class Glass {
  constructor(photo, sips) {
    this.sips = sips;
    this.el = document.createElement("canvas");
    this.el.className = "food";
    this.el.width = this.el.height = FOOD * SCALE;
    this.pen = this.el.getContext("2d");
    this.image = new Image();
    this.image.onload = () => { this.drawn = null; };
    this.image.src = `assets/photos/${photo}.webp`;
    this.bites = [];
    this.bounce = this.speed = this.gone = 0;
    this.empty = false;
  }

  bite(slot, size = 1) { return (this.bites[slot] ||= { ...BRIM, size, gone: 0, to: 0 }); }
  kick(by) { this.speed += by; }

  tick(dt) {
    for (const b of this.bites) if (b) b.gone += (b.to - b.gone) * Math.min(1, dt * 7);
    const drunk = this.bites.reduce((n, b) => n + (b ? b.gone * Math.min(1.25, b.size) : 0), 0) / this.sips;
    this.gone += ((this.empty ? 1 : Math.min(0.9, drunk)) - this.gone) * Math.min(1, dt * 8);
    this.speed += (-this.bounce * 420 - this.speed * 15) * dt;
    this.bounce += this.speed * dt;
    this.el.style.transform = `scale(${1 - this.bounce * 0.4},${1 + this.bounce * 0.5})`;
    const state = this.gone.toFixed(3);
    if (state !== this.drawn && this.image.naturalWidth) this.draw(state);
  }

  draw(state) {
    this.drawn = state;
    const { pen, image } = this, left = (FOOD - WIDE) / 2, level = TALL * (RIM + (FLOOR - RIM) * this.gone);
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, FOOD, FOOD);
    pen.globalAlpha = GHOST;
    pen.drawImage(image, left, 0, WIDE, TALL);
    pen.globalAlpha = 1;
    pen.save();
    pen.beginPath();
    pen.rect(0, level, FOOD, FOOD);
    if (!this.empty) pen.rect(0, 0, FOOD, TALL * RIM * 0.95);
    pen.clip();
    pen.drawImage(image, left, 0, WIDE, TALL);
    pen.restore();
  }
}

export class Straws {
  constructor() {
    this.el = document.createElement("canvas");
    this.el.className = "straws";
    this.el.width = 390 * SCALE;
    this.el.height = 400 * SCALE;
    this.pen = this.el.getContext("2d");
  }

  tick(sippers) {
    const { pen } = this;
    if (!sippers.length && !this.wet) return;
    this.wet = sippers.length > 0;
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, 390, 400);
    for (const { now, person, side } of sippers) {
      const lips = { x: now.x, y: now.y + 17 * now.s }, end = { x: BRIM.x + side * 20, y: BRIM.y + 26 }, knee = { x: end.x + side * 5, y: Math.min(lips.y, BRIM.y - 8) };
      pen.beginPath();
      pen.moveTo(lips.x, lips.y);
      pen.arcTo(knee.x, knee.y, end.x, end.y, 9);
      pen.lineTo(end.x, end.y);
      for (const [colour, wide] of [[INK, STRAW], [person.hat, STRAW - 2.6]]) { pen.strokeStyle = colour; pen.lineWidth = wide; pen.stroke(); }
    }
  }
}
