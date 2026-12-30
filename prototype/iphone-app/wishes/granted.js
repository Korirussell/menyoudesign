import { esc, onTap, still } from "../core/dom.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, title } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { room } from "../feed/room.js";
import { world, onChange } from "../world/world.js";
import { list } from "../world/orders.js";
import { chasing, ranked, scoreOf } from "../world/score.js";
import { waiting } from "../world/company.js";
import { effect } from "../voice/speaker.js";
import { crunch, pop } from "../voice/effects.js";

const CHEWS = 6, BEAT = 170, COUNTS = 900, SEATS = 4;

export function showGranted({ name, who, from, points }, dish, done) {
  const page = showPage(`match granted cloth${room.isShort ? " tight" : ""}`), table = [...new Set(["me", ...who, ...waiting(dish)])].slice(0, SEATS), asked = waiting(dish), before = scoreOf("me") - points, thanks = from && !table.includes(from);
  page.style.setProperty("--cloth", "#F4D888");
  page.innerHTML = `<div class="meeting"><div class="stage">${plateSvg("porcelain")}<img class="${dish.isCut ? "ascut" : "asphoto"}" src="${dish.photo}" alt=""></div>${table.map((id, i) => `<span class="diner at${table.length === 1 ? 2 : i}" data-who="${id}">${chefHead(id, 104)}<em>+1</em></span>`).join("")}</div>${giantName("You ate it", 354)}<p class="lead">${esc(name)} is off your wish list</p><div class="tallying"><i class="giant">${before}</i><b class="giant">${before}</b><p><strong>MenYou score</strong><span></span></p></div><div class="waits"></div>${thanks ? `<p class="thanks">${chefHead(from, 38)}<span><b>${esc(world.name(from))}</b> gets +1 for the idea</span></p>` : ""}<button type="button" class="pill main" data-tap="off">See it on the menu</button>`;
  const heads = [...page.querySelectorAll(".diner .chef")], number = page.querySelector(".tallying b"), note = page.querySelector(".tallying span");
  let chews = 0, shown = before, isCounting = false, isDrawn = false;
  const chewing = setInterval(() => { const isOver = !page.isConnected || chews++ >= CHEWS; if (isOver) clearInterval(chewing); heads.forEach((head, i) => setMouth(head, !isOver && (chews + i) % 2 ? 0.8 : isOver ? 0.7 : 0)); }, BEAT);
  const draw = () => {
    const open = waiting(dish);
    for (const seat of page.querySelectorAll(".diner")) {
      const isWaiting = open.includes(seat.dataset.who), was = seat.classList.contains("waiting");
      seat.classList.toggle("waiting", isWaiting);
      
      if (was && !isWaiting && isDrawn) { effect(pop()); if (!still()) seat.querySelector(".chef").animate([{ transform: "scale(1.3)" }, { transform: "none" }], 300); }
    }
    isDrawn = true;
    page.querySelector(".waits").innerHTML = open.length ? `${open.map((id) => chefHead(id, 38)).join("")}<span>+1 for each friend who says they came</span>` : "";
    page.querySelector(".waits").hidden = !asked.length;
    note.textContent = chasing("me") || "+1 for eating a wish";
    if (isCounting) count();
  };
  const count = () => { isCounting = true; page.querySelector(".tallying").classList.add("rose"); if (shown === scoreOf("me")) return; shown = scoreOf("me"); number.textContent = shown; if (!still()) number.animate([{ transform: "translateY(24px) scale(1.3)", opacity: 0.3 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "cubic-bezier(.3, 1.5, .5, 1)" }); };
  const stop = onChange(draw);
  draw();
  setTimeout(count, COUNTS);
  effect(crunch());
  onTap(page, { off: () => { stop(); dropPage(page); done?.(); } });
}

const NEARBY = 1;
const nearby = (who) => { const table = ranked(), at = table.findIndex((row) => row.who === who), from = Math.max(0, Math.min(at - NEARBY, table.length - 3)); return at < 0 ? [] : table.slice(from, from + 3); };

export function explainScore(who) {
  const mine = who === "me", total = scoreOf(who), [ate, came, ideas] = world.tally[who] || [0, 0, 0], near = nearby(who), their = mine ? "your" : "their";
  const sums = [[ate, `eaten off ${their} wish list`], [came, "for friends who came along"], [ideas, `for ${their} dishes friends ate`]];
  showSheet("fitted", `<div class="scoring"><b class="giant">${total}</b>${title(mine ? "Your MenYou score" : `${world.name(who)}'s MenYou score`, 28)}</div><ul class="sums">${sums.map(([points, why]) => `<li><b>${points}</b>${why}</li>`).join("")}</ul>${near.length > 1 ? `<div class="mates"><div>${near.map((row) => `<span class="${row.who === who ? "self" : ""}">${chefHead(row.who, 62)}<b>${row.score}</b><i>${row.who === "me" ? "You" : esc(world.name(row.who))}</i></span>`).join("")}</div></div>` : ""}<div class="stack push"><button type="button" class="pill ${mine ? "main" : "clear"}" data-tap="${mine ? "wishes" : "close"}">${mine ? "Open my wish list" : "Got it"}</button></div>`, { name: "MenYou score", taps: { wishes: () => { closeSheet(); app.openWishes(); } } });
}
