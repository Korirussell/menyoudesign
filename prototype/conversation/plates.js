const INK = "#1A1A1A", SKY = "#86B3DE", MATCHA = "#C6E0BE";
const ring = (r, more) => `<circle cx="160" cy="160" r="${r}" fill="none" ${more}/>`;
const PLATES = {
  porcelain: `<circle cx="160" cy="160" r="150" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(129, 'stroke="#D6D6D6" stroke-width="1.4"')}`,
  diner: `<circle cx="160" cy="160" r="150" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(137, `stroke="${SKY}" stroke-width="11" stroke-dasharray="11.96 11.96"`)}${ring(126, `stroke="${SKY}" stroke-width="11" stroke-dasharray="11 11" stroke-dashoffset="11"`)}${ring(116, `stroke="${SKY}" stroke-width="1.8"`)}`,
  paper: `<path d="${scallops(44, 149, 5)}" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(134, 'stroke="#DADADA" stroke-width="18" stroke-dasharray="1.6 8"')}${ring(121, 'stroke="#D6D6D6" stroke-width="1.4"')}`,
  tray: `<circle cx="160" cy="160" r="150" fill="${MATCHA}" stroke="${INK}" stroke-width="1.6"/>${ring(140, `stroke="${INK}" stroke-opacity=".25" stroke-width="1.4"`)}<circle cx="160" cy="160" r="124" fill="#FFF" stroke="${INK}" stroke-width="1.4"/>`
};

function scallops(count, r, depth) {
  const at = (i, far) => { const a = (i / count) * Math.PI * 2; return `${(160 + Math.cos(a) * far).toFixed(1)} ${(160 + Math.sin(a) * far).toFixed(1)}`; };
  return "M" + at(0, r - depth) + Array.from({ length: count }, (_, i) => `Q${at(i + 0.5, r + depth)} ${at(i + 1, r - depth)}`).join("") + "Z";
}

export const plate = (style) => `<svg class="plate" viewBox="0 0 320 320" aria-hidden="true">${PLATES[style] || PLATES.porcelain}</svg>`;
