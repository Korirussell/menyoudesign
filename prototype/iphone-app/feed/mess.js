import { isFrench } from "../core/look.js";
import { hash, dice, still } from "../core/dom.js";
import { world } from "../world/world.js";
import { CHAIRS } from "./seating.js";
import { outline, BIG } from "./bites.js";
import { PHONE, room } from "./room.js";

const NS = "http://www.w3.org/2000/svg", EATEN = ["teeth", "crumbs", "ring", "fingers", "splat", "oil", "fork"], DRUNK = ["drips", "ring", "splash"];
const PLACES = [[338, 520, 27], [44, 176, 33], [40, 508, 30], [362, 214, 20], [176, 531, 22], [374, 440, 24], [18, 440, 26], [252, 530, 20], [14, 244, 24], [296, 176, 22]];
const CRUMBS = ["#C98B45", "#B97A3C", "#A9682F"], COFFEE = "#8A5A35";

function kindOf(who, drunk) {
  const taken = {};
  for (const member of world.seated) {
    const first = hash(member) % EATEN.length, free = EATEN.map((_, i) => (first + i) % EATEN.length).find((i) => !Object.values(taken).includes(i));
    taken[member] = free ?? first;
  }
  return drunk ? DRUNK[(taken[who] ?? 0) % 3] : EATEN[taken[who] ?? 0];
}

const multiply = (a, b) => "#" + [1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) * parseInt(b.slice(i, i + 2), 16)) / 255).toString(16).padStart(2, "0")).join("");
const f = (n) => n.toFixed(1);
const ellipse = (x, y, rx, ry, more = "") => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" ${more}/>`;

function blob(any, r) {
  const points = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * 2 * Math.PI, far = r * (i % 2 ? any(0.72, 0.9) : any(0.95, 1.5)); return [Math.cos(a) * far, Math.sin(a) * far]; });
  const mid = (a, b) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  return `<path d="M${mid(points[17], points[0])}${points.map((p, i) => `Q${f(p[0])} ${f(p[1])} ${mid(p, points[(i + 1) % 18])}`).join("")}Z"/>`;
}

function speck(any, far, w) {
  const a = any(0, 7), out = far * Math.sqrt(any(0, 1)), h = w * any(0.6, 0.9), turn = any(0, 90);
  return `<ellipse transform="translate(${f(Math.cos(a) * out)} ${f(Math.sin(a) * out)}) rotate(${f(turn)})" rx="${f(w)}" ry="${f(h)}" fill="${CRUMBS[Math.floor(any(0, 3))]}" stroke="none"/>`;
}
const turned = (deg, inside, more = "") => `<g transform="rotate(${f(deg)})" ${more}>${inside}</g>`;
const times = (n, one) => Array.from({ length: n }, (_, i) => one(i)).join("");

const STAINS = {
  splat: (any, r) => blob(any, r * 0.8) + times(5, () => { const a = any(0, 7), far = r * any(1.3, 1.8), w = any(1.2, r * 0.15); return ellipse(Math.cos(a) * far, Math.sin(a) * far, w, w); }),
  drips: (any, r) => turned(any(-30, 30), times(5, (i) => { const w = r * (0.3 - i * 0.045) * any(0.8, 1.15); return ellipse(-r + i * r * 0.5, any(-0.16, 0.16) * r, w * 1.25, w); })),
  splash: (any, r) => blob(any, r * 0.5) + times(9, (i) => { const turn = i * 40 + any(-12, 12), w = any(1.6, r * 0.13); return turned(turn, ellipse(r * any(0.85, 1.35), 0, w * any(1, 1.8), w)); }),
  ring: (any, r, sauce, wet) => { const round = 2 * Math.PI * r; return turned(any(0, 360), `<circle r="${f(r)}" stroke-width="3" stroke-dasharray="${f(round * 0.78)} ${f(round)}"/><circle r="${f(r - 2.2)}" stroke-width="1.1"/>`, `fill="none" ${wet ? "" : `stroke="${COFFEE}"`}`); },
  fingers: (any, r) => turned(any(-46, -18), [[-0.5, 1.1], [-0.12, 1.5], [0.26, 1.4], [0.58, 0.9]].map(([y, long]) => `<path d="M${f(-r * any(0.6, 0.8))} ${f(y * r)}q${f(r * 0.6)} ${f(-r * any(0.1, 0.25))} ${f(r * long)} ${f(r * any(-0.08, 0.1))}" stroke-width="${f(any(4.5, 6.5))}"/>`).join(""), 'fill="none"'),
  crumbs: (any, r) => times(20, () => speck(any, r * 1.25, any(1.2, 3.6))),
  oil: (any, r) => times(8, (i) => { const a = any(0, 7), far = i ? r * any(0.5, 1.4) : 0, w = i ? any(2, r * 0.26) : r * 0.42; return ellipse(Math.cos(a) * far, Math.sin(a) * far, w, w, 'fill-opacity=".6" stroke-width="1.2"'); }),
  fork: (any, r) => { const bend = any(-9, 9); return turned(any(20, 70), [-7.5, -2.5, 2.5, 7.5].map((y) => `<path d="M${f(-r * any(1, 1.2))} ${y}q${f(r)} ${f(bend)} ${f(r * any(2, 2.4))} 0"/>`).join(""), 'fill="none" stroke-width="2.2"'); },
  teeth: (any, r) => turned(any(-25, 25), [[-60, r * 0.27], [120, r * 0.23]].map(([from, w]) => times(6, (i) => `<rect x="${f(-w / 2)}" y="${f(-r * 0.78 - 4.5)}" width="${f(w)}" height="9" rx="3" transform="rotate(${from + i * 24})"/>`)).join(""), 'stroke="none"')
};

