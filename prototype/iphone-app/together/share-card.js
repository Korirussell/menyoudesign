import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { showSheet, closeSheet } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { emptySeat } from "./empty-seat.js";

const WIDE = 240, FACE = 66, BRIGHT = "#F4D888";

export function shareCard({ dish, words, who, isInvite }) {
  const sent = (text) => () => { closeSheet(); app.toast(text); };
  const seats = who.map((id) => chefHead(id, isInvite ? FACE : who.length > 1 ? 74 : 96, { wide: !isInvite })).join("") + (isInvite ? emptySeat(FACE, "you?") : "");
  showSheet("fitted", `<div class="sharecard cloth${isInvite ? " inviting" : ""}" style="--cloth:${BRIGHT}"><div class="onplate"><img src="${dish.photo}" alt=""></div><div class="seated">${seats}</div>${giantName(words, WIDE)}<p>${isInvite ? "tap to add your face" : "want to come next time?"}</p><b>menyou</b></div><div class="stack push"><button type="button" class="pill main" data-tap="text">${icon("talk", 22)}${isInvite ? "Text it to them" : "Send to a friend"}</button>${isInvite ? "" : `<button type="button" class="pill clear" data-tap="story">Add to your story</button>`}</div>`, { name: "Share", taps: { text: sent(isInvite ? "Opens Messages with your plate and a link" : "Opens Messages with this picture"), story: sent("Opens your story with this picture") } });
}
