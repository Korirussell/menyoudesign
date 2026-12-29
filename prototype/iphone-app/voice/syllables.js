import { hash } from "../core/dom.js";
import { RATE } from "./gibberish.js";

export const OWN_SOUNDS = false;
export const FIRST = ["ba", "ki", "mo"], MORE = ["wee", "nom", "yah", "boo", "pip"], ALL = [...FIRST, ...MORE];
const VOWELS = { ba: [760, 1220], ki: [310, 2300], mo: [470, 860], wee: [300, 2350], nom: [520, 900], yah: [780, 1300], boo: [330, 780], pip: [380, 2050] };
const LASTS = 0.34, TAU = 2 * Math.PI;

export const hasOwnSounds = (who) => who !== "me" && hash("voice" + who) % 3 !== 0;

export function syllable(name, who = "somebody") {
  const n = hash("voice" + who), pitch = 85 + (n % 101) * 1.5, throat = 0.84 + ((n >>> 8) % 51) / 160, breath = ((n >>> 14) % 5) * 0.05, rasp = ((n >>> 18) % 4) * 0.16, slide = 0.8 + ((n >>> 22) % 5) * 0.12;
  const [low, high] = VOWELS[name], hum = name === "mo" || name === "nom", hiss = name === "ki", tones = Math.floor(4000 / pitch), clip = new Float32Array(Math.floor(RATE * LASTS));
  let power = 0;
  for (let i = 0; i < clip.length; i++) {
    const t = i / RATE, open = Math.min(1, t / 0.05), first = (250 + (low - 250) * open) * throat, second = (900 + (high - 900) * open) * throat;
    const turn = pitch * (t * slide + (t * t * (1 - slide)) / LASTS), rough = 1 + rasp * Math.sin((TAU * pitch * t) / 2);
    let level = 0;
    for (let k = 1; k <= tones; k++) {
      const f = k * pitch, nasal = hum && t < 0.08 ? Math.exp(-(((f - 260) / 140) ** 2)) : 0;
      level += (Math.exp(-(((f - first) / 130) ** 2)) + 0.6 * Math.exp(-(((f - second) / 200) ** 2)) + nasal + 0.05 / k) * Math.sin(TAU * k * turn) * rough;
    }
    level += (Math.random() * 2 - 1) * (hiss && t < 0.04 ? 1.4 : breath);
    clip[i] = level * Math.min(1, t / 0.008) * Math.min(1, (LASTS - t) / 0.09) * 0.2;
    power += clip[i] ** 2;
  }
  const gain = 0.2 / Math.sqrt(power / clip.length);
  return clip.map((v) => Math.max(-0.95, Math.min(0.95, v * gain)));
}
