const SPOTS = [-34, 146, 38, -142, 92, -90, 180];
export const FOOD = 236, PLATE = 150, MIDDLE = { x: 195, y: 198 };
const SCALE = 2, INK = "#1A1A1A";

export function biteSpot(shape, slot) {
  const a = (SPOTS[slot % SPOTS.length] * Math.PI) / 180, rx = shape.halfWidth * FOOD * 0.86, ry = shape.halfHeight * FOOD * 0.86;
  return { x: MIDDLE.x + Math.cos(a) * rx, y: MIDDLE.y + Math.sin(a) * ry, side: Math.cos(a) < 0 ? -1 : 1, along: Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)) };
}

export class Food {
  constructor(photo, shape, { edge = 0, big = 1 } = {}) {
    Object.assign(this, { edge, big });
    this.reach = { halfWidth: shape.halfWidth * big, halfHeight: shape.halfHeight * big };
    this.shape = shape;
    this.el = document.createElement("canvas");
    this.el.className = "food";
    this.el.width = this.el.height = FOOD * SCALE;
    this.pen = this.el.getContext("2d");
    this.image = new Image();
    this.image.onload = () => { if (this.edge) this.outline = outlined(this.image, this.edge); this.draw(); };
    this.image.src = `assets/photos/${photo}.webp`;
    this.bites = [];
    this.bounce = 0;
    this.speed = 0;
    this.drawn = "";
  }

  bite(slot, size = 1) { return (this.bites[slot] ||= { ...biteSpot(this.shape, slot), size, gone: 0, to: 0 }); }

  kick(by) { this.speed += by; }

  tick(dt) {
    for (const b of this.bites) if (b) b.gone += (b.to - b.gone) * Math.min(1, dt * (b.to ? 26 : 13));
    this.speed += (-this.bounce * 420 - this.speed * 15) * dt;
    this.bounce += this.speed * dt;
    this.el.style.transform = `scale(${(1 + this.bounce).toFixed(4)},${(1 - this.bounce * 0.8).toFixed(4)})`;
    const state = this.bites.map((b) => (b ? b.gone.toFixed(2) + b.size : "")).join();
    if (state !== this.drawn) this.draw(state);
  }

  draw(state = this.drawn) {
    if (!this.image.complete || !this.image.naturalWidth) return;
    this.drawn = state;
    const { pen } = this, corner = { x: MIDDLE.x - FOOD / 2, y: MIDDLE.y - FOOD / 2 };
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.globalCompositeOperation = "source-over";
    pen.clearRect(0, 0, FOOD, FOOD);
    if (this.outline) pen.drawImage(this.outline, 0, 0, FOOD, FOOD);
    pen.drawImage(this.image, 0, 0, FOOD, FOOD);
    const rings = this.bites.filter((b) => b && b.gone > 0.03).flatMap((b) => [-1, 0, 1].map((i) => {
      const r = (19 / this.big) * b.size * (i ? 1 : 1.12);
      return [b.x - corner.x + Math.cos(b.along) * r * 1.12 * i, b.y - corner.y + Math.sin(b.along) * r * 1.12 * i, r * b.gone];
    }));
    const trace = ([x, y, r]) => { pen.beginPath(); pen.arc(x, y, r, 0, 7); };
    pen.globalCompositeOperation = "source-atop";
    pen.strokeStyle = this.edge ? "#FFF" : INK;
    pen.lineWidth = 5 + this.edge * 1.4;
    for (const ring of rings) { trace(ring); pen.stroke(); }
    pen.globalCompositeOperation = "destination-out";
    for (const ring of rings) { trace(ring); pen.fill(); }
  }
}

const TURNS = 32;

function outlined(image, edge) {
  const el = document.createElement("canvas"), pen = el.getContext("2d"), size = (el.width = el.height = FOOD * SCALE);
  for (let i = 0; i < TURNS; i++) {
    const a = (i / TURNS) * Math.PI * 2;
    pen.drawImage(image, Math.cos(a) * edge * SCALE, Math.sin(a) * edge * SCALE, size, size);
  }
  pen.globalCompositeOperation = "source-in";
  pen.fillStyle = "#FFF";
  pen.fillRect(0, 0, size, size);
  return el;
}
