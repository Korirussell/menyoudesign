import { app } from "../core/app.js";
import { still } from "../core/dom.js";
import { PHONE } from "./room.js";

const STARTS = 8, TURNS = 50, QUIET = 140, REST = 520, SETTLES = 420;

export function swipes(feed) {
  const pages = feed.scroller, rowIn = (e) => e.target.closest?.(".row");
  const ways = {
    down: { boxOf: () => pages, side: "scrollTop", to: "top", size: () => PHONE.h },
    across: { boxOf: rowIn, side: "scrollLeft", to: "left", size: () => PHONE.w }
  };
  let from = null, dragged = false, finger = null, rolled = { at: 0, size: 0, turned: 0 };
  const turn = (box, way, at, by) => box.scrollTo({ [way.to]: (Math.round(at / way.size()) + (by < -TURNS ? 1 : by > TURNS ? -1 : 0)) * way.size(), behavior: still() ? "auto" : "smooth" });
  const begin = (e, x, y) => ({ x, y, down: pages, across: rowIn(e), at: { down: pages.scrollTop, across: rowIn(e)?.scrollLeft || 0 } });
  const moved = (start, x, y) => ({ across: (x - start.x) / app.zoom(), down: (y - start.y) / app.zoom() });
  const wayOf = (by) => (Math.abs(by.across) > Math.abs(by.down) ? "across" : "down");

  pages.addEventListener("touchstart", (e) => { finger = e.touches.length === 1 ? begin(e, e.touches[0].clientX, e.touches[0].clientY) : null; }, { passive: true });
  pages.addEventListener("touchend", (e) => {
    if (!finger) return;
    const start = finger, by = moved(start, e.changedTouches[0].clientX, e.changedTouches[0].clientY), name = wayOf(by), way = ways[name], box = start[name];
    finger = null;
    if (box && Math.abs(by[name]) > TURNS && Math.abs(box[way.side] - start.at[name]) > STARTS) requestAnimationFrame(() => turn(box, way, start.at[name], by[name]));
  }, { passive: true });

  pages.addEventListener("wheel", (e) => {
    e.preventDefault();
    const name = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey ? "across" : "down", rolls = name === "across" ? e.deltaX || e.deltaY : e.deltaY, now = performance.now(), size = Math.abs(rolls);
    const canTurn = size > 6 && (now - rolled.at > QUIET || size > rolled.size * 1.4 + 4) && now - rolled.turned > REST, box = ways[name].boxOf(e);
    rolled = { at: now, size, turned: canTurn ? now : rolled.turned };
    if (canTurn && box) turn(box, ways[name], box[ways[name].side], rolls > 0 ? -TURNS - 1 : TURNS + 1);
  }, { passive: false });

  pages.addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType === "mouse" && e.button === 0 && !e.target.closest(".chomp, .thing")) from = begin(e, e.clientX, e.clientY); });
  addEventListener("pointermove", (e) => {
    if (!from) return;
    const by = moved(from, e.clientX, e.clientY);
    if (!dragged && Math.max(Math.abs(by.across), Math.abs(by.down)) < STARTS) return;
    dragged = true;
    from.way ||= wayOf(by);
    const box = from[from.way];
    if (!box) return;
    box.style.scrollSnapType = "none";
    box[ways[from.way].side] = from.at[from.way] - by[from.way];
  });
  addEventListener("pointerup", (e) => {
    if (!from) return;
    const start = from, box = start[start.way];
    from = null;
    if (!dragged || !box) return;
    turn(box, ways[start.way], start.at[start.way], moved(start, e.clientX, e.clientY)[start.way]);
    setTimeout(() => { box.style.scrollSnapType = ""; }, SETTLES);
  });
  pages.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
}
