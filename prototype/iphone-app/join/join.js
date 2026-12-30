import { esc, onTap, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { HATS, hatSvg } from "../core/hats.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, title } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { world, setTable, changed } from "../world/world.js";
import { PEOPLE } from "../world/people.js";
import { shutter } from "../camera/viewfinder.js";
import { firstLike } from "./first-like.js";
import { teach } from "../you/sounds.js";
import { OWN_SOUNDS } from "../voice/syllables.js";

const PROMISES = [
  "This is a test version of MenYou. It saves your name, two face photos, your food photos, your reviews, any voice notes you record, and when you use the app.",
  "Your friends can see what you post. Kori can see everything, to fix bugs and learn from the test. Nothing gets posted anywhere else.",
  "Be kind. No hate, harassment or nudity. You can report or hide anything, and Kori can take it down.",
  "You can stop and delete it all at any time in You, or by asking Kori. Everything is deleted by April 1, 2027.",
  "People who search can find your name and username, never your face. You can turn that off in Friends."
];
const OUTLINE = "M179 66C252 66 290 118 285 196C304 192 306 238 280 246C270 312 226 356 179 356C132 356 88 312 78 246C52 238 54 192 73 196C68 118 106 66 179 66Z", TAKEN = ["taken", "kori", "ben_cooks", "cam_cooks"];
const tidy = (words) => words.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20), page = (cloth) => { const el = showPage("visit joining cloth"); el.style.setProperty("--cloth", cloth); return el; };
const slip = (inner, turn) => `<label class="paperslip" style="--turn:${turn}deg"><i class="tape"></i>${inner}</label>`;

app.signUp = () => { app.hush(); setTable({ isNew: true }); welcome({ name: "", username: "", hat: "classic" }); };

function welcome(me) {
  const el = page("#F4D888");
  el.innerHTML = `<div class="scroll"><div class="hello"><span class="wordmark">menyou</span><span class="munch">${chefHead("zoe", 62).replace(/fill="#FFF"/, 'fill="#F4B7B7"')}</span></div>${giantName("Eat what your friends cook", 354)}<p class="say near">Post a dish. Friends chomp it and tell you what they think.</p><button type="button" class="pill main" data-tap="in">Make my chef</button><div class="again">${title("Already joined?", 28)}<p>Use the chef key from your settings. If you don't have it, text Kori.</p>${slip('<input type="text" autocomplete="off" placeholder="Chef key" aria-label="Chef key">', 0.8)}<button type="button" class="pill second" data-tap="key" disabled>Get back in</button></div></div>`;
  const chewing = setInterval(() => { const head = el.querySelector(".munch .chef"); if (!head?.isConnected) return clearInterval(chewing); setMouth(head, head.classList.contains("open") ? 0 : 0.8); }, 220);
  el.querySelector("input").addEventListener("input", (e) => { el.querySelector("[data-tap=key]").disabled = !e.target.value.trim(); });
  onTap(el, { in: () => { dropPage(el); agree(me); }, key: () => { dropPage(el); setTable(); app.go("feed"); } });
}

function agree(me) {
  const el = page("#C5D5A8");
  el.innerHTML = `<div class="scroll">${giantName("Before you cook", 354)}<p class="lead">Read this first. It's what you're saying yes to.</p><div class="paperslip reading" style="--turn:-.6deg"><i class="tape"></i>${PROMISES.map((p) => `<p>${p}</p>`).join("")}</div>${["I'm 18 or older", "I agree to the test's rules"].map((words) => `<label class="tick"><input type="checkbox"><i></i><b>${words}</b></label>`).join("")}<p class="keynote">Questions? Write to Kori.<br><u>Your contact email shows here</u><br><u>Privacy and your data</u></p></div><div class="below stack"><button type="button" class="pill main" data-tap="next" disabled>Next: your name</button><button type="button" class="pill clear" data-tap="back">Back</button></div>`;
  el.addEventListener("change", () => { el.querySelector("[data-tap=next]").disabled = [...el.querySelectorAll("input")].some((tick) => !tick.checked); });
  onTap(el, { next: () => { dropPage(el); naming(me); }, back: () => { dropPage(el); welcome(me); } });
}

const userField = (value) => `<span class="at">@</span><input class="user" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="username" aria-label="Username" value="${esc(value)}">`;

