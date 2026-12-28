import { still, any, make } from "../core/dom.js";
import { faceParts, setMouth } from "../core/chef-head.js";
import { hatSvg } from "../core/hats.js";
import { world } from "../world/world.js";

const STIFF = 210, DAMP = 19, STEP = 1 / 40, TALL = 62;
export const WIDE = 64, TO_LIPS = (0.72 - 0.5) * TALL;

const PUFFS = ["M22 34q-8-1-7-8 1-6 8-5 3-7 9-3 6 4 1 10 0 7-11 6z", "M78 34q8-1 7-8-1-6-8-5-3-7-9-3-6 4-1 10 0 7 11 6z"];
const WISPS = ["M34 50q-8-8 0-16t0-16", "M50 46q-8-8 0-16t0-16", "M66 50q-8-8 0-16t0-16"], HEARTS = [[20, 46], [50, 40], [80, 46]];
const cloud = (name, box, shapes) => `<svg class="cloud ${name}" viewBox="0 0 100 60" style="left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px" fill="none" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
const CLOUDS = {
  steam: cloud("steam", [-24, -4, 112, 67], [0, 1, 2, 3].map((i) => `<path d="${PUFFS[i % 2]}" fill="#FFF" stroke="#1A1A1A" stroke-width="1.6" style="--from:${i % 2 ? -8 : 8}px;--to:${i % 2 ? 16 : -16}px;animation-delay:${i > 1 ? 0.27 : 0}s"/>`).join("")),
  smoke: cloud("smoke", [2, -58, 60, 36], WISPS.map((d, i) => `<path d="${d}" stroke="#5A5A5A" stroke-width="2" style="animation-delay:${i === 1 ? 0.35 : 0}s"/>`).join("")),
  kiss: cloud("kiss", [-3, -48, 70, 42], HEARTS.map(([x, y], i) => `<path d="M${x} ${y}c-9-6-11-11-7-14 3-2 6 0 7 3 1-3 4-5 7-3 4 3 2 8-7 14z" fill="#E8837A" stroke="#1A1A1A" stroke-width="1.6" style="animation-delay:${i * 0.25}s"/>`).join("")),
  hat: ""
};

export class Head {
  constructor(who, pose) {
    this.who = who;
    this.el = make(`<button type="button" class="seat" data-who="${who}" aria-label="${world.name(who)}"><span class="mug"></span><span class="hatbox"></span><span class="dots">•••</span></button>`);
    [this.mug, this.hat] = [this.el.children[0], this.el.children[1]];
    this.now = { x: 0, y: 0, r: 0, s: 1, ...pose };
    this.goal = { ...this.now };
    this.home = { ...this.now };
    this.speed = { x: 0, y: 0, r: 0, s: 0 };
    this.beat = any(0, 6);
    this.shake = 0;
    this.lips = { x: 0, y: 0 };
    this.wear();
    this.stack(6);
    this.draw();
  }

  wear() {
    const face = world.face(this.who), look = face.closed + face.hat;
    if (look === this.look) return;
    this.look = look;
    this.mug.innerHTML = faceParts(face);
    this.hat.innerHTML = hatSvg(face.hat);
  }

  go(goal) { Object.assign(this.goal, goal); }
  jump(at) { Object.assign(this.now, at); Object.assign(this.goal, at); this.speed = { x: 0, y: 0, r: 0, s: 0 }; this.draw(); }
  kick({ r = 0, s = 0 }) { this.speed.r += r; this.speed.s += s; }
  stack(z) { this.el.style.zIndex = z; }
  get isAway() { return this.el.hidden; }
  hide(on) { this.el.hidden = on; }
  set unheard(on) { this.el.classList.toggle("unheard", on); }
  lookIn(x) { this.el.classList.toggle("right", x > 0); }

  mouth(loud) {
    this.mug.classList.remove("suck");
    if (loud <= 0.08 && !this.isOpen) return;
    this.isOpen = loud > 0.08;
    setMouth(this.mug, loud);
    this.mug.style.transform = "";
  }
  suck(on) { this.mouth(0); this.mug.classList.toggle("suck", on); }

  react(name) {
    if (name === this.reacting) return;
    this.reacting = name;
    this.el.querySelector(".cloud")?.remove();
    this.hat.classList.toggle("popped", name === "hat");
    if (name && CLOUDS[name]) this.el.append(make(CLOUDS[name]));
  }

  tick(dt, lean, sway) {
    if (still()) Object.assign(this.now, this.goal);
    else for (let left = dt; left > 0; left -= STEP) {
      const h = Math.min(left, STEP);
      for (const k of ["x", "y", "r", "s"]) {
        this.speed[k] += ((this.goal[k] - this.now[k]) * STIFF - this.speed[k] * DAMP) * h;
        this.now[k] += this.speed[k] * h;
      }
    }
    this.draw(lean, sway, still() ? 0 : any(-0.5, 0.5) * this.shake);
  }

  draw(lean = 0, sway = 0, jitter = 0) {
    const { x, y, r, s } = this.now, size = Math.max(0.001, s), turn = ((r + lean) * Math.PI) / 180, px = x + sway + jitter, py = y + jitter;
    this.lips = { x: px - Math.sin(turn) * TO_LIPS * size, y: py + Math.cos(turn) * TO_LIPS * size };
    this.el.style.transform = `translate(${(px - WIDE / 2).toFixed(2)}px,${(py - TALL / 2).toFixed(2)}px) rotate(${(r + lean).toFixed(2)}deg) scale(${size.toFixed(3)})`;
  }
}
