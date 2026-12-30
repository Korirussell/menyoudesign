import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose } from "../core/sheets.js";
import { room } from "../feed/room.js";
import { giantName } from "../feed/giant-name.js";
import { world, onChange } from "../world/world.js";
import { emptySeat } from "./empty-seat.js";
import { times } from "./times.js";
import { wishFor, planTime, nudge, tellThem, callOff, short } from "../world/orders.js";
import { wishBy } from "../world/score.js";

const seat = (plan, who) => { const isIn = who === "me" || plan.came.includes(who); return `<span class="guest${isIn ? "" : " maybe"}">${isIn ? chefHead(who, 82) : `<span class="saved">${emptySeat(56, "?")}</span>`}<b>${who === "me" ? "You" : esc(world.name(who))}</b>${isIn ? `<i class="ticked">${icon("check", 14)}</i>` : Date.now() - (plan.askedAt || 0) < JUST ? "<i>just asked</i>" : `<button type="button" class="poke" data-tap="nudge" data-who="${who}" ${plan.nudged.includes(who) ? "disabled" : ""}>${plan.nudged.includes(who) ? "Reminded" : "Remind"}</button>`}</span>`; };
const JUST = 45000;
const quickFor = (held) => held.plan.day === "Tonight" ? ["On my way", "Running late", held.place ? "Booked it" : "Save me some"] : ["Can't wait", "Can we go later?", "Booked it"];
const line = ({ who, words }) => `<p class="${who === "me" ? "mine" : ""}">${who === "me" ? "" : chefHead(who, 34)}<span>${esc(words)}</span></p>`;

app.openPlan = (wish) => {
  const held = typeof wish === "string" ? wishFor(wish) : wish, plan = held?.plan;
  if (!plan) return;
  const dish = world.dish(held.dish), place = held.place || `${short(dish).toLowerCase()} at ${world.name(dish.who)}'s`;
  app.hush();
  const page = showPage(`visit cloth planpage${room.isShort ? " tight" : ""}`);
  page.style.setProperty("--cloth", world.cloth(plan.who[0]));
  let picks = false;
  page.innerHTML = `${topBar("")}<div class="scroll"></div><div class="quick">${quickFor(held).map((words) => `<button type="button" data-tap="quick" data-words="${words}">${words}</button>`).join("")}</div><form class="saying"><input maxlength="80" placeholder="Say something to everyone" aria-label="Say something to everyone"><button aria-label="Send">${icon("arrow", 22)}</button></form>`;
  const box = page.querySelector(".scroll"), input = page.querySelector("input");
  const draw = () => {
    if (held.plan !== plan) return leave();
    box.innerHTML = `<div class="gathering">${dish ? `<div class="onplate"><img src="${dish.photo}" alt=""></div>` : ""}<div class="guests">${["me", ...plan.who].map((who) => seat(plan, who)).join("")}</div></div>${giantName(place, 354)}<div class="facts"><button type="button" class="whenline" data-tap="when" ${held.place ? "" : "disabled"} aria-expanded="${picks}">${plan.time ? `${plan.day}, ${plan.time}${plan.isOn ? " PM" : "?"}` : `${plan.day}, until 11 PM`}${held.place ? `<u>${picks ? "Done" : "Change"}</u>` : ""}</button>${held.place ? `<button type="button" class="whenline" data-tap="go"><u>${icon("pin", 17)}Directions</u></button>` : ""}</div>${picks ? `<div class="when"><div role="group" aria-label="What time">${times(plan.day).map((time) => `<button type="button" data-tap="time" data-time="${time}" aria-pressed="${time === plan.time}">${time}</button>`).join("")}</div></div>` : ""}<div class="lines" aria-live="polite">${plan.lines.map(line).join("")}</div>`;
    box.scrollTop = plan.lines.length > 2 ? box.scrollHeight : 0;
  };
  const later = setTimeout(() => draw(), Math.max(0, JUST - (Date.now() - (plan.askedAt || 0))));
  const stop = onChange(draw), leave = () => { stop(); clearTimeout(later); dropPage(page); };
  onTap(page, {
    back: leave,
    go: () => app.toast(`Opens ${place} in Maps`),
    quick: ({ words }) => tellThem(held, words),
    when: () => { picks = !picks; draw(); },
    time: ({ time }) => { picks = false; planTime(held, time); },
    nudge: ({ who }) => { nudge(held, who); app.toast(`Reminded ${world.name(who)}`); },
    more: () => choose(place, [{ name: "We ate, post it", tap: () => { leave(); app.openCamera(wishBy(held.id)); } }, held.place ? { name: "Call it off", bad: true, tap: () => { leave(); callOff(held); app.toast("Plan's off. It's still on your list"); } } : { name: "Can't make it", bad: true, tap: () => { dish.isComing = false; leave(); callOff(held); app.redraw(dish.id); app.toast(`${world.name(dish.who)} knows you can't make it`); } }])
  });
  page.querySelector(".topbar").insertAdjacentHTML("beforeend", `<button type="button" class="round change" data-tap="more" aria-label="Change the plan">${icon("more")}</button>`);
  page.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const words = input.value.trim(); if (words) { input.value = ""; tellThem(held, words); } });
  draw();
};