export class Mess {
  constructor(dish) {
    this.dish = dish;
    this.el = document.createElementNS(NS, "svg");
    this.el.setAttribute("class", "mess");
    this.el.setAttribute("viewBox", `0 0 ${PHONE.w} ${PHONE.h}`);
    this.marks = {};
  }

  lay(...given) { if (!isFrench) this.stain(...given); }
  stain(nameTop, dark) {
    const free = PLACES.map((_, i) => i), eaters = this.dish.bites.filter(world.isShown);
    for (const who in this.marks) if (!eaters.includes(who)) this.clear(who);
    for (const who of eaters) {
      const a = (CHAIRS[world.chair(who) % CHAIRS.length] * Math.PI) / 180, x = 195 + Math.cos(a) * 190, y = 338 + Math.sin(a) * 190, far = (i) => Math.hypot(PLACES[i][0] - x, PLACES[i][1] - y);
      const place = (free.length ? free : PLACES.map((_, i) => i)).reduce((best, i) => (far(i) < far(best) ? i : best));
      if (free.includes(place)) free.splice(free.indexOf(place), 1);
      const key = `${place}${dark}${this.dish.sizes[who]}${nameTop}`, mark = (this.marks[who] ||= { spread: 0, wanted: 0, seen: 0, isEating: false });
      if (mark.key === key) continue;
      mark.key = key;
      mark.el?.remove();
      mark.el = this.draw(who, place, nameTop, dark);
      this.el.append(mark.el);
    }
  }

  draw(who, place, nameTop, dark) {
    const { dish } = this, size = BIG[dish.sizes[who]] || 1, r = PLACES[place][2] * (0.5 + size * 0.38) * dice(dish.id + who)(0.9, 1.1), any = dice(who + dish.id), kind = kindOf(who, dish.isDrink), ink = dice(dish.id + who + kind);
    const x = PLACES[place][0] + any(-7, 7), y = Math.min(((PLACES[place][1] + any(-7, 7)) * PHONE.h) / 844, nameTop - r * 1.25), sauce = outline(dish).sauce, colour = dark || dish.isDrink ? sauce : multiply(sauce, world.cloth(dish.who)), wet = dish.isDrink;
    const g = document.createElementNS(NS, "g");
    g.dataset.at = `translate(${f(x)}px,${f(y)}px)`;
    g.innerHTML = `<g opacity="${dark ? 0.3 : wet ? 0.46 : 0.36}" fill="${colour}" stroke="${colour}" stroke-linecap="round">${STAINS[kind](ink, r, colour, wet)}</g>${wet ? "" : `<g opacity=".7">${times(Math.round(4 * size), () => speck(ink, r * 2.4, ink(1.1, 2.3)))}</g>`}`;
    g.style.opacity = 0;
    return g;
  }

  eat(who) { const m = this.marks[who]; if (m && !m.isEating) Object.assign(m, { isEating: true, wanted: 0.4, spread: 0 }); }
  bite(who) { const m = this.marks[who]; if (m?.isEating) m.wanted = Math.min(1, m.wanted + 0.2); }
  clear(who) { if (this.marks[who]) this.marks[who].isEating = false; }

  tick(dt) {
    for (const m of Object.values(this.marks)) {
      if (m.isEating ? m.seen >= 1 && m.spread === m.wanted : m.seen <= 0) continue;
      m.seen = m.isEating ? Math.min(1, m.seen + dt / 0.3) : Math.max(0, m.seen - dt / 0.7);
      if (m.isEating) { const next = m.spread + (m.wanted - m.spread) * Math.min(1, dt * 9); m.spread = Math.abs(m.wanted - next) < 0.005 ? m.wanted : next; }
      m.el.style.opacity = m.isEating ? m.seen : m.seen * m.seen;
      m.el.style.transform = `${m.el.dataset.at} scale(${still() ? 1 : (0.55 + 0.45 * m.spread).toFixed(3)})`;
    }
  }
}
