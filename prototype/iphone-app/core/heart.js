const WHOLE = "M24 44C10 34.5 3.5 26 3.5 17.5C3.5 10.5 8.5 6 14.5 6C18.8 6 22.2 8.2 24 11.8C25.8 8.2 29.2 6 33.5 6C39.5 6 44.5 10.5 44.5 17.5C44.5 26 38 34.5 24 44Z";
const FULL = 14, LINE = 3.4;
export const LEAVES = { chomp: 31.5, devour: 38 };

function chew(x, y, q, out = -40) {
  const circle = (far, turn, r) => {
    const a = ((out + turn) * Math.PI) / 180;
    return `<circle cx="${x + Math.cos(a) * far}" cy="${y + Math.sin(a) * far}" r="${r}"/>`;
  };
  return circle(0, 0, q) + circle(q + 3, 0, q + 3.5) + [120, 175, 230].map((t) => circle(q, t, q * 0.66)).join("");
}

const BITES = [chew(42, 8, 9), chew(44, 24, 8, -5), chew(32, 14, 7.5, -50)];
const CUTS = { none: "", chomped: chew(43.5, 11, 8.5), nibbled: BITES[0], gnawed: BITES[0] + BITES[1], devoured: BITES.join("") };
let made = 0;

export function heart({ cut = "none", eaten = false, outlined = false, drink = false, level = FULL, slosh = 0, time = 0 } = {}, size = 30) {
  const colour = eaten ? "var(--tomato)" : "var(--ink)", id = `h${++made}`;
  const open = `<svg class="heart" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">`;
  const line = `<path d="${WHOLE}" fill="none" stroke="${colour}" stroke-width="${LINE}" stroke-linejoin="round"/>`;
  if (drink) return `${open}<clipPath id="${id}"><path d="${WHOLE}"/></clipPath><path d="${WHOLE}" fill="var(--paper)"/><path class="liquid" d="${liquid(level, slosh, time)}" fill="${colour}" clip-path="url(#${id})"/>${line}</svg>`;
  if (outlined) return `${open}${line}</svg>`;
  return `${open}<mask id="${id}"><rect width="48" height="48" fill="#FFF"/><g fill="#000">${CUTS[cut]}</g></mask><path d="${WHOLE}" fill="${colour}" mask="url(#${id})"/></svg>`;
}

export function liquid(level, slosh, time) {
  let path = "M0 48";
  for (let x = 0; x <= 48; x += 2) {
    const ripple = Math.sin((x / 48) * 2 * Math.PI * 1.2 + time * 2.4) * 0.9 * Math.min(1, Math.abs(time)), sway = (x / 48 - 0.5) * 2 * slosh * 1.6;
    path += `L${x} ${(level + ripple + sway).toFixed(2)}`;
  }
  return path + "L48 48Z";
}

const ease = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
const POP = [[0, 1], [0.14, 0.82], [0.36, 1.24], [0.62, 0.95], [0.82, 1]];
const FEAST = [[0, 1.35], [0.16, 0.95], [0.27, 1.24], [0.36, 0.92], [0.47, 1.22], [0.56, 0.9], [0.68, 1.18], [0.86, 1]];
const GULPS = [0.2, 0.4, 0.6], TURNS = 0.25;
export const BEATS = 1.1;

function scaled(steps, t) {
  const next = steps.findIndex(([at]) => at > t);
  if (next < 0) return steps.at(-1)[1];
  const a = steps[Math.max(0, next - 1)], b = steps[next];
  return a[1] + (b[1] - a[1]) * ease((t - a[0]) / Math.max(0.001, b[0] - a[0]));
}

export function heartBeat(done, { size, drink }, time) {
  const feast = size === "devour", bites = feast ? GULPS : [TURNS], taken = bites.filter((at) => done >= at).length;
  const drains = feast ? GULPS.map((at) => [at, 0.14]) : [[0.15, 0.55]];
  const level = FULL + (LEAVES[size] - FULL) * drains.reduce((sum, [at]) => sum + ease((done - at) / 0.1), 0) / drains.length;
  const cut = !taken ? "none" : feast ? ["nibbled", "gnawed", "devoured"][taken - 1] : "chomped";
  return { html: heart({ drink, eaten: taken > 0, cut, level, slosh: Math.sin(done * 30) * 2.4 * (1 - done), time }), scale: scaled(feast ? FEAST : POP, done) };
}
