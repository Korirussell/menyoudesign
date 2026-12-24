import { jawStretch } from "../shared/chef-head.js";

const SHORTEST = 450, WORD_MS = 230;

export function holdToTalk(button, { face, hint, line, done }) {
  const words = line.split(" "), jaw = face.querySelector(".jaw"), rest = hint.textContent;
  let since = 0, ticking;
  const mouth = (loud) => { face.classList.toggle("open", loud > 0.1); jaw.style.transform = `scaleY(${jawStretch(loud)})`; };
  const over = () => { clearInterval(ticking); button.classList.remove("live"); button.style.removeProperty("--loud"); mouth(0); };
  const start = () => {
    since = performance.now();
    button.classList.add("live");
    ticking = setInterval(() => {
      const t = performance.now() - since, loud = Math.abs(Math.sin(t / 71) * Math.sin(t / 190)) ;
      mouth(loud);
      button.style.setProperty("--loud", loud.toFixed(2));
      hint.textContent = words.slice(0, Math.max(1, Math.ceil(t / WORD_MS))).join(" ");
    }, 60);
  };
  const stop = () => {
    if (!since) return;
    const long = performance.now() - since;
    since = 0;
    over();
    if (long < SHORTEST) { hint.textContent = "Hold it while you talk"; setTimeout(() => { if (!since) hint.textContent = rest; }, 1500); return; }
    done(line);
  };
  button.addEventListener("pointerdown", (e) => { button.setPointerCapture(e.pointerId); start(); });
  button.addEventListener("pointerup", stop);
  button.addEventListener("pointercancel", () => { since = 0; over(); });
  button.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !since) { e.preventDefault(); start(); } });
  button.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); });
  button.addEventListener("contextmenu", (e) => e.preventDefault());
}
