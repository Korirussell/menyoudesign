import { make } from "./dom.js";
import { ICONS } from "./marks.js";
import { plate } from "./plates.js";
import { thingEl, NAMES, PLACES } from "./things.js";
import { shutter, pop } from "./sounds.js";

const ROOM = { left: 34, right: 356, top: 128, bottom: 520 }, STILL = 5;
const SHOTS = [{ who: ["you", "ben", "dee"], caption: "dec 24" }, { who: ["tre", "you", "noor", "cam"], caption: "dec 24" }, { food: "croffle_photo", caption: "before" }];
const BILL = { from: "Juniper Cafe", total: "$12.75" };

export function setTable(app, { photo, back, next }) {
  const el = make(`<section class="set-table"><button type="button" class="round back" aria-label="Back">${ICONS.back}</button>
    <div class="eaten">${plate(app.look.plate)}<img class="food" src="assets/photos/${photo}_cutout.webp" alt="Your croffle"></div>
    <div class="things"></div>
    <textarea class="called" maxlength="32" rows="2" placeholder="what is it?" aria-label="What is it?" spellcheck="false"></textarea>
    <div class="adds"></div>
    <button type="button" class="go-on">Next</button></section>`);
  el.style.setProperty("--cloth", app.me.cloth);
  const table = el.querySelector(".things"), name = el.querySelector("textarea"), adds = el.querySelector(".adds"), added = new Map(), buttons = {};
  let told = false;

  const show = () => {
    for (const kind in buttons) buttons[kind].setAttribute("aria-pressed", added.has(kind));
    el.classList.toggle("busy-table", added.size > 0);
  };
  const remove = (kind) => { added.get(kind)?.el.remove(); added.delete(kind); show(); };

  const put = (thing) => {
    const old = added.get(thing.kind)?.thing.at;
    remove(thing.kind);
    const set = { ...thing, at: old || { ...PLACES[thing.kind] } }, item = thingEl(set, app.people);
    item.setAttribute("aria-label", `Your ${NAMES[thing.kind]}. Drag to move it, tap to take it off`);
    item.classList.add("fresh");
    item.append(make(`<span class="off" aria-hidden="true">${ICONS.close}</span>`));
    table.append(item);
    added.set(thing.kind, { thing: set, el: item });
    carry(item, set.at, () => { if (item.classList.contains("picked")) return remove(thing.kind); table.querySelector(".picked")?.classList.remove("picked"); item.classList.add("picked"); });
    pop();
    show();
    if (!told) { told = true; app.toast("Drag it wherever you like"); }
  };

  const carry = (item, at, tap) => {
    let from = null;
    item.addEventListener("pointerdown", (e) => { item.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, at: { ...at }, far: false }; });
    item.addEventListener("pointermove", (e) => {
      if (!from) return;
      const k = table.getBoundingClientRect().width / table.offsetWidth, dx = (e.clientX - from.x) / k, dy = (e.clientY - from.y) / k;
      if (!from.far && Math.hypot(dx, dy) < STILL) return;
      from.far = true;
      item.classList.add("held");
      at.x = Math.round(Math.max(ROOM.left, Math.min(ROOM.right, from.at.x + dx)));
      at.y = Math.round(Math.max(ROOM.top, Math.min(ROOM.bottom, from.at.y + dy)));
      item.style.left = `${at.x}px`;
      item.style.top = `${at.y}px`;
    });
    const drop = () => { item.classList.remove("held", "fresh"); if (from && !from.far) tap(); from = null; };
    item.addEventListener("pointerup", drop);
    item.addEventListener("pointercancel", () => { item.classList.remove("held"); from = null; });
    item.addEventListener("click", (e) => { if (!e.detail) tap(); });
  };

  const camera = (inside, label, done) => {
    const view = make(`<div class="snap again"><button type="button" class="round close" aria-label="Close">${ICONS.close}</button>${inside}<p>${label}</p><button type="button" class="shutter" aria-label="Take the photo"></button></div>`);
    view.querySelector(".close").onclick = () => view.remove();
    view.querySelector(".shutter").onclick = () => { shutter(); view.classList.add("flash"); setTimeout(() => { view.remove(); done(); }, 260); };
    el.append(view);
  };
  const ask = (title, placeholder, most, done, more) => {
    const body = make(`<section class="sheet ask"><h3>${title}</h3><form><input maxlength="${most}" placeholder="${placeholder}" autocomplete="off" aria-label="${title}"><button class="send" aria-label="Add it">${ICONS.play}</button></form><button type="button" class="other">${more.label}</button></section>`);
    body.querySelector("form").onsubmit = (e) => { e.preventDefault(); const words = body.querySelector("input").value.trim(); if (words) { app.closeSheet(); done(words); } };
    body.querySelector(".other").onclick = () => { app.closeSheet(); more.act(); };
    app.openSheet(body, title);
    body.querySelector("input").focus({ preventScroll: true });
  };

  const ways = {
    drink: ["Drink", ICONS.cup, () => camera(`<img src="assets/photos/drink_latte_photo.webp" alt="A latte">`, "Snap your drink", () => put({ kind: "drink", photo: "drink_latte" }))],
    receipt: ["Price", ICONS.bill, () => ask("How much was it?", "$14", 9, (total) => put({ kind: "receipt", total: /^\d/.test(total) ? `$${total}` : total }), { label: "Snap the receipt instead", act: () => camera(`<div class="paper-shot"><div><b>${BILL.from}</b><i>1 croffle<s>7.50</s></i><i>1 flat white<s>5.25</s></i><u>TOTAL<s>${BILL.total}</s></u><i>CARD<s>•••• 4821</s></i><i>THANK YOU!</i></div></div>`, "Snap the receipt", () => { put({ kind: "receipt", ...BILL }); app.toast("Kept only the place and the total"); }) })],
    place: ["Place", ICONS.pin, () => ask("Where's it from?", "type the place", 24, (words) => put({ kind: "place", name: words }), { label: "It's homemade", act: () => put({ kind: "place", name: "homemade" }) })],
    photo: ["Photo", ICONS.picture, () => {
      const body = make(`<section class="sheet shots"><h3>Tape a photo down</h3><div></div></section>`);
      SHOTS.forEach((shot, i) => {
        const b = make(`<button type="button" aria-label="Photo ${i + 1}"></button>`);
        b.append(thingEl({ kind: "photo", ...shot }, app.people).firstElementChild);
        b.onclick = () => { app.closeSheet(); put({ kind: "photo", ...shot }); };
        body.querySelector("div").append(b);
      });
      app.openSheet(body, "Tape a photo down");
    }]
  };
  for (const [kind, [label, icon, act]] of Object.entries(ways)) {
    const b = buttons[kind] = make(`<button type="button" aria-pressed="false">${icon}<span>${label}</span></button>`);
    b.onclick = act;
    adds.append(b);
  }

  el.addEventListener("pointerdown", (e) => { if (!e.target.closest(".thing")) table.querySelector(".picked")?.classList.remove("picked"); });
  name.addEventListener("input", () => { name.value = name.value.replace(/\n/g, ""); name.classList.toggle("long", name.value.length > 24); });
  name.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); name.blur(); } });
  el.querySelector(".back").onclick = back;
  el.querySelector(".go-on").onclick = next;
  return { el, answers: () => ({ name: name.value.trim(), setting: [...added.values()].map((a) => a.thing) }) };
}
