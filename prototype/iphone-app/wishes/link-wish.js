import { esc } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { world } from "../world/world.js";
import { openWishes } from "../world/score.js";

export function linkWish({ linked, guess, done }) {
  const all = openWishes().sort((a, b) => (b.key === guess?.key) - (a.key === guess?.key));
  const rows = all.map((w) => `<button type="button" class="choice" data-tap="wish" data-key="${w.key}" aria-pressed="${w.key === linked}">${w.dish ? `<img src="${w.dish.photo}" alt="">` : icon("pin", 24)}<b>${esc(w.name)}</b><i>${w.from ? `from ${esc(world.name(w.from))}` : ""}</i></button>`).join("");
  showSheet("table", `<div class="stack linking">${title("which wish is this?", 32)}<div class="picks">${rows}</div><button type="button" class="quietly" data-tap="unlink">${linked ? "Not a wish after all" : "None of these"}</button></div>`, { name: "Link a wish", taps: { wish: ({ key }) => { closeSheet(); done(key); }, unlink: () => { closeSheet(); done(null); } } });
}
