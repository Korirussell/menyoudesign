import { esc, onTap, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose, showSheet, closeSheet, title } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { FIRST, MORE, ALL, syllable } from "../voice/syllables.js";
import { learn, tune, speak, alone, isTaught } from "../voice/gibberish.js";
import { playNote } from "../comments/notes.js";

const HELLO = "welcome in! table for one?", MOUTH = "mychef", LONGEST = 1200, SHORTEST = 90;

export const hasSounds = () => FIRST.every((name) => world.sounds[name]);
export function useSounds() { learn("me", hasSounds() ? ALL.filter((name) => world.sounds[name]).map((name) => world.sounds[name]) : null); tune("me", world.squeak); }
export const hearChef = () => playNote(MOUTH, speak(HELLO, "me"));
export const slider = (withHead) => `<div class="squeak">${withHead ? chefHead("me", 50, { talks: MOUTH }) : ""}<label><b>How squeaky</b><input type="range" min="0" max="100" value="${world.squeak}" aria-label="How squeaky, low is deep, high is squeaky"><span><i>deep</i><i>squeaky</i></span></label></div>`;
export const slides = (root, heard) => {
  root.addEventListener("input", (e) => { if (e.target.type !== "range") return; world.squeak = +e.target.value; tune("me", world.squeak); tune("trying", world.squeak); });
  root.addEventListener("change", (e) => { if (e.target.type === "range") heard(); });
};

export function holdToRecord(root, { find, start, stop }) {
  let held = null;
  root.addEventListener("pointerdown", (e) => {
    const el = find(e.target);
    if (!el) return;
    try { el.setPointerCapture(e.pointerId); } catch { return; }
    held = { el, name: el.dataset.sound, timer: setTimeout(() => { if (!held) return; app.hush(); held.began = performance.now(); held.limit = setTimeout(end, LONGEST); el.classList.add("live"); start(held.name, el); held.mouth = setInterval(() => { const head = root.querySelector(".chef"); if (head) setMouth(head, Math.random() * 0.9); }, 90); }, 160) };
  });
  const end = () => {
    if (!held) return;
    const { el, name, began, timer, limit, mouth } = held;
    held = null;
    [timer, limit].forEach(clearTimeout);
    clearInterval(mouth);
    el.classList.remove("live");
    const head = root.querySelector(".chef");
    if (head) setMouth(head, 0);
    if (!began) return;
    el.dataset.wasHeld = "1";
    setTimeout(() => { delete el.dataset.wasHeld; }, 350);
    stop(name, performance.now() - began >= SHORTEST);
  };
  for (const kind of ["pointerup", "pointercancel"]) root.addEventListener(kind, end);
  root.addEventListener("contextmenu", (e) => { if (find(e.target)) e.preventDefault(); });
}

export const kept = () => `<div class="panelbox"><b>Your sounds</b><p>${MORE.every((name) => world.sounds[name]) ? "All eight are in. Your chef uses every one." : "Hold a dashed one and say it. More sounds, more to say."}</p><div class="eight">${ALL.map((name) => { const isIn = !!world.sounds[name], isMore = MORE.includes(name); return `<span><button type="button" class="sound${isIn ? " in" : ""}" data-tap="sound" data-sound="${name}" ${isMore ? "data-more" : ""} aria-label="${isIn ? `Hear ${name}` : `Hold and say ${name}`}">${name}</button>${isMore && isIn ? `<button type="button" class="drop" data-tap="drop" data-sound="${name}" aria-label="Delete ${name}">${icon("close", 9)}</button>` : ""}</span>`; }).join("")}</div></div>`;

export function keepsSounds(root, redraw) {
  holdToRecord(root, {
    find: (target) => target.closest(".sound[data-more]"),
    start: () => {},
    stop: (name, isLong) => {
      if (!isLong) return app.toast(`Didn't catch that. Hold it and say “${name}” out loud`);
      world.sounds[name] = syllable(name, "me");
      useSounds();
      redraw();
      hearOne(name);
    }
  });
}
const hearOne = (name, who = "me", clip = world.sounds[name]) => playNote(MOUTH, alone(clip, who));
export const soundTaps = (redraw) => ({
  sound: ({ sound, wasHeld }) => { if (wasHeld) return; if (world.sounds[sound]) hearOne(sound); else app.toast(`Hold it and say “${sound}”`); },
  drop: ({ sound }) => choose(`Delete “${sound}”?`, [{ name: "Delete it", bad: true, tap: () => { delete world.sounds[sound]; useSounds(); redraw(); app.toast(`“${sound}” is deleted`); } }]),
  hello: hearChef,
  forget: () => showSheet("fitted", `${title("Delete your sounds?", 30)}<p class="soft">Your recordings are deleted right away. Your chef goes back to the house voice, and you can record new ones any time.</p><div class="stack push"><button type="button" class="pill main" data-tap="yes">Delete my sounds</button><button type="button" class="pill clear" data-tap="close">Keep them</button></div>`, { name: "Delete your sounds?", taps: { yes: () => { world.sounds = {}; useSounds(); closeSheet(); redraw(); app.toast("Your sounds are deleted"); } } })
});

