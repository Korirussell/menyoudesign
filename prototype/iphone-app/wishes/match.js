import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { room } from "../feed/room.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { crunch } from "../voice/effects.js";
import { wishFor, wantersOf, plan, list, sentence } from "../world/orders.js";
import { days, times } from "../together/times.js";
import { PLACES } from "../world/places.js";

const CHEWS = 6, BEAT = 170;

export function showMatch(place) {
  const wish = wishFor(place), who = wantersOf(place).slice(0, 3);
  if (!wish || !who.length) return;
  app.hush();
  const page = showPage(`match cloth${room.isShort ? " tight" : ""}`), dish = world.dish(wish.dish), choices = days(), both = who.length > 1 ? "all" : "both", them = list(who);
  const options = (tap, names, held) => names.map((name) => `<button type="button" data-tap="${tap}" data-name="${name}" aria-pressed="${name === held}">${name}</button>`).join(""), open = PLACES[place]?.until;
  let day = choices[0], time = times(day)[0];
  const when = () => `<p>When?${open ? `<i>Open until ${open}</i>` : ""}</p><div role="group" aria-label="What day">${options("day", choices, day)}</div><div role="group" aria-label="What time">${options("time", times(day), time)}</div>`, draw = () => { page.querySelector(".when").innerHTML = when(); };
  page.style.setProperty("--cloth", world.cloth(who[0]));
  page.innerHTML = `<div class="meeting"><div class="stage">${plateSvg("porcelain")}${dish ? `<img class="ascut" src="${dish.photo}" alt="">` : ""}</div>${["me", ...who].map((id, i) => `<span class="diner at${i}">${chefHead(id, 108)}</span>`).join("")}</div>${giantName(`${sentence(list(["me", ...who]))} ${both} want ${place}`, 354)}<div class="when">${when()}</div><div class="stack"><button type="button" class="pill main" data-tap="ask">Ask ${esc(them)}</button><button type="button" class="pill clear" data-tap="off">Just keep it on my list</button></div>`;
  const heads = [...page.querySelectorAll(".diner .chef")];
  let chews = 0;
  const chewing = setInterval(() => { if (!page.isConnected || chews++ >= CHEWS) { clearInterval(chewing); heads.forEach((head) => setMouth(head, 0.7)); return; } heads.forEach((head, i) => setMouth(head, (chews + i) % 2 ? 0.8 : 0)); }, BEAT);
  effect(crunch());
  onTap(page, {
    day: ({ name }) => { day = name; if (!times(day).includes(time)) time = times(day)[0]; draw(); },
    time: ({ name }) => { time = name; draw(); },
    ask: () => {
      dropPage(page);
      plan(place, day, time, (who) => { if (!document.querySelector(".planpage")) app.toast(`${world.name(who)}'s in for ${place}`); });
      app.openPlan(place);
    },
    off: () => { wish.keptAt = Date.now(); dropPage(page); }
  });
}
