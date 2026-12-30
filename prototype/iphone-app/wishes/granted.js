import { esc, onTap, still } from "../core/dom.js";
import { chefHead, setMouth } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { showSheet, title } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { list, sentence } from "../world/orders.js";
import { waiting } from "../world/company.js";
import { effect } from "../voice/speaker.js";
import { crunch } from "../voice/effects.js";

const CHEWS = 6, BEAT = 170, COUNTS = 700, STEP = 200;

export function showGranted({ name, who, from, points }, dish, done) {
  const asked = waiting(dish), later = asked.length ? `.<br>+1 more when ${esc(list(asked))} ${asked.length > 1 ? "each say" : "says"} yes` : "";
  const page = showPage("match granted cloth"), table = ["me", ...who, ...asked].slice(0, 4), total = world.score.me, too = [...new Set([...who, ...(from ? [from] : [])])];
  page.style.setProperty("--cloth", "#F4D888");
  page.innerHTML = `<div class="meeting"><div class="stage">${plateSvg("porcelain")}<img class="${dish.isCut ? "ascut" : "asphoto"}" src="${dish.photo}" alt=""></div>${table.map((id, i) => `<span class="diner at${table.length === 1 ? 2 : i}">${chefHead(id, 92)}</span>`).join("")}</div>${giantName("Wish eaten", 354)}<p class="lead">${esc(name)}${who.length ? `, with ${esc(list(who))}` : ""}</p><div class="tallying"><b class="giant">${total - points}</b><p><strong>MenYou score</strong><span>+1 for the meal${who.length ? `, +${who.length} for ${esc(list(who))}` : ""}${later}${too.length ? `.<br>${esc(sentence(list(too)))} ${too.length > 1 ? "get" : "gets"} +${points} too` : ""}</span></p></div><button type="button" class="pill main" data-tap="off">See it on the menu</button>`;
  const heads = [...page.querySelectorAll(".diner .chef")], number = page.querySelector(".tallying b");
  let chews = 0;
  const chewing = setInterval(() => { const isOver = !page.isConnected || chews++ >= CHEWS; if (isOver) clearInterval(chewing); heads.forEach((head, i) => setMouth(head, !isOver && (chews + i) % 2 ? 0.8 : 0)); }, BEAT);
  const count = () => { const now = +number.textContent; if (now >= total) return; number.textContent = now + 1; if (!still()) number.animate([{ transform: "scale(1.25)" }, { transform: "none" }], STEP); setTimeout(count, STEP); };
  setTimeout(count, COUNTS);
  effect(crunch());
  onTap(page, { off: () => { dropPage(page); done?.(); } });
}

export const explainScore = (who) => showSheet("fitted", `${title(who === "me" ? "Your MenYou score" : `${world.name(who)}'s MenYou score`, 32)}<p class="soft">Wishes that turned into real meals.</p><ul class="rules"><li><b>+1</b>You post a meal and link it to your wish</li><li><b>+1</b>For each friend who says they ate it with you</li><li><b>Same</b>For them, and for the friend whose dish you wished for</li></ul><div class="stack push"><button type="button" class="pill clear" data-tap="close">Got it</button></div>`, { name: "MenYou score" });
