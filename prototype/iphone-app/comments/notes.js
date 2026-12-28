import { app } from "../core/app.js";
import { setMouth } from "../core/chef-head.js";
import { icon } from "../core/icons.js";
import { say, hushSound, loudAt } from "../voice/speaker.js";
import { still } from "../core/dom.js";

const places = {};
let on = null;

export const placeIn = (clip) => places[clip] || 0;
export const isOn = (clip) => on?.clip === clip;

function show(clip) {
  for (const box of document.querySelectorAll(`[data-clip="${CSS.escape(clip)}"]`)) {
    const seconds = +box.dataset.seconds, past = placeIn(clip) / seconds, bars = box.querySelectorAll(".bars i");
    bars.forEach((bar, i) => bar.classList.toggle("past", i < past * bars.length));
    box.querySelector(".time").textContent = (placeIn(clip) || seconds).toFixed(1);
    if (box.dataset.on !== String(isOn(clip))) { box.dataset.on = isOn(clip); box.querySelector(".go").innerHTML = icon(isOn(clip) ? "pause" : "play"); box.querySelector(".go").setAttribute("aria-label", isOn(clip) ? "Pause" : "Play"); }
  }
  for (const word of document.querySelectorAll(`[data-hears="${CSS.escape(clip)}"]`)) word.textContent = isOn(clip) ? "Stop" : "Hear it";
}
const mouths = (clip, loud) => { for (const head of document.querySelectorAll(`[data-talks="${CSS.escape(clip)}"]`)) setMouth(head, loud); };

export function playNote(clip, speech, { from = 0, done } = {}) {
  app.hush();
  const rate = speech.rate || 1;
  on = { clip, speech, began: performance.now() - from * 1000, done };
  say(speech.mix, { rate, from: from * rate });
  show(clip);
}

export function stopNotes() {
  if (!on) return;
  const { clip } = on;
  on = null;
  hushSound();
  mouths(clip, 0);
  show(clip);
}
app.stopNotes = stopNotes;

export function seekNote(clip, speech, spot) { places[clip] = Math.max(0, Math.min(speech.ms / 1000, spot)); show(clip); }
export const forgetNote = (clip) => { delete places[clip]; };

let lastLoud = 0;
export function tickNotes() {
  if (!on) return;
  const { clip, speech, began, done } = on, ms = performance.now() - began, loud = still() ? 0 : loudAt(speech, ms);
  if (ms >= speech.ms) { places[clip] = 0; stopNotes(); done?.(); return; }
  places[clip] = ms / 1000;
  if (loud !== lastLoud) mouths(clip, (lastLoud = loud));
  if (speech.isVoice || speech.levels) show(clip);
}

function bars(levels, count) {
  const parts = Array.from({ length: count }, (_, i) => { const from = Math.min(levels.length - 1, Math.floor((i * levels.length) / count)), to = Math.max(from + 1, Math.floor(((i + 1) * levels.length) / count)); return Math.max(...levels.slice(from, to)); });
  const most = Math.max(0.2, ...parts);
  return parts.map((p) => p / most);
}

export const wave = (clip, speech, { count = 22, height = 44 } = {}) => `<div class="wave" data-clip="${clip}" data-seconds="${speech.ms / 1000}" data-on="false"><button type="button" class="go" data-tap="play" data-clip-of="${clip}" aria-label="Play">${icon("play")}</button><div class="bars" style="height:${height}px" data-scrub="${clip}">${bars(speech.levels, count).map((b) => `<i style="height:${Math.max(3, height * (0.08 + b * 0.88)).toFixed(1)}px"></i>`).join("")}</div><span class="time">${(speech.ms / 1000).toFixed(1)}</span></div>`;

export function scrubs(root, find, heard) {
  let drag = null;
  root.addEventListener("pointerdown", (e) => {
    const box = e.target.closest("[data-scrub]");
    if (!box) return;
    const clip = box.dataset.scrub, speech = find(clip);
    if (!speech) return;
    drag = { box, clip, speech, resumes: isOn(clip) };
    if (drag.resumes) stopNotes();
    try { box.setPointerCapture(e.pointerId); } catch { drag.free = true; }
    move(e);
  });
  const move = (e) => {
    if (!drag) return;
    const edge = drag.box.getBoundingClientRect();
    seekNote(drag.clip, drag.speech, ((e.clientX - edge.left) / edge.width) * (drag.speech.ms / 1000));
    if (performance.now() - (drag.heard || 0) > 90) { drag.heard = performance.now(); const rate = drag.speech.rate || 1, from = placeIn(drag.clip) * rate; say(drag.speech.mix.slice(Math.floor(from * 24000), Math.floor(from * 24000) + 2400), { rate }); }
  };
  root.addEventListener("pointermove", move);
  for (const kind of ["pointerup", "pointercancel"]) root.addEventListener(kind, () => { if (!drag) return; const { clip, speech, resumes } = drag; drag = null; if (resumes) playNote(clip, speech, { from: placeIn(clip), done: heard }); });
}
export const tapPlay = (clip, speech, done) => { if (isOn(clip)) stopNotes(); else playNote(clip, speech, { from: placeIn(clip), done }); };
