import { make, esc, loose, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { Stage } from "./stage.js";
import { PHONE, laidOut, room } from "./room.js";
import { giantName, laid } from "./giant-name.js";
import { thingHtml, thingName, thingBox, BIGGER } from "./things.js";
import { clock, newest, said, took, spoken } from "./tally.js";
import { rowSpots } from "./seating.js";
import { course } from "../menu/course.js";
import { owned } from "../menu/menu-card.js";
import { ChompMark } from "./chomp-mark.js";
import { LikeHint } from "./like-hint.js";
import { moreMenu } from "../comments/more-menu.js";

export class DishPage {
  constructor(dish) {
    this.dish = dish;
    this.slot = make(`<article class="page" data-dish="${dish.id}"><div class="leaf cloth" style="--cloth:${world.cloth(dish.who)}"></div></article>`);
    this.el = this.slot.firstElementChild;
  }
  isFront() { return app.dishInFront === this.dish.id && app.tab === "feed" && !app.isWhole; }
  get nameUp() { return room.footUp; }
  get nameTop() { return PHONE.h - this.nameUp - laid(this.dish.name, room.nameWide).height; }

  mount() {
    if (this.stage) return;
    const { dish } = this;
    this.stage = new Stage(dish, this);
    this.el.append(this.stage.mess.el, this.stage.world);
    for (const thing of laidOut(dish)) {
      const i = dish.things.indexOf(thing);
      const spot = room.spot(thing), [w, h] = thingBox(thing);
      this.el.append(make(`<button type="button" class="thing" data-tap="closer" data-i="${i}" aria-label="See the ${esc(thingName(thing))} closer" style="left:${spot.x - w / 2}px;top:${spot.y - h / 2}px;transform:rotate(${thing.turn}deg) scale(${room.unit})">${thingHtml(thing)}</button>`));
    }
    this.el.append(
      make(`<header class="by" style="top:${PHONE.top + 54}px"><button type="button" class="whose" data-tap="profile" aria-label="See ${esc(owned(dish.who))} menu"><span class="cook">${chefHead(dish.who, 38)}</span><span class="who"><b>${esc(owned(dish.who))} menyou</b><i>${course(dish)}, ${clock(dish)}${dish.homemade && !dish.things.some((t) => t.kind === "place" && t.name !== "homemade") ? " · homemade" : ""}</i></span></button><button type="button" class="more" data-tap="more" aria-label="${dish.who === "me" ? "Your dish" : "Report or hide this dish"}">${icon("more")}</button></header>`),
      make(`<nav class="pips" style="top:${PHONE.top + 99}px"></nav>`),
      make('<button type="button" class="aside back" data-tap="turn" aria-label="The dish before"></button>'), make('<button type="button" class="aside next" data-tap="turn" aria-label="The next dish"></button>'),
      make(`<div class="named" style="bottom:${this.nameUp}px">${giantName(dish.name, room.nameWide)}</div>`),
      make('<div class="eaters"></div>'), this.stage.people, make('<div class="timecard" hidden data-tap="away"></div>'),
      make('<footer class="foot"><button type="button" class="newest" data-tap="words"></button><button type="button" class="nah" data-tap="nah"></button><span class="marked"></span></footer>')
    );
    this.mark = new ChompMark(dish);
    this.hint = new LikeHint(this);
    this.el.querySelector(".marked").append(this.mark.el);
    this.wire();
    this.update();
  }

  unmount() {
    if (!this.stage) return;
    this.stage.clearAway();
    this.mark.stop();
    this.hint.hide();
    this.stage = null;
    this.el.replaceChildren();
  }

  update() {
    if (!this.stage) return;
    const { dish } = this, $ = (q) => this.el.querySelector(q), lines = world.lines(dish), last = newest(dish);
    this.el.classList.toggle("short", room.isShort);
    this.stage.serve();
    this.stage.mess.lay(this.nameTop, app.isDark);
    this.mark.update();
    this.el.style.setProperty("--cloth", world.cloth(dish.who));
    this.drawRow();
    const mine = dish.who === "me", passed = dish.passes.includes("me"), asks = app.mouthFull === dish.id;
    $(".nah").hidden = $(".marked").hidden = mine;
    $(".nah").innerHTML = icon("bleh", 30);
    $(".nah").classList.toggle("on", passed);
    $(".nah").setAttribute("aria-label", passed ? "Take back that it's not for you" : "Not for me");
    $(".nah").setAttribute("aria-pressed", passed);
    $(".newest").classList.toggle("glow", asks);
    $(".newest").setAttribute("aria-label", lines.length ? `Open the conversation, ${lines.length} comments` : "Start the conversation");
    $(".newest").innerHTML = asks ? `${chefHead("me", 30)}<span><b>${passed ? "What's wrong with it?" : "How was it?"}</b></span>${icon("mic", 20)}` : last ? `${chefHead(last.who, 30)}<span><b>${esc(world.name(last.who))}</b>&nbsp; ${esc(said(last))}</span><i>${icon("talk", 19)}${lines.length || 1}</i>` : `<span>${mine ? "No comments yet" : "Say something"}</span>${mine ? "" : icon("mic", 20)}`;
    this.hint.update();
    this.count();
  }
  show() { this.update(); }
  eating(on) { this.el.classList.toggle("feasting", on); }

  drawRow() {
    const { dish } = this, eaters = world.eaters(dish), passers = world.passers(dish), spots = rowSpots(eaters.length), empty = dish.who !== "me" && !eaters.includes("me") && !passers.includes("me") ? eaters.length : -1;
    const at = (x, i) => `left:${x}px;bottom:${room.rowUp}px;--i:${i}`;
    const seats = spots.slice(eaters.length).map((x, i) => (i + eaters.length === empty ? `<button type="button" class="chair yours" data-tap="sit" style="${at(x, i)}" aria-label="Eat it, there's a seat for you">${chefHead("me", 34)}</button>` : `<i class="chair" style="${at(x, i)}"></i>`)).join("");
    this.el.querySelector(".eaters").innerHTML = seats + (passers.length ? `<span class="passers" style="bottom:${room.rowUp}px" aria-label="Not for ${esc(passers.map(world.name).join(", "))}">${passers.slice(0, 3).map((who) => `<button type="button" data-tap="face" data-who="${who}" aria-label="${esc(world.name(who))}, not for them">${chefHead(who, 30)}</button>`).join("")}${icon("bleh", 17)}</span>` : "");
    this.el.querySelector(".eaters").setAttribute("aria-label", `${eaters.length} ate it`);
  }
  count() {
    if (!this.stage) return;
    const list = world.menuOf(this.dish.who), at = list.indexOf(this.dish), pips = this.el.querySelector(".pips");
    pips.hidden = list.length < 2;
    pips.innerHTML = list.map((d, i) => `<button type="button" data-tap="turn" data-id="${d.id}" class="${i === at ? "on" : ""}" aria-label="${esc(d.name)}"></button>`).join("");
    for (const [name, by] of [["back", -1], ["next", 1]]) { const button = this.el.querySelector(`.aside.${name}`), dish = list[at + by]; button.hidden = !dish; if (dish) button.dataset.id = dish.id; button.innerHTML = icon(name === "back" ? "back" : "next", 26); }
  }
  hostOut(on) { this.el.querySelector(".cook")?.classList.toggle("out", on); }

  card(race) {
    const box = this.el.querySelector(".timecard");
    if (!box) return;
    clearTimeout(this.carding);
    this.el.classList.toggle("timed", !!race);
    box.hidden = !race;
    if (!race) return;
    const { number, unit } = took(race.cleanIn);
    box.innerHTML = `<b>${esc(loose("fastest plate this week"))}</b><p class="giant"><span>${number}</span><em>${unit}</em></p><i>${world.beaten ? `The old best was ${spoken(world.beaten)}. ` : ""}It stays gold until somebody beats it.</i>`;
    this.carding = setTimeout(() => this.card(null), 5200);
  }

  closer(i) {
    const { dish } = this, thing = dish.things[i], spot = room.spot(thing), [w, h] = thingBox(thing), photo = thing.kind === "photo", mid = PHONE.h * (photo ? 0.385 : 0.45), mine = dish.who === "me";
    app.hush();
    const box = make(`<div class="closer${photo ? " photo" : ""}" role="dialog" aria-label="${esc(thingName(thing))}"><button type="button" class="shade" data-tap="down" aria-label="Put it back"></button><span class="lifted" style="left:${195 - w / 2}px;top:${mid - h / 2}px;transform:translate(${spot.x - 195}px,${spot.y - mid}px) rotate(${thing.turn}deg)">${thingHtml(thing)}</span>${photo ? `<div class="note" style="top:${mid + (h / 2) * BIGGER.photo + 24}px"><p>Only your friends can see this photo</p><button type="button" data-tap="off">${mine ? "Take it off the table" : "Ask to take this photo down"}</button></div>` : ""}</div>`);
    const lifted = box.querySelector(".lifted"), away = lifted.style.transform;
    const down = () => { box.classList.remove("up"); lifted.style.transform = away; setTimeout(() => box.remove(), 200); };
    onTap(box, {
      down,
      off: () => { down(); dish.things.splice(i, 1); this.unmount(); this.mount(); app.toast(mine ? "It's off the table" : "Asked · it's hidden for you now"); }
    });
    this.el.append(box);
    requestAnimationFrame(() => requestAnimationFrame(() => { box.classList.add("up"); lifted.style.transform = `scale(${BIGGER[thing.kind]})`; }));
  }

  wire() {
    const { dish, stage } = this;
    if (!this.isWired) {
      this.isWired = true;
      onTap(this.el, {
        closer: ({ i }) => this.closer(+i),
        more: () => moreMenu({ kind: "dish", dish }),
        words: () => { const asks = app.mouthFull === dish.id; app.openComments(dish, { speaks: asks }); },
        nah: () => app.pass(dish),
        sit: () => app.chomp(dish),
        profile: () => app.openProfile(dish.who),
        face: ({ who }) => app.openProfile(who),
        turn: ({ id }) => app.feed.turnTo(id),
        away: () => this.card(null)
      });
    }
    let tapped = 0, held = 0, wasHeld = false;
    stage.world.addEventListener("pointerdown", () => { wasHeld = false; held = setTimeout(() => { wasHeld = true; app.openComments(dish); }, 520); });
    for (const kind of ["pointerup", "pointercancel", "pointerleave", "pointermove"]) stage.world.addEventListener(kind, (e) => { if (kind !== "pointermove" || Math.abs(e.movementX) + Math.abs(e.movementY) > 5) clearTimeout(held); });
    stage.world.addEventListener("click", (e) => {
      if (wasHeld) return;
      if (tapped) { clearTimeout(tapped); tapped = 0; this.hint.liked(e); return app.chomp(dish); }
      tapped = setTimeout(() => { tapped = 0; this.stage?.replay(); }, 280);
    });
    stage.world.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  tick(dt, now) { this.stage?.tick(dt, now); }
}
