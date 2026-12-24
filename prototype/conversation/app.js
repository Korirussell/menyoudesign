import { Feed } from "./feed.js";
import { Chain } from "./chain.js";
import { Sheets } from "./sheets.js";
import { openPosting } from "./posting.js";
import { stepTilt, lean, sense, tilt } from "./tilt.js";
import { setSilent } from "./sounds.js";
import { markOf, MARK_NAMES, ICONS } from "./marks.js";
import { headMarkup } from "./head.js";
import { WholeTable } from "./whole-table.js";
import { leaveSomething } from "./leaving.js";
import { make } from "./dom.js";
import { LOOKS } from "./looks.js";
import { TABLES } from "./tables.js";

const $ = (q) => document.querySelector(q);
const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const PHONE = { w: 390, h: 844 }, MOST_LEAN = 24;
const [days, cutouts, starters] = await Promise.all(["conversation-days", "food-cutouts", "starter-lines"].map(load));

const phone = $("#phone"), feedBox = $("#feed"), desk = $("#desk");
let scale = 1, day = "full", sample = 0, toastTimer, comers = [];

const app = {
  people: Object.fromEntries(days.people.map((p) => [p.id, p])),
  shapes: Object.fromEntries(cutouts.map((c) => [c.id, c])),
  starters, phone: $("#phone"), look: LOOKS[document.documentElement.dataset.look] || {}, mark: "teeth", busy: true, sampleStory: days.sampleStories[0],
  nextSample: () => days.sampleLines[sample++ % days.sampleLines.length],
  toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("on"), 1900);
  },
  say: (post) => sheets.say(post),
  touchCloth(post, e) {
    if (document.documentElement.dataset.things !== "on" || app.busy) return;
    const box = phone.getBoundingClientRect();
    post.stop();
    leaveSomething(app, post, { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale });
  },
  openSheet: (body, name) => sheets.open(body, name),
  closeSheet: () => sheets.close(),
  words: (post) => sheets.words(post),
  mineMenu: (post) => sheets.mine(post),
  reveal: (post) => feedBox.scrollTo({ top: post.el.offsetTop - (app.look.reveal ?? 104), behavior: "smooth" }),
  safelyAdd: (post, says) => post.safely(post.add({ who: app.me.id, says })),
  posted(data) {
    const post = feed.addMine(data);
    app.toast("On the table");
    comers = days.arrivals.map(({ who, after, chomp, says }) => setTimeout(() => visit(post, who, chomp, says), after));
  }
};
app.me = app.people[days.me];

async function visit(post, who, chomp, says) {
  if (!feed.posts.includes(post)) return;
  if (chomp) await post.takeBite(who, 1, true);
  if (says) {
    if (post.phase === "look" && !post.talking && !app.busy) post.safely(post.add({ who, says }));
    else { post.table.push([{ who, says }]); post.show(); }
  }
}

const sheets = new Sheets(app, $("#sheets")), feed = new Feed(app, feedBox);
const table = $("#table") && new WholeTable(app, $("#table"), feed);
const chain = new Chain($("#chain"), { scale: () => scale, flip() { const off = document.documentElement.dataset.lights === "off"; document.documentElement.dataset.lights = off ? "on" : "off"; } });

function setDay(name) {
  day = name;
  comers.forEach(clearTimeout);
  sheets.close();
  table?.drop();
  $("#posting").classList.remove("on");
  $("#group").textContent = days[name].group;
  feed.fill(days[name]);
  app.busy = !phone.classList.contains("open");
}

function fit() {
  const small = innerWidth < 760, tall = small ? innerHeight - 58 - ($("#looks")?.offsetHeight || 0) : innerHeight - 40;
  const h = small ? Math.max(800, tall / (innerWidth / PHONE.w)) : PHONE.h;
  scale = small ? Math.min(innerWidth / PHONE.w, tall / h) : Math.min(1, tall / PHONE.h);
  phone.style.setProperty("--h", `${h}px`);
  desk.style.setProperty("--scale", scale);
  desk.style.width = `${PHONE.w * scale}px`;
  desk.style.height = `${h * scale}px`;
}