function naming(me) {
  const el = page("#F0B4CB");
  el.innerHTML = `${topBar("")}<div class="scroll">${giantName("What do friends call you?", 354)}<div class="slips">${slip(`<input class="called" type="text" autocomplete="off" maxlength="20" placeholder="Your name" aria-label="Your name" value="${esc(me.name)}">`, -1.4)}${slip(userField(me.username), 0.9)}</div><p class="trouble">Friends find you by your username.</p><button type="button" class="pill main" data-tap="next" disabled>Next: your face</button></div>`;
  const [name, user] = el.querySelectorAll("input"), note = el.querySelector(".trouble"), check = () => { user.value = tidy(user.value); el.querySelector("[data-tap=next]").disabled = !name.value.trim() || user.value.length < 3; note.textContent = "Friends find you by your username."; note.classList.remove("bad"); };
  const isFree = () => { if (!TAKEN.includes(user.value)) return true; note.textContent = "Somebody has that username. Try another"; note.classList.add("bad"); return false; };
  el.addEventListener("input", check);
  user.addEventListener("blur", isFree);
  onTap(el, { back: () => { dropPage(el); agree(me); }, next: () => { if (!isFree()) return; Object.assign(me, { name: name.value.trim(), username: user.value }); dropPage(el); snapFace(me, { back: () => naming(me), done: () => start(me) }); } });
  check();
}

function start(me) {
  setTable({ isNew: true, me: { name: me.name, username: me.username, hat: me.hat } });
  app.go("feed");
  const eat = () => firstLike(() => { app.go("feed"); app.greet(); });
  if (OWN_SOUNDS) teach({ isNew: true, done: eat }); else eat();
}

function snapFace(me, { back, done, changing = false }) {
  const el = page("#AFCFE8");
  let step = 1;
  const live = () => {
    el.style.setProperty("--cloth", "#AFCFE8");
    el.innerHTML = `${topBar("Snap your face", `${step} of 2`)}<div class="scroll fixed facing"><div class="finder face"><img src="assets/faces/sample-selfie-${step === 1 ? "closed" : "open"}.jpg" alt="A sample selfie"><svg viewBox="0 0 358 440" aria-hidden="true"><path d="M0 0H358V440H0Z${OUTLINE}" fill="var(--paper)" fill-opacity=".62" fill-rule="evenodd"/><path d="${OUTLINE}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="7 7"/></svg><p class="speaks">${step === 1 ? "mouth closed" : "now say ahh!"}</p><i class="flash"></i></div><p class="tip">Your whole head in the outline, hair and ears too.<br>Live camera only, so every chef is really them.</p>${shutter(step === 1 ? "Snap 1 of 2: mouth closed" : "Snap 2 of 2: mouth open")}</div>`;
  };
  const got = () => {
    el.style.setProperty("--cloth", HATS[me.hat].cloths?.[0] || "#EFE3CF");
    const was = world.people.me.hat;
    world.people.me.hat = me.hat;
    el.innerHTML = `${topBar("That's your chef")}<div class="scroll fixed">${giantName("hello, chef", 354)}<div class="bigplate"><div class="stage">${plateSvg("porcelain")}</div>${chefHead("me", 168)}</div><p class="hats"><b>Pick a hat</b><span>change it anytime</span></p><div class="hatrow">${Object.keys(HATS).map((hat) => `<button type="button" data-tap="hat" data-hat="${hat}" aria-pressed="${me.hat === hat}"><i>${hatSvg(hat)}</i><b>${hat[0].toUpperCase() + hat.slice(1)}</b></button>`).join("")}</div><i class="gap"></i><div class="stack"><button type="button" class="pill main" data-tap="keep">${changing ? "Keep this face" : "That's my chef"}</button><button type="button" class="pill clear" data-tap="again">Snap it again</button></div></div>`;
    world.people.me.hat = was;
  };
  onTap(el, {
    back: () => { dropPage(el); back(); },
    snap: async () => {
      el.querySelector(".flash").classList.add("on");
      el.querySelector(".speaks").textContent = "cutting you out…";
      await wait(700);
      if (!el.isConnected) return;
      step++;
      if (step > 2) got(); else live();
    },
    hat: ({ hat }) => { me.hat = hat; got(); },
    again: () => { step = 1; live(); },
    keep: () => { dropPage(el); done(); }
  });
  live();
}

app.teachLiking = () => firstLike(() => app.go("feed"));
app.changeFace = () => { const me = { hat: world.people.me.hat }; snapFace(me, { changing: true, back: () => {}, done: () => { world.people.me.hat = me.hat; changed({ feed: true, asks: true }); app.redraw(); } }); };
app.changeUsername = () => {
  const el = page("#F0B4CB");
  el.innerHTML = `${topBar("")}<div class="scroll">${giantName("Pick a username", 354)}<p class="say near">Friends find you by this. Your old one goes back to anybody.</p><div class="slips">${slip(userField(world.people.me.username), 0.9)}</div><button type="button" class="pill main" data-tap="keep">That's me</button><p class="tip soft">3 to 20 letters, numbers or _</p></div>`;
  const input = el.querySelector("input");
  input.addEventListener("input", () => { input.value = tidy(input.value); el.querySelector("[data-tap=keep]").disabled = input.value.length < 3; });
  onTap(el, { back: () => dropPage(el), keep: () => { if (TAKEN.includes(input.value) && input.value !== world.people.me.username) return app.toast("Somebody has that username. Try another"); world.people.me.username = input.value; dropPage(el); changed({ asks: true }); } });
};
export { PEOPLE };
