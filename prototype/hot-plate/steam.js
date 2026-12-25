import { still } from "../conversation/tilt.js";

const SCALE = 2, INK = "#1A1A1A", W = 390, H = 400;
const WISPS = [{ x: 195, late: 0 }, { x: 150, late: 0.45 }, { x: 240, late: 0.75 }];
const CUBES = [{ x: 292, y: 262, r: 0.3 }, { x: 268, y: 300, r: -0.2 }, { x: 110, y: 296, r: 0.5 }];
const RISE = 112, LONG = 0.62, STEPS = 18;

export class Steam {
  constructor(top, cold) {
    Object.assign(this, { top, cold, heat: 1 });
    this.el = document.createElement("canvas");
    this.el.className = "steam";
    this.el.width = W * SCALE;
    this.el.height = H * SCALE;
    this.pen = this.el.getContext("2d");
  }

  tick(now) {
    const { pen, heat } = this;
    pen.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    pen.clearRect(0, 0, W, H);
    if (heat <= 0) return;
    (this.cold ? CUBES : WISPS).forEach((spot, i) => {
      const strength = Math.min(1, Math.max(0, heat * 3 - i));
      if (strength > 0) this.cold ? this.cube(spot, strength) : this.wisp(spot, strength, now);
    });
  }

  wisp({ x, late }, strength, now) {
    const { pen } = this, along = still() ? 0.7 : (now * 0.42 + late) % (1 + LONG), wide = 3 + 5 * strength, from = Math.max(0, along - LONG), to = Math.min(1, along);
    if (to - from < 0.05) return;
    pen.beginPath();
    for (let i = 0; i <= STEPS; i++) {
      const t = from + ((to - from) * i) / STEPS;
      pen.lineTo(x + Math.sin(t * 9 + late * 9) * 10, this.top + 26 - t * RISE * (0.65 + strength * 0.35));
    }
    pen.lineCap = pen.lineJoin = "round";
    pen.strokeStyle = INK;
    pen.lineWidth = wide + 3;
    pen.stroke();
    pen.strokeStyle = "#FFF";
    pen.lineWidth = wide;
    pen.stroke();
  }

  cube({ x, y, r }, strength) {
    const { pen } = this, size = 11 + 19 * strength;
    pen.save();
    pen.translate(x, y);
    pen.rotate(r);
    pen.beginPath();
    pen.roundRect(-size / 2, -size / 2, size, size, size * 0.25);
    pen.fillStyle = "#CFE8F5";
    pen.fill();
    pen.strokeStyle = INK;
    pen.lineWidth = 1.6;
    pen.stroke();
    pen.beginPath();
    pen.moveTo(-size * 0.24, size * 0.05);
    pen.lineTo(-size * 0.24, -size * 0.24);
    pen.lineTo(size * 0.05, -size * 0.24);
    pen.strokeStyle = "#FFF";
    pen.lineWidth = 2.4;
    pen.stroke();
    pen.restore();
  }
}
