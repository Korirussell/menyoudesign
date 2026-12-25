import { make } from "../conversation/dom.js";
import { stepTilt, sense, tilt } from "../conversation/tilt.js";
import { setSilent } from "../conversation/sounds.js";
import { hush } from "../conversation/talk.js";
import { later } from "../hot-plate/art.js";
import { clockAt } from "../hot-plate/words.js";

const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)];
const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const PHONE = { w: 390, h: 844 }, PASSING = 900, SIDES = ["cook", "friend", "group"];

class Left extends Error {}

export async function open(file, PLAYS) {
  const [days, cutouts, words] = await Promise.all(["conversation-days", "food-cutouts", file].map(load));
  const phone = $("#phone"), desk = $("#desk"), scene = $("#scene"), skip = $("#skip"), oops = $("#oops");

  let run = 0, toastTimer, dishes = [], size = Object.keys(words.groups)[0];

  const app = {
    people: Object.fromEntries(days.people.map((p) => [p.id, p])),
    shapes: Object.fromEntries(cutouts.map((c) => [c.id, c])),
    words, hotFor: 24, phone, side: "cook", version: words.versions.find((v) => v.id === location.hash.slice(1)) || words.versions[0],

    begin() {
      const mine = ++run;
      hush();
      app.closeAsk = null;
      app.tip("");
      app.oops("");
      app.unskip();
      $("#toast").classList.remove("on");
      $("#sent").replaceChildren();
      $("#over").replaceChildren();
      phone.classList.remove("passing");
      const live = () => mine === run, pause = async (ms) => { await new Promise((done) => setTimeout(done, ms)); if (!live()) throw new Left(); };
      return { live, pause, until: async (work) => { const out = await work; if (!live()) throw new Left(); return out; }, aside: (work) => app.safely(work) };
    },
    safely: (work) => work.catch((e) => { if (!(e instanceof Left)) throw e; }),

    show(dish) {
      dishes = [dish];
      app.dish = dish;
      scene.replaceChildren(dish.el);
      app.clock(dish.data.posted + dish.hours);
      $("#group").textContent = app.set.name;
    },
    clock(hour) { $("#top .clock").textContent = clockAt(hour).replace(/ [AP]M/, ""); },
    async pass(dish, hours, { pause }) {
      const from = dish.hours, start = performance.now();
      phone.classList.add("passing");
      for (let t = 0; t < 1;) {
        t = Math.min(1, (performance.now() - start) / PASSING);
        const now = from + (hours - from) * (1 - (1 - t) ** 2);
        dish.warmth(now);
        app.clock(dish.data.posted + now);
        await pause(30);
      }
      phone.classList.remove("passing");
    },

    next(label) {
      app.unskip();
      const go = make(`<button type="button">${later}<span></span></button>`);
      go.lastChild.textContent = label;
      skip.append(go);
      skip.classList.add("on");
      skip.inert = false;
      return new Promise((done) => { go.onclick = () => { app.unskip(); done(); }; });
    },
    other(label) {
      const go = make(`<button type="button" class="other"></button>`);
      go.textContent = label;
      skip.append(go);
      return new Promise((done) => { go.onclick = done; });
    },
    unskip() { skip.replaceChildren(); skip.classList.remove("on"); skip.inert = true; },
    tip(text) { const el = $("#tip"); if (text) el.textContent = text; el.classList.toggle("on", Boolean(text)); },
    toast(text) {
      const el = $("#toast");
      el.textContent = text;
      el.classList.add("on");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove("on"), 2600);
    },
    oops(text, undo) {
      if (text) oops.firstElementChild.textContent = text;
      oops.classList.toggle("on", Boolean(text));
      oops.inert = !text;
      oops.lastElementChild.onclick = () => { app.oops(""); undo?.(); };
    },
    over(el) { $("#toast").classList.remove("on"); $("#over").replaceChildren(el); return el; },

    nextStop() {
      const at = words.versions.indexOf(app.version), then = words.versions[(at + 1) % words.versions.length];
      return { label: at + 1 < words.versions.length ? `Next: ${then.name}` : at ? "Back to the first one" : "Start from the cook", go: () => app.pick(then) };
    },
    pick(version) {
      app.version = version;
      history.replaceState(null, "", `#${version.id}`);
      app.play("cook");
    },
    play(side = app.side) {
      app.side = side;
      app.set = words.groups[size];
      marked();
      if (phone.classList.contains("open")) app.safely(PLAYS[app.version.id][side](app, app.begin()));
    }
  };
  app.me = app.people[days.me];

  function marked() {
    for (const b of $$("[data-version]")) b.setAttribute("aria-pressed", String(b.dataset.version === app.version.id));
    const at = $("#versions [aria-pressed=true]");
    if (at) $("#versions").scrollLeft = at.offsetLeft - 130;
    for (const b of $$("[data-side]")) b.setAttribute("aria-pressed", String(b.dataset.side === app.side));
    for (const b of $$("[data-size]")) b.setAttribute("aria-pressed", String(b.dataset.size === size));
    for (const dd of $$("#about dd")) dd.textContent = app.version[dd.dataset.about];
  }

  for (const v of words.versions) {
    const b = make(`<button type="button" data-version="${v.id}"><b></b><i></i></button>`);
    b.firstChild.textContent = v.name;
    b.lastChild.textContent = v.score;
    b.onclick = () => app.pick(v);
    $("#versions").append(b);
  }
  for (const b of $$("[data-side]")) b.onclick = () => app.play(b.dataset.side);
  for (const b of $$("[data-size]")) b.onclick = () => { size = b.dataset.size; app.play(); };
  $("#pick-sound").onclick = (e) => { const off = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(off)); setSilent(off); };
  $("#start").onclick = () => { setSilent($("#pick-sound").getAttribute("aria-pressed") === "true"); sense(); phone.classList.add("open"); $("#start").inert = true; app.play(); };
  addEventListener("hashchange", () => { const to = words.versions.find((v) => v.id === location.hash.slice(1)); if (to && to !== app.version) app.pick(to); });

  function fit() {
    const small = innerWidth < 760, tall = innerHeight - (small ? $(".dials").offsetHeight : 40), h = small ? Math.max(780, tall / (innerWidth / PHONE.w)) : PHONE.h, scale = small ? Math.min(innerWidth / PHONE.w, tall / h) : Math.min(1, tall / PHONE.h);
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
    desk.style.setProperty("--turn", `${Math.abs(tilt.turn) < 0.02 ? 0 : -tilt.turn}deg`);
    for (const dish of dishes) dish.tick(dt, t / 1000);
    requestAnimationFrame(frame);
  }

  app.set = words.groups[size];
  marked();
  addEventListener("resize", fit);
  fit();
  requestAnimationFrame(frame);
}
