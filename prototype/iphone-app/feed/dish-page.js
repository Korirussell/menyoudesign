import { make, esc, loose, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { Stage } from "./stage.js";
import { PHONE, laidOut, room } from "./room.js";
import { giantName, laid } from "./giant-name.js";
import { isFrench } from "../core/look.js";
import { frenchPage, drawFrench } from "./french-page.js";
import { thingHtml, thingName, thingBox, BIGGER } from "./things.js";
import { tally, clock, newest, said, took, spoken } from "./tally.js";
import { ChompMark } from "./chomp-mark.js";
import { LikeHint } from "./like-hint.js";
import { speakUp } from "../comments/speak-up.js";
import { moreMenu } from "../comments/more-menu.js";

export class DishPage {
  constructor(dish) {
    this.dish = dish;
    this.slot = make(`<article class="page" data-dish="${dish.id}"><div class="leaf cloth" style="--cloth:${world.cloth(dish.who)}${isFrench ? `;--print:${world.ink(dish.who)}` : ""}"></div></article>`);
    this.el = this.slot.firstElementChild;
  }
  isFront() { return app.dishInFront === this.dish.id && app.tab === "feed" && !app.isWhole; }
  get nameUp() { return isFrench ? room.footUp : this.dish.who === "me" ? 197 : room.footUp; }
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
    if (isFrench) this.el.append(...frenchPage(this));
    else this.el.append(
      make(`<header class="by" style="top:${PHONE.top + 54}px"><span class="cook">${chefHead(dish.who, 38)}</span><span class="who"><b>${esc(world.name(dish.who))}</b><i>${clock(dish)}${dish.homemade && !dish.things.some((t) => t.kind === "place" && t.name !== "homemade") ? " · homemade" : ""}</i><i class="race"></i></span><button type="button" class="more" data-tap="more" aria-label="${dish.who === "me" ? "Your dish" : "Report or hide this dish"}">${icon("more")}</button></header>`),
      make(`<div class="named" style="bottom:${this.nameUp}px">${giantName(dish.name, room.nameWide)}</div>`),
      this.stage.people, make('<div class="timecard" hidden data-tap="away"></div>'),
      make(`<footer class="foot"><div class="acts"><span class="marked"></span><b class="likes"></b><button type="button" class="words" data-tap="words"></button><span class="tally"></span><button type="button" class="hear" data-tap="hear"></button></div><button type="button" class="newest" data-tap="words"></button>${speakUp("Say something")}</footer>`)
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
    if (isFrench) return drawFrench(this);
    $(".tally").innerHTML = tally(dish).map((line) => `<span>${esc(line)}</span>`).join("");
    $(".tally").classList.toggle("many", tally(dish).length > 1);
    $(".words").innerHTML = `${icon("talk", 27)}<b>${lines.length || ""}</b>`;
    $(".words").setAttribute("aria-label", lines.length ? `${lines.length} comments` : "no comments yet");
    $(".race").textContent = tally(dish).join(" · ");
    $(".likes").textContent = dish.bites.length || "";
    $(".likes").setAttribute("aria-label", `${dish.bites.length} likes`);
    $(".speakup").hidden = dish.who === "me";
    $(".speakup").classList.toggle("glow", app.mouthFull === dish.id);
    this.hint.update();
    $(".hear").hidden = !dish.reviews.length && !dish.story;
    this.talking(this.stage.isTalking);
    $(".newest").innerHTML = last ? `${chefHead(last.who, 30)}<span><b>${esc(world.name(last.who))}</b>&nbsp; ${last.voice ? icon("mic", 15) : ""}${esc(said(last))}</span><i>${lines.length > 1 ? `See all ${lines.length}` : "Open"}</i>` : `<span>${dish.who === "me" ? "No comments yet" : "No comments yet. Yours could be first"}</span>`;
  }
  show() { this.update(); }
  talking(on) { if (isFrench) return void this.el.classList.toggle("talks", on); const button = this.el.querySelector(".hear"); if (button) { button.innerHTML = icon(on ? "stop" : "play", 26); button.setAttribute("aria-label", on ? "Stop" : "Hear everyone"); } }
  hostOut(on) { this.el.querySelector(".cook")?.classList.toggle("out", on); }

  card(heat) {
    const box = this.el.querySelector(".timecard");
    if (!box) return;
    clearTimeout(this.carding);
    this.el.classList.toggle("timed", !!heat);
    box.hidden = !heat;
    if (!heat) return;
    const { dish } = this, gold = world.gold(heat.group), isGold = gold?.dish === dish, many = world.groups.length > 1, done = dish.isDrink ? "finished" : "ate", first = dish.bites[0], { number, unit } = took(heat.cleanIn);
    const small = isGold ? (many ? `${heat.name}'s fastest this week` : "fastest plate this week") : many ? `${heat.name} ${done} it in` : dish.isDrink ? "finished in" : "eaten in";
    const more = isGold ? (world.beaten[heat.group] ? `The old best was ${spoken(world.beaten[heat.group])}. ` : "") + "It stays gold until somebody beats it." : `${gold ? `This week's gold is ${spoken(gold.seconds)}. ` : ""}${first === "me" ? "You" : world.name(first)} got the first ${dish.isDrink ? "sip" : "chomp"}.`;
    box.innerHTML = `<b>${esc(loose(small))}</b><p class="giant"><span>${number}</span><em>${unit}</em></p><i>${esc(more)}</i>`;
    this.carding = setTimeout(() => this.card(null), 5200);
  }

  closer(i) {
    const { dish } = this, thing = dish.things[i], spot = room.spot(thing), [w, h] = thingBox(thing), photo = thing.kind === "photo", mid = PHONE.h * (photo ? 0.385 : 0.45), mine = dish.who === "me";
    app.hush();
    const box = make(`<div class="closer${photo ? " photo" : ""}" role="dialog" aria-label="${esc(thingName(thing))}"><button type="button" class="shade" data-tap="down" aria-label="Put it back"></button><span class="lifted" style="left:${195 - w / 2}px;top:${mid - h / 2}px;transform:translate(${spot.x - 195}px,${spot.y - mid}px) rotate(${thing.turn}deg)">${thingHtml(thing)}</span>${photo ? `<div class="note" style="top:${mid + (h / 2) * BIGGER.photo + 24}px"><p>Only people in your groups can see this photo</p><button type="button" data-tap="off">${mine ? "Take it off the table" : "Ask to take this photo down"}</button></div>` : ""}</div>`);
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
        words: () => app.openComments(dish),
        speak: () => app.openComments(dish, { speaks: true }),
        type: () => app.openComments(dish, { writes: true }),
        hear: () => this.stage.hearEveryone(),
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
