import { make, esc, onTap, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { title } from "../core/sheets.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { recorded } from "../voice/speaker.js";
import { wave, playNote, forgetNote, placeIn, scrubs, tapPlay } from "./notes.js";

const MOST = 2, LAST_WORDS = 0.25, SHORTEST = 0.6, SMALLEST = 0.76, WRAPPING = 0.08, SIZE = 221, LINE = 13, R = (SIZE - LINE) / 2, ROUND = 2 * Math.PI * R, GAP = 0.006;
const STAND_IN = "ok so I walked in and I was not ready for this at all, look at it, look at the cheese, I am telling everybody about this, nobody move, nobody touch it until I get a fork";

const arc = (name, from, to) => `<circle class="${name}" cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R}" fill="none" stroke-width="${LINE}" transform="rotate(-90 ${SIZE / 2} ${SIZE / 2})" stroke-dasharray="${Math.max(0, (to - from) * ROUND).toFixed(2)} ${ROUND.toFixed(2)}" stroke-dashoffset="${(-(from + GAP) * ROUND).toFixed(2)}"/>`;
const ring = () => `<div class="ring"><svg viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true"><circle class="disc" cx="${SIZE / 2}" cy="${SIZE / 2}" r="90"/>${arc("slow", 0, 0.5 - 2 * GAP)}${arc("fast", 0.5, 1 - 2 * GAP)}${arc("slowdone", 0, 0)}${arc("fastdone", 0.5, 0.5)}</svg><span class="face">${chefHead("me", 104, { talks: "tape" })}</span></div>`;

export class Recorder {
  constructor(host, { isStory = false, send, closed }) {
    Object.assign(this, { isStory, send, closed, limit: isStory ? 8 : 5, stage: "ready", hint: null });
    this.el = make(`<section class="recorder cloth" role="dialog" aria-label="${isStory ? "tell the story" : "say it out loud"}" style="--cloth:${world.cloth("me")}"></section>`);
    host.append(this.el);
    onTap(this.el, {
      off: () => this.close(), record: () => this.start(), stop: () => this.stop(), redo: () => this.redo(),
      send: () => { const { note } = this; this.close(); this.send(note); },
      play: () => tapPlay("tape", this.note)
    });
    scrubs(this.el, () => this.note);
    this.draw();
  }

  close() { cancelAnimationFrame(this.frame); app.hush(); forgetNote("tape"); this.stage = "gone"; this.el.remove(); this.closed?.(); }
  count(at) { return Math.max(1, Math.ceil(at < this.limit ? this.limit - at : this.limit * MOST - at)); }
  line(at) {
    if (at < this.limit) return this.count(at) <= 2 ? "about to get squeaky" : "your normal voice";
    return this.count(at) <= 3 ? "wrap it up, it stops by itself" : `squeaky now, ${(at / this.limit).toFixed(1)}x`;
  }

  draw() {
    const { limit, note } = this, squeezed = note?.rate > 1.03, sec = (n) => n.toFixed(1);
    const below = this.stage === "hearing"
      ? `<div class="waves">${wave("tape", note, { count: 34, height: 60 })}</div><p class="hint${squeezed ? " deep" : ""}">${this.stoppedItself ? "time! " : ""}${squeezed ? `${sec(note.talked)} seconds squeezed into ${sec(note.ms / 1000)}. Drag the wave.` : "your normal voice. Drag the wave to jump."}</p>`
      : `<b class="number">${limit}</b><p class="hint">${esc(this.hint || `${limit} seconds in your normal voice. Keep going and it gets squeaky.`)}</p>`;
    const buttons = this.stage === "hearing" ? `<button type="button" class="redo" data-tap="redo">Redo</button><button type="button" class="send" data-tap="send">${this.isStory ? "Add to dish" : "Send"}</button>` : this.stage === "talking" ? `<button type="button" class="tape" data-tap="stop" aria-label="Stop recording">${icon("stop", 32)}</button>` : `<button type="button" class="tape" data-tap="record" aria-label="Record">${icon("mic", 32)}</button>`;
    this.el.innerHTML = `<div class="head">${title(this.isStory ? "tell the story" : "say it out loud")}<button type="button" class="round" data-tap="off" aria-label="Close the recorder">${icon("close", 20)}</button></div><div class="middle">${ring()}<div class="below">${below}</div></div><div class="buttons">${buttons}</div>`;
    this.fill(0);
    if (note) this.shrink(note.rate);
  }
  fill(done) {
    const part = (name, from, to) => this.el.querySelector(name)?.setAttribute("stroke-dasharray", `${Math.max(0, (to - from) * ROUND).toFixed(2)} ${ROUND.toFixed(2)}`);
    part(".slowdone", 0, Math.min(0.5 - 2 * GAP, done - GAP));
    part(".fastdone", 0.5, Math.min(1 - 2 * GAP, done - GAP));
  }
  shrink(rate) { this.el.querySelector(".face").style.transform = `scale(${still() ? 1 : 1 - (1 - SMALLEST) * Math.min(1, Math.max(0, rate - 1))})`; }

  start() {
    app.hush();
    forgetNote("tape");
    Object.assign(this, { stage: "talking", note: null, hint: null, stoppedItself: false, began: performance.now(), told: null });
    this.draw();
    const step = () => {
      if (this.stage !== "talking") return;
      const at = (performance.now() - this.began) / 1000;
      if (at >= this.limit * MOST - LAST_WORDS) { this.stoppedItself = true; return this.stop(); }
      this.follow(at);
      this.frame = requestAnimationFrame(step);
    };
    step();
  }
  follow(at) {
    const squeaky = at >= this.limit, count = this.count(at), number = this.el.querySelector(".number"), hint = this.el.querySelector(".hint"), beat = `${squeaky}${count}`;
    this.fill(at / (this.limit * MOST));
    if (beat !== this.told) {
      this.told = beat;
      number.textContent = count;
      if (!still() && (count <= 3 || (squeaky && count === this.limit))) number.animate([{ transform: `scale(${squeaky ? 1.35 : 1.18})` }, { transform: "scale(1)" }], { duration: 250, easing: "ease-out" });
    }
    hint.textContent = this.line(at);
    this.el.classList.toggle("squeaky", squeaky);
    this.shrink(squeaky ? at / this.limit : 1);
    const every = squeaky ? 70 : 110, tick = Math.floor((at * 1000) / every);
    if (tick !== this.beatNow) { this.beatNow = tick; setMouth(this.el.querySelector(".chef"), still() ? 0 : tick % 7 === 6 ? 0 : tick % 2 ? 0.75 : 0.35); }
  }
  stop() {
    const talked = (performance.now() - this.began) / 1000;
    cancelAnimationFrame(this.frame);
    this.el.classList.remove("squeaky");
    if (talked < SHORTEST) { Object.assign(this, { stage: "ready", hint: "too quick, try again" }); return this.draw(); }
    const rate = talked > this.limit ? Math.min(MOST, talked / (this.limit - WRAPPING)) : 1, words = STAND_IN.split(" ").slice(0, Math.max(2, Math.round(talked * 3.2))).join(" ").replace(/,$/, "");
    this.note = { ...recorded(words, "me", talked / rate, rate), talked, text: words };
    this.stage = "hearing";
    this.draw();
    playNote("tape", this.note);
  }
  redo() { app.hush(); forgetNote("tape"); Object.assign(this, { stage: "ready", note: null, hint: null }); this.draw(); }

  tick() { if (this.stage === "hearing") this.fill((placeIn("tape") / Math.max(0.1, this.note.ms / 1000)) * (this.note.rate > 1.03 ? 1 : 0.5)); }
}