export function teach({ isNew = false, done }) {
  const page = showPage("teaching cloth"), mine = Object.fromEntries(FIRST.filter((name) => world.sounds[name]).map((name) => [name, world.sounds[name]]));
  let holding = null, saying = "", hasChanged = false;
  page.style.setProperty("--cloth", world.cloth("me"));
  const isDone = () => FIRST.every((name) => mine[name]);
  const draw = () => {
    const next = FIRST.find((name) => !mine[name]), bubble = holding ? `say “${holding}”` : saying || (next ? `hold “${next}” and say it` : "");
    page.innerHTML = `${isNew ? "" : topBar("")}<div class="scroll fixed">${giantName("Teach your chef to talk", 354)}<p class="lead">${isDone() ? "Your chef says what you type in your own gibberish. Tap a sound to hear it, or hold it to redo it." : "Hold each sound and say it once. Your chef mixes the three into your own gibberish and says what you type."}</p><div class="teacher"><div class="stage">${plateSvg("porcelain")}</div>${chefHead("me", 112, { talks: MOUTH })}${bubble ? `<p class="speaks">${esc(bubble)}</p>` : ""}</div><div class="threebig">${FIRST.map((name) => `<span><button type="button" class="sound${mine[name] ? " in" : ""}${holding === name ? " live" : ""}" data-tap="sound" data-sound="${name}" aria-label="Hold and say ${name}">${name}</button><i>${mine[name] ? "tap to hear" : "hold"}</i></span>`).join("")}</div><i class="gap"></i>${isDone() ? `${slider(false)}<div class="pair"><button type="button" class="pill clear" data-tap="again">Hear it again</button>${isNew ? '<button type="button" class="pill clear" data-tap="leave">Skip</button>' : ""}</div><button type="button" class="pill main" data-tap="keep">${isNew ? "That's my voice" : "Keep these sounds"}</button>` : isNew ? '<button type="button" class="pill second" data-tap="leave">Skip, use the house voice</button>' : ""}<p class="fineprint mid">Only for your chef. Delete them any time in You.</p></div>`;
  };
  const talk = (words, speech) => { saying = words; draw(); playNote(MOUTH, speech, { done: () => { saying = ""; const bubble = page.querySelector(".speaks"); bubble?.remove(); } }); };
  const tryIt = () => { learn("trying", FIRST.map((name) => mine[name])); tune("trying", world.squeak); talk(HELLO, speak(HELLO, "trying")); };
  const leave = () => { app.hush(); dropPage(page); done(); };
  holdToRecord(page, {
    find: (target) => target.closest(".sound"),
    start: (name) => { holding = name; page.querySelector(".speaks")?.remove(); page.querySelector(".teacher").insertAdjacentHTML("beforeend", `<p class="speaks">say “${name}”</p>`); page.querySelector(`[data-sound=${name}]`).nextElementSibling.textContent = "listening"; },
    stop: (name, isLong) => {
      holding = null;
      if (!isLong) { draw(); return app.toast(`Didn't catch that. Hold it and say “${name}” out loud`); }
      mine[name] = syllable(name, "me");
      hasChanged = true;
      if (isDone()) tryIt(); else talk(`${name}!`, alone(mine[name], "me"));
    }
  });
  slides(page, tryIt);
  onTap(page, {
    back: leave, leave, again: tryIt,
    sound: ({ sound, wasHeld }) => { if (wasHeld) return; if (mine[sound]) talk(`${sound}!`, alone(mine[sound], "me")); else app.toast(`Hold it and say “${sound}”`); },
    keep: () => { if (hasChanged) { Object.assign(world.sounds, mine); useSounds(); app.toast("Your chef talks like you now"); } leave(); }
  });
  draw();
}
export { wait, isTaught };
