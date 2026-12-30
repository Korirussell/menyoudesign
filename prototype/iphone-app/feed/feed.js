import { make, esc, onTap, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { DishPage } from "./dish-page.js";
import { WholeTable } from "./whole-table.js";
import { BeadChain } from "./bead-chain.js";
import { giantName } from "./giant-name.js";
import { PHONE } from "./room.js";
import { swipes } from "./swipes.js";
import { isFrench } from "../core/look.js";

const REACH = 1;

export class Feed {
  constructor() {
    this.el = make(`<section class="screen feed"><div class="pages"></div><header class="top" style="padding-top:${PHONE.top + 5}px"><span class="wordmark" aria-label="MenYou">${isFrench ? "MenYou" : "menyou"}</span></header><button type="button" class="door" data-tap="friends" style="top:${PHONE.top}px"></button></section>`);
    this.scroller = this.el.querySelector(".pages");
    this.whole = new WholeTable(this);
    this.cord = new BeadChain(() => app.setDark(!app.isDark));
    this.el.querySelector(".top").before(this.whole.el);
    this.el.append(this.cord.el);
    this.pages = {};
    this.moved = 0;
    this.scroller.addEventListener("scroll", () => { this.moved = performance.now(); }, { passive: true });
    swipes(this);
    onTap(this.el, { friends: () => app.go("friends") });
    this.el.addEventListener("keydown", (e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); this.step(e.key === "ArrowDown" ? 1 : -1); } });
    app.stopTalking = () => { for (const page of Object.values(this.pages)) if (page.stage?.isTalking) page.stage.stop(); };
  }

  step(by) { const list = world.feed, i = list.findIndex((d) => d.id === app.dishInFront) + by; if (list[i]) this.scroller.scrollTo({ top: i * PHONE.h, behavior: still() ? "auto" : "smooth" }); }
  turnTo(id) { const i = world.feed.findIndex((d) => d.id === id); if (i >= 0) this.scroller.scrollTo({ top: i * PHONE.h, behavior: still() ? "auto" : "smooth" }); }
  jumpTo(id) {
    const i = world.feed.findIndex((d) => d.id === id);
    if (i < 0) return;
    this.scroller.scrollTo({ top: i * PHONE.h, behavior: "instant" });
    app.dishInFront = id;
    app.onFront?.(world.dish(id));
    this.near();
  }
  get front() { return this.pages[app.dishInFront]; }

  render() {
    const list = world.feed, held = app.dishInFront, before = this.scroller.scrollTop % PHONE.h;
    this.el.querySelector(".empty")?.remove();
    for (const id in this.pages) if (!list.some((d) => d.id === id)) { this.pages[id].unmount(); this.pages[id].slot.remove(); delete this.pages[id]; }
    list.forEach((dish, i) => {
      if (this.pages[dish.id] && this.pages[dish.id].dish !== dish) { this.pages[dish.id].unmount(); this.pages[dish.id].slot.remove(); delete this.pages[dish.id]; }
      const page = (this.pages[dish.id] ||= new DishPage(dish));
      if (this.scroller.children[i] !== page.slot) this.scroller.insertBefore(page.slot, this.scroller.children[i] || null);
    });
    if (!list.length) {
      const alone = !world.friends.length;
      this.scroller.append(make(`<article class="page cloth empty" style="--cloth:${world.cloth("me")}"><div>${giantName(alone ? "Nobody's eating yet" : "Nothing on the table yet", 330)}<p>${alone ? "Add a friend and their food shows up here. No code, no group needed." : "Yours could be the first."}</p>${alone ? '<button type="button" class="pill main" data-tap="friends">Find friends</button>' : ""}</div></article>`));
    }
    const at = list.findIndex((d) => d.id === held);
    if (at >= 0) this.scroller.scrollTo({ top: at * PHONE.h + before, behavior: "instant" });
    else app.dishInFront = list[0]?.id ?? null;
    this.near();
    this.door();
  }

  door() {
    const friends = world.friends.filter(world.isShown).slice(0, 3), waiting = world.asks.length + world.invites.length;
    this.el.querySelector(".door").innerHTML = (friends.length ? `<span class="heads">${friends.map((who) => chefHead(who, 27)).join("")}</span>` : "<b>Add friends</b>") + (waiting ? `<i>${waiting}</i>` : "");
    this.el.querySelector(".door").setAttribute("aria-label", waiting ? `Friends, ${waiting} waiting` : "Friends");
  }

  near() {
    const list = world.feed, now = Math.max(0, list.findIndex((d) => d.id === app.dishInFront));
    list.forEach((dish, i) => { const page = this.pages[dish.id]; if (page) Math.abs(i - now) <= REACH ? page.mount() : page.unmount(); });
  }

  update(id) { if (id) this.pages[id]?.update(); else for (const page of Object.values(this.pages)) page.update(); }

  tick(dt, now) {
    if (app.tab !== "feed" || app.isCovered) return;
    this.cord.tick(dt);
    if (app.isWhole && !this.whole.leaving) return;
    const place = this.scroller.scrollTop / PHONE.h, list = world.feed, at = Math.max(0, Math.min(list.length - 1, Math.round(place))), dish = list[at];
    if (dish && dish.id !== app.dishInFront) {
      app.dishInFront = dish.id;
      app.onFront?.(dish);
      clearTimeout(this.nearing);
      this.nearing = setTimeout(() => this.near(), 120);
    }
    const isStill = performance.now() - this.moved > 90;
    list.forEach((d, i) => {
      const page = this.pages[d.id], off = Math.abs(i - place);
      if (!page?.stage) return;
      if (off < 1) page.tick(dt, now);
      if (off < 0.1 && isStill && !app.isBusy()) page.stage.arrive();
      else if (off > 0.45) off > 0.97 ? page.stage.clearAway() : page.stage.leave();
    });
  }
}
