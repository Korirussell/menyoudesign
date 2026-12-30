import { loose } from "./dom.js";
import { isFrench } from "./look.js";

const INK = "#1A1A1A", SKY = "#86B3DE";
export const PLATES = { porcelain: "Porcelain", paper: "Paper plate", diner: "Diner", tray: "Cafeteria tray", foil: "Tin foil", cloche: "Fancy", photo: "Just the photo" };
const SPARKLE = "M20 2Q22 18 38 20Q22 22 20 38Q18 22 2 20Q18 18 20 2Z";
const ring = (r, more) => `<circle cx="172" cy="172" r="${r}" fill="none" ${more}/>`;
const disc = (r, more) => `<circle cx="172" cy="172" r="${r}" ${more}/>`;

function scallops(count, r, depth) {
  const reach = r - depth;
  return "M" + Array.from({ length: count * 8 + 1 }, (_, i) => {
    const a = (i / (count * 8)) * 2 * Math.PI, far = reach + depth * Math.abs(Math.sin((a * count) / 2));
    return `${(172 + Math.cos(a) * far).toFixed(1)} ${(172 + Math.sin(a) * far).toFixed(1)}`;
  }).join("L") + "Z";
}

const porcelain = isFrench ? disc(127.5, 'fill="#FFF" stroke="var(--ink)" stroke-width="1"') + ring(119, 'stroke="var(--ink)" stroke-width="5"') + ring(113, 'stroke="var(--ink)" stroke-width="1"') : disc(127.3, `fill="#FFF" stroke="${INK}" stroke-width="1.4"`) + ring(110, 'stroke="#D6D6D6" stroke-width="1.2"');
const well = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#FFF" fill-opacity=".55" stroke="${INK}" stroke-opacity=".4" stroke-width="1.2"/>`;
const FOIL = "M14 26L58 10L104 22L150 6L200 20L252 8L288 30L280 78L294 130L282 182L292 232L246 250L196 238L148 254L98 240L50 252L10 230L20 180L6 130L18 80Z";
const CREASES = "M14 26L70 74L58 10M104 22L92 60M252 8L232 66L288 30M294 130L246 122M292 232L236 194L246 250M148 254L156 214M10 230L66 190L50 252M6 130L52 138M200 20L190 54M98 240L104 208";

const DRAWN = {
  porcelain,
  paper: `<path d="${scallops(40, 129, 5)}" fill="#FFF" stroke="${INK}" stroke-width="1.4"/>${ring(111, 'stroke="#DADADA" stroke-width="16" stroke-dasharray="1.4 7"')}${ring(100.4, 'stroke="#D6D6D6" stroke-width="1.2"')}`,
  diner: `${disc(128, 'fill="#FFF"')}${ring(114, `stroke="${SKY}" stroke-width="10" stroke-dasharray="11 11"`)}${ring(104, `stroke="${SKY}" stroke-width="10" stroke-dasharray="10 10" stroke-dashoffset="10"`)}${ring(127.3, `stroke="${INK}" stroke-width="1.4"`)}${ring(93.2, `stroke="${SKY}" stroke-width="1.6"`)}`,
  tray: `<rect x="8.7" y="44.7" width="326.6" height="254.6" rx="26" fill="#C6E0BE" stroke="${INK}" stroke-width="1.4"/><rect x="18.6" y="54.6" width="306.8" height="234.8" rx="18" fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="1.2"/>${disc(111.4, `fill="#FFF" stroke="${INK}" stroke-width="1.2"`)}${well(272, 62, 46, 46)}${well(26, 212, 34, 70)}`,
  foil: `<defs><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#F4F4F4"/><stop offset=".25" stop-color="#CFCFCF"/><stop offset=".5" stop-color="#EDEDED"/><stop offset=".75" stop-color="#BDBDBD"/><stop offset="1" stop-color="#E6E6E6"/></linearGradient></defs><g transform="translate(22 42)"><path d="${FOIL}" fill="url(#foil)"/><path d="${CREASES}" fill="none" stroke="#FFF" stroke-width="2.4" transform="translate(1 1)"/><path d="${CREASES}" fill="none" stroke="#9A9A9A"/><path d="${FOIL}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>`,
  cloche: `<defs><linearGradient id="dome" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFF"/><stop offset="1" stop-color="#D2D2D2"/></linearGradient></defs><g transform="translate(162 22) rotate(38 100 65)" stroke="${INK}" stroke-width="1.4"><path d="M10 112C10 50 50 18 100 18C150 18 190 50 190 112Z" fill="url(#dome)"/><path d="M34 92C36 64 54 44 80 36" fill="none" stroke="#FFF" stroke-width="6" stroke-linecap="round"/><path d="M2 112H198V122H2Z" fill="#F7DA92"/><circle cx="100" cy="10" r="8.3" fill="#F7DA92"/></g>${porcelain}${ring(119.5, 'stroke="#F7DA92" stroke-width="5"')}`,
  photo: ""
};

