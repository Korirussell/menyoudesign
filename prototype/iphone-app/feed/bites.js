import { OUTLINES } from "../world/outlines.js";
import { CHAIRS } from "./seating.js";
import { FEWEST } from "../world/world.js";

const RINGS = [1.5, 1.32, 1.14, 0.96, 0.78, 0.6, 0.42, 0.24, 0.06], CRUST = 0.62, APART = 1.05, MOUTHFUL = 0.089, BITES_AT = 0.8, CHEWS = 4;
const EDGES = [-38, 146, 34, -146, 90, -90, 0, 180].map((a) => (a * Math.PI) / 180), SIPS = [1, -1, 1, -1, -1, 1, -1, 1];
const PHOTO = [[1, 0.22], [0, 0.34], [1, 0.8], [0, 0.86], [0.3, 0], [0.68, 1], [0.7, 0], [0.32, 1]];
export const CUT = { w: 236, h: 236 }, WHOLE = { w: 312, h: 254 };
export const GRAVY = "#B5702E";

const ROUGH = { edges: EDGES.map((a) => [0.5 + 0.4 * Math.cos(a), 0.5 + 0.4 * Math.sin(a)]), tall: false, sauce: GRAVY, brim: [0.3, 0.7, 0.25], box: [0.1, 0.1, 0.8, 0.8] };
export const outline = (dish) => OUTLINES[dish.food] || ROUGH;
export const pageOf = (dish) => (dish.isCut ? CUT : WHOLE);
export function foodBox(dish) {
  const page = pageOf(dish), [x, y, w, h] = outline(dish).box;
  return dish.isCut ? { x: x * page.w, y: y * page.h, w: w * page.w, h: h * page.h } : { x: 0, y: 0, ...page };
}

export function shares(who, chairOf, fewest = FEWEST) {
  if (who.length < fewest) return {};
  const ring = who.map((id) => ({ id, chair: chairOf(id), angle: (CHAIRS[chairOf(id) % CHAIRS.length] + 360) % 360 })).sort((a, b) => a.angle - b.angle || a.chair - b.chair);
  const wide = 360 / ring.length, turn = ring.reduce((sum, r, i) => sum + r.angle - i * wide, 0) / ring.length;
  return Object.fromEntries(ring.map((r, i) => [r.id, { from: turn + (i - 0.5) * wide, to: turn + (i + 0.5) * wide }]));
}

function shareBite({ from, to }, food, page) {
  const r = Math.min(page.w, page.h) * MOUTHFUL, aim = (((from + to) / 2) * Math.PI) / 180, mx = food.x + food.w / 2, my = food.y + food.h / 2;
  const spot = (a, far) => ({ x: mx + ((Math.cos(a) * food.w) / 2) * far, y: my + ((Math.sin(a) * food.h) / 2) * far });
  const holes = RINGS.flatMap((far) => {
    const reach = (Math.sqrt(food.w * food.h) / 2) * far, crust = (r * CRUST) / reach, start = (from * Math.PI) / 180 + crust, end = (to * Math.PI) / 180 - crust;
    const steps = Math.max(1, Math.ceil(((end - start) * reach) / (r * APART))), angles = end <= start ? [aim] : Array.from({ length: steps + 1 }, (_, i) => start + ((end - start) * i) / steps);
    return angles.map((a) => ({ ...spot(a, far), r })).filter((h) => h.x + r > 0 && h.y + r > 0 && h.x - r < page.w && h.y - r < page.h);
  });
  return { spot: spot(aim, BITES_AT), side: Math.cos(aim) < 0 ? -1 : 1, holes, isShare: true };
}

function edgeBite(spot, side, along, radius) {
  return { spot, side, isShare: false, holes: [-1, 0, 1].map((i) => ({ x: spot.x + Math.cos(along) * radius * 1.15 * i, y: spot.y + Math.sin(along) * radius * 1.15 * i, r: i ? radius : radius * 1.1 })) };
}

export const BIG = { chomp: 1, devour: 1.45 };

export function biteFor(dish, who, slot, share) {
  const page = pageOf(dish), scale = BIG[dish.sizes[who]] || 1;
  if (share) return shareBite(share, foodBox(dish), page);
  if (!dish.isCut) {
    const [x, y] = PHOTO[slot % PHOTO.length];
    return edgeBite({ x: x * page.w, y: y * page.h }, x < 0.5 ? -1 : 1, x === 0 || x === 1 ? Math.PI / 2 : 0, 24 * scale * 1.1);
  }
  const { edges, tall } = outline(dish), i = slot % edges.length, angle = tall ? (SIPS[i] > 0 ? 0 : Math.PI) : EDGES[i];
  return edgeBite({ x: edges[i][0] * page.w, y: edges[i][1] * page.w }, Math.cos(angle) < 0 ? -1 : 1, angle + Math.PI / 2, 16 * scale * 1.19);
}

export const eatenHoles = (bite, gone) => bite.holes.flatMap((hole, i) => {
  const size = bite.isShare ? Math.min(1, Math.max(0, (gone * (bite.holes.length + CHEWS) - i) / CHEWS)) : gone;
  return size > 0.03 ? [{ ...hole, r: hole.r * size }] : [];
});
