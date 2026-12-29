import { make, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { heart } from "../core/heart.js";
import { world } from "../world/world.js";
import { room } from "./room.js";

const SHOWS = 4200, POPS = 900, BITES = 330;

export class LikeHint {
  constructor(page) { Object.assign(this, { page, el: null }); }
  get isNeeded() { return !world.hasDoubleTapped && this.page.dish.who !== "me" && !this.page.dish.bites.includes("me"); }

  show() {
    if (!this.isNeeded || this.el || !this.page.isFront()) return;
    this.el = make(`<div class="likehint" style="top:${room.middle.y}px"><i></i><i></i><p>${heart({}, 22)}Double tap to like</p></div>`);
    this.page.el.append(this.el);
    this.timer = setTimeout(() => this.hide(), SHOWS);
  }
  hide() { clearTimeout(this.timer); this.el?.remove(); this.el = null; }
  update() { if (this.el && !this.isNeeded) this.hide(); }

  liked(e) {
    const { dish, el } = this.page, edge = el.getBoundingClientRect(), zoom = app.zoom();
    if (dish.who === "me") return;
    world.hasDoubleTapped = true;
    this.hide();
    const pop = make(`<span class="likepop" style="left:${(e.clientX - edge.left) / zoom}px;top:${(e.clientY - edge.top) / zoom}px">${heart({ eaten: true }, 128)}</span>`);
    el.append(pop);
    setTimeout(() => { pop.innerHTML = heart({ eaten: true, cut: "chomped" }, 128); }, still() ? 0 : BITES);
    setTimeout(() => pop.remove(), POPS);
  }
}
