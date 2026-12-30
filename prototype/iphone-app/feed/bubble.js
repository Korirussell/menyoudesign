import { make } from "../core/dom.js";
import { MIDDLE } from "./room.js";
import { obstacles } from "./seating.js";

const WIDTHS = [262, 320, 190];
const COST = { face: 6, mouth: 4, hat: 4, name: 1.6, thing: 0.6, far: 5 }, STEP = 12, EDGE = 6, OVER_NAME = 60;
const around = (h, top, bottom) => ({ x: h.x - 31 * h.s, y: h.y + top * h.s, w: 62 * h.s, h: (bottom - top) * h.s });
const shared = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export class Bubble {
  constructor() { this.el = make('<div class="bubble" aria-live="off"></div>'); }

  fill(words) {
    this.el.replaceChildren(...words.flatMap((word, i) => [i ? " " : "", Object.assign(document.createElement("span"), { textContent: word })]));
    this.words = [...this.el.querySelectorAll("span")];
    this.el.classList.remove("printed");
    this.said = 0;
  }
  readFrom(line) {
    this.words = line.textContent.trim().split(/\s+/).map((word) => Object.assign(document.createElement("span"), { textContent: word, className: "to" }));
    line.replaceChildren(...this.words.flatMap((word, i) => [i ? " " : "", word]));
    this.el.classList.add("printed");
  }
  show(count) { for (; this.said < count && this.said < this.words.length; this.said++) this.words[this.said].className = "said"; }

  sizes() {
    const { style } = this.el;
    return WIDTHS.map((most) => {
      style.width = "max-content";
      style.maxWidth = `${most}px`;
      let low = 60, high = Math.ceil(this.el.offsetWidth);
      const tall = this.el.offsetHeight;
      style.maxWidth = "none";
      while (tall > 50 && high - low > 4) { const mid = (low + high) / 2; style.width = `${mid}px`; if (this.el.offsetHeight > tall) low = mid; else high = mid; }
      return { w: Math.min(most, high + 1), h: tall };
    });
  }

  place(dish, nameTop, faces, speaker, wanted) {
    const space = obstacles(dish), bounds = { left: space.bounds.left + MIDDLE.x + EDGE, right: space.bounds.right + MIDDLE.x - EDGE, top: space.bounds.top + MIDDLE.y };
    const things = space.things.map((t) => ({ x: t.x - t.hw + MIDDLE.x, y: t.y - t.hh + MIDDLE.y, w: t.hw * 2, h: t.hh * 2 }));
    const blocked = faces.map((h) => around(h, -52, 31)), mouth = around(speaker, -8, 31), hat = around(speaker, -52, -8), name = { x: bounds.left, y: nameTop, w: bounds.right - bounds.left, h: 200 };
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
  }

  appear() { this.el.classList.add("on"); }
  vanish() { if (this.el.classList.contains("printed")) this.words.forEach((word) => { word.className = "said"; }); this.el.classList.remove("on"); }
}
