import { make } from "../conversation/dom.js";

const body = `<g stroke="#1A1A1A" stroke-width="7" stroke-linejoin="round"><rect x="39" y="92" width="12" height="60" fill="#D6D6D6"/><rect x="33" y="140" width="24" height="86" rx="12" fill="#FF4526"/><path d="M14 8Q45 -2 76 8L70 96Q45 106 20 96Z" fill="#EDEDED"/><path d="M33 26v48M57 26v48" stroke-linecap="round"/></g>`;

export const tucked = () => make(`<svg class="tucked" viewBox="-6 -6 102 240" aria-hidden="true">${body}</svg>`);
export const mask = () => make(`<svg class="mask" viewBox="0 0 60 26" aria-hidden="true"><path d="M3 5Q30 -2 57 5Q58 23 44 23Q35 23 30 15Q25 23 16 23Q2 23 3 5Z" fill="#1A1A1A" stroke="#FFF" stroke-width="2.4"/><circle cx="18" cy="12" r="4.6" fill="#FFF"/><circle cx="42" cy="12" r="4.6" fill="#FFF"/></svg>`);
export const prints = (count) => make(`<svg class="prints" viewBox="0 0 320 320" aria-hidden="true">${[[70, 118, -38], [250, 214, 146], [96, 236, -140], [228, 92, 30]].slice(0, count).map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.5)" fill="#FF4526"><path fill-rule="evenodd" d="M-31 -46Q0 -56 31 -46L25 42Q0 52 -25 42ZM-15 -30v52h7v-52ZM-3.500 -32v56h7v-56ZM8 -30v52h7v-52Z"/></g>`).join("")}</svg>`);
