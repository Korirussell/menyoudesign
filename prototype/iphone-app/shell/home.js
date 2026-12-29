import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { heart, LEAVES } from "../core/heart.js";
import { cleanSvg } from "../core/plates.js";
import { underDish } from "../feed/under-dish.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { crunch, slurp } from "../voice/effects.js";

const APPS = ["#8FBF9A", "#86B3DE", "#F0B09A", "#C5D5A8", "#F4D888", "#EFA3BD", "#B9A7DA"];
const newest = () => world.feed.find((d) => d.who !== "me");

export function widgetFace(dish, isButton) {
  if (!dish) return `<div class="widget cloth" style="--cloth:#EFE3CF"><div class="quiet"><img src="assets/faces/chef-closed.webp" alt=""><b class="giant">Kitchen's quiet</b><p>Friends' new dishes land here</p></div></div>`;
  const eaten = dish.bites.includes("me"), isClean = world.isClean(dish), size = dish.sizes.me || "chomp", mark = heart({ drink: dish.isDrink, eaten, cut: eaten ? (size === "devour" ? "devoured" : "chomped") : "none", level: eaten ? LEAVES[size] : undefined }, 34);
  return `<div class="widget cloth" style="--cloth:${world.cloth(dish.who)}">${isButton ? `<button type="button" class="open" data-tap="dish" data-id="${dish.id}" aria-label="Open ${esc(dish.name)}"></button>` : ""}<div class="pic"><div class="stage">${isClean ? `<div class="clean on">${cleanSvg({ gold: world.heats(dish).some((h) => h.clean && world.gold(h.group)?.dish === dish) })}</div>` : `${underDish(dish)}<img class="ascut" src="${dish.photo}" alt="">`}</div></div><p><span>${esc(world.name(dish.who))}</span><b class="giant">${esc(dish.name)}</b></p>${isButton ? `<button type="button" class="bite" data-tap="bite" data-id="${dish.id}" aria-label="${eaten ? "Chomped" : "Chomp from the widget"}">${mark}</button>` : `<span class="bite">${mark}</span>`}</div>`;
}

export class Home {
  constructor() {
    this.el = document.getElementById("springboard");
    onTap(this.el, {
      open: () => this.leave(),
      dish: ({ id }) => { this.leave(); app.go("feed"); app.feed.jumpTo(id); app.feed.near(); },
      bite: ({ id }) => { const dish = world.dish(id); if (!dish || dish.bites.includes("me")) return; effect(dish.isDrink ? slurp(1) : crunch()); world.eat(dish, "me"); this.draw(); }
    });
    this.draw();
  }
  get isOpen() { return !this.el.hidden; }
  draw() {
    this.el.className = "cloth";
    this.el.style.setProperty("--cloth", "#AFCFE8");
    this.el.innerHTML = `<div class="grid"><div class="wide">${widgetFace(newest(), true)}<small>MenYou</small></div>${APPS.slice(0, 4).map((c) => `<i style="background:${c}"></i>`).join("")}<button type="button" class="icon-menyou" data-tap="open"><img src="assets/icon.webp" alt=""><small>MenYou</small></button>${APPS.slice(4).map((c) => `<i style="background:${c}"></i>`).join("")}</div><p class="starthere">Tap MenYou to open it. The plate up here is the home screen widget, and its heart works too.</p>`;
  }
  leave() { if (!this.isOpen) return; this.el.classList.add("away"); setTimeout(() => { this.el.hidden = true; this.el.classList.remove("away"); }, 260); app.isHome = false; app.arrive(); }
  show() { app.hush(); app.isHome = true; this.draw(); this.el.hidden = false; }
}
