import { esc } from "../core/dom.js";
import { chefHead } from "../core/chef-head.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { world } from "../world/world.js";

export function withSheet({ picked, done }) {
  let who = [...picked];
  const friends = world.friends.filter(world.isShown);
  const draw = () => `<div class="stack">${title("who ate with you?", 32)}<div class="crew" role="group" aria-label="Who ate with you">${friends.map((id) => `<button type="button" data-tap="who" data-who="${id}" aria-pressed="${who.includes(id)}">${chefHead(id, 58)}<b>${esc(world.name(id))}</b></button>`).join("") || "<p>Add friends first, then you can tag them here.</p>"}</div><p class="fineprint">They show on the post once they say yes.</p><button type="button" class="pill main" data-tap="done">${who.length ? `Add ${who.length}` : "Just me"}</button></div>`;
  const sheet = showSheet("table", draw(), { name: "Who ate with you", taps: { who: ({ who: id }) => { who = who.includes(id) ? who.filter((x) => x !== id) : [...who, id]; sheet.redraw(draw()); }, done: () => { closeSheet(); done(who); } } });
}
