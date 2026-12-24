import { thingEl } from "./things.js";
import { make } from "./dom.js";
import { ICONS } from "./marks.js";
import { headMarkup } from "./head.js";
import { plate } from "./plates.js";
import { shutter, pop } from "./sounds.js";
import { holdToTalk } from "./hold.js";
import { speak, hush } from "./talk.js";
import { jawStretch } from "../shared/chef-head.js";

const PHOTO = "croffle";
const EXTRAS = [
  { kind: "drink", colour: "#6B3A22", label: "Add a drink", at: { x: 268, y: 44, r: 8 } }, { kind: "side", of: "berries", label: "Add a side", at: { x: 270, y: 256, r: -6 } },
  { kind: "receipt", from: "CORNER CAFE", lines: ["croffle", "cold brew"], total: "$12.75", label: "Add the receipt", at: { x: 30, y: 250, r: -9 } }, { kind: "photo", photo: "croffle_photo", label: "Add another photo", at: { x: 28, y: 52, r: -10 } }
];

export function openPosting(app, el) {
  let story = "";
  const snap = make(`<section class="snap"><button type="button" class="round close" aria-label="Close">${ICONS.close}</button><img src="assets/photos/${PHOTO}_photo.webp" alt="A croffle on a desk"><button type="button" class="shutter" aria-label="Take the photo"></button></section>`);
  const tell = make(`<section class="tell"><button type="button" class="round back" aria-label="Back">${ICONS.back}</button>
    <div class="dish">${app.look.plate === null ? "" : plate(app.look.plate || "diner")}<img class="cut" src="assets/photos/${PHOTO}_cutout.webp" alt="Your croffle"><button type="button" class="head still" aria-label="Hear it again">${headMarkup(app.me)}</button></div>
    <div class="extras"></div>
    <p class="hint">What's the story?</p>
    <div class="telling"><button type="button" class="talk" aria-label="Hold to talk">${ICONS.mic}</button><button type="button" class="link" id="type-it">type it instead</button></div>
    <form hidden><input id="story-text" maxlength="90" placeholder="what's the story?" autocomplete="off" aria-label="Type the story"><button class="send" aria-label="Done">${ICONS.play}</button></form>
    <div class="facts"><input id="dish-name" maxlength="32" placeholder="What is it?" autocomplete="off" aria-label="What is it?">
      <div class="where"><button type="button" class="home" aria-pressed="false">Homemade</button><label>${ICONS.pin}<input id="dish-place" maxlength="40" placeholder="where's it from?" autocomplete="off" aria-label="Where's it from? Optional"></label></div></div>
    <button type="button" class="post-it">Skip the story and post</button></section>`);
  const $ = (q) => tell.querySelector(q), face = $(".head"), hint = $(".hint"), postIt = $(".post-it");
  const setting = new Map();
  for (const { label, at, ...thing } of EXTRAS) {
    const b = make(`<button type="button" aria-label="${label}" aria-pressed="false"></button>`), small = thingEl(thing, app.me, "setting");
    b.append(...small.childNodes);
    b.onclick = () => {
      const had = setting.get(thing.kind);
      b.setAttribute("aria-pressed", !had);
      if (had) { had.el.remove(); setting.delete(thing.kind); return; }
      const el = thingEl({ ...thing, at }, app.me, "setting");
      el.classList.add("fresh");
      setting.set(thing.kind, { thing, el });
      $(".dish").append(el);
      pop();
    };
    $(".extras").append(b);
  }
  const close = () => { hush(); el.classList.remove("on"); el.inert = true; app.busy = false; };
  const mouth = (loud) => { face.classList.toggle("open", loud > 0.1); face.querySelector(".jaw").style.transform = `scaleY(${jawStretch(loud)})`; };

  const told = (words) => {
    story = words;
    tell.classList.add("told");
    $("form").hidden = true;
    $(".telling").hidden = false;
    hint.textContent = `"${words}"`;
    $("#type-it").textContent = "say it again";
    postIt.textContent = "Post it";
    play();
  };
  const play = () => { if (story) speak(app.me, story, { onWord() {}, onMouth: mouth }); };

  holdToTalk($(".talk"), { face, hint, line: app.sampleStory, done: told });
  face.onclick = play;
  $("#type-it").onclick = () => {
    if (story) { story = ""; hush(); tell.classList.remove("told"); hint.textContent = "What's the story?"; $("#type-it").textContent = "type it instead"; postIt.textContent = "Skip the story and post"; return; }
    $(".telling").hidden = true;
    $("form").hidden = false;
    $("#story-text").focus({ preventScroll: true });
  };
  $("form").onsubmit = (e) => { e.preventDefault(); const words = $("#story-text").value.trim(); if (words.length > 1) told(words); };
  $(".home").onclick = (e) => e.currentTarget.setAttribute("aria-pressed", e.currentTarget.getAttribute("aria-pressed") !== "true");
  $(".back").onclick = () => { hush(); el.replaceChildren(snap); };
  snap.querySelector(".close").onclick = close;
  snap.querySelector(".shutter").onclick = () => {
    shutter();
    snap.classList.add("flash");
    setTimeout(() => { snap.classList.remove("flash"); el.replaceChildren(tell); pop(); }, 260);
  };
  postIt.onclick = () => {
    close();
    app.posted({ id: "mine", who: app.me.id, at: "just now", name: $("#dish-name").value.trim() || "Banana croffle", photo: `${PHOTO}_cutout`, homemade: $(".home").getAttribute("aria-pressed") === "true", place: $("#dish-place").value.trim(), plate: "diner", sauce: "#B5702E", setting: [...setting.values()].map((s) => s.thing), says: story || undefined, chomps: [], table: [] });
  };

  el.replaceChildren(snap);
  el.classList.add("on");
  el.inert = false;
  app.busy = true;
}
