import { icon } from "../core/icons.js";
import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { crunch } from "../voice/effects.js";
import { wishFor, wantersOf, plan, list, sentence } from "../world/orders.js";

import { showPlan } from "../together/plan-card.js";

const CHEWS = 6, BEAT = 170;
export const days = () => ["Tonight", "Tomorrow", ...[2, 3].map((ahead) => new Date(Date.now() + ahead * 86400000).toLocaleDateString("en-US", { weekday: "long" }))];

export function showMatch(place) {
  const wish = wishFor(place), who = wantersOf(place).slice(0, 3);
  if (!wish || !who.length) return;
  app.hush();
  const page = showPage("match cloth"), dish = world.dish(wish.dish), choices = days(), both = who.length > 1 ? "all" : "both", them = list(who);
  let day = choices[0];
  page.style.setProperty("--cloth", world.cloth(who[0]));
  page.innerHTML = `<button type="button" class="round shut-it" data-tap="off" aria-label="Close">${icon("close", 20)}</button><div class="meeting"><div class="stage">${plateSvg("porcelain")}${dish ? `<img class="ascut" src="${dish.photo}" alt="">` : ""}</div>${["me", ...who].map((id, i) => `<span class="diner at${i}">${chefHead(id, 108)}</span>`).join("")}</div>${giantName(`${sentence(list(["me", ...who]))} ${both} want ${place}`, 354)}<div class="when"><p>When?</p><div role="group" aria-label="When">${choices.map((name) => `<button type="button" data-tap="day" data-day="${name}" aria-pressed="${name === day}">${name}</button>`).join("")}</div></div><div class="stack"><button type="button" class="pill main" data-tap="ask">Ask ${esc(them)}</button><button type="button" class="pill clear" data-tap="off">Just keep it on my list</button></div>`;
  const heads = [...page.querySelectorAll(".diner .chef")];
  let chews = 0;
  const chewing = setInterval(() => { if (!page.isConnected || chews++ >= CHEWS) { clearInterval(chewing); heads.forEach((head) => setMouth(head, 0.7)); return; } heads.forEach((head, i) => setMouth(head, (chews + i) % 2 ? 0.8 : 0)); }, BEAT);
  effect(crunch());
  onTap(page, {
    day: ({ day: name }) => { day = name; for (const button of page.querySelectorAll(".when button")) button.setAttribute("aria-pressed", button.dataset.day === day); },
    ask: () => {
      dropPage(page);
      plan(place, day);
      showPlan(place);
    },
    off: () => { wish.keptAt = Date.now(); dropPage(page); }
  });
}
