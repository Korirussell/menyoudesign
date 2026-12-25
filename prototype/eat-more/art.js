import { make } from "../conversation/dom.js";

export const mitt = () => make(`<svg class="mitt" viewBox="0 0 100 130" aria-hidden="true"><g stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"><path d="M22 92V44Q20 6 52 6Q82 6 80 44V52Q96 38 97 56Q97 74 78 88V92Z" fill="#FF4526"/><rect x="17" y="90" width="66" height="32" rx="9" fill="#FFF"/></g><path d="M36 30Q50 20 64 30" fill="none" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round"/></svg>`);
export const splat = (colour) => make(`<svg class="splat" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14Q58 2 64 15Q66 26 78 20Q94 16 86 31Q80 42 93 48Q104 58 86 62Q78 65 80 80Q80 104 68 88Q60 78 52 86Q44 100 38 84Q34 74 22 78Q6 80 15 65Q22 55 8 48Q-2 36 16 35Q28 34 25 21Q26 6 38 17Q45 24 50 14Z" fill="${colour}"/><circle cx="42" cy="42" r="7" fill="#FFF" opacity=".55"/></svg>`);

const teeth = (y, h) => [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${24 + i * 26}" y="${y}" width="23" height="${h}" rx="6" fill="#FFF"/>`).join("");
const eye = (x) => `<circle cx="${x}" cy="22" r="19" fill="#FFF"/><circle cx="${x + 4}" cy="27" r="8" fill="#1A1A1A"/>`;
export const jaws = (colour) => make(`<div class="jaws" aria-hidden="true"><svg class="low" viewBox="0 0 200 92"><g stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"><path d="M5 4H195Q198 88 100 88Q2 88 5 4Z" fill="${colour}"/>${teeth(3, 32)}</g></svg><svg class="top" viewBox="0 -4 200 124"><g stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"><path d="M5 116Q2 26 100 26Q198 26 195 116Z" fill="${colour}"/>${teeth(84, 32)}${eye(68)}${eye(132)}</g></svg></div>`);
export const spoon = (photo) => make(`<div class="spoon" aria-hidden="true"><svg viewBox="0 0 60 190"><g fill="#E3E3E3" stroke="#1A1A1A" stroke-width="4"><rect x="25" y="62" width="10" height="122" rx="5"/><ellipse cx="30" cy="36" rx="25" ry="32"/></g></svg><i class="chunk" style="background-image:url(assets/photos/${photo}.webp)"></i></div>`);
export const bell = () => make(`<button type="button" class="bell" aria-label="Ring the dinner bell"><svg viewBox="0 0 100 104" aria-hidden="true"><g stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"><circle cx="50" cy="90" r="9" fill="#1A1A1A"/><path d="M10 80Q22 70 22 46Q22 16 50 16Q78 16 78 46Q78 70 90 80Z" fill="#FFC93C"/><circle cx="50" cy="11" r="7" fill="#FFC93C"/></g><path d="M34 54Q33 32 46 28" fill="none" stroke="#FFF" stroke-width="5" stroke-linecap="round"/></svg></button>`);
export const box = (name) => {
  const el = make(`<button type="button" class="box"><svg viewBox="0 0 130 120" aria-hidden="true"><g stroke="#1A1A1A" stroke-width="5" stroke-linejoin="round"><path d="M16 46H114L104 114H26Z" fill="#FFF"/><path class="lid" d="M8 46L26 20H104L122 46Z" fill="#FF4526"/></g></svg><b></b></button>`);
  el.querySelector("b").textContent = name;
  return el;
};
