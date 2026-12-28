import { app } from "./core/app.js";
import { world, onChange, setTable } from "./world/world.js";
import { Feed } from "./feed/feed.js";
import { dock } from "./feed/dock.js";
import { stepTilt } from "./feed/tilt.js";
import { forget } from "./feed/giant-name.js";
import "./feed/chomping.js";
import { isSheetOpen } from "./core/sheets.js";
import { redrawComments, tickComments } from "./comments/comments.js";
import { tickNotes } from "./comments/notes.js";
import { fitPhone, clockIn, zoom } from "./shell/frame.js";
import { wake } from "./voice/speaker.js";

const phone = document.getElementById("phone"), box = document.getElementById("app");
let feed, bar;

app.zoom = () => zoom;
app.go = (tab) => {};
app.setDark = (on) => { app.isDark = on; phone.classList.toggle("dark", on); app.redraw(); };
app.redraw = (id) => { feed.update(id); bar.draw(); };
app.isBusy = () => isSheetOpen();

function build() {
  fitPhone();
  forget();
  box.replaceChildren();
  feed = app.feed = new Feed();
  bar = dock(feed);
  box.append(feed.el, bar);
  feed.render();
  bar.draw();
}
setTable();
onChange((what) => { if (what.all || what.feed || what.served) feed?.render(); if (what.dish) { feed?.update(what.dish); redrawComments(what.dish); } });
build();
clockIn();
document.addEventListener("pointerdown", wake, true);
document.fonts?.ready.then(() => { forget(); feed.update(); });
let before = performance.now();
const beat = (now) => { const dt = Math.min(0.1, (now - before) / 1000); before = now; stepTilt(dt); feed.tick(dt, now); tickNotes(); tickComments(); requestAnimationFrame(beat); };
requestAnimationFrame(beat);
window.menyou = { app, world };
