import { make } from "../core/dom.js";
import { MIDDLE } from "./room.js";
import { obstacles } from "./seating.js";

const WIDTHS = [262, 330, 200], A_LOT = 36, A_THOUGHT = 14, CLEAR = 10;
const COST = { face: 6, mouth: 4, hat: 4, name: 3, thing: 0.6, far: 5 }, STEP = 12, EDGE = 6, OVER_NAME = 60;
const around = (h, top, bottom) => ({ x: h.x - 31 * h.s, y: h.y + top * h.s, w: 62 * h.s, h: (bottom - top) * h.s });
const shared = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export class Bubble {
  constructor() { this.el = make('<div class="bubble" aria-live="off"></div>'); }

  fill(words) {
    const parts = [[]], length = (part) => part.join(" ").length;
    for (const word of words) {
      const part = parts.at(-1);
      if (part.length && (length(part) + word.length >= A_LOT || (length(part) >= A_THOUGHT && /[.!?]$/.test(part.at(-1))))) parts.push([word]); else part.push(word);
    }
    this.el.replaceChildren(...parts.map((part) => { const p = document.createElement("p"); p.append(...part.flatMap((word, i) => [i ? " " : "", Object.assign(document.createElement("span"), { textContent: word })])); return p; }));
    this.words = [...this.el.querySelectorAll("span")];
    this.said = 0;
  }
  turnTo(part) { for (const p of this.el.children) p.hidden = p !== part; }
  show(count) { for (; this.said < count && this.said < this.words.length; this.said++) { this.words[this.said].className = "said"; this.turnTo(this.words[this.said].parentElement); } }

  most(side) { return Math.max(...[...this.el.children].map((part) => { this.turnTo(part); return this.el[side]; })); }

  sizes() {
    const { style } = this.el;
    return WIDTHS.map((most) => {
      style.width = "max-content";
      style.maxWidth = `${most}px`;
      let low = 60, high = Math.ceil(this.most("offsetWidth"));
      const tall = this.most("offsetHeight");
      style.maxWidth = "none";
      while (tall > 50 && high - low > 4) { const mid = (low + high) / 2; style.width = `${mid}px`; if (this.most("offsetHeight") > tall) low = mid; else high = mid; }
      return { w: Math.min(most, high + 1), h: tall };
    });
  }

  place(dish, nameTop, faces, speaker, wanted) {
    const space = obstacles(dish), bounds = { left: space.bounds.left + MIDDLE.x + EDGE, right: space.bounds.right + MIDDLE.x - EDGE, top: space.bounds.top + MIDDLE.y };
    const things = space.things.map((t) => ({ x: t.x - t.hw + MIDDLE.x, y: t.y - t.hh + MIDDLE.y, w: t.hw * 2, h: t.hh * 2 }));
    const blocked = faces.map((h) => around(h, -52, 31)), mouth = around(speaker, -8, 31), hat = around(speaker, -52, -8), name = { x: bounds.left, y: nameTop - CLEAR, w: bounds.right - bounds.left, h: 200 };
    let best = null, least = Infinity;
    for (const size of this.sizes()) {
      if (size.w > bounds.right - bounds.left) continue;
      const lowest = Math.max(bounds.top + size.h / 2, nameTop + OVER_NAME - size.h / 2);
      for (let x = bounds.left + size.w / 2; x <= bounds.right - size.w / 2; x += STEP) {
        for (let y = bounds.top + size.h / 2; y <= lowest; y += STEP) {
          let cost = Math.hypot(x - wanted.x, y - wanted.y) * COST.far;
          if (cost >= least) continue;
          const box = { x: x - size.w / 2, y: y - size.h / 2, ...size };
          cost += shared(box, mouth) * COST.mouth + shared(box, hat) * COST.hat + shared(box, name) * COST.name;
          for (const face of blocked) cost += shared(box, face) * COST.face;
          for (const thing of things) cost += shared(box, thing) * COST.thing;
          if (cost < least) [best, least] = [{ size, x, y }, cost];
        }
      }
    }
    best ||= { size: this.sizes()[0], ...wanted };
    Object.assign(this.el.style, { width: `${best.size.w}px`, maxWidth: "none", left: `${best.x}px`, top: `${best.y}px` });
    this.turnTo(this.el.firstElementChild);
  }

  appear() { this.el.classList.add("on"); }
  vanish() { this.el.classList.remove("on"); }
}
