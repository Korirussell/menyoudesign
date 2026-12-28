import { RATE, pitchOf } from "./gibberish.js";

const TAU = 2 * Math.PI, noise = () => Math.random() * 2 - 1;
const SHAPES = { sine: (p) => Math.sin(TAU * p), triangle: (p) => 4 * Math.abs(p - 0.5) - 1, saw: (p) => 2 * p - 1, square: (p) => (p < 0.5 ? 1 : -1) };

function tone(sound, from, to, time, loud, shape, after = 0) {
  let turn = 0;
  for (let i = 0, at = Math.floor(after * RATE); i < Math.floor(time * RATE) && at + i < sound.length; i++) {
    const t = i / RATE, k = t / time;
    turn += (from * (to / from) ** k) / RATE;
    sound[at + i] += SHAPES[shape](turn % 1) * loud * Math.min(1, t / 0.008) * 0.001 ** k;
  }
}

function hiss(sound, time, loud, pitch) {
  const turn = (TAU * pitch) / RATE, soft = Math.sin(turn) / 1.6, count = Math.floor(time * RATE);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < Math.min(count, sound.length); i++) {
    const fade = 1 - i / count, x = noise() * fade * fade, y = (soft * (x - x2) + 2 * Math.cos(turn) * y1 - (1 - soft) * y2) / (1 + soft);
    [x2, x1, y2, y1] = [x1, x, y1, y];
    sound[i] += y * loud;
  }
}

const mix = (seconds, fill) => { const sound = new Float32Array(Math.floor(seconds * RATE)); fill(sound); return sound; };

export const pop = () => mix(0.14, (s) => tone(s, 320, 760, 0.1, 0.16, "sine"));
export const swat = () => mix(0.2, (s) => { hiss(s, 0.12, 0.9, 1500); tone(s, 200, 60, 0.16, 0.3, "triangle"); });
export const thud = () => mix(0.34, (s) => { tone(s, 130, 38, 0.32, 0.7, "sine"); hiss(s, 0.09, 0.6, 700); });
export const chime = () => mix(0.9, (s) => [784, 988, 1175, 1568].forEach((note, i) => tone(s, note, note, 0.5, 0.16, "triangle", i * 0.09)));
export const click = () => mix(0.05, (s) => { hiss(s, 0.03, 0.5, 3200); tone(s, 1500, 900, 0.03, 0.1, "square"); });
export const spit = () => mix(0.16, (s) => { hiss(s, 0.09, 0.4, 2300); tone(s, 700, 340, 0.1, 0.1, "sine"); });

export function cough(who) {
  const low = pitchOf(who) * 0.72;
  return mix(0.3, (s) => { hiss(s, 0.2, 0.55, 900); tone(s, low * 1.5, low * 0.8, 0.2, 0.16, "saw"); tone(s, 420, 900, 0.09, 0.12, "sine", 0.16); });
}

export function crunch() {
  const cracks = Array.from({ length: 9 }, (_, i) => [i * 0.024 + Math.random() * 0.012, 0.4 + Math.random() * 0.6]);
  return mix(0.3, (s) => { for (let i = 0; i < s.length; i++) { const t = i / RATE; for (const [at, loud] of cracks) if (t >= at) s[i] += 0.5 * noise() * loud * Math.exp(-(t - at) * 160); } });
}

export function slurp(pulls) {
  const long = pulls * 0.19 + 0.08, turn = TAU / RATE;
  let phase = 0, last = 0, low = 0;
  return mix(long, (s) => {
    for (let i = 0; i < s.length; i++) {
      const t = i / RATE, at = t / long, pull = (t / 0.19) % 1, bubble = 0.5 + 0.5 * Math.sin(TAU * (26 + 9 * Math.sin(t * 31)) * t);
      phase += (420 + 900 * at + 260 * pull) * turn;
      last += (noise() - last) * 0.42;
      low += (last - low) * 0.06;
      s[i] = ((last - low) * (0.25 + 0.75 * bubble) * 0.42 + Math.sin(phase) * bubble * 0.07) * Math.min(1, t / 0.02) * Math.min(1, (long - t) / 0.06) * (0.55 + 0.45 * Math.sin(Math.PI * pull));
    }
  });
}