function picker(box, options, now, pick) {
  if (!box) return;
  box.replaceChildren(...options.map(([value, label]) => {
    const b = make(`<button type="button" aria-pressed="${value === now}">${label}</button>`);
    b.onclick = () => { for (const other of box.children) other.setAttribute("aria-pressed", other === b); pick(value); };
    return b;
  }));
}

picker($("#pick-day"), [["full", "Full day"], ["slow", "Slow day"]], day, setDay);
picker($("#pick-mark"), Object.keys(MARK_NAMES).map((k) => [k, `${markOf(k, app.me)}<span>${MARK_NAMES[k]}</span>`]), app.mark, (mark) => { app.mark = mark; feed.posts.forEach((p) => p.show()); });
picker($("#pick-sound"), [["on", "Ringer on"], ["off", "On silent"]], "on", (v) => setSilent(v === "off"));

for (const box of document.querySelectorAll("[data-turns]")) box.onclick = () => {
  const on = box.getAttribute("aria-pressed") !== "true", { dataset } = document.documentElement;
  box.setAttribute("aria-pressed", on);
  dataset[box.dataset.turns] = on ? "on" : "off";
};
picker($("#pick-weave"), [["fine", "Fine"], ["clear", "Clearer"], ["graph", "Graph paper"]], "fine", (weave) => { document.documentElement.dataset.weave = weave; });

const wheel = $("#tilt");
wheel.addEventListener("input", () => lean((wheel.value / 100) * MOST_LEAN));
const level = () => { wheel.value = 0; lean(0); };
for (const kind of ["pointerup", "pointercancel", "blur"]) wheel.addEventListener(kind, level);
wheel.addEventListener("keyup", level);

$("#dock-shoot").innerHTML = ICONS.camera;
$("#dock-feed").innerHTML = ICONS.feed;
$("#dock-you").innerHTML = `<span class="head still">${headMarkup(app.me)}</span>`;
$("#dock-shoot").onclick = () => { table?.drop(); feed.showing()?.leave(); openPosting(app, $("#posting")); };
$("#dock-feed").onclick = () => feedBox.scrollTo({ top: 0, behavior: "smooth" });
if (table) {
  const label = (out) => { $("#dock-feed").innerHTML = out ? ICONS.feed : ICONS.table; $("#dock-feed").setAttribute("aria-label", out ? "Back to one dish" : "See the whole table"); };
  label(false);
  app.onZoom = label;
  $("#dock-feed").onclick = () => (table.open ? table.hide() : table.show());
}
$("#dock-you").onclick = () => app.toast("This mockup is only the feed and posting");
$("#start").onclick = () => {
  setSilent($("#pick-sound").lastChild.getAttribute("aria-pressed") === "true");
  sense();
  phone.classList.add("open");
  $("#start").inert = true;
  chain.nudge(5);
  setTimeout(() => { app.busy = false; }, 1500);
};

let before = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - before) / 1000);
  before = t;
  stepTilt(dt);
  desk.style.setProperty("--turn", `${wheel.value === "0" && Math.abs(tilt.turn) < 0.02 ? 0 : -tilt.turn}deg`);
  chain.tick(dt);
  feed.tick(dt, t / 1000);
  requestAnimationFrame(frame);
}

const looks = $("#look-list");
const choices = looks?.dataset.set === "tables" ? TABLES : LOOKS;
function wear(name) {
  const look = choices[name];
  app.look = look;
  document.documentElement.dataset.look = name;
  for (const b of looks.children) b.setAttribute("aria-pressed", b.dataset.name === name);
  $("#look-name").textContent = look.name;
  $("#look-why").textContent = look.why;
  setDay(day);
}
if (looks) {
  looks.append(...Object.entries(choices).map(([name, look]) => {
    const b = make(`<button type="button" data-name="${name}"><img src="assets/looks/${name}.webp" alt=""><span>${look.name}</span></button>`);
    b.onclick = () => { history.replaceState(null, "", `#${name}`); wear(name); };
    return b;
  }));
  const asked = () => (choices[location.hash.slice(1)] ? location.hash.slice(1) : Object.keys(choices)[0]);
  addEventListener("hashchange", () => wear(asked()));
  wear(asked());
} else setDay(day);

addEventListener("resize", fit);
fit();
requestAnimationFrame(frame);
