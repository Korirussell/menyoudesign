import { isFrench } from "../core/look.js";
import { esc } from "../core/dom.js";

const LETTERS = isFrench ? { big: 45, smaller: 38, tight: -0.012, leading: 0.98, gap: " ", font: "700", family: "Old Standard TT", squeeze: 1 } : { big: 56, smaller: 45, tight: -0.058, leading: 0.84, gap: " \u2009", font: "900", family: "Archivo", squeeze: 0.9 };
const { big: BIG, smaller: SMALLER, tight: TIGHT, leading: LEADING, gap: GAP, font: WEIGHT, family: FAMILY, squeeze: SQUEEZE } = LETTERS, MANY = 24;
const pen = document.createElement("canvas").getContext("2d");
const worked = {};

function lay(name, width) {
  const words = (isFrench ? name : name.toLowerCase()).split(/\s+/);
  let size = (name.length > MANY ? SMALLER : BIG) * Math.min(1.12, width / 360);
  const wide = (text) => { pen.font = `${WEIGHT} ${size}px ${FAMILY}`; return (pen.measureText(text).width * SQUEEZE) + text.length * size * TIGHT; };
  const filled = (space) => words.reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && wide(last + GAP + word) <= space) lines[lines.length - 1] = last + GAP + word; else lines.push(word);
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
    return { lines: even, size, height: even.length * size * LEADING };
  }
}

export const laid = (name, width) => (worked[`${width}|${name}`] ||= lay(name || " ", width));
export const forget = () => { for (const key in worked) delete worked[key]; };

export function giantName(name, width, tag = "h2") {
  const { lines, size } = laid(name, width);
  return `<${tag} class="giant name" style="font-size:${size.toFixed(2)}px;width:${width}px" aria-label="${esc(name)}">${lines.map((l) => `<span>${esc(l)}</span>`).join("")}</${tag}>`;
}
