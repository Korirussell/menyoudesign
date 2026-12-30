import { make, onTap } from "../core/dom.js";
import { world, changed } from "../world/world.js";
import { icon } from "../core/icons.js";

export const knowsWhere = () => world.location === "on";

export function askLocation(done) {
  if (knowsWhere()) return done(true);
  const el = make(`<div class="iosask" role="alertdialog" aria-label="Location permission"><div><span class="map">${icon("pin", 34)}</span><b>Allow “MenYou” to use your location?</b><p>To show places near you when you tag food, and how far the places on your wish list are. Friends never see where you are.</p><button type="button" data-tap="yes">Allow Once</button><button type="button" data-tap="yes">Allow While Using App</button><button type="button" data-tap="no">Don't Allow</button></div></div>`);
  const answer = (isOn) => { el.remove(); world.location = isOn ? "on" : "off"; changed({ wants: true }); done(isOn); };
  onTap(el, { yes: () => answer(true), no: () => answer(false) });
  document.getElementById("over").append(el);
  el.querySelector("button").focus({ preventScroll: true });
}
export const forgetLocation = () => { world.location = "off"; changed({ wants: true }); };
