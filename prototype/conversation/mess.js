const NS = "http://www.w3.org/2000/svg";
const PLACES = [
  { x: 338, y: 520, kind: "splat", r: 27 }, { x: 44, y: 176, kind: "ring", r: 33 }, { x: 40, y: 512, kind: "smear", r: 30 },
  { x: 362, y: 214, kind: "splat", r: 20 }, { x: 330, y: 610, kind: "ring", r: 36 }, { x: 176, y: 531, kind: "splat", r: 22 }, { x: 22, y: 640, kind: "smear", r: 34 }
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

const STAINS = {
  splat(any, r, sauce) {
    const drops = Array.from({ length: 7 }, () => { const a = any(0, 7), far = r * any(1.35, 2.1); return `<circle cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" r="${any(1.4, r * 0.17)}"/>`; }).join("");
    return `<g fill="${sauce}"><path d="${blob(any, r, 0.55)}"/>${drops}</g><path d="${blob(any, r * 0.62, 0.3)}" fill="#000" opacity=".1"/>`;
  },
  ring(any, r) {
    const around = 2 * Math.PI * r, turn = any(0, 360);
    return `<g fill="none" stroke="${COFFEE}" transform="rotate(${turn})"><circle r="${r}" stroke-width="3.6" opacity=".55" stroke-dasharray="${around * 0.78} ${around * 0.22}"/><circle r="${r - 2.4}" stroke-width="1.4" opacity=".6"/><circle r="${r + 1.8}" stroke-width=".9" opacity=".7" stroke-dasharray="${around * 0.4} ${around * 0.3}"/></g><circle cx="${r + 9}" cy="${any(-8, 8)}" r="2.6" fill="${COFFEE}" opacity=".6"/>`;
  },
  smear(any, r, sauce) {
    const lines = [-0.45, -0.1, 0.24, 0.52].map((y) => `<path d="M${-r * any(0.7, 1)} ${y * r}q${r * 0.7} ${-r * any(0.1, 0.32)} ${r * any(1.4, 2)} ${r * any(-0.1, 0.12)}" stroke-width="${any(4, 8.5)}"/>`).join("");
    return `<g fill="none" stroke="${sauce}" stroke-linecap="round" transform="rotate(${any(-46, -18)})">${lines}</g>`;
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

  leave(slot, size = 1, fresh = false) {
    const place = PLACES[(this.start + slot * 3) % PLACES.length], any = dice(`${this.id}${slot}`), r = place.r * (0.62 + size * 0.42) * any(0.9, 1.1);
    const g = document.createElementNS(NS, "g"), x = place.x + any(-7, 7), y = place.y + any(-7, 7);
    const crumbs = Array.from({ length: Math.round(9 * size) }, () => {
      const a = any(0, 7), far = r * any(1.1, 2.7), w = any(1.4, 3.2);
      return `<ellipse cx="${Math.cos(a) * far}" cy="${Math.sin(a) * far}" rx="${w}" ry="${w * 0.7}" transform="rotate(${any(0, 90)})" fill="${CRUMBS[Math.floor(any(0, 3))]}"/>`;
    }).join("");
    g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    g.innerHTML = `<g class="stain${fresh ? " fresh" : ""}">${STAINS[place.kind](any, r, this.sauce)}</g><g class="bits${fresh ? " fresh" : ""}">${crumbs}</g>`;
    this.spots[slot]?.remove();
    this.spots[slot] = g;
    this.el.append(g);
  }
}
