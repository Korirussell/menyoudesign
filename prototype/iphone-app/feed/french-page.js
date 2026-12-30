import { make, esc } from "../core/dom.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";
import { PHONE, room } from "./room.js";
import { giantName } from "./giant-name.js";
import { course } from "./course.js";
import { clock, tally, latest, said } from "./tally.js";

export const chez = (who) => `Chez ${who === "me" ? world.face("me").name : world.name(who)}`;

const NOTCH = 13, IN = 4;
export function frame(w, h) {
  const box = (at) => { const r = w - at, b = h - at, n = NOTCH; return `M${at + n} ${at}H${r - n}A${n} ${n} 0 0 0 ${r} ${at + n}V${b - n}A${n} ${n} 0 0 0 ${r - n} ${b}H${at + n}A${n} ${n} 0 0 0 ${at} ${b - n}V${at + n}A${n} ${n} 0 0 0 ${at + n} ${at}Z`; };
  return `<svg class="frame" width="${w}" height="${h}" aria-hidden="true"><path d="${box(1)}" stroke-width="1.6"/><path d="${box(1 + IN)}" stroke-width=".7"/></svg>`;
}

export function origin(dish) {
  const place = dish.things.find((t) => t.kind === "place" && t.name !== "homemade")?.name, price = dish.things.find((t) => t.kind === "receipt")?.total;
  return [place ? `From ${place}` : dish.homemade || dish.things.some((t) => t.kind === "place") ? "Homemade" : "", price].filter(Boolean).join(", ");
}

export function frenchPage(page) {
  const { dish, stage } = page, mine = dish.who === "me";
  return [
    make(`<div class="framed">${frame(PHONE.w - 20, PHONE.h - PHONE.top - 49 - 92)}</div>`),
    make(`<header class="chez" style="top:${PHONE.top + 21}px"><span class="cook">${chefHead(dish.who, 46)}</span><b>${esc(chez(dish.who))}</b><i>${course(dish)}, ${clock(dish)}</i></header>`),
    make(`<button type="button" class="more" data-tap="more" style="top:${PHONE.top + 56}px" aria-label="${mine ? "Your dish" : "Report or hide this dish"}">${icon("more")}</button>`),
    make(`<div class="named" style="bottom:${page.nameUp}px">${giantName(dish.name, room.nameWide - 20)}</div>`),
    stage.people, make('<div class="timecard" hidden data-tap="away"></div>'),
    make('<footer class="foot"><button type="button" class="tale" data-tap="hear"></button><div class="bill"><span class="from"></span><i class="leader"></i><b class="likes"></b><span class="marked"></span></div><button type="button" class="remarks" data-tap="words"></button></footer>')
  ];
}

export function drawFrench(page) {
  const { dish, el } = page, $ = (q) => el.querySelector(q), lines = world.lines(dish), recent = latest(dish, room.isShort ? 1 : 2);
  $(".tale").hidden = !dish.story && !lines.length;
  $(".tale").innerHTML = `<span>${esc(dish.story ? said(dish.story) : "Hear everyone")}</span>`;
  $(".tale").setAttribute("aria-label", "Hear everyone");
  $(".from").innerHTML = [origin(dish), ...tally(dish)].filter(Boolean).slice(0, 2).map((t) => `<span>${esc(t)}</span>`).join("");
  $(".likes").textContent = dish.bites.length;
  $(".likes").setAttribute("aria-label", `${dish.bites.length} likes`);
  $(".remarks").innerHTML = recent.length && lines.length ? recent.map((line, i) => `<span class="remark"><b>${esc(world.name(line.who))}</b><q>${esc(said(line))}</q>${i === recent.length - 1 && lines.length > 1 ? `<i class="leader"></i><em>All ${lines.length}</em>` : ""}</span>`).join("") : `<span class="remark none">${dish.who === "me" ? "No comments yet" : "No comments yet. Yours could be first"}</span>`;
  page.hint.update();
}
