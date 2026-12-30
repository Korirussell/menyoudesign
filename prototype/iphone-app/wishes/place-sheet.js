import { esc } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { NEARBY, PLACES } from "../world/places.js";
import { askLocation, knowsWhere } from "./location.js";

const choice = (tap, sign, words, note, more = "") => `<button type="button" class="choice" data-tap="${tap}" ${more}>${icon(sign, 24)}<b>${esc(words)}</b><i>${esc(note)}</i></button>`;

export function placeSheet({ words, now = null, homemade, done }) {
  const chosen = (name) => `aria-pressed="${name === now}"`, here = now && now !== "homemade" ? choice("near", "pin", now, "tagged", `data-name="${esc(now)}" aria-pressed="true"`) : "";
  const pick = (name) => { closeSheet(); done(name); };
  const near = () => (knowsWhere() ? NEARBY.filter((name) => name !== now).map((name) => choice("near", "pin", name, PLACES[name].far, `data-name="${esc(name)}"`)).join("") : choice("where", "pin", "Show places near me", ""));
  const { inside } = showSheet("table", `<form class="stack ask">${title(words)}<div class="picks">${homemade ? choice("home", "house", "Homemade", "no location", chosen("homemade")) : ""}${here}<div class="near">${near()}</div></div><div class="row"><input class="field-one" type="text" autocomplete="off" maxlength="24" placeholder="or type the place" aria-label="Place name"><button type="submit" class="go" aria-label="Add it" disabled>${icon("arrow", 22)}</button></div></form>`, {
    name: words,
    taps: {
      home: () => { closeSheet(); homemade(); },
      near: ({ name }) => pick(name),
      where: () => askLocation((isOn) => { inside.querySelector(".near").innerHTML = isOn ? near() : '<p class="fineprint">No problem. Type the place instead.</p>'; })
    }
  });
  const input = inside.querySelector("input");
  input.addEventListener("input", () => { inside.querySelector(".go").disabled = !input.value.trim(); });
  inside.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const name = input.value.trim(); if (name) pick(Object.keys(PLACES).find((known) => known.toLowerCase() === name.toLowerCase()) || name); });
}
