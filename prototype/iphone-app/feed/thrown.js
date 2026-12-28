import { any } from "../core/dom.js";
import { MIDDLE } from "./room.js";

const FLIES = 0.34, APART = 0.05, SMALLEST = 0.3, RIM = 141;

export function insidePlate(spot, reach, landing) {
  const space = Math.max(RIM - reach, Math.hypot(landing.x - MIDDLE.x, landing.y - MIDDLE.y)), far = Math.hypot(spot.x - MIDDLE.x, spot.y - MIDDLE.y);
  return far <= space ? spot : { x: MIDDLE.x + ((spot.x - MIDDLE.x) / far) * space, y: MIDDLE.y + ((spot.y - MIDDLE.y) / far) * space };
}

export class Thrown {
  constructor(layer) { this.layer = layer; this.air = {}; }

  give(who, pieces) {
    this.air[who] = pieces.map((piece, i) => {
      piece.el.className = "chunk";
      piece.el.style.cssText = `width:${piece.w}px;height:${piece.h}px;visibility:hidden`;
      this.layer.append(piece.el);
      return { ...piece, bow: any(26, 44), turn: any(-1.4, 1.4), age: -i * APART, from: null };
    });
  }

  sweep() { for (const list of Object.values(this.air)) for (const p of list) p.el.remove(); this.air = {}; }

  tick(dt, lips, landed) {
    for (const who in this.air) {
      for (const p of this.air[who]) this.move(p, dt, lips(who));
      if (this.air[who].some((p) => p.age < FLIES)) continue;
      const done = this.air[who];
      delete this.air[who];
      landed(who);
      for (const p of done) p.el.remove();
    }
  }

  move(p, dt, lips) {
    p.age += dt;
    if (p.age < 0) return;
    const to = { x: p.x + p.w / 2, y: p.y + p.h / 2 }, t = Math.min(1, p.age / FLIES), size = SMALLEST + (1 - SMALLEST) * t;
    p.from ||= lips || to;
    const spot = insidePlate({ x: p.from.x + (to.x - p.from.x) * t, y: p.from.y + (to.y - p.from.y) * t * t - Math.sin(t * Math.PI) * p.bow }, (Math.hypot(p.w, p.h) / 2) * size, to);
    p.el.style.visibility = "visible";
    p.el.style.transform = `translate(${(spot.x - p.w / 2).toFixed(1)}px,${(spot.y - p.h / 2).toFixed(1)}px) rotate(${(p.turn * (1 - t)).toFixed(2)}rad) scale(${size.toFixed(3)})`;
  }
}
