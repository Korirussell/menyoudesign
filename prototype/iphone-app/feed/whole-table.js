import { make, esc, still, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { cleanSvg } from "../core/plates.js";
import { world } from "../world/world.js";
import { PHONE, MIDDLE, room } from "./room.js";
import { seat } from "./seating.js";
import { giantName } from "./giant-name.js";
import { thingHtml, thingBox } from "./things.js";
import { clock } from "./tally.js";
import { outline } from "./bites.js";
import { isFrench } from "../core/look.js";
import { frenchCarte } from "./french-carte.js";
import { underDish } from "./under-dish.js";

const HALF = 0.5, TALL = 283, SKY = 50, PLATE = { x: 195, y: 338 };

function tile(dish) {
  const guests = world.guests(dish).map((who) => ({ who, chair: world.chair(who) })), seats = seat(guests, dish), clean = world.isClean(dish), scale = dish.things.length ? 0.94 : 1.02, at = `left:${PLATE.x - MIDDLE.x}px;top:${PLATE.y - MIDDLE.y}px;transform:scale(${scale});transform-origin:${MIDDLE.x}px ${MIDDLE.y}px`;
  const food = clean ? `<div class="clean">${cleanSvg({ gold: world.heats(dish).some((h) => h.clean && world.gold(h.group)?.dish === dish), dregs: dish.isDrink ? outline(dish).sauce : null })}</div>` : `${underDish(dish)}<img class="${dish.isCut ? "cut" : "whole"}" src="${dish.photo}" alt="">`;
  return `<button type="button" class="tile cloth" data-tap="pick" data-dish="${dish.id}" style="--cloth:${world.cloth(dish.who)}" aria-label="${esc(dish.name)}, by ${esc(world.name(dish.who))}"><span class="mini"><span class="stage" style="${at}">${food}${guests.map(({ who }) => { const s = seats[who]; return `<span class="sat" style="left:${MIDDLE.x + s.x - 32}px;top:${MIDDLE.y + s.y - 31}px;transform:rotate(${(s.x / 167) * 9}deg) scale(${s.size})">${chefHead(who, 64)}</span>`; }).join("")}</span>
    ${dish.things.map((t) => { const [w, h] = thingBox(t); return `<span class="thing" style="left:${PLATE.x + t.x * 300 - w / 2}px;top:${PLATE.y + t.y * 300 - h / 2}px;transform:rotate(${t.turn}deg)">${thingHtml(t)}</span>`; }).join("")}
    <span class="when">${chefHead(dish.who, 58)}<b>${clock(dish)}</b></span><span class="named" style="top:548px">${giantName(dish.name, 360, "span")}</span></span></button>`;
}

export class WholeTable {
  constructor(feed) {
    this.feed = feed;
    this.el = make('<section class="whole" aria-label="The whole table" hidden></section>');
    onTap(this.el, { pick: ({ dish }) => this.close(dish) });
  }
  spotOf(dish) {
    const i = Math.max(0, world.feed.findIndex((d) => d.id === dish)), x = (i % 2) * 195 + PLATE.x * HALF, y = PHONE.top + 51 + Math.floor(i / 2) * TALL + (PLATE.y - SKY) * HALF;
    return { x, y };
  }
  near(dish) {
    const spot = this.spotOf(dish), zoom = 2 * room.unit;
    return `translate(${room.middle.x - spot.x * zoom}px,${room.middle.y - (spot.y - this.el.scrollTop) * zoom}px) scale(${zoom})`;
  }
  open() {
    const front = app.dishInFront || world.feed[0]?.id;
    if (!world.feed.length) return;
    app.hush();
    app.isWhole = true;
    if (isFrench) return this.openCarte();
    this.el.innerHTML = world.feed.map(tile).join("");
    this.el.hidden = false;
    this.el.scrollTop = this.spotOf(front).y - PHONE.h / 2;
    this.el.style.transition = "none";
    this.el.style.transform = this.near(front);
    this.el.offsetWidth;
    this.el.style.transition = still() ? "none" : "";
    this.el.style.transform = "none";
    app.redraw();
  }
  openCarte() {
    this.el.innerHTML = frenchCarte();
    this.el.hidden = false;
    this.el.scrollTop = 0;
    app.redraw();
  }
  close(dish = isFrench ? app.dishInFront : this.closest()) {
    if (this.leaving || this.el.hidden) return;
    this.leaving = true;
    this.feed.jumpTo(dish);
    if (!isFrench) this.el.style.transform = this.near(dish);
    this.el.classList.add("leaving");
    setTimeout(() => {
      this.leaving = false;
      this.el.hidden = true;
      this.el.classList.remove("leaving");
      this.el.replaceChildren();
      app.isWhole = false;
      app.redraw();
    }, still() ? 0 : isFrench ? 260 : 460);
  }
  closest() {
    const y = this.el.scrollTop + room.middle.y;
    return world.feed.map((d) => ({ id: d.id, far: Math.hypot(this.spotOf(d.id).x - 195, this.spotOf(d.id).y - y) })).sort((a, b) => a.far - b.far)[0]?.id;
  }
}
