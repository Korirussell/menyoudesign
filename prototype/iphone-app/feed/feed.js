import { make, onTap, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { DishPage } from "./dish-page.js";
import { DailyMenu } from "../menu/daily-menu.js";
import { BeadChain } from "./bead-chain.js";
import { giantName } from "./giant-name.js";
import { PHONE } from "./room.js";
import { swipes } from "./swipes.js";

export class Feed {
  constructor() {
    this.el = make(`<section class="screen feed"><div class="pages"></div><header class="top" style="padding-top:${PHONE.top + 5}px"><span class="wordmark" aria-label="MenYou">menyou</span></header><button type="button" class="door" data-tap="friends" style="top:${PHONE.top}px"></button></section>`);
    this.scroller = this.el.querySelector(".pages");
    this.whole = new DailyMenu(this);
    this.cord = new BeadChain(() => app.setDark(!app.isDark));
    this.el.querySelector(".top").before(this.whole.el);
    this.el.append(this.cord.el);
    this.pages = {};
    this.rows = {};
    this.moved = 0;
    this.scroller.addEventListener("scroll", () => { this.moved = performance.now(); }, { passive: true, capture: true });
    swipes(this);
    onTap(this.el, { friends: () => app.go("friends") });
    const KEYS = { ArrowDown: [1, 0], ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
    addEventListener("keydown", (e) => { const by = KEYS[e.key]; if (!by || app.feed !== this || app.isBusy() || app.isWhole) return; e.preventDefault(); this.step(...by); });
    app.stopTalking = () => { for (const page of Object.values(this.pages)) if (page.stage?.isTalking) page.stage.stop(); };
  }

  placeOf(id) {
    const menus = world.menus, row = menus.findIndex((m) => m.dishes.some((d) => d.id === id));
    return row < 0 ? null : { row, col: menus[row].dishes.findIndex((d) => d.id === id), who: menus[row].who };
  }
  move({ row, col, who }, behavior) {
    this.rows[who].scrollTo({ left: col * PHONE.w, behavior });
    this.scroller.scrollTo({ top: row * PHONE.h, behavior });
  }
  turnTo(id) { const place = this.placeOf(id); if (place) this.move(place, still() ? "auto" : "smooth"); }
  step(down, right) {
    const menus = world.menus, at = this.placeOf(app.dishInFront), menu = menus[at?.row + down];
    if (!menu) return;
    const dish = down ? menu.dishes[this.colOf(menu.who)] : menu.dishes[at.col + right];
    if (dish) this.turnTo(dish.id);
  }
  jumpTo(id) {
    const place = this.placeOf(id);
    if (!place) return;
    this.move(place, "instant");
    app.dishInFront = id;
    this.near();
  }
  colOf(who) { return Math.round((this.rows[who]?.scrollLeft || 0) / PHONE.w); }
  get front() { return this.pages[app.dishInFront]; }

  render() {
    const { menus, feed } = world, held = app.dishInFront;
    this.el.querySelector(".empty")?.remove();
    for (const id in this.pages) if (!feed.includes(this.pages[id].dish)) { this.pages[id].unmount(); this.pages[id].slot.remove(); delete this.pages[id]; }
    for (const who in this.rows) if (!menus.some((m) => m.who === who)) { this.rows[who].remove(); delete this.rows[who]; }
    menus.forEach(({ who, dishes }, i) => {
      const row = (this.rows[who] ||= make(`<section class="row" data-who="${who}"></section>`));
      if (this.scroller.children[i] !== row) this.scroller.insertBefore(row, this.scroller.children[i] || null);
      dishes.forEach((dish, k) => { const { slot } = (this.pages[dish.id] ||= new DishPage(dish)); if (row.children[k] !== slot) row.insertBefore(slot, row.children[k] || null); });
    });
    if (!feed.length) {
      const alone = !world.friends.length;
      this.scroller.append(make(`<article class="page cloth empty" style="--cloth:${world.cloth("me")}"><div>${giantName(alone ? "Nobody's eating yet" : "Nothing on the menu yet", 330)}<p>${alone ? "Add a friend and their food shows up here." : "Yours could be the first."}</p>${alone ? '<button type="button" class="pill main" data-tap="friends">Find friends</button>' : ""}</div></article>`));
    }
    const place = this.placeOf(held);
    if (place) this.move(place, "instant"); else app.dishInFront = feed[0]?.id ?? null;
    this.near();
    for (const page of Object.values(this.pages)) page.count();
    this.door();
  }

  door() {
    const friends = world.friends.filter(world.isShown).slice(0, 3), waiting = world.asks.length;
    this.el.querySelector(".door").innerHTML = (friends.length ? `<span class="heads">${friends.map((who) => chefHead(who, 27)).join("")}</span>` : "<b>Add friends</b>") + (waiting ? `<i>${waiting}</i>` : "");
    this.el.querySelector(".door").setAttribute("aria-label", waiting ? `Friends, ${waiting} waiting` : "Friends");
  }

  near() {
    const { menus } = world, now = this.placeOf(app.dishInFront) || { row: 0, col: 0 };
    menus.forEach(({ who, dishes }, row) => {
      const col = row === now.row ? now.col : this.colOf(who);
      dishes.forEach((dish, k) => { const page = this.pages[dish.id], reach = row === now.row ? 1 : 0; if (page) Math.abs(row - now.row) <= 1 && Math.abs(k - col) <= reach ? page.mount() : page.unmount(); });
    });
  }

  update(id) { if (id) this.pages[id]?.update(); else for (const page of Object.values(this.pages)) page.update(); }

  tick(dt, now) {
    if (app.tab !== "feed" || app.isCovered) return;
    this.cord.tick(dt);
    if (app.isWhole && !this.whole.leaving) return;
    const { menus } = world, down = this.scroller.scrollTop / PHONE.h, across = Object.fromEntries(menus.map(({ who }) => [who, this.rows[who].scrollLeft / PHONE.w]));
    const menu = menus[Math.max(0, Math.min(menus.length - 1, Math.round(down)))], dish = menu?.dishes[Math.min(menu.dishes.length - 1, Math.round(across[menu.who]))];
    if (dish && dish.id !== app.dishInFront) {
      app.dishInFront = dish.id;
      clearTimeout(this.nearing);
      this.nearing = setTimeout(() => this.near(), 120);
    }
    const isStill = performance.now() - this.moved > 90;
    menus.forEach(({ who, dishes }, row) => dishes.forEach((d, col) => {
      const page = this.pages[d.id], off = Math.max(Math.abs(row - down), Math.abs(col - across[who]));
      if (!page?.stage) return;
      if (off < 1) page.tick(dt, now);
      if (off < 0.1 && isStill && !app.isBusy()) page.stage.arrive();
      else if (off > 0.45) off > 0.97 ? page.stage.clearAway() : page.stage.leave();
    }));
  }
}
