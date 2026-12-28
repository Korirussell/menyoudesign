import { esc, onTap, wait, still } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { giantName, laid } from "../feed/giant-name.js";
import { PHONE, NAME_UP, room } from "../feed/room.js";
import { Stage } from "../feed/stage.js";
import { took, spoken } from "../feed/tally.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";

const GOLD = { who: "me", name: "Pesto and way too much cheese", photo: "pasta_pesto", seconds: 11.2, bites: [["ben", 1.6], ["cam", 3], ["dee", 4.8], ["noor", 7.4], ["tre", 9.5], ["sam", 11.2]] }, QUICKER = 1.6, LOWER = 30;
const AWARDS = { first: ["ben", "first bite", () => "Ben got there first 6 times"], devoured: ["dee", "most devoured", () => "3 people spent their Devour on Dee's strawberry cake"], comeback: ["cam", "comeback plate", () => `Cam's usual plate got ${spoken(1240)} faster`] };
let playing = null;
export const tickSunday = (dt, now) => playing?.tick(dt, now);

app.openTheWeek = (only) => {
  app.hush();
  const weeks = (only ? world.groups.filter((g) => g.id === only) : world.groups.slice(0, 2)).map((g, i) => ({ name: world.groups.length > 1 ? g.name : "", hasGold: only ? world.groups[0].id === g.id : i === 0 }));
  const turn = (i) => { if (!weeks[i]) return; const next = weeks[i + 1], after = next ? `Next: ${next.name}` : "Done"; const close = () => turn(i + 1); if (weeks[i].hasGold) replay(weeks[i], () => awards(weeks[i], after, close)); else awards(weeks[i], after, close); };
  turn(0);
};

function replay(week, go) {
  const el = showPage("golden cloth"), dish = { id: `replay${Date.now()}`, who: GOLD.who, name: GOLD.name, photo: `assets/food/${GOLD.photo}.webp`, food: GOLD.photo, isCut: true, isDrink: false, plate: "porcelain", stickers: [], things: [], at: Date.now(), bites: [], sizes: {}, ateAt: {}, times: {}, reviews: [], story: null, table: GOLD.bites.map(([who]) => who) };
  let isGone = false;
  el.style.setProperty("--cloth", world.cloth(GOLD.who));
  el.innerHTML = `<div class="week" style="top:${PHONE.top + 10}px">${week.name ? `<b>${esc(week.name)}</b>` : ""}${giantName("golden plate of the week", 300)}</div><div class="theatre" style="transform:translateY(${LOWER}px)"></div><div class="ending">${giantName(GOLD.name, room.nameWide)}<button type="button" class="pill clear" data-tap="go">Skip</button></div>`;
  const page = { nameTop: PHONE.h - NAME_UP - laid(GOLD.name, room.nameWide).height, isFront: () => !isGone, talking() {}, hostOut() {}, card() {}, show() {} }, leave = () => { isGone = true; playing = null; stage.leave?.(); dropPage(el); go(); };
  const stage = new Stage(dish, page, { replayed: () => { if (isGone) return; const time = took(GOLD.seconds); el.querySelector(".ending").innerHTML = `<div class="timecard still"><b>${esc(GOLD.name)}, eaten in</b><p class="giant"><span>${time.number}</span><em>${time.unit}</em></p><i>You cooked it. Nobody has beaten it all week.</i></div><button type="button" class="pill main" data-tap="go">More awards</button>`; } });
  stage.phase = "look";
  el.querySelector(".theatre").append(stage.mess.el, stage.world, stage.people);
  playing = stage;
  onTap(el, { go: leave });
  (async () => {
    await wait(1700);
    let passed = 0;
    for (const [who, after] of GOLD.bites) {
      await wait(((after - passed) / QUICKER) * 1000);
      if (isGone) return;
      passed = after;
      dish.sizes[who] = who === "noor" ? "devour" : "chomp";
      dish.bites.push(who);
      dish.ateAt[who] = Date.now();
      stage.serve();
    }
  })();
}

async function awards(week, next, close) {
  const el = showPage("visit awards cloth"), list = week.hasGold ? [AWARDS.first, AWARDS.devoured, AWARDS.comeback] : [AWARDS.first];
  el.style.setProperty("--cloth", "#F4D888");
  el.innerHTML = `<div class="scroll">${week.name ? `<b class="crew">${esc(week.name)}</b>` : ""}${giantName(week.hasGold ? "and also" : "this week", 358)}${list.map(([who, name, why]) => `<div class="award cloth" style="--cloth:${world.cloth(who)}">${chefHead(who, 76)}<p><b class="giant">${name}</b><span>${why()}</span></p></div>`).join("")}</div><div class="below stack"><button type="button" class="pill main" data-tap="next">${esc(next)}</button><button type="button" class="pill clear" data-tap="stats">See your own stats</button></div>`;
  onTap(el, { next: () => { dropPage(el); close(); }, stats: () => { dropPage(el); app.go("you"); app.you.el.querySelector(".stats").scrollIntoView(); } });
  for (const card of el.querySelectorAll(".award")) { await wait(still() ? 0 : 420); if (!el.isConnected) return; card.classList.add("on"); effect(pop()); }
}
