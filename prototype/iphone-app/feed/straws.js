import { still } from "../core/dom.js";
import { MIDDLE } from "./room.js";
import { outline, pageOf } from "./bites.js";

const NS = "http://www.w3.org/2000/svg", MOST = 4;

export const turnsFor = (people) => Math.max(1, Math.ceil(people / MOST));

export function sipAt(dish, seat, turn) {
  const [left, right, top] = outline(dish).brim, food = pageOf(dish), side = seat % 2 ? -1 : 1, outer = seat >= 2;
  const x = (at) => MIDDLE.x + (at - 0.5) * food.w, edge = x(side > 0 ? right : left), centre = x((left + right) / 2), y = MIDDLE.y + (top - 0.5) * food.h;
  const nearest = centre + side * Math.min(58, Math.abs(edge - centre)), above = Math.max(78, y - 57);
  return { head: { x: nearest + side * (outer ? 80 : 30), y: above + (outer ? 40 : 0), r: side * 6, s: 0.95 }, rim: { x: centre + (edge - centre) * (outer ? 0.66 : 0.28) - side * turn * 5, y: y + 7 }, side };
}

function widest(a, knee, b) {
  const one = { x: a.x - knee.x, y: a.y - knee.y }, two = { x: b.x - knee.x, y: b.y - knee.y }, long = Math.hypot(one.x, one.y), other = Math.hypot(two.x, two.y);
  return Math.min(9, long * 0.9, other * 0.9);
}

function bent(lips, rim, t) {
  const knee = { x: rim.x + (lips.x - rim.x) * 0.14, y: Math.min(lips.y, rim.y - 7 * t) }, r = widest(rim, knee, lips);
  const toward = (from, to) => { const far = Math.hypot(to.x - from.x, to.y - from.y) || 1; return `${from.x + ((to.x - from.x) / far) * r} ${from.y + ((to.y - from.y) / far) * r}`; };
  return `M${rim.x} ${rim.y}L${toward(knee, rim)}Q${knee.x} ${knee.y} ${toward(knee, lips)}L${lips.x} ${lips.y}`;
}

export class Straws {
  constructor() {
    this.el = document.createElementNS(NS, "svg");
    this.el.setAttribute("class", "straws");
    this.el.setAttribute("viewBox", "0 0 390 400");
    this.all = {};
  }

  dip(who, rim, side, colour) {
    const straw = (this.all[who] ||= this.make());
    Object.assign(straw, { rim, side, isIn: true });
    straw.el.querySelectorAll(".colour").forEach((line) => line.setAttribute("stroke", colour));
  }
  make() {
    const el = document.createElementNS(NS, "g");
    el.innerHTML = ["under", "above"].map((name) => `<g class="${name}" fill="none" stroke-linejoin="round"><path stroke="#1A1A1A" stroke-width="8"/><path class="colour" stroke-width="5.4"/></g>`).join("");
    this.el.append(el);
    return { el, dipped: 0, seen: 0 };
  }
  lift(who) { if (this.all[who]) this.all[who].isIn = false; }

  tick(dt, heads) {
    for (const who in this.all) {
      const straw = this.all[who], head = heads[who];
      if (!head) { straw.el.remove(); delete this.all[who]; continue; }
      if (!straw.isIn && !straw.seen) continue;
      straw.dipped = still() ? 1 : straw.dipped + ((straw.isIn ? 1 : 0) - straw.dipped) * Math.min(1, dt * 9);
      straw.seen = straw.isIn ? Math.min(1, straw.seen + dt / 0.15) : Math.max(0, straw.seen - dt / 0.4);
      const { lips } = head, t = straw.dipped, loose = { x: lips.x - straw.side * 34, y: lips.y + 8 }, end = { x: loose.x + (straw.rim.x - loose.x) * t, y: loose.y + (straw.rim.y - loose.y) * t };
      const [under, above] = straw.el.children;
      above.querySelectorAll("path").forEach((p) => p.setAttribute("d", bent(lips, end, t)));
      under.querySelectorAll("path").forEach((p) => p.setAttribute("d", `M${end.x} ${end.y}L${end.x - straw.side * 9} ${end.y + 48}`));
      above.style.opacity = straw.seen;
      under.style.opacity = Math.max(0, t * 5 - 4) * 0.4 * straw.seen;
    }
  }
}
