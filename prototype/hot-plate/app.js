import { make } from "../conversation/dom.js";
import { stepTilt, lean, sense, tilt } from "../conversation/tilt.js";
import { setSilent } from "../conversation/sounds.js";
import { hush } from "../conversation/talk.js";
import { later } from "./art.js";
import { clockAt } from "./words.js";
import { cook, cold } from "./cook.js";
import { friend } from "./friend.js";

const $ = (q) => document.querySelector(q);
const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const PHONE = { w: 390, h: 844 }, MOST_LEAN = 24, BAR = 66, PASSING = 900;
const [days, cutouts, game] = await Promise.all(["conversation-days", "food-cutouts", "hot-plate"].map(load));
const phone = $("#phone"), desk = $("#desk"), scene = $("#scene"), skip = $("#skip");

class Left extends Error {}
let run = 0, toastTimer, picked = { side: "cook", size: "six", dish: "food" }, dishes = [];

const app = {
  people: Object.fromEntries(days.people.map((p) => [p.id, p])),
  shapes: Object.fromEntries(cutouts.map((c) => [c.id, c])),
  game, hotFor: game.hotFor, phone, picked,

  begin() {
    const mine = ++run;
    hush();
    app.tip("");
    app.unskip();
    $("#over").replaceChildren();
    const live = () => mine === run;
    const pause = async (ms) => { await new Promise((done) => setTimeout(done, ms)); if (!live()) throw new Left(); };
    return { live, pause, until: async (work) => { const out = await work; if (!live()) throw new Left(); return out; }, aside: (work) => app.safely(work) };
  },
  safely: (work) => work.catch((e) => { if (!(e instanceof Left)) throw e; }),

  show(dish) {
    dishes = [dish];
    app.dish = dish;
    scene.replaceChildren(dish.el);
    app.clock(dish.data.posted + dish.hours);
    $("#group").textContent = app.set.group;
  },
  clock(hour) { $("#top .clock").textContent = clockAt(hour).replace(/ [AP]M/, ""); app.hour = hour; },
  async pass(dish, hours, { pause }) {
    const from = dish.hours, start = performance.now();
    phone.classList.add("passing");
    for (let t = 0; t < 1;) {
      t = Math.min(1, (performance.now() - start) / PASSING);
      const now = from + (hours - from) * (1 - (1 - t) ** 2);
      dish.warmth(now);
      app.clock(dish.data.posted + now);
      await pause(30).catch((e) => { phone.classList.remove("passing"); throw e; });
    }
    phone.classList.remove("passing");
  },

  next(label) {
    skip.innerHTML = `${later}<span></span>`;
    skip.lastChild.textContent = label;
    skip.classList.add("on");
    skip.inert = false;
    return new Promise((done) => { skip.onclick = () => { app.unskip(); done(); }; });
  },
  unskip() { skip.classList.remove("on"); skip.inert = true; skip.onclick = null; },
  tip(text) { const el = $("#tip"); if (text) el.textContent = text; el.classList.toggle("on", Boolean(text)); },
  toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 2300);
  },
  over(el) { $("#over").replaceChildren(el); return el; },
  also(dish) { dishes.push(dish); },
  drop(dish) { dishes = dishes.filter((d) => d !== dish); },
  play(side = picked.side) {
    picked.side = side;
    marked();
    app.set = game[picked.size];
    app.safely((side === "cook" ? cook : friend)(app, app.begin()));
  }
};
app.me = app.people[days.me];

function marked() { for (const b of document.querySelectorAll("[data-pick]")) b.setAttribute("aria-pressed", String(picked[b.dataset.pick] === b.value)); }

for (const b of document.querySelectorAll("[data-pick]")) b.onclick = () => { picked[b.dataset.pick] = b.value; if (phone.classList.contains("open")) app.play(); else marked(); };
$("#go-cold").onclick = () => { if (phone.classList.contains("open") && app.dish && !app.dish.cleaned) app.safely(cold(app, app.dish, app.begin())); };
$("#pick-sound").onclick = (e) => { const off = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(off)); setSilent(off); };
const wheel = $("#tilt");
wheel.addEventListener("input", () => lean((wheel.value / 100) * MOST_LEAN));
for (const kind of ["pointerup", "pointercancel", "blur", "keyup"]) wheel.addEventListener(kind, () => { wheel.value = 0; lean(0); });
$("#start").onclick = () => { setSilent($("#pick-sound").getAttribute("aria-pressed") === "true"); sense(); phone.classList.add("open"); $("#start").inert = true; app.play(); };

function fit() {
  const small = innerWidth < 760, tall = innerHeight - (small ? BAR : 40), h = small ? Math.max(780, tall / (innerWidth / PHONE.w)) : PHONE.h, scale = small ? Math.min(innerWidth / PHONE.w, tall / h) : Math.min(1, tall / PHONE.h);
  phone.style.setProperty("--h", `${h}px`);
  desk.style.setProperty("--scale", scale);
  desk.style.width = `${PHONE.w * scale}px`;
  desk.style.height = `${h * scale}px`;
}

let before = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - before) / 1000);
  before = t;
  stepTilt(dt);
  desk.style.setProperty("--turn", `${wheel.value === "0" && Math.abs(tilt.turn) < 0.02 ? 0 : -tilt.turn}deg`);
  for (const dish of dishes) dish.tick(dt, t / 1000);
  requestAnimationFrame(frame);
}

marked();
addEventListener("resize", fit);
fit();
requestAnimationFrame(frame);
