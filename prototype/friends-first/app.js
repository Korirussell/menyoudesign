import { headMarkup } from "../conversation/head.js";
import { ICONS } from "../conversation/marks.js";
import { setSilent, pop } from "../conversation/sounds.js";
import { make } from "../conversation/dom.js";
import { Dish } from "./dish.js";
import { tablesFor } from "./counting.js";
import { friendsScreen } from "./friends.js";
import { postingScreen } from "./posting.js";

const TOAST_MS = 2600, REACH = 0.25;
const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const [days, words, cutouts] = await Promise.all(["conversation-days", "friends-first", "food-cutouts"].map(load));
const $ = (at) => document.querySelector(at);

const app = {
  words, rule: "groups", start: "settled", dishes: [], shapes: Object.fromEntries(cutouts.map((c) => [c.id, c])),
  people: Object.fromEntries([...days.people, ...words.people].map((p) => [p.id, p])),

  toast(text) {
    $("#toast").textContent = text;
    $("#toast").classList.add("on");
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => $("#toast").classList.remove("on"), TOAST_MS);
  },

  later(ms, then) { const { state } = this; setTimeout(() => state === this.state && then(), ms); },

  open(view) {
    $("#screen").replaceChildren(view);
    $("#phone").classList.add("inside");
    this.view = view;
  },

  close() {
    $("#screen").replaceChildren();
    $("#phone").classList.remove("inside");
    this.view = null;
    this.fill();
  },

  refresh() {
    this.door();
    this.view?.redraw?.();
  },

  befriend(who, how) {
    const { state } = this;
    if (state.friends.includes(who)) return;
    state.friends.push(who);
    for (const list of ["asking", "asked", "maybe"]) state[list] = state[list].filter((one) => one !== who);
    pop();
    if (how) this.toast(how);
    this.refresh();
  },

  ask(who) {
    this.state.asked.push(who);
    this.refresh();
    this.later(1700, () => this.befriend(who, `${this.people[who].name} said yes`));
  },

  door() {
    const { asking, invites, friends } = this.state, news = asking.length + invites.length, door = $("#friends-door");
    door.replaceChildren(...friends.slice(0, 3).map((who) => make(`<span class="head still">${headMarkup(this.people[who])}</span>`)), make(`<b>${friends.length ? "Friends" : "Find friends"}</b>`), ...(news ? [make(`<i>${news}</i>`)] : []));
    door.setAttribute("aria-label", news ? `Friends, ${news} waiting on you` : "Friends");
  },

  fill() {
    const { state } = this, feed = $("#feed"), top = feed.scrollTop;
    this.dishes = state.posts.filter((data) => data.who === "you" || state.friends.includes(data.who)).map((data) => new Dish(this, data));
    feed.replaceChildren(...this.dishes.map((d) => d.el));
    if (!this.dishes.length) feed.append(this.empty());
    feed.scrollTop = top;
    this.door();
  },

  empty() {
    const el = make(`<section class="nobody"><div><h2>nobody's eating yet</h2><p>Add a friend and their food shows up here. No code, no group needed.</p><button type="button" class="go">Find friends</button></div></section>`);
    el.querySelector(".go").onclick = () => this.open(friendsScreen(this));
    return el;
  },

  postMine(picked) {
    const { state } = this, data = { ...structuredClone(words.mine), id: "mine" + state.posts.length };
    data.tables = tablesFor(this, "you", picked);
    state.posts.unshift(data);
    this.close();
    $("#feed").scrollTop = 0;
    const eaters = words.arrivals.filter((who) => state.friends.includes(who));
    if (!eaters.length) return this.toast("Posted. Add friends so somebody can eat it");
    this.dishes[0].race(eaters);
  },

  restart() {
    const from = structuredClone(words.starts[this.start]);
    this.state = { asked: [], ...from, posts: structuredClone(words.posts) };
    for (const data of this.state.posts) data.tables = tablesFor(this, data.who, data.group);
    $("#screen").replaceChildren();
    $("#phone").classList.remove("inside");
    this.view = null;
    $("#feed").scrollTop = 0;
    this.fill();
    this.explain();
  },

  explain() {
    const rule = words.rules.find((r) => r.id === this.rule);
    document.querySelectorAll("[data-about]").forEach((el) => { el.textContent = rule[el.dataset.about]; });
    document.querySelectorAll("[data-rule]").forEach((el) => el.setAttribute("aria-pressed", el.dataset.rule === this.rule));
    document.querySelectorAll("[data-start]").forEach((el) => el.setAttribute("aria-pressed", el.dataset.start === this.start));
  }
};

$("#rules").append(...words.rules.map((rule) => {
  const el = make(`<button type="button" data-rule="${rule.id}"><b>${rule.name}</b>${rule.pick ? "<i>Claude's pick</i>" : ""}</button>`);
  el.onclick = () => { app.rule = rule.id; app.restart(); };
  return el;
}));
document.querySelectorAll("[data-start]").forEach((el) => { el.onclick = () => { app.start = el.dataset.start; app.restart(); }; });
$("#sound").onclick = ({ currentTarget: el }) => { const on = el.getAttribute("aria-pressed") !== "true"; el.setAttribute("aria-pressed", on); setSilent(on); };
$("#dock-feed").innerHTML = ICONS.feed;
$("#dock-shoot").innerHTML = ICONS.camera;
$("#dock-you").innerHTML = `<span class="head still">${headMarkup(app.people.you)}</span>`;
$("#dock-feed").onclick = () => $("#feed").scrollTo({ top: 0, behavior: "smooth" });
$("#dock-shoot").onclick = () => app.open(postingScreen(app));
$("#dock-you").onclick = $("#friends-door").onclick = () => app.open(friendsScreen(app));

function fit() {
  const narrow = innerWidth < 760, scale = narrow ? Math.min(innerWidth / 390, (innerHeight - document.querySelector(".dials").offsetHeight) / 844) : Math.min(1, (innerHeight - 40) / 844), phone = $("#phone");
  phone.style.setProperty("--scale", scale);
  $("#desk").style.width = 390 * scale + "px";
  $("#desk").style.height = 844 * scale + "px";
}
addEventListener("resize", fit);
app.restart();
fit();
document.fonts?.ready.then(fit);

let last = performance.now();
requestAnimationFrame(function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000), { scrollTop, clientHeight } = $("#feed");
  last = now;
  for (const dish of app.dishes) {
    const off = Math.abs(dish.el.offsetTop - scrollTop) / clientHeight;
    if (off > 1.1) continue;
    if (off < REACH && !app.view) dish.arrive();
    else if (off > REACH) dish.leave();
    dish.tick(dt);
  }
  requestAnimationFrame(frame);
});
window.mockup = app;
