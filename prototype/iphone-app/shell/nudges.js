import { wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { showSheet, closeSheet, isSheetOpen, title } from "../core/sheets.js";
import { isPageOpen } from "../core/pages.js";
import { world } from "../world/world.js";
import { waiting } from "../world/company.js";
import { widgetFace } from "./home.js";

const STEPS = ["Hold an empty spot until the apps wiggle", "Tap Edit, then Add Widget", "Search MenYou and tap Add"], did = {};
let nudged = false, visits = 0, run = 0;

const calm = () => !(world.racingUntil > Date.now()) && !app.isHome && !isSheetOpen() && !isPageOpen() && app.tab !== "friends" && !app.chomping && !app.mouthFull && !app.isWhole && !document.querySelector("#toast.on, .tonight, .undo, .wave[data-on=true], .page.timed") && !Object.values(app.feed.pages).some((p) => p.stage?.isTalking || p.stage?.phase === "feast" || p.stage?.celebrating || waiting(p.dish).length);

async function nudge() {
  const mine = ++run;
  if (nudged) return;
  for (let calmFor = 0; calmFor < 5;) { await wait(200); if (mine !== run || nudged) return; calmFor = calm() ? calmFor + 1 : 0; }
  if ((did.heard || visits > 1) && !did.widget) { nudged = true; app.offerWidget(); } else if (did.part && !did.push && !world.pushOn) { nudged = true; askPush(); }
}

app.heardSomeone = () => { if (!did.heard) { did.heard = true; nudge(); } };
app.tookPart = () => { did.part = true; nudge(); };
app.arrive = () => { visits++; nudged = false; if (visits > 1) nudge(); };
app.greet = () => {};

function askPush() {
  did.push = true;
  showSheet("fitted", `${title("Want to know when friends answer?")}<p class="soft">You'll hear when someone reviews your dish or answers you, and when a friend posts, two a day at most. Friend requests too.</p><div class="stack push"><button type="button" class="pill main" data-tap="on">Turn on notifications</button><button type="button" class="pill clear" data-tap="close">Not now</button></div>`, { name: "Notifications", taps: { on: () => { closeSheet(); world.pushOn = true; app.toast("Notifications are on"); if (app.tab === "you") app.you.draw(); } } });
}

app.offerWidget = () => {
  did.widget = true;
  const dish = world.feed.find((d) => d.who !== "me");
  let step = 0;
  const { inside } = showSheet("fitted", `<div class="minihome cloth" style="--cloth:#AFCFE8"><div class="nine">${"<i></i>".repeat(9)}</div><div class="step"></div></div>${title(dish ? "Friends' food, right on your home screen" : "When a friend posts, it lands on your home screen")}<p class="soft">New dishes and chomps show up there without opening the app.</p><ol></ol><div class="stack push"><button type="button" class="pill main" data-tap="go">Go do it</button><button type="button" class="pill clear" data-tap="close">Not now</button></div>`, { name: "Add the widget", closed: () => clearInterval(turning), taps: { go: () => { closeSheet(); app.toast("Swipe up to your home screen and hold an empty spot"); } } });
  const draw = () => {
    inside.querySelector(".minihome").dataset.step = step;
    inside.querySelector(".step").innerHTML = [`<u style="left:58px;top:96px"></u>`, `<b>Edit</b><p><strong>Add Widget</strong><span>Customize</span><span>Edit Pages</span></p><u style="left:108px;top:49px"></u>`, widgetFace(dish)][step];
    inside.querySelector("ol").innerHTML = STEPS.map((words, i) => `<li class="${i === step ? "on" : ""}"><i>${i + 1}</i>${words}</li>`).join("");
  }, turning = setInterval(() => { step = (step + 1) % 3; draw(); }, 3000);
  draw();
};
