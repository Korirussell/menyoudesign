import { esc } from "../core/dom.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { spoken } from "../feed/tally.js";
import { course, COURSES } from "./course.js";
import { wantSlip } from "../kitchen/want.js";

const NOTCH = 13, INSET = 5, WIDE = 354;
export const owned = (who) => (who === "me" ? "Your" : `${world.name(who)}'s`);

function edge(tall) {
  const box = (at) => { const r = WIDE - at, b = tall - at, n = NOTCH; return `M${at + n} ${at}H${r - n}A${n} ${n} 0 0 0 ${r} ${at + n}V${b - n}A${n} ${n} 0 0 0 ${r - n} ${b}H${at + n}A${n} ${n} 0 0 0 ${at} ${b - n}V${at + n}A${n} ${n} 0 0 0 ${at + n} ${at}Z`; };
  return `<svg class="edge" width="${WIDE}" height="${tall}" aria-hidden="true"><path d="${box(9)}" stroke-width="1.5"/><path d="${box(9 + INSET)}" stroke-width=".7"/></svg>`;
}
export function trim(box) { for (const card of box.querySelectorAll(".menucard")) { card.querySelector(".edge")?.remove(); card.insertAdjacentHTML("afterbegin", edge(card.offsetHeight)); } }

function origin(dish) {
  const place = dish.things.find((t) => t.kind === "place" && t.name !== "homemade")?.name, price = dish.things.find((t) => t.kind === "receipt")?.total;
  return [place ? `from ${place}` : dish.homemade || dish.things.some((t) => t.kind === "place") ? "homemade" : "", price].filter(Boolean).join(", ");
}

function entry(dish, names, wants) {
  const eaters = world.eaters(dish), about = [names ? world.face(dish.who).name : "", origin(dish), world.gold?.dish === dish ? `gold, eaten in ${spoken(dish.cleanIn)}` : ""].filter(Boolean).join(", ");
  if (wants) return `<div class="entry"><button type="button" class="open" data-tap="pick" data-dish="${dish.id}"><img src="${dish.photo}" alt=""><span class="what"><b>${esc(dish.name)}</b>${about ? `<i>${esc(about)}</i>` : ""}</span></button>${wantSlip(dish)}</div>`;
  return `<button type="button" class="entry" data-tap="pick" data-dish="${dish.id}"><img src="${dish.photo}" alt=""><span class="what"><b>${esc(dish.name)}</b>${about ? `<i>${esc(about)}</i>` : ""}</span>${eaters.length ? `<span class="ate" aria-label="${eaters.length} ate it">${eaters.slice(0, 3).map((who) => chefHead(who, 24)).join("")}${eaters.length > 3 ? `<em>${eaters.length - 3} more</em>` : ""}</span>` : ""}</button>`;
}

export function menuCard({ title, under, dishes, names = false, wants = false, empty = "" }) {
  const sections = COURSES.map((name) => [name, dishes.filter((d) => course(d) === name)]).filter(([, list]) => list.length).sort(([, a], [, b]) => b[0].at - a[0].at);
  return `<article class="menucard"><header><b>${esc(title)}</b><i>${esc(under)}</i></header>${sections.map(([name, list]) => `<h2><span>${name}</span></h2>${list.map((dish) => entry(dish, names, wants)).join("")}`).join("") || `<p class="nothing">${esc(empty)}</p>`}</article>`;
}
