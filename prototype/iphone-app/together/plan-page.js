import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { room } from "../feed/room.js";
import { world, onChange } from "../world/world.js";
import { wishFor, planTime, nudge, tellThem, callOff } from "../world/orders.js";
import { wishBy } from "../world/score.js";

const TIMES = ["6:30", "7:00", "7:30", "8:00"];
const friend = (plan, who) => { const name = esc(world.name(who)), isIn = plan.came.includes(who), isNudged = plan.nudged.includes(who); return `<div class="going">${chefHead(who, 48)}<p><b>${name}</b><i>${isIn ? "is in" : "hasn't answered"}</i></p>${isIn ? `<i class="ticked">${icon("check", 16)}</i>` : `<button type="button" class="tab-pill" data-tap="nudge" data-who="${who}" ${isNudged ? "disabled" : ""}>${isNudged ? "Nudged" : `Nudge ${name}`}</button>`}</div>`; };
const line = ({ who, words }) => `<p class="${who === "me" ? "mine" : ""}">${who === "me" ? "" : chefHead(who, 34)}<span>${esc(words)}</span></p>`;

app.openPlan = (place) => {
  const held = wishFor(place), plan = held?.plan;
  if (!plan) return;
  const dish = world.dish(held.dish);
  app.hush();
  const page = showPage("visit cloth planpage");
  page.style.setProperty("--cloth", world.cloth(plan.who[0]));
  page.innerHTML = `${topBar("")}<div class="scroll"></div><form class="saying"><input maxlength="80" placeholder="Say something to everyone" aria-label="Say something to everyone"><button aria-label="Send">${icon("arrow", 22)}</button></form><div class="stack"><button type="button" class="pill main" data-tap="post">We ate, post it</button></div>`;
  const box = page.querySelector(".scroll"), input = page.querySelector("input");
  const draw = () => {
    if (held.plan !== plan) return leave();
    box.innerHTML = `${dish && !room.isShort ? `<div class="onplate"><img src="${dish.photo}" alt=""></div>` : ""}${giantName(place, 354)}<p class="lead">${plan.day} at ${plan.time}</p><div class="when"><div role="group" aria-label="What time">${TIMES.map((time) => `<button type="button" data-tap="time" data-time="${time}" aria-pressed="${time === plan.time}">${time}</button>`).join("")}</div></div>${plan.who.map((who) => friend(plan, who)).join("")}<div class="lines" aria-live="polite">${plan.lines.map(line).join("")}</div>`;
    box.scrollTop = plan.lines.length > 2 ? box.scrollHeight : 0;
  };
  const stop = onChange(draw), leave = () => { stop(); dropPage(page); };
  onTap(page, {
    back: leave,
    time: ({ time }) => planTime(held, time),
    nudge: ({ who }) => nudge(held, who),
    more: () => choose(place, [{ name: "Call it off", bad: true, tap: () => { leave(); callOff(place); app.toast("Plan's off. It's still on your list"); } }]),
    post: () => { leave(); app.openCamera(wishBy(held.id)); }
  });
  page.querySelector(".topbar").insertAdjacentHTML("beforeend", `<button type="button" class="round change" data-tap="more" aria-label="Change the plan">${icon("more")}</button>`);
  page.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); const words = input.value.trim(); if (words) { input.value = ""; tellThem(held, words); } });
  draw();
};
