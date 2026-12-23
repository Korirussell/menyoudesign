const SCALLOP = 16, PHOTO_SCALLOP = 24;
const ANGLES = [-38, 146, 34, -146, 90, -90, 0, 180];
const NO_PLATE = ["ramen"], ALL_PLATE = ["dumplings"];
const PHOTO_EDGE = [[1, 0.22], [0, 0.34], [1, 0.8], [0, 0.86], [0.3, 0], [0.68, 1], [0.7, 0], [0.32, 1]];
const FOOD = {
  photo: [0.5, 0.5, 0.33, 0.4], plated: [0.5, 0.5, 0.27, 0.34],
  burger: [0.5, 0.52, 0.31, 0.21], dumplings: [0.5, 0.52, 0.27, 0.17], pancakes: [0.5, 0.56, 0.31, 0.17],
  ramen: [0.5, 0.6, 0.33, 0.2], shortcake: [0.5, 0.52, 0.25, 0.22], other: [0.5, 0.54, 0.3, 0.19]
};

function foodShape(p, plated) {
  if (p.photo) return plated ? FOOD.plated : FOOD.photo;
  const key = Object.keys(FOOD).find((k) => p.img.includes(k));
  return FOOD[key] || FOOD.other;
}

function overPlate(p, y) {
  if (p.photo || NO_PLATE.some((k) => p.img.includes(k))) return false;
  return y > 0.55 || ALL_PLATE.some((k) => p.img.includes(k));
}

function scallops(x, y, tangent, r) {
  return [-1, 0, 1].map((i) => ({ x: x + Math.cos(tangent) * r * 1.15 * i, y: y + Math.sin(tangent) * r * 1.15 * i, r: i ? r : r * 1.1 }));
}

export function foodBite(p, slot, size, plated) {
  const [cx, cy, rx, ry] = foodShape(p, plated), a = (ANGLES[slot % ANGLES.length] * Math.PI) / 180;
  const x = (cx + rx * Math.cos(a)) * size, y = (cy + ry * Math.sin(a)) * size;
  return { x, y, side: Math.cos(a) < 0 ? -1 : 1, white: overPlate(p, y / size), circles: scallops(x, y, Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)), SCALLOP) };
}

export function photoBite(slot, w, h) {
  const [fx, fy] = PHOTO_EDGE[slot % PHOTO_EDGE.length], x = fx * w, y = fy * h;
  return { x, y, side: fx < 0.5 ? -1 : 1, circles: scallops(x, y, fx === 0 || fx === 1 ? Math.PI / 2 : 0, PHOTO_SCALLOP) };
}

export function biteInk(p, bites, w, h, plated) {
  if (!bites.length) return "";
  const [cx, cy, rx, ry] = plated === null ? [0.5, 0.5, 1, 1] : foodShape(p, plated), circles = bites.flatMap((b) => b.circles);
  const rings = (attrs, of = circles) => of.map((c) => `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" ${attrs}/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><clipPath id="f"><ellipse cx="${cx * w}" cy="${cy * h}" rx="${rx * w + 1}" ry="${ry * h + 1}"/></clipPath>`
    + `<mask id="m"><rect width="${w}" height="${h}" fill="#fff"/>${rings('fill="#000"')}</mask><g clip-path="url(#f)">${rings('fill="#fff"', bites.filter((b) => b.white).flatMap((b) => b.circles))}<g mask="url(#m)">${rings('fill="none" stroke="#1A1A1A" stroke-width="2.8"')}</g></g></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

export function biteMask(bites) {
  const cut = bites.filter((b) => !b.white);
  if (!cut.length) return "";
  const holes = cut.flatMap((b) => b.circles).map((c) => `radial-gradient(circle ${c.r.toFixed(1)}px at ${c.x.toFixed(1)}px ${c.y.toFixed(1)}px,transparent 94%,#000 100%)`);
  return `mask-image:${holes.join(",")};mask-composite:intersect;`;
}
