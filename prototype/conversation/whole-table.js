import { make } from "./dom.js";
import { plate } from "./plates.js";
import { Food } from "./food.js";
import { Head } from "./head.js";
import { still } from "./tilt.js";
import { pop } from "./sounds.js";

const SMALL = 0.5, SKY = 100, PLATE_AT = { x: 195, y: 338 }, PINCH = 0.82, SPREAD = 1.2, WHEEL = 26, ZOOM_MS = 460, REST_MS = 500;
const EASE = "cubic-bezier(.3, .9, .25, 1)";

function placeFor(post, app) {
  const { data } = post;
  const el = make(`<button type="button" class="place"><span class="mini"><span class="eaten"></span><span class="who"></span><span class="called"></span></span></button>`);
  el.style.setProperty("--cloth", post.host.cloth);
  el.setAttribute("aria-label", `${data.name}, by ${post.host.name}`);
  const food = new Food(data.photo, app.shapes[data.photo], app.look), eaten = el.querySelector(".eaten"), called = el.querySelector(".called");
  data.chomps.forEach((_, slot) => { const b = food.bite(slot, post.food.bites[slot]?.size); b.gone = b.to = 1; });
  eaten.append(make(plate(app.look.plate || data.plate)), food.el, ...data.chomps.map((who, slot) => new Head(app.people[who], post.atBite(slot)).el));
  eaten.querySelectorAll(".head").forEach((head) => { head.tabIndex = -1; });
  el.querySelector(".mini").prepend(post.mess.el.cloneNode(true));
  el.querySelectorAll(".mess .away").forEach((stain) => stain.classList.remove("away"));
  el.querySelector(".mini").append(post.things.el.cloneNode(true));
  el.classList.toggle("has-setting", post.el.classList.contains("has-setting"));
  el.querySelectorAll(".thing").forEach((thing) => thing.replaceWith(Object.assign(document.createElement("span"), { className: thing.className, innerHTML: thing.innerHTML, style: thing.style.cssText })));
  el.querySelector(".who").append(new Head(post.host, { x: 38, y: 54, s: 0.9, r: -4 }).el, make(`<i>${data.at}</i>`));
  called.textContent = data.name;
  called.classList.toggle("long", post.long);
  return el;
}

export class WholeTable {
  constructor(app, el, feed) {
    Object.assign(this, { app, el, feed, open: false, until: 0 });
    this.watch(app.phone);
  }

  show() {
    if (this.open || this.app.busy || performance.now() < this.until) return;
    const { app, el, feed } = this, front = feed.nearest();
    if (!front) return;
    front.leave();
    this.places = new Map(feed.posts.map((post) => [post, placeFor(post, app)]));
    const cloth = make(`<div class="long-cloth"></div>`);
    cloth.append(...this.places.values());
    for (const [post, place] of this.places) place.onclick = () => this.hide(post);
    el.replaceChildren(cloth);
    this.cloth = cloth;
    el.inert = false;
    app.busy = this.open = true;
    app.phone.classList.add("zoomed-out");
    app.onZoom?.(true);
    const place = this.places.get(front);
    el.scrollTop = place.offsetTop - el.clientHeight / 2 + place.offsetHeight / 2;
    pop();
    this.zoom(place, false);
  }

  hide(post = this.closest()) {
    if (!this.open || performance.now() < this.until) return;
    const { app, el, feed } = this;
    this.open = false;
    el.inert = true;
    feed.jumpTo(post);
    app.phone.classList.remove("zoomed-out");
    app.onZoom?.(false);
    pop();
    this.zoom(this.places.get(post), true).then(() => { el.replaceChildren(); app.busy = false; });
  }

  drop() {
    this.open = false;
    this.el.inert = true;
    this.el.replaceChildren();
    this.app.phone.classList.remove("zoomed-out");
    this.app.onZoom?.(false);
  }

  zoom(place, into) {
    const x = place.offsetLeft + PLATE_AT.x * SMALL, y = place.offsetTop - this.el.scrollTop + (PLATE_AT.y - SKY) * SMALL, top = this.el.scrollTop;
    const near = { transform: `translate(${PLATE_AT.x - x / SMALL}px, ${PLATE_AT.y - y / SMALL}px) scale(${1 / SMALL})` }, far = { transform: "none" };
    const time = still() ? 1 : ZOOM_MS;
    this.until = performance.now() + REST_MS;
    this.cloth.style.transformOrigin = `0 ${top}px`;
    place.classList.add("front");
    if (into) this.el.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: time, fill: "none" });
    return this.cloth.animate(into ? [far, near] : [near, far], { duration: time, easing: EASE, fill: into ? "forwards" : "none" }).finished;
  }

  closest(at = { x: PLATE_AT.x, y: this.el.clientHeight / 2 }) {
    const { scrollTop } = this.el, off = (p) => Math.hypot(p.offsetLeft + p.offsetWidth / 2 - at.x, p.offsetTop + p.offsetHeight / 2 - scrollTop - at.y);
    return [...this.places].reduce((a, b) => (off(b[1]) < off(a[1]) ? b : a))[0];
  }

  watch(phone) {
    const inPhone = (x, y) => { const box = phone.getBoundingClientRect(), k = box.width / phone.offsetWidth; return { x: (x - box.left) / k, y: (y - box.top) / k }; };
    let wide = 0, turned = 0, rest;
    const pinched = (closer, at) => (closer ? this.show() : this.open && this.hide(this.closest(at)));
    const gap = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    phone.addEventListener("touchstart", (e) => { wide = e.touches.length === 2 ? gap(e.touches) : 0; }, { passive: true });
    phone.addEventListener("touchmove", (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      if (!wide) return;
      const [a, b] = e.touches, now = gap(e.touches) / wide;
      if (now > PINCH && now < SPREAD) return;
      wide = 0;
      pinched(now <= PINCH, inPhone((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2));
    }, { passive: false });
    phone.addEventListener("gesturestart", (e) => e.preventDefault());
    phone.addEventListener("wheel", (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      turned += e.deltaY;
      clearTimeout(rest);
      rest = setTimeout(() => { turned = 0; }, 180);
      if (Math.abs(turned) < WHEEL) return;
      pinched(turned > 0, inPhone(e.clientX, e.clientY));
      turned = 0;
    }, { passive: false });
  }
}
