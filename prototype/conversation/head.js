import { HAT, LIP_LINE, jawStretch } from "../shared/chef-head.js";
import { doodle } from "./doodles.js";
import { still } from "./tilt.js";

export const HEAD = 64;
const STIFF = 210, DAMP = 19, MAX_STEP = 1 / 40;

export function faceOf(person) {
  if (person.doodle) return { shut: doodle(person.doodle, false), open: doodle(person.doodle, true) };
  return { shut: `assets/faces/${person.face}_closed.webp`, open: `assets/faces/${person.face}_open.webp` };
}

export function headMarkup(person) {
  const { shut, open } = faceOf(person), cut = LIP_LINE * 100;
  return `<img class="shut" src="${shut}" alt="" draggable="false"><img class="wide" src="${open}" alt="" draggable="false" style="clip-path:inset(-10% -10% ${100 - cut}% -10%)"><img class="wide jaw" src="${open}" alt="" draggable="false" style="clip-path:inset(${cut}% -10% -10% -10%);transform-origin:50% ${cut}%">`
    + `<svg class="hat" viewBox="0 0 40 36" fill="none" stroke="#1A1A1A" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="${HAT.puff}" fill="${person.hat}"/><path d="${HAT.folds}" stroke-width="1"/><path d="${HAT.band}" fill="#FFF"/></svg>`;
}

export class Head {
  constructor(person, at) {
    this.person = person;
    this.el = document.createElement("button");
    this.el.className = "head";
    this.el.type = "button";
    this.el.setAttribute("aria-label", person.name);
    this.el.innerHTML = headMarkup(person);
    this.jaw = this.el.querySelector(".jaw");
    this.now = { x: 0, y: 0, r: 0, s: 1, ...at };
    this.to = { ...this.now };
    this.speed = { x: 0, y: 0, r: 0, s: 0 };
    this.beat = Math.random() * 6;
    this.shake = 0;
    this.draw(0, 0, 0);
  }

  go(to) { Object.assign(this.to, to); }
  jump(at) { Object.assign(this.now, at); Object.assign(this.to, at); for (const k in this.speed) this.speed[k] = 0; }
  kick(speed) { for (const k in speed) this.speed[k] += speed[k]; }
  layer(z) { this.el.style.zIndex = z; }

  mouth(loud) {
    const open = loud > 0.08;
    if (open !== this.open) this.el.classList.toggle("open", (this.open = open));
    if (open) this.jaw.style.transform = `scaleY(${jawStretch(loud).toFixed(3)})`;
  }

  tick(dt, lean = 0, sway = 0) {
    if (still()) Object.assign(this.now, this.to);
    else {
      for (let left = dt; left > 0; left -= MAX_STEP) {
        const h = Math.min(left, MAX_STEP);
        for (const k in this.now) {
          this.speed[k] += ((this.to[k] - this.now[k]) * STIFF - this.speed[k] * DAMP) * h;
          this.now[k] += this.speed[k] * h;
        }
      }
    }
    this.draw(lean, sway, this.shake && !still() ? (Math.random() - 0.5) * this.shake : 0);
  }

  draw(lean, sway, jitter) {
    const { x, y, r, s } = this.now;
    this.el.style.transform = `translate(${(x - HEAD / 2 + sway + jitter).toFixed(2)}px,${(y - HEAD / 2 + jitter).toFixed(2)}px) rotate(${(r + lean).toFixed(2)}deg) scale(${Math.max(0, s).toFixed(3)})`;
  }
}
