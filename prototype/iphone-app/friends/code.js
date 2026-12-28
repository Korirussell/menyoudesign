import { esc, onTap, dice } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage, paint } from "../core/pages.js";
import { topBar } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { world, changed } from "../world/world.js";
import { effect, meet } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { poke } from "../voice/gibberish.js";
import { ask, handle } from "./person-row.js";

const DOTS = 33, FRESH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", SCANS = 2600;

function square(words) {
  const any = dice(words), inEye = (x, y) => [[0, 0], [DOTS - 7, 0], [0, DOTS - 7]].some(([a, b]) => x >= a - 1 && x <= a + 7 && y >= b - 1 && y <= b + 7);
  let path = "";
  for (let y = 0; y < DOTS; y++) for (let x = 0; x < DOTS; x++) if (!inEye(x, y) && any(0, 1) < 0.48) path += `M${x} ${y}h1v1h-1z`;
  const eyes = [[0, 0], [DOTS - 7, 0], [0, DOTS - 7]].map(([x, y]) => `<path d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z" fill-rule="evenodd"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`).join("");
  return `<svg class="qr" viewBox="-1 -1 ${DOTS + 2} ${DOTS + 2}" shape-rendering="crispEdges" role="img" aria-label="Your QR code"><path d="${path}"/>${eyes}</svg>`;
}

let link = "KYSRNKYS";
const spoken = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;

export function myCode() {
  const page = showPage("visit cloth");
  page.style.setProperty("--cloth", "#F4D888");
  const draw = () => { page.innerHTML = `${topBar("My code")}<div class="scroll"><div class="codecard"><div>${square("mine")}<span>${chefHead("me", 48)}</span></div><b>${esc(handle("me"))}</b></div><p class="say">A friend scans this and you're friends right away. It changes every 10 minutes.</p><div class="stack"><button type="button" class="pill main" data-tap="scan">Scan a friend's code</button><button type="button" class="pill second" data-tap="send">Send my code instead</button></div><b class="spelled">${spoken(link)}</b><p class="small">You say yes to each person who uses a code you sent, because messages get passed around.</p><button type="button" class="link dark" data-tap="fresh"><u>Make the one I sent stop working</u></button></div>`; };
  onTap(page, {
    back: () => dropPage(page),
    scan: () => { dropPage(page); scanCode(); },
    send: () => app.toast("This code is made up. Don't send it to anybody"),
    fresh: () => { link = Array.from({ length: 8 }, () => FRESH[Math.floor(Math.random() * FRESH.length)]).join(""); draw(); app.toast("Done · send the new one"); }
  });
  draw();
}

export function scanCode() {
  const page = showPage("visit cloth");
  page.style.setProperty("--cloth", "#F4D888");
  page.innerHTML = `${topBar("Scan a code")}<div class="scroll scanning"><div class="scanner"><div>${square("held up")}</div></div><p class="say">Ask a friend to open Friends, then My code. Point your camera at it.</p><i class="gap"></i><p class="small">Got a code in a message? Type it here.</p><form><input type="text" autocomplete="off" spellcheck="false" maxlength="12" placeholder="ABCD-EFGH" aria-label="Friend's code"><button type="submit" class="tab-pill hot" hidden>Add</button></form></div>`;
  const input = page.querySelector("input"), timer = setTimeout(() => { if (!input.value && document.activeElement !== input) met("max"); }, SCANS);
  const met = (who) => {
    clearTimeout(timer);
    const isNow = who === "max", { name } = world.face(who);
    if (isNow) { world.meet(who); changed({ feed: true, asks: true }); } else if (world.standing(who) === "none") { ask(who); changed({ asks: true }); }
    effect(pop());
    page.innerHTML = `${topBar("")}<div class="scroll scanning">${giantName(`it's ${name}`, 354)}<button type="button" class="meetme" data-tap="poke" aria-label="Poke ${esc(name)}">${chefHead(who, 190)}</button><p class="say">${isNow ? "You're friends now. Their food is in your feed." : `Asked. You'll be friends when ${esc(name)} says yes.`}</p><button type="button" class="pill main" data-tap="back">Done</button></div>`;
    page.met = who;
  };
  input.addEventListener("input", () => { page.querySelector("[type=submit]").hidden = !input.value; });
  page.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = input.value.toUpperCase().replace(/[\s-]/g, "");
    if (!/^[A-Z2-9]{8}$/.test(code)) return app.toast("Codes are 8 letters and numbers, like ABCD-EFGH");
    if (code === link) return app.toast("That's your own code");
    met("lee");
  });
  onTap(page, { back: () => { clearTimeout(timer); dropPage(page); }, poke: (_, head) => { meet(page.met); effect(poke(page.met)); head.animate([{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 160); } });
}
export { paint };
