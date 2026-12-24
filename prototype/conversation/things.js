import { make } from "./dom.js";

const INK = "#1A1A1A", LINE = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w, h, body) => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
const fry = (x, y, r, l) => `<rect x="${x}" y="${y}" width="7" height="${l}" rx="1.6" transform="rotate(${r} ${x + 3} ${y + l / 2})" fill="#F5C64F" ${LINE}/>`;

const SIDES = {
  fries: [[24, 22, 24, 34], [40, 18, -16, 38], [31, 27, 68, 36], [47, 26, 38, 32], [27, 38, -48, 32], [38, 34, 8, 30]].map((f) => fry(...f)).join(""),
  kimchi: `<path d="M20 44c2-16 16-24 28-20s18 12 14 24s-18 18-28 14s-16-8-14-18Z" fill="#E0552E" ${LINE}/><path d="M28 38q8-7 14 1t14-2M27 48q9-5 15 1t13-1" fill="none" stroke="#FFE4B8" stroke-width="3" stroke-linecap="round"/>`,
  salsa: `<circle cx="41" cy="41" r="24" fill="#D6402B" ${LINE}/><path d="M32 34l5 3M46 32l4 5M35 47l5-2M50 46l-4 5" stroke="#5E9A3A" stroke-width="4" stroke-linecap="round"/>`,
  berries: `<circle cx="32" cy="36" r="10" fill="#4C63B6" ${LINE}/><circle cx="50" cy="34" r="10" fill="#D8344A" ${LINE}/><circle cx="42" cy="51" r="10" fill="#4C63B6" ${LINE}/>`
};

const DOODLES = {
  heart: "M30 52C10 38 5 24 14 15C22 8 29 14 31 22C34 12 44 8 51 16C58 26 48 40 31 53M27 45C18 37 14 28 18 22M44 20C49 26 44 34 38 40",
  star: "M30 6L38 25L57 26L43 38L48 57L31 46L14 57L19 38L5 26L24 24L31 6",
  smile: "M31 6C14 6 5 18 6 32C7 48 19 57 33 56C48 55 57 43 56 30C55 15 45 6 29 7M22 22L22 28M41 21L41 27M17 36C23 47 40 47 46 35",
  crown: "M7 48L5 18L20 32L31 10L42 32L57 17L55 48L6 49M10 56L53 55"
};

const crayon = (d, colour, w = 5) => `<g fill="none" stroke="${colour}" stroke-linecap="round" stroke-linejoin="round" filter="url(#crayon)"><path d="${d}" stroke-width="${w}"/></g>`;

const KINDS = {
  drink: ({ colour = "#C6783B" }) => svg(74, 74, `<circle cx="37" cy="37" r="33" fill="#FFF" ${LINE}/><circle cx="37" cy="37" r="27" fill="${colour}" ${LINE}/><g fill="#FFF" fill-opacity=".6" ${LINE}><rect x="21" y="26" width="15" height="15" rx="3" transform="rotate(-14 28 33)"/><rect x="38" y="38" width="14" height="14" rx="3" transform="rotate(22 45 45)"/></g><path d="M44 30L64 8" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M44 30L64 8" stroke="#FF4526" stroke-width="5" stroke-linecap="round"/>`),
  side: ({ of = "fries" }) => svg(82, 82, `<circle cx="41" cy="41" r="38" fill="#FFF" ${LINE}/><circle cx="41" cy="41" r="31" fill="none" stroke="#D6D6D6" stroke-width="1.4"/>${SIDES[of]}`),
  receipt: ({ from, lines, total }) => `<span class="slip"><b></b>${lines.map(() => "<i></i>").join("")}<u></u></span>`,
  photo: ({ photo }) => `<span class="snapshot"><img src="assets/photos/${photo}.webp" alt=""></span>`,
  napkin: () => `<span class="paper"></span>`,
  sauce: () => svg(34, 104, `<rect x="11" y="3" width="12" height="17" rx="3" fill="#3F8F4E" ${LINE}/><path d="M12 20h10v9c8 4 9 9 9 16v46q0 9-9 9h-10q-9 0-9-9v-46c0-7 1-12 9-16Z" fill="#E8432A" ${LINE}/><rect x="4" y="50" width="26" height="30" fill="#FFF" ${LINE}/><path d="M17 56c6 6 5 9 3 11 4 0 2 8-3 8s-7-6-4-10c2 0 4-4 4-9Z" fill="#E8432A"/>`),
  fork: () => svg(30, 124, `<path d="M6 5v28c0 9 5 11 6 15l-2 62q0 9 5 9t5-9l-2-62c1-4 6-6 6-15V5M12 5v24M18 5v24" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 5v28c0 9 5 11 6 15l-2 62q0 9 5 9t5-9l-2-62c1-4 6-6 6-15V5M12 5v24M18 5v24" fill="#E9ECEE" stroke="#E9ECEE" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>`),
  doodle: ({ of = "heart", colour }) => svg(62, 62, crayon(DOODLES[of], colour)),
  scribble: ({ paths, colour, box }) => `<svg width="${box.w}" height="${box.h}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}" aria-hidden="true">${paths.map((d) => crayon(d, colour, 6)).join("")}</svg>`
};

