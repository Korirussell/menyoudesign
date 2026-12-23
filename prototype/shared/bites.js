import { CUTOUTS } from "./data.js";
import { cutoutId } from "./assets.js";

const SCALLOP = 16, PHOTO_SCALLOP = 24;
const ANGLES = [-38, 146, 34, -146, 90, -90, 0, 180];
const PHOTO_EDGE = [[1, 0.22], [0, 0.34], [1, 0.8], [0, 0.86], [0.3, 0], [0.68, 1], [0.7, 0], [0.32, 1]];
const PLATED = { halfWidth: 0.27, halfHeight: 0.34 }, INSET = 0.9;

function foodShape(p, plated) {
  const cut = CUTOUTS[cutoutId(p.img)] || PLATED, { halfWidth, halfHeight } = plated && cut.hasPlate ? PLATED : cut;
  return cut.hasPlate ? [0.5, 0.5, halfWidth, halfHeight] : [0.5, 0.5, halfWidth * INSET, halfHeight * INSET];
}

function scallops(x, y, tangent, r) {
  return [-1, 0, 1].map((i) => ({ x: x + Math.cos(tangent) * r * 1.15 * i, y: y + Math.sin(tangent) * r * 1.15 * i, r: i ? r : r * 1.1 }));
}

export function foodBite(p, slot, size, plated) {
  const [cx, cy, rx, ry] = foodShape(p, plated), a = (ANGLES[slot % ANGLES.length] * Math.PI) / 180;
  const x = (cx + rx * Math.cos(a)) * size, y = (cy + ry * Math.sin(a)) * size;
  return { x, y, side: Math.cos(a) < 0 ? -1 : 1, circles: scallops(x, y, Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)), SCALLOP) };
}

export function photoBite(slot, w, h) {
  const [fx, fy] = PHOTO_EDGE[slot % PHOTO_EDGE.length], x = fx * w, y = fy * h;
  return { x, y, side: fx < 0.5 ? -1 : 1, circles: scallops(x, y, fx === 0 || fx === 1 ? Math.PI / 2 : 0, PHOTO_SCALLOP) };
}

export function biteInk(p, bites, w, h, plated) {
  if (!bites.length) return "";
  const [cx, cy, rx, ry] = plated === null ? [0.5, 0.5, 1, 1] : foodShape(p, plated), circles = bites.flatMap((b) => b.circles);
  const rings = (attrs) => circles.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" ${attrs}/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><clipPath id="f"><ellipse cx="${cx * w}" cy="${cy * h}" rx="${rx * w + 1}" ry="${ry * h + 1}"/></clipPath>`
    + `<mask id="m"><rect width="${w}" height="${h}" fill="#fff"/>${rings('fill="#000"')}</mask><g clip-path="url(#f)"><g mask="url(#m)">${rings('fill="none" stroke="#1A1A1A" stroke-width="2.8"')}</g></g></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

export function biteMask(bites) {
  if (!bites.length) return "";
  const holes = bites.flatMap((b) => b.circles).map((c) => `radial-gradient(circle ${c.r.toFixed(1)}px at ${c.x.toFixed(1)}px ${c.y.toFixed(1)}px,transparent 94%,#000 100%)`);
  return `mask-image:${holes.join(",")};mask-composite:intersect;`;
}
