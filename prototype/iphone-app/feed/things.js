import { esc } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { THING_SIZES } from "./room.js";

const SHIRTS = ["#E8837A", "#86B3DE", "#F7DA92", "#8FBF9A", "#EFA3BD"];
export const BIGGER = { receipt: 2.5, place: 2.3, photo: 2.7, plate: 2.6, order: 2 };

const groupPhoto = (faces) => `<svg viewBox="0 0 320 312" preserveAspectRatio="xMidYMid slice"><rect width="320" height="312" fill="#8A4D33"/><g fill="#FFDF9A"><circle cx="58" cy="50" r="20"/><circle cx="186" cy="28" r="16"/><circle cx="275" cy="62" r="20"/></g>${faces.map((who, i) => {
  const x = (320 / faces.length) * (i + 0.5), up = i % 2 ? 36 : 0;
  return `<rect x="${x - 68}" y="${216 - up}" width="136" height="200" rx="56" fill="${SHIRTS[i % 5]}"/><image href="${i % 2 ? world.face(who).closed : world.face(who).open}" x="${x - 68}" y="${112 - up}" width="136" height="132" preserveAspectRatio="none"/>`;
}).join("")}</svg>`;

export const taped = (thing) => (thing.src ? `<img src="${thing.src}" alt="">` : groupPhoto(thing.faces || ["me", "ben", "dee"]));

export function thingHtml(thing) {
  if (thing.kind === "receipt") return `<span class="slip"><small>${esc(thing.from || "it was")}</small><b${thing.total.length > 5 ? ' class="long"' : ""}>${esc(thing.total)}</b></span>`;
  if (thing.kind === "photo") return `<span class="polaroid"><i class="tape"></i><span class="shot">${taped(thing)}</span><em${(thing.caption || "").length > 11 ? ' class="long"' : ""}>${esc(thing.caption)}</em></span>`;
  if (thing.kind === "order") return `<span class="ordered">${thing.who.slice(0, 3).map((who) => chefHead(who, 25)).join("")}<b>made for<br>${thing.who.includes("me") ? "you" : "them"}</b></span>`;
  if (thing.kind === "plate") return `<span class="sideplate"><img src="${thing.src}" alt=""><b>${thing.who === "me" ? "yours" : `${esc(world.name(thing.who))}'s`}</b></span>`;
  const name = thing.name || "", long = name.length > 13 || name.split(" ").some((w) => w.length > 7);
  return `<span class="coaster"><span class="rim"></span>${icon(name === "homemade" ? "house" : "pin", 17)}<b class="${long ? "long" : ""}">${esc(name.toLowerCase())}</b></span>`;
}

export const thingName = (thing) => ({ receipt: `receipt, ${[thing.from, thing.total].filter(Boolean).join(", ")}`, order: "ticket, order up", plate: `plate from ${world.name(thing.who)}`, place: `place, ${thing.name}`, photo: `photo${thing.caption ? `, ${thing.caption}` : ""}` })[thing.kind];
export const thingBox = (thing) => THING_SIZES[thing.kind];