const NAMES = { drink: "a drink", side: "a side", receipt: "the receipt", photo: "another photo", napkin: "a napkin note", sauce: "hot sauce", fork: "a fork", doodle: "a doodle", scribble: "a drawing" };
const WORDS = { receipt: (el, { from, lines, total }) => { el.querySelector("b").textContent = from; el.querySelectorAll("i").forEach((row, i) => { row.textContent = lines[i]; }); el.querySelector("u").textContent = total; }, napkin: (el, { says }) => { el.querySelector(".paper").textContent = says; } };

const SET_PLACES = { drink: { x: 338, y: 197, r: 8 }, side: { x: 337, y: 480, r: -6 }, receipt: { x: 48, y: 470, r: -9 }, photo: { x: 52, y: 206, r: -10 } };
const LEFT_PLACES = { fork: { x: 27, y: 338, r: -5 }, sauce: { x: 364, y: 338, r: 9 }, napkin: { x: 192, y: 497, r: 4 }, doodle: { x: 196, y: 152, r: -8 } };

export const drawn = (thing) => KINDS[thing.kind](thing);

export function thingEl(thing, owner, layer) {
  const at = { ...(layer === "setting" ? SET_PLACES : LEFT_PLACES)[thing.kind], ...thing.at }, el = make(`<button type="button" class="thing ${thing.kind}">${drawn(thing)}</button>`);
  WORDS[thing.kind]?.(el, thing);
  el.setAttribute("aria-label", `${NAMES[thing.kind]}, from ${owner.name}`);
  el.style.cssText = `left:${at.x}px;top:${at.y}px;--turn:${at.r || 0}deg`;
  return el;
}

export class Things {
  constructor(post) {
    this.post = post;
    this.el = make(`<div class="things"><div class="setting"></div><div class="left"></div></div>`);
    this.setting = this.el.firstElementChild;
    this.left = this.el.lastElementChild;
    for (const thing of post.data.setting || []) this.put(thing, post.host, "setting");
    for (const thing of post.data.left || []) this.put({ ...thing, colour: post.app.people[thing.who].crayon }, post.app.people[thing.who], "left");
  }

  put(thing, owner, layer, fresh = false) {
    const el = thingEl(thing, owner, layer), mine = owner.id === this.post.app.me.id;
    el.classList.toggle("fresh", fresh);
    el.onclick = (e) => { e.stopPropagation(); this.post.app.toast(`${mine ? "You" : owner.name} left ${NAMES[thing.kind]}`); };
    this[layer].append(el);
    this.post.el.classList.add(`has-${layer}`);
    return el;
  }
}
