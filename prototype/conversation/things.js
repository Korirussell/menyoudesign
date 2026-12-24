import { make } from "./dom.js";
import { faceOf } from "./head.js";
import { ICONS } from "./marks.js";

const SHIRTS = ["#E8837A", "#86B3DE", "#F7DA92", "#8FBF9A", "#EFA3BD"], BIGGER = { drink: 2.5, receipt: 2.5, place: 2.3, photo: 2.7 };

export const PLACES = { drink: { x: 340, y: 202, r: 5 }, receipt: { x: 47, y: 470, r: -8 }, place: { x: 338, y: 474, r: 9 }, photo: { x: 58, y: 212, r: -9 } };
export const NAMES = { drink: "drink", receipt: "bill", place: "place", photo: "photo" };

const KINDS = {
  drink: ({ photo }) => make(`<span class="real"><img src="assets/photos/${photo}_cutout.webp" alt="" draggable="false"></span>`),
  receipt({ from, total }) {
    const el = make(`<span class="slip"><b></b><u></u></span>`);
    el.querySelector("b").textContent = from || "it was";
    el.querySelector("u").textContent = total;
    return el;
  },
  place({ name }) {
    const el = make(`<span class="coaster">${name === "homemade" ? ICONS.house : ICONS.pin}<b></b></span>`);
    el.querySelector("b").textContent = name;
    el.classList.toggle("wordy", name.length > 13);
    return el;
  },
  photo({ who, food, caption = "" }, people) {
    const wide = who ? 100 / who.length : 0;
    const inside = food ? `<img class="close-up" src="assets/photos/${food}.webp" alt="" draggable="false">` : who.map((id, i) => `<span class="friend" style="left:${wide * (i + 0.5)}%;--up:${i % 2 ? 9 : 0}px;--shirt:${SHIRTS[i]};--tip:${i % 2 ? 7 : -6}deg"><img src="${faceOf(people[id])[i % 2 ? "open" : "shut"]}" alt="" draggable="false"></span>`).join("");
    const el = make(`<span class="polaroid"><span class="inside">${inside}</span><i></i></span>`);
    el.querySelector("i").textContent = caption;
    return el;
  }
};

export function thingEl(thing, people) {
  const at = { ...PLACES[thing.kind], ...thing.at }, el = make(`<button type="button" class="thing a-${thing.kind}"></button>`);
  el.append(KINDS[thing.kind](thing, people));
  el.style.cssText = `left:${at.x}px;top:${at.y}px;--turn:${at.r}deg`;
  return el;
}

export class Things {
  constructor(post) {
    const { setting = [] } = post.data;
    this.post = post;
    this.el = make(`<div class="things"></div>`);
    for (const thing of setting) {
      const el = thingEl(thing, post.app.people);
      el.setAttribute("aria-label", `See the ${NAMES[thing.kind]} closer`);
      el.onclick = () => this.closer(thing, el);
      this.el.append(el);
    }
    post.el.classList.toggle("has-setting", setting.length > 0);
    post.el.classList.toggle("has-place", setting.some((t) => t.kind === "place"));
  }

  closer(thing, from) {
    const { post } = this, big = make(`<button type="button" class="closer" aria-label="Put it back"></button>`), copy = from.firstElementChild.cloneNode(true);
    if (post.talking) post.stop();
    copy.style.setProperty("--from", `translate(${from.offsetLeft - 195}px, ${from.offsetTop - 380}px) scale(1)`);
    copy.style.setProperty("--big", BIGGER[thing.kind]);
    big.append(copy);
    if (thing.kind === "photo" && thing.who) big.append(make(`<small>Only your group can see this photo</small>`));
    big.onclick = () => { big.remove(); from.focus({ preventScroll: true }); };
    big.onkeydown = (e) => { if (e.key === "Escape") big.click(); };
    post.el.append(big);
    big.focus({ preventScroll: true });
  }
}