export function coasterSvg([x, y, w, h] = [0.1, 0.1, 0.8, 0.8], page = 236) {
  const side = (344 - page) / 2, cx = side + (x + w / 2) * page, rx = (w * page) / 2 + 24, ry = rx * 0.3, cy = side + (y + h) * page - ry * 0.55, oval = (dy, r, more) => `<ellipse cx="${cx}" cy="${cy + dy}" rx="${rx * r}" ry="${ry * r}" ${more}/>`;
  return `<svg class="plate" viewBox="0 0 344 344" aria-hidden="true">${oval(7, 1, `fill="#B98049" stroke="${INK}" stroke-width="1.4"`)}${oval(0, 1, `fill="#E3B27C" stroke="${INK}" stroke-width="1.4"`)}${oval(0, 0.84, 'fill="none" stroke="#B98049" stroke-width="1.6" stroke-dasharray="5 5"')}</svg>`;
}

export const plateSvg = (style) => `<svg class="plate" viewBox="0 0 344 344" aria-hidden="true">${DRAWN[style] ?? porcelain}</svg>`;

const sparkle = (x, y, size, fill) => `<path d="${SPARKLE}" transform="translate(${172 + x - size / 2} ${172 + y - size / 2}) scale(${size / 40})" fill="${fill}" stroke="${INK}" stroke-width="${1.2 * 40 / size}"/>`;
const ICE = (x, y, turn) => `<rect x="-12.5" y="-12.5" width="25" height="25" rx="5" transform="translate(${x} ${y}) rotate(${turn})" fill="#FFF" fill-opacity=".85" stroke="${INK}" stroke-width="1.6"/>`;
const glass = (dregs) => `<g transform="translate(115 81) scale(.95)"><path d="M12 6H108L95 140Q60 149 25 140Z" fill="#EDF4F8" fill-opacity=".9"/><path d="M23 121Q60 129 97 121L95 140Q60 149 25 140Z" fill="${dregs}"/>${ICE(47, 115, -14)}${ICE(78, 119, 20)}<path d="M24 20L33 112" stroke="#FFF" stroke-width="6" stroke-linecap="round"/><path d="M12 6H108L95 140Q60 149 25 140Z" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/></g>`;

export function cleanSvg({ gold = false, dregs = null } = {}) {
  const dish = gold
    ? `${disc(127.3, `fill="#F5C445" stroke="${INK}" stroke-width="1.4"`)}${disc(103.2, 'fill="#FFDF85" stroke="#C48A12" stroke-width="1.6"')}<path d="M${172 + 116 * Math.cos(3.456)} ${172 + 116 * Math.sin(3.456)}A116 116 0 0 1 ${172 + 116 * Math.cos(4.398)} ${172 + 116 * Math.sin(4.398)}" fill="none" stroke="#FFF3CC" stroke-width="7" stroke-linecap="round"/>`
    : porcelain + disc(126, 'fill="#EDF4F8" style="mix-blend-mode:multiply"');
  const under = dregs && !gold ? '<ellipse cx="172" cy="222" rx="84" ry="25" fill="#B98049" stroke="#1A1A1A" stroke-width="1.4"/><ellipse cx="172" cy="215" rx="84" ry="25" fill="#E3B27C" stroke="#1A1A1A" stroke-width="1.4"/>' : dish;
  const words = gold ? "golden plate" : dregs ? "all gone" : "clean plate", shine = gold ? "#FFF" : "#F7DA92";
  return `<svg class="plate" viewBox="0 0 344 344" aria-hidden="true">${under}${dregs ? glass(dregs) : ""}<text x="172" y="${dregs ? (gold ? 258 : 276) : 182}" text-anchor="middle" class="giant" font-size="29" letter-spacing="-1.7" fill="${INK}">${loose(words)}</text>${sparkle(78, -70, 34, shine)}${sparkle(102, -38, 20, shine)}${sparkle(-84, 66, 24, shine)}</svg>`;
}
