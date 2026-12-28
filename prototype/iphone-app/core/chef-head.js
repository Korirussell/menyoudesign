import { hatSvg } from "./hats.js";
import { world } from "../world/world.js";

const LIPS = 72;

export const faceParts = (face) => `<img class="shut" src="${face.closed}" alt="" draggable="false"><img class="upper" src="${face.open}" alt="" draggable="false" style="clip-path:inset(0 0 ${99.4 - LIPS}% 0)"><img class="jaw" src="${face.open}" alt="" draggable="false" style="clip-path:inset(${LIPS}% -10% -10% -10%);transform-origin:50% ${LIPS}%">`;

export function chefHead(who, size, { wide = false, talks = "" } = {}) {
  const face = world.face(who);
  return `<span class="chef${wide ? " open" : ""}" style="width:${size}px;height:${size - 1}px"${talks ? ` data-talks="${talks}"` : ""} aria-hidden="true">${faceParts(face)}${hatSvg(face.hat)}</span>`;
}

let side = 1;
export function setMouth(el, loud) {
  const open = loud > 0.08;
  el.classList.toggle("open", open);
  if (open) side = -side;
  el.style.transform = open ? `rotate(${(side * loud * 13).toFixed(1)}deg)` : "";
  if (open) el.querySelector(".jaw").style.transform = `scaleY(${(0.75 + loud * 0.65).toFixed(2)})`;
}
