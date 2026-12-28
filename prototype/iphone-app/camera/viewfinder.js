import { icon } from "../core/icons.js";
import { PHOTO_SEEN } from "./shot.js";

const RECEIPT = [["1 croffle", "7.50"], ["1 flat white", "5.25"], ["SUBTOTAL", "12.75"], ["TAX", "1.02"], ["TOTAL", "13.77"], ["CARD", "**** 4821"]];
const SEES = {
  dish: `<img src="${PHOTO_SEEN}" alt="A croffle on a plate, a sample photo">`,
  receipt: `<div class="paperbill"><b>Juniper Cafe</b>${RECEIPT.map(([a, b]) => `<p><span>${a}</span><span>${b}</span></p>`).join("")}<em>THANK YOU!</em></div>`,
  photo: '<img src="assets/faces/sample-selfie-open.jpg" alt="A sample selfie">'
};
export const finder = (kind, more = "") => `<div class="finder ${kind}">${SEES[kind]}${more}</div>`;
export const CORNERS = '<svg class="corners" viewBox="0 0 358 440" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M30 60V30H60M298 30H328V60M328 380V410H298M60 410H30V380"/></svg>';
export const shutter = (name = "Take photo") => `<button type="button" class="shutter" data-tap="snap" aria-label="${name}"><i></i></button>`;
export const plain = (name, tap, label) => `<button type="button" class="bare" data-tap="${tap}" aria-label="${label}">${icon(name)}</button>`;
