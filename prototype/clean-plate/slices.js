import { Food, FOOD, MIDDLE } from "../conversation/food.js";

const SCALE = 2, INK = "#1A1A1A", ROUND = 21, RINGS = [1.24, 1.04, 0.84, 0.64, 0.44, 0.24, 0.06], CENTRE = FOOD / 2;
const rad = (d) => (d * Math.PI) / 180;

export class Slices extends Food {
  constructor(photo, shape, seats, eaten) {
    super(photo, shape);
    this.eaten = eaten;
    this.pieces = {};
    const ring = Object.entries(seats).map(([who, angle]) => ({ who, angle: (angle + 360) % 360 })).sort((a, b) => a.angle - b.angle);
    ring.forEach(({ who, angle }, i) => {
      const before = (angle - ring.at(i - 1).angle + 360) % 360 || 360, after = (ring[(i + 1) % ring.length].angle - angle + 360) % 360 || 360;
      this.pieces[who] = { ...this.spot(angle), gone: 0, to: 0, size: 1, ...this.edges(angle - before / 2, angle + after / 2) };
    });
    this.bites = Object.values(this.pieces);
  }

  spot(angle) {
    const x = Math.cos(rad(angle)), y = Math.sin(rad(angle));
    return { x: MIDDLE.x + x * this.reach.halfWidth * FOOD * 0.8, y: MIDDLE.y + y * this.reach.halfHeight * FOOD * 0.8, side: x < 0 ? -1 : 1 };
  }

  edges(from, to) { return { start: from, end: to, nibbles: this.cut(from, to) }; }

  cut(from, to) {
    const { halfWidth, halfHeight } = this.reach, middle = (from + to) / 2;
    return RINGS.flatMap((far) => {
      const w = halfWidth * FOOD * far, h = halfHeight * FOOD * far, r = Math.sqrt(w * h), edge = (ROUND * 0.62 * 180) / Math.PI / r, start = from + edge, end = to - edge;
      const steps = Math.max(1, Math.ceil(((end - start) * Math.PI * r) / 180 / (ROUND * 1.05)));
      const turns = end <= start ? [middle] : Array.from({ length: steps + 1 }, (_, i) => start + ((end - start) * i) / steps);
      return turns.map((a) => [CENTRE + Math.cos(rad(a)) * w, CENTRE + Math.sin(rad(a)) * h]);
    });
  }

  bite(slot) { return this.pieces[this.eaten[slot]]; }

  draw(state = this.drawn) {
    if (!this.image.complete || !this.image.naturalWidth || !this.pieces) return;
    this.drawn = state;
    const { pen } = this, holes = [];
    for (const { gone, nibbles } of this.bites) {
      const reached = gone * (nibbles.length + 4);
      nibbles.forEach(([x, y], i) => { const r = ROUND * Math.min(1, Math.max(0, (reached - i) / 4)); if (r > 0.5) holes.push([x, y, r]); });
    }
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, FOOD, FOOD);
    pen.drawImage(this.image, 0, 0, FOOD, FOOD);
    const trace = ([x, y, r]) => { pen.beginPath(); pen.arc(x, y, r, 0, 7); };
    pen.globalCompositeOperation = "source-atop";
    pen.strokeStyle = INK;
    pen.lineWidth = 5;
    for (const hole of holes) { trace(hole); pen.stroke(); }
    pen.globalCompositeOperation = "destination-out";
    for (const hole of holes) { trace(hole); pen.fill(); }
  }
}
