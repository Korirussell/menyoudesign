import { make, esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { choose } from "../core/sheets.js";
import { PLATES } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { world } from "../world/world.js";
import { PHONE, NAME_UP, room, MIDDLE } from "../feed/room.js";
import { giantName } from "../feed/giant-name.js";
import { thingHtml, thingBox, thingName } from "../feed/things.js";
import { askSheet, checkReceipt, tapePhoto } from "./ask-sheets.js";
import { placeSheet } from "../wishes/place-sheet.js";
import { withSheet } from "../together/with-sheet.js";
import { linkWish } from "../wishes/link-wish.js";
import { looksLike, openWishes, wishBy } from "../world/score.js";
import { finder, shutter, plain } from "./viewfinder.js";
import { pickFile, ownPhoto } from "./shot.js";
import { underDish } from "../feed/under-dish.js";
import { heads } from "../kitchen/ticket.js";
import { fixCut } from "./fix-cut.js";

const SPOTS = { receipt: [47, 470, -8], place: [338, 474, 9], photo: [58, 212, -9] }, REACH = { left: -161, right: 161, up: -210, down: 182 }, ALONE = 1.02, WITH = 0.94;
const clean = (total) => (/^\d/.test(total.trim()) ? `$${total.trim()}` : total.trim()).slice(0, 12);

export const served = (serving, plate = serving.plate) => {
  const isPhoto = plate === "photo" || !serving.shot.cut;
  return `${underDish({ isDrink: serving.fare === "drink", isCut: !isPhoto, food: serving.shot.food, plate })}<img class="${isPhoto ? "asphoto" : "ascut"}" src="${isPhoto ? serving.shot.photo : serving.shot.cut}" alt="">`;
};

export class SetTable {
  constructor(serving, { back, next, now }) {
    Object.assign(this, { serving, back, next });
    const el = this.el = showPage("setting cloth");
    el.style.setProperty("--cloth", world.cloth("me"));
    el.innerHTML = `<div class="plates" aria-label="Your dish, swipe to change the plate"></div><div class="laid"></div><div class="plate-dots"></div><div class="naming" style="bottom:${NAME_UP}px"><div class="namebox"><span class="shown"></span><textarea rows="1" maxlength="32" placeholder="what is it?" aria-label="Dish name" spellcheck="false"></textarea></div></div><header style="top:${PHONE.top + 10}px"></header><footer><div class="adds"></div><div class="posting"><button type="button" class="pill main" data-tap="next">${icon("mic", 22)}Record the story</button><button type="button" class="pill clear" data-tap="now">Just post</button></div></footer>`;
    onTap(el, {
      back: () => { dropPage(el); back(); },
      fix: () => fixCut(serving.shot, (fixed) => { if (fixed) { serving.shot = fixed; if (serving.plate === "photo") serving.plate = "porcelain"; this.drawPlates(); this.drawTop(); } }),
      next: () => next(), now: () => now(),
      more: () => choose("Anything else?", [{ name: "The price", tap: () => this.price() }, { name: "A group photo", tap: () => this.photo() }, { name: serving.fare === "drink" ? "It's food, not a drink" : "It's a drink, not food", tap: () => this.pour() }]),
      price: () => this.price(), place: () => this.place(), photo: () => this.photo(),
      with: () => withSheet({ picked: serving.crew, place: serving.things.find((t) => t.kind === "place" && t.name !== "homemade")?.name, dish: { photo: serving.shot.cut || serving.shot.photo, isCut: !!serving.shot.cut }, done: (crew) => { serving.crew = crew; this.drawAdds(); } }),
      wish: () => linkWish({ linked: serving.link, guess: looksLike(serving), done: (link) => { serving.link = link; this.drawAdds(); } }),
      off: ({ kind }) => this.take(kind)
    });
    this.words = el.querySelector("textarea");
    this.words.value = serving.name;
    this.words.addEventListener("input", () => { if (this.words.value.includes("\n")) { this.words.value = this.words.value.replaceAll("\n", ""); this.words.blur(); } serving.name = this.words.value; this.sizeName(); this.drawAdds(); });
    this.words.addEventListener("focus", () => { el.classList.add("typing"); this.sizeName(); });
    this.words.addEventListener("blur", () => { el.classList.remove("typing"); this.sizeName(); });
    this.words.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); this.words.blur(); } });
    el.querySelector(".plates").addEventListener("scroll", (e) => { const plate = this.styles[Math.round(e.target.scrollLeft / 390)]; if (plate && plate !== serving.plate) { serving.plate = plate; this.drawTop(); } }, { passive: true });
    this.mouseSwipes(el.querySelector(".plates"));
    this.dragThings(el.querySelector(".laid"));
    this.drawPlates(); this.drawTop(); this.drawThings(); this.sizeName();
  }

  get isOnCoaster() { return this.serving.fare === "drink" && this.serving.plate !== "photo"; }
  get styles() { return this.isOnCoaster ? [this.serving.plate] : this.serving.shot.cut ? Object.keys(PLATES) : ["photo"]; }
  drawTop() {
    const { cut } = this.serving.shot;
    this.el.querySelector("header").innerHTML = `${plain("back", "back", "Back")}<span>${cut ? "" : "Couldn't cut it out, so it's the photo"}</span><button type="button" class="fix" data-tap="fix">${cut ? "Fix cut-out" : "Cut it out"}</button>`;
    const dots = this.el.querySelector(".plate-dots"), at = this.styles.indexOf(this.serving.plate);
    dots.hidden = this.styles.length < 2 || room.isShort;
    dots.style.top = `${room.middle.y + 128 * room.unit}px`;
    dots.innerHTML = `${this.styles.map((_, i) => `<u class="${i === at ? "on" : ""}"></u>`).join("")}<span>Swipe for other plates</span>`;
  }
  drawPlates() {
    const box = this.el.querySelector(".plates");
    box.innerHTML = this.styles.map((plate) => `<div class="one"><div class="stage" style="left:${room.middle.x - MIDDLE.x}px;top:${room.middle.y - MIDDLE.y}px;transform-origin:${MIDDLE.x}px ${MIDDLE.y}px">${served(this.serving, plate)}</div></div>`).join("");
    box.scrollLeft = Math.max(0, this.styles.indexOf(this.serving.plate)) * 390;
    this.scale();
  }
  scale() { for (const s of this.el.querySelectorAll(".one .stage")) s.style.transform = `scale(${room.unit * (this.serving.things.length ? WITH : ALONE)})`; }
  pour() { this.serving.fare = this.serving.fare === "drink" ? "food" : "drink"; this.drawPlates(); this.drawTop(); }
  drawAdds() {
    const { link, crew, things } = this.serving, wish = link && wishBy(link), guess = !link && looksLike(this.serving), has = (kind) => things.some((t) => t.kind === kind);
    const adds = [
      ["with", crew.length ? heads(crew.slice(0, 2), 26) : icon("people", 25), crew.length ? `With ${world.name(crew[0])}${crew.length > 1 ? ` + ${crew.length - 1}` : ""}` : "With", crew.length],
      ...(openWishes().length ? [["wish", wish?.dish ? `<img src="${wish.dish.photo}" alt="">` : icon("star", 25), wish ? "On my list" : guess ? "Your wish?" : "Wish", wish, guess]] : []),
      ...(has("place") ? [] : [["place", icon("pin", 25), "Place", false]]), ["more", icon("more", 25), "Extras", has("receipt") || has("photo")]
    ];
    this.el.querySelector(".adds").classList.toggle("three", adds.length < 4);
    this.el.querySelector(".adds").innerHTML = adds.map(([tap, sign, name, isOn, hints]) => `<button type="button" class="${hints ? "hints" : ""}" data-tap="${tap}" aria-pressed="${!!isOn}"><span class="sign">${sign}</span><b>${esc(name)}</b>${isOn ? `<i class="ticked">${icon("check", 13)}</i>` : ""}</button>`).join("");
  }
  sizeName() {
    const { words, serving } = this, isTyping = document.activeElement === words, shown = this.el.querySelector(".shown");
    shown.innerHTML = !isTyping && serving.name.trim() ? giantName(serving.name, room.nameWide, "span") : "";
    shown.querySelector(".name span:last-child")?.insertAdjacentHTML("beforeend", icon("pencil", 24));
    words.classList.toggle("clear", !isTyping && !!serving.name.trim());
    words.style.fontSize = `${serving.name.length > 24 ? 45 : 56}px`;
    words.style.height = "auto";
    words.style.height = `${Math.max(shown.offsetHeight, words.scrollHeight)}px`;
  }
  drawThings(fresh) {
    this.el.querySelector(".laid").innerHTML = this.serving.things.map((thing) => { const [w, h] = thingBox(thing), at = room.spot(thing); return `<div class="lay${fresh === thing.kind ? " fresh" : ""}${this.picked === thing.kind ? " picked" : ""}" data-kind="${thing.kind}" style="left:${at.x - w / 2}px;top:${at.y - h / 2}px;width:${w}px;height:${h}px;--turn:${thing.turn}deg;--unit:${room.unit}"><button type="button" class="hold" aria-label="Your ${esc(thingName(thing))}. Drag to move it, tap to take it off">${thingHtml(thing)}</button><button type="button" class="off" data-tap="off" data-kind="${thing.kind}" aria-label="Take it off">${icon("close", 16)}</button></div>`; }).join("");
    this.drawAdds();
    this.scale();
  }

  put(kind, write) {
    const { things } = this.serving, [x, y, turn] = SPOTS[kind], old = things.find((t) => t.kind === kind);
    this.serving.things = [...things.filter((t) => t.kind !== kind), { kind, x: old?.x ?? (x - 195) / 300, y: old?.y ?? (y - 338) / 300, turn, ...write }];
    this.drawThings(kind);
    if (!this.hinted) { this.hinted = true; app.toast("Drag it wherever you like"); }
  }
  take(kind) { this.picked = null; this.serving.things = this.serving.things.filter((t) => t.kind !== kind); this.drawThings(); }

  price() { askSheet({ words: "how much was it?", hint: "$14", longest: 12, other: "Snap the receipt instead", done: (total) => this.put("receipt", { total: clean(total) }), instead: () => this.snap("receipt", () => checkReceipt({ from: "Juniper Cafe", total: "$13.77" }, ({ total, from }) => this.put("receipt", { total: clean(total), from }))) }); }
  place() { placeSheet({ words: "where's it from?", now: this.serving.things.find((t) => t.kind === "place")?.name, done: (name) => this.put("place", { name }), homemade: () => this.put("place", { name: "homemade" }) }); }
  photo() {
    tapePhoto({
      snap: (caption) => this.snap("photo", () => this.put("photo", { caption, src: "assets/faces/sample-selfie-open.jpg" })),
      pick: (caption) => pickFile(async (file) => { try { this.put("photo", { caption, src: (await ownPhoto(file)).photo }); } catch { app.toast("That photo didn't open. Try another"); } })
    });
  }
  snap(kind, done) {
    const page = showPage("snapping", { white: true });
    page.innerHTML = `<div class="topline">${plain("close", "off", "Never mind")}<b>${kind === "receipt" ? "Snap the receipt" : "Snap your table"}</b>${kind === "photo" ? '<button type="button" class="turn" data-tap="turn">Front camera</button>' : "<span></span>"}</div>${finder(kind)}${kind === "receipt" ? "<p>Read on your phone. The picture isn't kept or sent.</p>" : "<p></p>"}${shutter("Take the photo")}`;
    onTap(page, { off: () => dropPage(page), turn: (_, button) => { button.textContent = button.textContent === "Front camera" ? "Back camera" : "Front camera"; }, snap: () => { dropPage(page); done(); } });
  }

  mouseSwipes(box) {
    let from = null;
    box.addEventListener("pointerdown", (e) => { this.picked = null; if (e.pointerType === "mouse") { from = { x: e.clientX, at: box.scrollLeft }; box.style.scrollSnapType = "none"; box.setPointerCapture(e.pointerId); } });
    box.addEventListener("pointermove", (e) => { if (from) box.scrollLeft = from.at - (e.clientX - from.x) / app.zoom(); });
    box.addEventListener("pointerup", (e) => {
      if (!from) return;
      const moved = (e.clientX - from.x) / app.zoom(), now = Math.round(from.at / 390) + (moved < -40 ? 1 : moved > 40 ? -1 : 0);
      from = null;
      box.scrollTo({ left: now * 390, behavior: "smooth" });
      setTimeout(() => { box.style.scrollSnapType = ""; }, 380);
    });
    box.tabIndex = 0;
    box.addEventListener("keydown", (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); box.scrollTo({ left: (Math.round(box.scrollLeft / 390) + by) * 390, behavior: "smooth" }); } });
  }
  dragThings(layer) {
    let held = null;
    layer.addEventListener("pointerdown", (e) => {
      const hold = e.target.closest(".hold");
      if (!hold) return;
      const el = hold.parentElement, thing = this.serving.things.find((t) => t.kind === el.dataset.kind);
      held = { el, thing, x: e.clientX, y: e.clientY, from: { x: thing.x, y: thing.y }, moved: false };
      hold.setPointerCapture(e.pointerId);
    });
    layer.addEventListener("pointermove", (e) => {
      if (!held) return;
      const dx = (e.clientX - held.x) / app.zoom(), dy = (e.clientY - held.y) / app.zoom(), { el, thing, from } = held, wide = 300 * room.unit;
      if (!held.moved && Math.hypot(dx, dy) < 5) return;
      held.moved = true;
      el.classList.add("held");
      thing.x = Math.min(REACH.right, Math.max(REACH.left, (from.x + dx / wide) * 300)) / 300;
      thing.y = Math.min(REACH.down, Math.max(REACH.up, (from.y + dy / wide) * 300)) / 300;
      const [w, h] = thingBox(thing), at = room.spot(thing);
      el.style.left = `${at.x - w / 2}px`; el.style.top = `${at.y - h / 2}px`;
    });
    layer.addEventListener("pointerup", () => {
      if (!held) return;
      const { el, thing, moved } = held;
      held = null;
      el.classList.remove("held");
      if (moved) return;
      if (this.picked === thing.kind) return this.take(thing.kind);
      this.picked = thing.kind;
      for (const other of layer.children) other.classList.toggle("picked", other === el);
    });
  }
}
export { make };
