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
import { owned } from "../menu/menu-card.js";
import { ChompMark } from "./chomp-mark.js";
import { popHeart } from "./like-pop.js";
import { want, wantSlip } from "../kitchen/want.js";
import { heads } from "../kitchen/ticket.js";
import { ticketFor, list } from "../world/orders.js";
import { confirmed } from "../world/company.js";

export class DishPage {
  constructor(dish) {
    this.dish = dish;
    this.slot = make(`<article class="page" data-dish="${dish.id}"><div class="leaf cloth" style="--cloth:${world.cloth(dish.who)}"></div></article>`);
    this.el = this.slot.firstElementChild;
  }
  isFront() { return app.dishInFront === this.dish.id && app.tab === "feed" && !app.isWhole; }
  get about() {
    const { dish } = this;
    if (dish.madeFor?.includes("me")) return `at ${world.name(dish.who)}'s until 11`;
    return dish.madeFor && !dish.madeFor.includes("me") ? `made for ${list(dish.madeFor)}` : dish.wishFrom ? `${world.name(dish.wishFrom)}'s idea` : "";
  }
  get nameUp() { return room.footUp; }
  get nameTop() { return PHONE.h - this.nameUp - laid(this.dish.name, room.nameWide).height; }

  mount() {
    if (this.stage) return;
    const { dish } = this;
    this.stage = new Stage(dish, this);
    this.el.append(this.stage.mess.el, this.stage.world);
    this.lay();
    this.el.append(
      make(`<header class="by" style="top:${PHONE.top + 54}px"><button type="button" class="whose" data-tap="profile" aria-label="See ${esc(owned(dish.who))} kitchen"><span class="cook">${chefHead(dish.who, 38)}</span><span class="who"><b>${esc(world.name(dish.who))}</b><i></i></span></button></header>`),
      make(`<div class="named" style="bottom:${this.nameUp}px">${giantName(dish.name, room.nameWide)}</div>`),
      this.stage.people, make('<div class="timecard" hidden data-tap="away"></div>'),
      make('<footer class="foot"><button type="button" class="newest" data-tap="words"></button><span class="fans"></span><span class="wants"></span><span class="marked"></span></footer>')
    );
    this.mark = new ChompMark(dish);
    this.el.querySelector(".marked").append(this.mark.el);
    this.wire();
    this.update();
  }

  lay() {
    laidOut(this.dish).forEach((thing, i) => {
      if (this.el.querySelector(`.thing[data-i="${i}"]`)) return;
      const spot = room.spot(thing), [w, h] = thingBox(thing);
      this.stage.world.after(make(`<button type="button" class="thing" data-tap="closer" data-i="${i}" aria-label="See the ${esc(thingName(thing))} closer" style="left:${spot.x - w / 2}px;top:${spot.y - h / 2}px;transform:rotate(${thing.turn}deg) scale(${room.unit})">${thingHtml(thing)}</button>`));
    });
  }

  unmount() {
    if (!this.stage) return;
    this.stage.clearAway();
    this.mark.stop();
    this.stage = null;
    this.el.replaceChildren();
  }

  update() {
    if (!this.stage) return;
    const { dish } = this, $ = (q) => this.el.querySelector(q), lines = world.lines(dish), last = newest(dish);
    this.el.classList.toggle("short", room.isShort);
    this.lay();
    this.stage.serve();
    this.stage.mess.lay(this.nameTop, app.isDark);
    this.mark.update();
    this.el.style.setProperty("--cloth", world.cloth(dish.who));
    const mine = dish.who === "me", passed = dish.passes.includes("me"), asks = app.mouthFull === dish.id;
    const ticket = mine && ticketFor(dish);
    $(".marked").hidden = mine;
    $(".whose .who b").textContent = [dish.who, ...confirmed(dish)].length > 1 ? list([dish.who, ...confirmed(dish)]) : world.name(dish.who);
    $(".whose .who i").innerHTML = `${clock(dish)}${this.about ? ` · <span class="madefor">${esc(this.about)}</span>` : ""}`;
    $(".wants").innerHTML = !mine ? wantSlip(dish) : ticket ? `<button type="button" class="wantedby" data-tap="kitchen" aria-label="${ticket.who.length} want this, see your kitchen">${heads(ticket.who, 26)}want it</button>` : "";
    const crew = confirmed(dish), fans = crew.length ? dish.bites.filter((who) => !crew.includes(who) && who !== dish.who && world.isShown(who)) : [];
    $(".fans").innerHTML = fans.length ? `${heads(fans, 27)}<i>liked it</i>` : "";
    $(".fans").setAttribute("aria-label", fans.length ? `${list(fans)} liked it` : "");
    $(".foot").classList.toggle("invited", !mine && !!dish.madeFor?.includes("me") && !dish.isComing);
    $(".newest").classList.toggle("glow", asks);
    $(".newest").setAttribute("aria-label", lines.length ? `Open the conversation, ${lines.length} comments` : "Start the conversation");
    $(".newest").innerHTML = asks ? `${chefHead("me", 30)}<span><b>${passed ? "What's wrong with it?" : "How was it?"}</b></span>${icon("mic", 20)}` : last ? `${chefHead(last.who, 30)}<span>${esc(said(last))}</span><i>${icon("talk", 19)}${lines.length || 1}</i>` : `<span>${mine ? "No comments yet" : "Say something"}</span>${mine ? "" : icon("mic", 20)}`;
  }
  show() { this.update(); }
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
        words: () => { const asks = app.mouthFull === dish.id; app.openComments(dish, { speaks: asks }); },
        want: (_, button) => want(dish, button, this.el.querySelector(".cook")),
        kitchen: () => app.go("you"),
        profile: () => app.openProfile(dish.who),
        away: () => this.card(null)
      });
    }
    let tapped = 0, held = 0, wasHeld = false;
    stage.world.addEventListener("pointerdown", () => { wasHeld = false; held = setTimeout(() => { wasHeld = true; app.openComments(dish); }, 520); });
    for (const kind of ["pointerup", "pointercancel", "pointerleave", "pointermove"]) stage.world.addEventListener(kind, (e) => { if (kind !== "pointermove" || Math.abs(e.movementX) + Math.abs(e.movementY) > 5) clearTimeout(held); });
    stage.world.addEventListener("click", (e) => {
      if (wasHeld) return;
      if (tapped) { clearTimeout(tapped); tapped = 0; if (dish.who !== "me") popHeart(this.el, e); return app.chomp(dish); }
      tapped = setTimeout(() => { tapped = 0; this.stage?.replay(); }, 280);
    });
    stage.world.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  tick(dt, now) { this.stage?.tick(dt, now); }
}
