import { app } from "../core/app.js";
import { setMuted } from "../voice/speaker.js";
import { look } from "../core/look.js";

const tell = (what) => parent.postMessage({ from: look, ...what }, "*");

export function beside() {
  setMuted(true);
  document.addEventListener("pointerdown", () => { setMuted(false); tell({ touched: true }); }, true);
  document.addEventListener("wheel", () => tell({ touched: true }), { capture: true, passive: true });
  const drew = app.onFront;
  app.onFront = (dish) => { drew?.(dish); if (dish) tell({ dish: dish.id }); };
  addEventListener("message", ({ source, data }) => {
    if (source !== parent || !data) return;
    if (data.quiet) { setMuted(true); app.hush(); }
    if (typeof data.isDark === "boolean") app.setDark(data.isDark);
    if (data.dish && data.dish !== app.dishInFront && !app.isBusy()) app.feed.turnTo(data.dish);
  });
}
