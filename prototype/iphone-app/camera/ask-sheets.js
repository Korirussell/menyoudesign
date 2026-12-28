import { esc } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";

const field = (id, label, hint, value, longest) => `<input class="field-one" id="${id}" type="text" autocomplete="off" maxlength="${longest}" placeholder="${hint}" aria-label="${label}" value="${esc(value)}">`;

export function askSheet({ words, hint, longest, other, done, instead }) {
  const { inside } = showSheet("table", `<form class="stack ask">${title(words)}<div class="row">${field("asked", words, hint, "", longest)}<button type="submit" class="go" aria-label="Add it" disabled>${icon("play", 20)}</button></div><button type="button" class="quietly" data-tap="instead">${other}</button></form>`, { name: words, taps: { instead: () => { closeSheet(); instead(); } } });
  const input = inside.querySelector("input");
  input.addEventListener("input", () => { inside.querySelector(".go").disabled = !input.value.trim(); });
  inside.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); if (!input.value.trim()) return; closeSheet(); done(input.value.trim()); });
  input.focus({ preventScroll: true });
}

export function checkReceipt({ from, total }, done) {
  const { inside } = showSheet("table", `<form class="stack">${title("did I read that right?")}${field("total", "Total", "the total", total, 12)}${field("from", "Place on the receipt", "the place (you can skip this)", from, 24)}<p class="fineprint">Read on your phone. The picture is already gone, only these two are kept.</p><button type="submit" class="pill main">Put it on the table</button></form>`, { name: "Check the receipt" });
  const [sum, place] = inside.querySelectorAll("input"), go = inside.querySelector("[type=submit]");
  sum.addEventListener("input", () => { go.disabled = !sum.value.trim(); });
  inside.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); closeSheet(); done({ total: sum.value.trim(), from: place.value.trim() }); });
}

export function tapePhoto({ snap, pick }) {
  const day = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }).toLowerCase();
  const { inside } = showSheet("table", `<div class="stack">${title("tape a photo down")}${field("caption", "Caption", "write on it (you can skip this)", day, 24)}<button type="button" class="pill main" data-tap="snap">Take one now</button><button type="button" class="quietly" data-tap="pick">Pick from your photos</button><p class="fineprint mid">Only people in your groups can see this photo</p></div>`, { name: "Tape a photo down", taps: { snap: () => leave(snap), pick: () => leave(pick) } });
  const leave = (next) => { const caption = inside.querySelector("input").value.trim(); closeSheet(); next(caption); };
}
