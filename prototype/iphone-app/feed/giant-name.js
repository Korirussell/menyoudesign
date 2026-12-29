import { esc } from "../core/dom.js";

const BIG = 56, SMALLER = 45, MANY = 24, LEADING = 0.84, WIDE = " \u2009";
const pen = document.createElement("canvas").getContext("2d");
const worked = {};
const LOOKS = { menu: { font: "400", family: "Caprasimo", tight: -0.03, squeeze: 1, big: 0.9, leading: 0.94 }, app: { font: "900", family: "Archivo", tight: -0.058, squeeze: 0.9, big: 1, leading: LEADING } };
export const letters = { isMenu: true };
const look = () => LOOKS[letters.isMenu ? "menu" : "app"];

function lay(name, width) {
  const { font, family, tight, squeeze, big, leading } = look(), gap = letters.isMenu ? " " : WIDE, words = (letters.isMenu ? name : name.toLowerCase()).split(/\s+/);
  let size = big * (name.length > MANY ? SMALLER : BIG) * Math.min(1.12, width / 360);
  const wide = (text) => { pen.font = `${font} ${size}px ${family}`; return (pen.measureText(text).width * squeeze) + text.length * size * tight; };
  const filled = (space) => words.reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && wide(last + gap + word) <= space) lines[lines.length - 1] = last + gap + word; else lines.push(word);
    return lines;
  }, []);
  for (;;) {
    const lines = filled(width);
    if (size > 20 && (lines.length > 3 || lines.some((l) => wide(l) > width))) { size *= 0.92; continue; }
    let even = lines;
    for (let space = width - 6; space > 0; space -= 6) {
      const tighter = filled(space);
      if (tighter.length !== lines.length || tighter.some((l) => wide(l) > space)) break;
      even = tighter;
    }
    return { lines: even, size, height: even.length * size * leading };
  }
}

export const laid = (name, width) => (worked[`${width}|${name}`] ||= lay(name || " ", width));
export const forget = () => { for (const key in worked) delete worked[key]; };

export function giantName(name, width, tag = "h2") {
  const { lines, size } = laid(name, width);
  return `<${tag} class="giant name" style="font-size:${size.toFixed(2)}px;width:${width}px" aria-label="${esc(name)}">${lines.map((l) => `<span>${esc(l)}</span>`).join("")}</${tag}>`;
}
