import { isFrench } from "../core/look.js";
import { make, esc, wait, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { heart } from "../core/heart.js";
import { chefHead } from "../core/chef-head.js";
import { showSheet, closeSheet, title, choose } from "../core/sheets.js";
import { world, changed, friendsDo } from "../world/world.js";
import { speechFor, effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { ago } from "../feed/tally.js";
import { wave, tapPlay, playNote, stopNotes, isOn, scrubs } from "./notes.js";
import { Recorder } from "./recorder.js";
import { speakUp } from "./speak-up.js";
import { moreMenu, remove } from "./more-menu.js";

const REVIEW = [3, 80], REPLY = [2, 60];
let page = null;

function bubbleShape(w, h, eaten) {
  const id = `b${Math.random().toString(36).slice(2, 8)}`, x = w - 1, y = 1, size = 17, teeth = [[-150, 0.62], [165, 0.66], [120, 0.62]];
  const holes = eaten ? `<circle cx="${x}" cy="${y}" r="${size * 0.8}"/>${teeth.map(([turn, r]) => `<circle cx="${x + Math.cos((turn * Math.PI) / 180) * size * 0.5}" cy="${y + Math.sin((turn * Math.PI) / 180) * size * 0.5}" r="${size * r}"/>`).join("")}` : "";
  return `<svg class="shape${eaten ? " bitten" : ""}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><mask id="${id}"><rect width="${w}" height="${h}" fill="#FFF"/><g class="hole" fill="#000" style="transform-origin:${x}px ${y}px">${holes}</g></mask><rect width="${w}" height="${h}" rx="${isFrench ? 3 : Math.min(18, h / 2)}" fill="var(--paper)" mask="url(#${id})"/></svg>`;
}

function saidLine(line, kind, { reply = false, changes = false } = {}) {
  const mine = line.who === "me", name = esc(world.name(line.who)), talks = line.id;
  return `<article class="said" data-line="${line.id}">${`<span class="mug">${chefHead(line.who, 38, { talks })}</span>`}<div class="body"><p class="who"><b>${name}</b>${kind === "story" ? "" : `<i>${ago(line.at)}</i>`}</p>
    <div class="speech">${line.voice ? wave(line.id, line.voice) : ""}${line.words ? `<p>${esc(line.words)}</p>` : ""}</div>
    <div class="does">${line.voice ? "" : `<button type="button" data-tap="hear" data-id="${line.id}" data-hears="${line.id}">${isOn(line.id) ? "Stop" : "Hear it"}</button>`}${reply ? `<button type="button" data-tap="reply" data-id="${line.id}">${changes ? "Change reply" : "Reply"}</button>` : ""}${kind === "story" ? "" : `<button type="button" class="dots" data-tap="more" data-id="${line.id}" aria-label="${mine ? "Delete yours" : `Report or hide ${name}'s ${kind === "review" ? "review" : "reply"}`}">${icon("more", 22)}</button>`}</div></div>
    <button type="button" class="eat${line.iAte ? " ate" : ""}" data-tap="eat" data-id="${line.id}" ${mine ? "disabled" : ""} ${mine && !line.eaten ? "hidden" : ""} aria-label="${mine ? `${line.eaten} ate this` : `${line.iAte ? "Put back" : "Eat"} ${name}'s words, ${line.eaten} ate it`}">${heart({ eaten: line.iAte, outlined: !line.iAte, cut: line.iAte ? "chomped" : "none" }, 20)}<b class="${line.eaten ? "" : "none"}">${line.eaten}</b></button></article>`;
}

const canAnswer = (review) => review.who !== "me" || review.comebacks.length > 0;
const answering = (review) => review.comebacks.findLast((c) => c.who !== "me") || review;

class Comments {
  constructor(dish, { to = null, words = "", writes = false, speaks = false } = {}) {
    Object.assign(this, { dish, to });
    this.sheet = showSheet("large cloth comments", `<div class="top"><div>${title("everything said")}<p>${esc(dish.name || `${world.name(dish.who)}'s dish`)}</p></div><button type="button" class="round" data-tap="close" aria-label="Close">${icon("close", 20)}</button></div><div class="lines"></div><div class="field"></div>`, {
      name: "everything said",
      closed: () => { page = null; this.recorder?.close(); stopNotes(); app.isTyping = false; },
      taps: {
        hear: ({ id }) => { const line = this.find(id); if (isOn(id)) return stopNotes(); playNote(id, speechFor(line), { done: () => line.who !== "me" && app.heardSomeone() }); },
        play: ({ clipOf }) => { const line = this.find(clipOf); tapPlay(clipOf, line.voice, () => app.heardSomeone()); },
        reply: ({ id }) => { this.to = this.dish.reviews.find((r) => r.id === id).who; this.drawField(false); this.scrollTo(this.to); },
        more: ({ id }) => { const review = this.dish.reviews.find((r) => r.id === id || r.comebacks.some((c) => c.id === id)), line = this.find(id); moreMenu({ kind: review === line ? "review" : "comeback", dish, line, review }); },
        eat: ({ id }) => { const line = this.find(id); line.iAte = !line.iAte; line.eaten = Math.max(0, line.eaten + (line.iAte ? 1 : -1)); if (line.iAte) { effect(pop()); navigator.vibrate?.(10); } this.bitten = line.iAte ? id : null; changed({ dish: dish.id }); },
        stop: () => { this.to = null; this.drawField(this.types); },
        send: () => this.send(),
        speak: () => this.record(), type: () => this.drawField(true)
      }
    });
    this.sheet.el.style.setProperty("--cloth", world.cloth(dish.who));
    scrubs(this.sheet.inside, (id) => this.find(id)?.voice, () => app.heardSomeone());
    this.draw();
    this.drawField(writes, words);
    if (to) this.scrollTo(to);
    if (speaks) this.record();
  }

  find(id) { return [this.dish.story, ...world.lines(this.dish)].find((l) => l?.id === id); }

  draw() {
    const { dish } = this, box = this.sheet.inside.querySelector(".lines"), at = box.scrollTop;
    const talks = dish.reviews.map((r) => `<div class="talk" data-talk="${r.who}">${saidLine(r, "review", { reply: canAnswer(r), changes: r.comebacks.at(-1)?.who === "me" })}${r.comebacks.map((c) => `<div class="under">${saidLine(c, "comeback")}</div>`).join("")}</div>`).join("");
    box.innerHTML = (dish.story ? saidLine(dish.story, "story") : "") + talks + (!dish.story && !dish.reviews.length ? "<p class=\"none\">Nobody's said anything yet</p>" : "") + "<i></i>";
    for (const speech of box.querySelectorAll(".speech")) {
      const id = speech.closest(".said").dataset.line, line = this.find(id);
      speech.prepend(make(bubbleShape(speech.offsetWidth, speech.offsetHeight, line.iAte)));
      if (this.bitten === id) speech.querySelector(".hole")?.classList.add("fresh");
    }
    this.bitten = null;
    box.scrollTop = at;
  }

  drawField(types, words) {
    this.types = types;
    const { dish, to } = this, box = this.sheet.inside.querySelector(".field"), review = dish.reviews.find((r) => r.who === to), typed = words ?? box.querySelector("input")?.value ?? "";
    if (!to && dish.who === "me") { box.innerHTML = dish.reviews.length ? "<p class=\"tip\">Tap Reply to answer a friend</p>" : ""; box.hidden = !dish.reviews.length; return; }
    const last = review && answering(review), prompt = to ? "type your reply" : dish.reviews.some((r) => r.who === "me") ? "say it again, it replaces yours" : "say something";
    const above = last ? `<p class="answering"><span>replying to ${esc(world.name(last.who))} · “${esc(last.words)}”</span><button type="button" data-tap="stop" aria-label="Stop replying">${icon("close", 14)}</button></p>` : "";
    box.hidden = false;
    if (!types) { app.isTyping = false; box.innerHTML = above + speakUp(to ? "Reply out loud" : "Say something"); return; }
    box.innerHTML = `${above}<form>${chefHead("me", 38)}<label><input id="saying" type="text" autocomplete="off" maxlength="${(to ? REPLY : REVIEW)[1]}" placeholder="${prompt}" aria-label="${to ? "Your reply" : "Your review"}"><button type="submit" aria-label="Send">${icon("play", 18)}</button></label><button type="button" class="mic" data-tap="speak" aria-label="Say it out loud instead">${icon("mic", 22)}</button></form>`;
    const input = box.querySelector("input"), send = box.querySelector("[type=submit]"), check = () => { send.disabled = input.value.trim().length < (to ? REPLY : REVIEW)[0]; app.isTyping = !!input.value || document.activeElement === input; };
    input.value = typed;
    input.addEventListener("input", check);
    box.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); this.send(); });
    check();
    input.focus({ preventScroll: true });
  }

  scrollTo(who) { this.sheet.inside.querySelector(`[data-talk="${who}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }

  send() {
    const input = this.sheet.inside.querySelector("input"), words = input.value.trim(), { dish, to } = this;
    if (words.length < (to ? REPLY : REVIEW)[0]) return;
    if (to) { input.value = ""; this.to = null; input.blur(); sendReply(dish, to, { words }); this.drawField(false, ""); return; }
    closeSheet();
    sendReview(dish, { words });
  }

  record() {
    const { dish, to } = this;
    this.recorder = new Recorder(this.sheet.el.querySelector("section"), {
      closed: () => { this.recorder = null; },
      send: (note) => { if (to) { this.to = null; this.drawField(false, ""); return sendReply(dish, to, { words: note.text, voice: note }); } closeSheet(); offerUndo(dish, note); }
    });
  }
  tick() { this.recorder?.tick(); }
}

export async function sendReview(dish, line) {
  app.mouthFull = null;
  app.toast("Sending…");
  await wait(500);
  if (!world.dishes.includes(dish)) return;
  world.review(dish, { who: "me", ...line });
  app.toast("Your head's on their plate");
  friendsDo.afterReview(dish);
  app.tookPart();
  sayIt(dish, "me");
}
async function sendReply(dish, to, line) {
  app.toast("Sending…");
  await wait(400);
  world.comeback(dish, to, { who: "me", ...line });
  app.toast("Reply sent");
  friendsDo.afterReply(dish, to);
  if (!page) sayIt(dish, to);
}
async function sayIt(dish, author) {
  await wait(300);
  const stage = app.feed.pages[dish.id]?.stage, review = dish.reviews.find((r) => r.who === author);
  if (!stage || app.dishInFront !== dish.id || app.tab !== "feed" || app.isBusy() || stage.phase === "feast" || stage.isTalking) return;
  stage.sayMine([review, ...review.comebacks].findLast((l) => l.who === "me"), review);
}

let outgoing = null;
export function sendOutgoing() {
  if (!outgoing) return;
  const { dish, note } = outgoing;
  dropOutgoing();
  sendReview(dish, { words: note.text, voice: note });
}
function dropOutgoing() { clearTimeout(outgoing?.timer); outgoing?.bar.classList.remove("up"); const bar = outgoing?.bar; setTimeout(() => bar?.remove(), 250); outgoing = null; }

function offerUndo(dish, note) {
  sendOutgoing();
  const bar = make(`<div class="undo"><span>${dish.reviews.some((r) => r.who === "me") ? "New review goes out" : "Your review goes out"} in a sec</span><button type="button" data-tap="hear">Hear it</button><button type="button" class="line" data-tap="undo">Undo</button><i></i></div>`);
  document.getElementById("undo").append(bar);
  bar.offsetWidth;
  bar.classList.add("up");
  outgoing = { dish, note, bar };
  const run = (seconds) => { const line = bar.querySelector("i"); line.getAnimations().forEach((a) => a.cancel()); line.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: seconds * 1000, fill: "forwards" }); outgoing.timer = setTimeout(sendOutgoing, seconds * 1000); };
  onTap(bar, {
    hear: () => { clearTimeout(outgoing.timer); bar.querySelector("i").getAnimations().forEach((a) => a.pause()); playNote("outgoing", note, { done: () => outgoing && run(3) }); },
    undo: () => { app.hush(); dropOutgoing(); app.toast("Taken back · nobody heard it"); }
  });
  run(5);
}

app.openComments = (dish, options = {}) => { app.hush(); app.mouthFull = null; page = new Comments(dish, options); app.redraw(dish.id); };
app.openMine = (dish) => {
  app.hush();
  const review = dish.reviews.find((r) => r.who === "me"), spoke = world.lines(dish).some((l) => l.who === "me");
  showSheet("table", `<div class="picks">${spoke ? '<button type="button" data-tap="hear">Hear it</button>' : ""}<button type="button" data-tap="say">${review ? "Say it again" : "Say something"}</button>${review ? '<button type="button" data-tap="back">Take it back</button>' : ""}</div>`, {
    name: "Your head", taps: { hear: () => { closeSheet(); app.feed.pages[dish.id]?.stage?.poke("me"); }, say: () => { closeSheet(); app.openComments(dish, { speaks: true }); }, back: () => { closeSheet(); remove({ kind: "review", dish, line: review }); } }
  });
};
export const redrawComments = (id) => { if (page && page.dish.id === id) { page.draw(); if (!page.dish.reviews.some((r) => r.who === page.to)) page.to = null; } };
export const tickComments = () => page?.tick();
export { choose };
