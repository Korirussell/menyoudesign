const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);

export function make(html) {
  const box = document.createElement("template");
  box.innerHTML = html.trim();
  return box.content.firstElementChild;
}

export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
export const any = (from, to) => from + Math.random() * (to - from);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const loose = (text) => text.replaceAll(" ", " \u2009");

const quiet = matchMedia("(prefers-reduced-motion: reduce)");
export const still = () => quiet.matches;

export function onTap(root, taps) {
  root.addEventListener("click", (e) => {
    const target = e.target.closest("[data-tap]");
    if (!target || !root.contains(target) || target.disabled) return;
    const tap = taps[target.dataset.tap];
    if (!tap) return;
    e.stopPropagation();
    tap(target.dataset, target, e);
  });
}

export function hash(text) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}

export function dice(seed) {
  let n = hash(seed);
  return (from, to) => {
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= (n + Math.imul(n ^ (n >>> 7), n | 61)) | 0;
    return from + (((n ^ (n >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}
