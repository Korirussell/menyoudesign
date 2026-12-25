import { make } from "../conversation/dom.js";

export const spatula = () => make(`<svg class="spatula" viewBox="0 0 90 230" aria-hidden="true"><g stroke="#1A1A1A" stroke-width="3" stroke-linejoin="round"><rect x="39" y="92" width="12" height="60" fill="#D6D6D6"/><rect x="35" y="140" width="20" height="86" rx="10" fill="#FF4526"/><path d="M14 8Q45 -2 76 8L70 96Q45 106 20 96Z" fill="#EDEDED"/><path d="M33 24v52M45 22v56M57 24v52" stroke-linecap="round" stroke-width="5"/></g></svg>`);

const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z"/>`;
export const sparkles = (label) => make(`<div class="shine"><svg viewBox="0 0 320 320" aria-hidden="true"><circle cx="160" cy="160" r="128" fill="#EEF6F9"/><path d="M62 196A104 104 0 0 1 104 74" fill="none" stroke="#FFF" stroke-width="13" stroke-linecap="round"/><g fill="#F7DA92" stroke="#1A1A1A" stroke-width="2" stroke-linejoin="round">${star(248, 84, 25)}${star(216, 118, 13)}${star(78, 240, 17)}</g></svg><b>${label}</b></div>`);

export const flag = (name) => { const el = make(`<div class="flag"><span></span></div>`); el.firstChild.textContent = name; return el; };

export const cupMark = () => `<span class="mark cup"><svg viewBox="0 0 64 64" aria-hidden="true"><path class="lip" d="M12 22H52L47 56Q46.5 60 42.5 60H21.5Q17.5 60 17 56Z"/><path class="straw" d="M35 22L41 5L54 3"/><path class="fill" d="M19 34H45L42.700 52Q42.400 54.500 40 54.500H24Q21.600 54.500 21.300 52Z"/></svg></span>`;

export const later = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 6l8 6-8 6ZM12 6l8 6-8 6Z"/></svg>`;
