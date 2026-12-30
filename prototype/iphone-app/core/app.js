import { hushSound } from "../voice/speaker.js";
import { esc, make } from "./dom.js";

export const app = {
  tab: "feed", isDark: false, isWhole: false, dishInFront: null, mouthFull: null,
  toast(text) {
    const box = document.getElementById("toast");
    clearTimeout(app.toasting);
    box.replaceChildren(make(`<p role="status">${esc(text)}</p>`));
    box.classList.add("on");
    app.toasting = setTimeout(() => box.classList.remove("on"), 3000);
  },
  hint(text, action) {
    document.querySelector(".hint")?.remove();
    const el = make(`<div class="hint${text ? "" : " just"}" role="status">${text ? `<p>${esc(text)}</p>` : ""}${action ? `<button type="button">${esc(action.name)}</button>` : ""}</div>`);
    el.querySelector("button")?.addEventListener("click", () => { el.remove(); action.tap(); });
    document.getElementById("over").append(el);
    setTimeout(() => el.remove(), 3600);
  },
  hush() { app.stopTalking?.(); app.stopNotes?.(); hushSound(); },
  heardSomeone() {}, tookPart() {}
};
