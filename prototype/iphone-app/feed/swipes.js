import { app } from "../core/app.js";
import { still } from "../core/dom.js";
import { PHONE } from "./room.js";

const STARTS = 8, TURNS = 50, QUIET = 140, REST = 520;

export function swipes(feed) {
  const box = feed.scroller;
  let from = null, dragged = false, finger = null;
  const turn = (at, by) => box.scrollTo({ top: (Math.round(at / PHONE.h) + (by < -TURNS ? 1 : by > TURNS ? -1 : 0)) * PHONE.h, behavior: still() ? "auto" : "smooth" });
  box.addEventListener("touchstart", (e) => { finger = e.touches.length === 1 ? { y: e.touches[0].clientY, at: box.scrollTop } : null; }, { passive: true });
  box.addEventListener("touchend", (e) => {
    if (!finger) return;
    const by = (e.changedTouches[0].clientY - finger.y) / app.zoom(), { at } = finger;
    finger = null;
    if (Math.abs(by) > TURNS && Math.abs(box.scrollTop - at) > STARTS) requestAnimationFrame(() => turn(at, by));
  }, { passive: true });
  let rolled = { at: 0, size: 0, turned: 0 };
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    const now = performance.now(), size = Math.abs(e.deltaY), isFresh = now - rolled.at > QUIET || size > rolled.size * 1.4 + 4;
    const canTurn = size > 6 && isFresh && now - rolled.turned > REST;
    rolled = { at: now, size, turned: canTurn ? now : rolled.turned };
    if (canTurn) turn(box.scrollTop, e.deltaY > 0 ? -TURNS - 1 : TURNS + 1);
  }, { passive: false });
  box.addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType === "mouse" && !e.target.closest(".chomp, .thing, .seat")) from = { y: e.clientY, at: box.scrollTop }; });
  addEventListener("pointermove", (e) => {
    if (!from) return;
    const by = (e.clientY - from.y) / app.zoom();
    if (!dragged && Math.abs(by) < STARTS) return;
    dragged = true;
    box.style.scrollSnapType = "none";
    box.scrollTop = from.at - by;
  });
  addEventListener("pointerup", (e) => {
    if (!from) return;
    const by = (e.clientY - from.y) / app.zoom(), { at } = from;
    from = null;
    if (!dragged) return;
    turn(at, by);
    setTimeout(() => { box.style.scrollSnapType = ""; }, 420);
  });
  box.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
}
