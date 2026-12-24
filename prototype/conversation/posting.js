import { setTable } from "./set-table.js";
import { make } from "./dom.js";
import { ICONS } from "./marks.js";
import { headMarkup } from "./head.js";
import { plate } from "./plates.js";
import { shutter, pop } from "./sounds.js";
import { holdToTalk } from "./hold.js";
import { speak, hush } from "./talk.js";
import { jawStretch } from "../shared/chef-head.js";

const PHOTO = "croffle";

export function openPosting(app, el) {
  let story = "";
  const snap = make(`<section class="snap"><button type="button" class="round close" aria-label="Close">${ICONS.close}</button><img src="assets/photos/${PHOTO}_photo.webp" alt="A croffle on a desk"><button type="button" class="shutter" aria-label="Take the photo"></button></section>`);
  const tell = make(`<section class="tell"><button type="button" class="round back" aria-label="Back">${ICONS.back}</button>
    <div class="dish">${app.look.plate === null ? "" : plate(app.look.plate || "diner")}<img class="cut" src="assets/photos/${PHOTO}_cutout.webp" alt="Your croffle"><button type="button" class="head still" aria-label="Hear it again">${headMarkup(app.me)}</button></div>
    <p class="hint">What's the story?</p>
    <div class="telling"><button type="button" class="talk" aria-label="Hold to talk">${ICONS.mic}</button><button type="button" class="link" id="type-it">type it instead</button></div>
    <form hidden><input id="story-text" maxlength="90" placeholder="what's the story?" autocomplete="off" aria-label="Type the story"><button class="send" aria-label="Done">${ICONS.play}</button></form>
    <div class="facts"><input id="dish-name" maxlength="32" placeholder="What is it?" autocomplete="off" aria-label="What is it?">
      <div class="where"><button type="button" class="home" aria-pressed="false">Homemade</button><label>${ICONS.pin}<input id="dish-place" maxlength="40" placeholder="where's it from?" autocomplete="off" aria-label="Where's it from? Optional"></label></div></div>
    <button type="button" class="post-it">Skip the story and post</button></section>`);
  const $ = (q) => tell.querySelector(q), face = $(".head"), hint = $(".hint"), postIt = $(".post-it");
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
  const table = app.look.mess && setTable(app, { photo: PHOTO, back: () => el.replaceChildren(snap), next: () => el.replaceChildren(tell) });
  if (table) $(".facts").remove();
  $(".back").onclick = () => { hush(); el.replaceChildren(table ? table.el : snap); };
  snap.querySelector(".close").onclick = close;
  snap.querySelector(".shutter").onclick = () => {
    shutter();
    snap.classList.add("flash");
    setTimeout(() => { snap.classList.remove("flash"); el.replaceChildren(table ? table.el : tell); pop(); }, 260);
  };
  postIt.onclick = () => {
    close();
    const { name, setting } = table ? table.answers() : { name: $("#dish-name").value.trim(), setting: [] };
    const facts = table ? {} : { homemade: $(".home").getAttribute("aria-pressed") === "true", place: $("#dish-place").value.trim() };
    app.posted({ id: "mine", who: app.me.id, at: "just now", name: name || "Banana croffle", photo: `${PHOTO}_cutout`, ...facts, plate: "diner", sauce: "#B5702E", setting, says: story || undefined, chomps: [], table: [] });
  };

  el.replaceChildren(snap);
  el.classList.add("on");
  el.inert = false;
  app.busy = true;
}
