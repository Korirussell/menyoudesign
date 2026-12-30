import { app } from "./core/app.js";
import { world, onChange, setTable } from "./world/world.js";
import { Feed } from "./feed/feed.js";
import { dock } from "./feed/dock.js";
import { stepTilt } from "./feed/tilt.js";
import { forget } from "./feed/giant-name.js";
import "./feed/chomping.js";
import "./feed/sticker-sheet.js";
import { isSheetOpen, closeSheet } from "./core/sheets.js";
import { isPageOpen, paint } from "./core/pages.js";
import { redrawComments, tickComments, sendOutgoing } from "./comments/comments.js";
import { tickNotes } from "./comments/notes.js";
import { tickCamera } from "./camera/camera.js";
import { Friends } from "./friends/friends.js";
import { You } from "./you/you.js";
import "./join/join.js";
import { tickSunday } from "./sunday/sunday.js";
import { Home } from "./shell/home.js";
import "./shell/nudges.js";
import { panel } from "./shell/panel.js";
import { isFrench, isBeside } from "./core/look.js";
import { beside } from "./shell/beside.js";
import { fitPhone, clockIn, zoom, isPocket } from "./shell/frame.js";
import { wake } from "./voice/speaker.js";

const phone = document.getElementById("phone"), box = document.getElementById("app");
let feed, bar, friends, you, home;

app.zoom = () => zoom;
app.isHome = true;
app.isBusy = () => app.isHome || isSheetOpen() || isPageOpen() || app.tab !== "feed";
if (isFrench) app.onFront = (dish) => { phone.style.setProperty("--print", world.ink(dish?.who || "me")); phone.style.setProperty("--stock", world.cloth(dish?.who || "me")); bar?.draw(); };
app.redraw = (id) => { feed.update(id); feed.el.classList.toggle("wide", !!app.isWhole); if (isFrench) app.onFront(app.isWhole ? null : world.dish(app.dishInFront)); bar.draw(); };
app.go = (tab) => {
  if (tab !== app.tab) app.hush();
  app.tab = tab;
  phone.dataset.tab = tab;
  app.onFront?.(tab === "feed" ? world.dish(app.dishInFront) : null);
  feed.el.hidden = tab !== "feed";
  friends.el.hidden = tab !== "friends";
  you.el.hidden = tab !== "you";
  if (tab === "friends") friends.draw();
  if (tab === "you") you.draw();
  bar.draw();
  if (tab === "feed" && app.dishInFront) feed.jumpTo(app.dishInFront);
};
app.setDark = (on) => { app.isDark = on; phone.classList.toggle("dark", on); app.redraw(); app.onDark?.(on); };
app.goHome = () => { closeSheet(true); sendOutgoing(); home.show(); };
app.clear = () => { closeSheet(true); document.getElementById("full").replaceChildren(); paint(); if (app.isHome) home.leave(); };

function build() {
  fitPhone();
  forget();
  feed?.whole.el.remove();
  for (const page of Object.values(feed?.pages || {})) page.unmount();
  app.isWhole = false;
  feed = app.feed = new Feed();
  friends = app.friends = new Friends();
  you = app.you = new You();
  bar = dock(feed);
  box.replaceChildren(feed.el, friends.el, you.el, bar);
  feed.render();
  app.go(app.tab);
}

setTable();
fitPhone();
home = new Home();
build();
onChange((what) => {
  if (what.all || what.feed || what.served) feed.render();
  if (what.all) app.redraw();
  if (what.dish) { feed.update(what.dish); redrawComments(what.dish); }
  if (what.asks || what.feed || what.all || !Object.keys(what).length) { feed.render(); if (app.tab === "friends") friends.draw(); if (app.tab === "you") you.draw(); bar.draw(); }
  if (app.isHome) home.draw();
});
clockIn();
panel();
document.getElementById("homebar").addEventListener("click", () => app.goHome());
document.addEventListener("pointerdown", wake, true);
Promise.all([isFrench ? document.fonts?.load('700 40px "Old Standard TT"') : null, document.fonts?.ready]).catch(() => {}).then(() => { forget(); feed.update(); app.go(app.tab); });

if (document.documentElement.dataset.embed) { home.el.hidden = true; app.isHome = false; }
if (isBeside) beside();

let size = `${innerWidth}x${innerHeight}`, resizing = 0;
addEventListener("resize", () => {
  clearTimeout(resizing);
  resizing = setTimeout(() => {
    const now = `${innerWidth}x${innerHeight}`, isTyping = isPocket() && /INPUT|TEXTAREA/.test(document.activeElement?.tagName);
    if (now === size || isTyping) return;
    size = now;
    const tall = phone.style.height;
    fitPhone();
    if (phone.style.height !== tall) build();
  }, 150);
});

let before = performance.now();
const beat = (now) => {
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  requestAnimationFrame(beat);
  stepTilt(dt);
  feed.tick(dt, now / 1000);
  tickNotes();
  tickComments();
  tickCamera();
  tickSunday(dt, now / 1000);
};
requestAnimationFrame(beat);
Object.assign(window, { menyou: { app, world } });
