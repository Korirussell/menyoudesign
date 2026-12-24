const INK = "#1A1A1A", SKY = "#86B3DE", MATCHA = "#C6E0BE";
const ring = (r, more) => `<circle cx="160" cy="160" r="${r}" fill="none" ${more}/>`;
const PLATES = {
  porcelain: `<circle cx="160" cy="160" r="150" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(129, 'stroke="#D6D6D6" stroke-width="1.4"')}`,
  diner: `<circle cx="160" cy="160" r="150" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(137, `stroke="${SKY}" stroke-width="11" stroke-dasharray="11.96 11.96"`)}${ring(126, `stroke="${SKY}" stroke-width="11" stroke-dasharray="11 11" stroke-dashoffset="11"`)}${ring(116, `stroke="${SKY}" stroke-width="1.8"`)}`,
  paper: `<path d="${scallops(44, 149, 5)}" fill="#FFF" stroke="${INK}" stroke-width="1.6"/>${ring(134, 'stroke="#DADADA" stroke-width="18" stroke-dasharray="1.6 8"')}${ring(121, 'stroke="#D6D6D6" stroke-width="1.4"')}`,
  line: `<circle cx="160" cy="160" r="150" fill="#FFF" stroke="${INK}" stroke-width="1.1"/>${ring(112, `stroke="${INK}" stroke-width=".8" stroke-dasharray="1 5" stroke-linecap="round"`)}`,
  sketch: `<path d="M158 11C246 6 312 74 309 161C306 249 240 312 156 309C72 306 8 240 12 156C16 76 78 15 166 13" fill="#FFF" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><path d="M162 14C240 12 306 78 306 158C306 240 246 306 162 306C82 306 14 246 14 162C14 84 74 18 150 12M160 46C226 44 276 96 274 160C272 226 222 276 158 274C96 272 46 224 46 160C46 100 92 50 150 46" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>`,
  black: `<circle cx="160" cy="160" r="150" fill="${INK}"/><circle cx="160" cy="160" r="126" fill="none" stroke="#FFF" stroke-opacity=".3" stroke-width="2"/>`,
  tray: `<circle cx="160" cy="160" r="150" fill="${MATCHA}" stroke="${INK}" stroke-width="1.6"/>${ring(140, `stroke="${INK}" stroke-opacity=".25" stroke-width="1.4"`)}<circle cx="160" cy="160" r="124" fill="#FFF" stroke="${INK}" stroke-width="1.4"/>`
};

function scallops(count, r, depth) {
  const at = (i, far) => { const a = (i / count) * Math.PI * 2; return `${(160 + Math.cos(a) * far).toFixed(1)} ${(160 + Math.sin(a) * far).toFixed(1)}`; };
  return "M" + at(0, r - depth) + Array.from({ length: count }, (_, i) => `Q${at(i + 0.5, r + depth)} ${at(i + 1, r - depth)}`).join("") + "Z";
}

export const plate = (style) => `<svg class="plate" viewBox="0 0 320 320" aria-hidden="true">${PLATES[style] || PLATES.porcelain}</svg>`;
