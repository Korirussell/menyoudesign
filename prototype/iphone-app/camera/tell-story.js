import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { world } from "../world/world.js";
import { PHONE } from "../feed/room.js";
import { speechFor } from "../voice/speaker.js";
import { playNote } from "../comments/notes.js";
import { speakUp } from "../comments/speak-up.js";
import { Recorder } from "../comments/recorder.js";
import { isFrench } from "../core/look.js";
import { served } from "./set-table.js";
import { plain } from "./viewfinder.js";

export class TellStory {
  constructor(serving, { back, post }) {
    Object.assign(this, { serving, post });
    const el = this.el = showPage("telling cloth");
    el.style.setProperty("--cloth", world.cloth("me"));
    onTap(el, {
      back: () => { app.hush(); dropPage(el); back(); },
      again: () => { app.hush(); serving.story = null; this.types = false; this.draw(); },
      hear: () => this.hear(),
      tell: () => this.tell(),
      type: () => { this.types = true; this.draw(); el.querySelector("input").focus({ preventScroll: true }); },
      speak: () => { this.recorder = new Recorder(el, { isStory: true, closed: () => { this.recorder = null; }, send: (note) => { serving.story = { words: note.text, voice: note }; this.draw(); } }); },
      post: () => { const typed = this.typed; if (!serving.story && typed.length >= 2) serving.story = { words: typed }; app.hush(); el.querySelector(".post").textContent = "Posting…"; post(); }
    });
    this.draw();
  }
  get typed() { return this.el.querySelector("input")?.value.trim() || ""; }
  tell() { if (this.typed.length < 2) return; this.serving.story = { words: this.typed }; this.draw(); this.hear(); }
  hear() { playNote("mystory", speechFor({ who: "me", ...this.serving.story })); }

  draw() {
    const { serving, el } = this, { story } = serving, words = el.querySelector("input")?.value || "";
    el.innerHTML = `<div class="topline" style="margin-top:${PHONE.top + 4}px">${plain("back", "back", "Back")}</div><div class="dish"><div class="stage">${served(serving)}</div><button type="button" class="me${story ? " told" : ""}" data-tap="hear" aria-label="${story ? "Hear it again" : "Your chef"}" ${story ? "" : "disabled"}>${chefHead("me", 64, { talks: "mystory" })}</button></div><h2 class="${story ? "told" : ""}">${story ? `“${esc(story.words)}”` : "what's the story?"}</h2><i class="gap"></i>${story ? '<button type="button" class="link" data-tap="again"><u>Say it again</u></button>' : !this.types ? `${speakUp("Tell the story")}<i class="gap"></i>` : `<form><label><input type="text" autocomplete="off" maxlength="90" placeholder="type the story" aria-label="Your story"><button type="submit" aria-label="Hear it" disabled>${icon("play", 20)}</button></label><button type="button" class="bare" data-tap="speak" aria-label="Say it out loud instead">${icon("mic", 24)}</button></form><i class="gap"></i>`}<button type="button" class="pill post" data-tap="post"></button>`;
    const input = el.querySelector("input"), check = () => {
      const isReady = !!story || this.typed.length >= 2, button = el.querySelector(".post");
      button.textContent = isReady ? (isFrench ? "Put it on the menu" : "Post it") : "Skip the story and post";
      button.classList.toggle("main", isReady);
      button.classList.toggle("skip", !isReady);
      if (input) el.querySelector("[type=submit]").disabled = !isReady;
    };
    if (input) { input.value = words; input.addEventListener("input", check); el.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); this.tell(); }); }
    check();
  }
  tick() { this.recorder?.tick(); }
}
