const NS = "http://www.w3.org/2000/svg";
const PLACES = [
  { x: 338, y: 520, r: 27 }, { x: 44, y: 176, r: 33 }, { x: 40, y: 512, r: 30 },
  { x: 362, y: 214, r: 20 }, { x: 330, y: 610, r: 36 }, { x: 176, y: 531, r: 22 }, { x: 22, y: 640, r: 34 }
];
const CRUMBS = ["#C98B45", "#B97A3C", "#A9682F"], COFFEE = "#8A5A35";

function dice(seed) {
  let n = [...seed].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261);
  return (from, to) => {
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return from + (((n ^ (n >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}

function smooth(points) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], at = (p) => p.map((v) => v.toFixed(1)).join(" ");
  return `M${at(mid(points.at(-1), points[0]))}${points.map((p, i) => `Q${at(p)} ${at(mid(p, points[(i + 1) % points.length]))}`).join("")}Z`;
}

const blob = (any, r, spiky) => smooth(Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2, far = r * (i % 2 ? any(0.72, 0.9) : any(0.95, 1 + spiky));
  return [Math.cos(a) * far, Math.sin(a) * far];
}));

const speck = (any, r, w, fill) => { const a = any(0, 7), far = r * Math.sqrt(any(0, 1)); return `<ellipse cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" rx="${w}" ry="${w * any(0.6, 0.9)}" transform="rotate(${any(0, 90)})" fill="${fill}"/>`; };

const STAINS = {
  splat(any, r, sauce) {
    const drops = Array.from({ length: 5 }, () => { const a = any(0, 7), far = r * any(1.3, 1.8); return `<circle cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" r="${any(1.2, r * 0.15)}"/>`; }).join("");
    return `<g fill="${sauce}"><path d="${blob(any, r * 0.8, 0.5)}"/>${drops}</g>`;
  },
  ring(any, r) {
    const around = 2 * Math.PI * r;
    return `<g fill="none" stroke="${COFFEE}" transform="rotate(${any(0, 360)})"><circle r="${r}" stroke-width="3" opacity=".7" stroke-dasharray="${around * 0.78} ${around * 0.22}"/><circle r="${r - 2.2}" stroke-width="1.1"/></g>`;
  },
  fingers(any, r, sauce) {
    const lines = [-0.5, -0.12, 0.26, 0.58].map((y, i) => `<path d="M${-r * any(0.6, 0.8)} ${y * r}q${r * 0.6} ${-r * any(0.1, 0.25)} ${r * [1.1, 1.5, 1.4, 0.9][i]} ${r * any(-0.08, 0.1)}" stroke-width="${any(4.5, 6.5)}"/>`).join("");
    return `<g fill="none" stroke="${sauce}" stroke-linecap="round" transform="rotate(${any(-46, -18)})">${lines}</g>`;
  },
  crumbs: (any, r) => Array.from({ length: 20 }, () => speck(any, r * 1.25, any(1.2, 3.6), CRUMBS[Math.floor(any(0, 3))])).join(""),
  oil: (any, r, sauce) => Array.from({ length: 8 }, (_, i) => { const a = any(0, 7), far = i ? r * any(0.5, 1.4) : 0, w = i ? any(2, r * 0.26) : r * 0.42; return `<circle cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" r="${w}" fill="${sauce}" fill-opacity=".6" stroke="${sauce}" stroke-width="1.2"/>`; }).join(""),
  fork(any, r, sauce) {
    const bend = any(-9, 9);
    return `<g fill="none" stroke="${sauce}" stroke-linecap="round" stroke-width="2.2" transform="rotate(${any(20, 70)})">${[-7.5, -2.5, 2.5, 7.5].map((y) => `<path d="M${-r * any(1, 1.2)} ${y}q${r} ${bend} ${r * any(2, 2.4)} 0"/>`).join("")}</g>`;
  },
  teeth(any, r, sauce) {
    const jaw = (from, w) => Array.from({ length: 6 }, (_, i) => `<rect x="${-w / 2}" y="${-r * 0.78 - 4.5}" width="${w}" height="9" rx="3" transform="rotate(${from + i * 24})"/>`).join("");
    return `<g fill="${sauce}" transform="rotate(${any(-25, 25)})">${jaw(-60, r * 0.27)}${jaw(120, r * 0.23)}</g>`;
  }
};

export class Mess {
  constructor(id, sauce) {
    this.id = id;
    this.sauce = sauce;
    this.start = Math.floor(dice(id)(0, PLACES.length));
    this.el = document.createElementNS(NS, "svg");
    this.el.setAttribute("class", "mess");
    this.el.setAttribute("viewBox", "0 0 390 844");
    this.el.setAttribute("aria-hidden", "true");
    this.spots = [];
  }

  leave(slot, kind, size = 1, fresh = false) {
    const place = PLACES[(this.start + slot * 3) % PLACES.length], any = dice(`${this.id}${slot}`), r = place.r * (0.5 + size * 0.38) * any(0.9, 1.1);
    const g = document.createElementNS(NS, "g"), x = place.x + any(-7, 7), y = place.y + any(-7, 7);
    const crumbs = Array.from({ length: Math.round(4 * size) }, () => {
      const w = any(1.1, 2.3);
      return speck(any, r * 2.4, w, CRUMBS[Math.floor(any(0, 3))]);
    }).join("");
    g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    g.innerHTML = `<g class="stain${fresh ? " fresh" : ""}">${STAINS[kind](any, r, this.sauce)}</g><g class="bits${fresh ? " fresh" : ""}">${crumbs}</g>`;
    this.spots[slot]?.remove();
    this.spots[slot] = g;
    this.el.append(g);
  }

  show(slot, on) { this.spots[slot]?.classList.toggle("away", !on); }
}
