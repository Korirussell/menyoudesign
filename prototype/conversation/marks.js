import { headMarkup } from "./head.js";

const teeth = (from, to) => {
  const n = 4, w = (to - from) / n;
  return Array.from({ length: n }, (_, i) => `<rect x="${from + i * w + 0.7}" y="0" width="${w - 1.4}" height="${i === 0 || i === n - 1 ? 9.5 : 12.5}" rx="3"/>`).join("");
};

const MARKS = {
  teeth: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><g class="top"><path class="lip" d="M6 33C4 14 18 7 25 10Q32 14 39 10C46 7 60 14 58 33Z"/><g class="tooth" transform="translate(0 20)">${teeth(14, 50)}</g></g><g class="low"><path class="lip" d="M6 31C6 50 18 58 32 58S58 50 58 31Z"/><g class="tooth" transform="translate(0 45) scale(1 -1)">${teeth(14, 50)}</g></g></svg>`,
  bite: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path class="whole" d="M32 6a26 26 0 1 0 0 52a26 26 0 0 0 0-52Z"/><path class="bitten" d="M36.5 6.4A26 26 0 1 0 57.6 27.5A8.5 8.5 0 0 1 46.5 24.8A8.5 8.5 0 0 1 38.7 16.9A8.5 8.5 0 0 1 36.5 6.4Z"/></svg>`,
  face: (me) => `<span class="head still">${headMarkup(me)}</span>`
};

export const markOf = (kind, me) => `<span class="mark ${kind}">${MARKS[kind](me)}</span>`;
export const MARK_NAMES = { teeth: "Teeth", bite: "Bite", face: "Your face" };

const icon = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  mic: icon('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
  play: icon('<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>'),
  stop: icon('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'),
  camera: icon('<path d="M4 8.5h3.5L9 6h6l1.5 2.5H20v10.5H4Z"/><circle cx="12" cy="13.5" r="3.4"/>'),
  feed: icon('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  table: icon('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
  house: icon('<path d="M4 11l8-7 8 7M6.5 9.5V19h11V9.5M10 19v-5h4v5"/>'),
  cup: icon('<path d="M6 8h12l-1.4 12H7.4Z M5 8h14M12.5 8l1.5-5h3"/>'),
  bill: icon('<path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4Z M9.5 8.5h5M9.5 12.5h5"/>'),
  picture: icon('<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 15.5h16M8.5 12.5a3.5 3.5 0 0 1 7 0"/><circle cx="12" cy="8" r="1.6"/>'),
  close: icon('<path d="M6 6l12 12M18 6L6 18"/>'),
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  pin: icon('<path d="M12 21c-4.5-5-6.5-8-6.5-11a6.5 6.5 0 0 1 13 0c0 3-2 6-6.5 11Z"/><circle cx="12" cy="10" r="2.2"/>')
};
