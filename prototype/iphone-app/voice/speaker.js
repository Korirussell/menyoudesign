import { RATE, speak, learn } from "./gibberish.js";
import { ALL, FIRST, hasOwnSounds, syllable } from "./syllables.js";

let audio = null, talking = null, muted = false;

export function wake() {
  const Sound = window.AudioContext || window.webkitAudioContext;
  if (!Sound) return;
  audio ||= new Sound();
  if (audio.state === "suspended") audio.resume().catch(() => {});
}

export const setMuted = (on) => { muted = on; if (on) hushSound(); };

function start(mix, { rate = 1, from = 0 } = {}) {
  if (!audio || muted || !mix.length) return null;
  const page = audio.createBuffer(1, mix.length, RATE), source = audio.createBufferSource();
  page.getChannelData(0).set(mix);
  source.buffer = page;
  source.playbackRate.value = rate;
  source.connect(audio.destination);
  source.start(0, from);
  return source;
}

export const effect = (mix) => { try { start(mix); } catch { return; } };

export function say(mix, options) {
  hushSound();
  try { talking = start(mix, options); } catch { talking = null; }
}

export function hushSound() {
  try { talking?.stop(); } catch { talking = null; }
  talking = null;
}

const met = new Set();
export function meet(who) {
  if (met.has(who) || !hasOwnSounds(who)) return;
  met.add(who);
  learn(who, FIRST.map((name) => syllable(name, who)));
}

const REACTIONS = [["steam", /\b(?:spicy|spice|chili)\b/], ["hat", /\b10\/10\b|\bten out of ten\b/], ["smoke", /\b(?:burnt|burned)\b/], ["kiss", /\bchef'?s kiss\b/]];
const reactionsIn = (words, ms) => {
  const text = words.toLowerCase().replaceAll("’", "'");
  return REACTIONS.flatMap(([name, found]) => { const hit = found.exec(text); return hit ? [{ name, at: (hit.index / text.length) * ms }] : []; });
};

export function speechFor(line) {
  meet(line.who);
  const speech = line.voice || speak(line.words, line.who);
  return { ...speech, reactions: reactionsIn(line.words || "", speech.ms) };
}

export function loudAt(speech, ms) {
  let beat = null;
  for (const b of speech.beats) { if (b.at > ms) break; beat = b; }
  return beat && beat.loud > 0 && (ms - beat.at) / beat.length < 0.72 ? Math.max(0.35, beat.loud) : 0;
}

export const saidBy = (speech, ms) => speech.starts.filter((at) => at <= ms).length;

const STEP = 100;
export function recorded(words, who, seconds, rate = 1) {
  const clips = ALL.map((name) => syllable(name, `real ${who}`)), ms = seconds * 1000, mix = new Float32Array(Math.floor(((ms + 80) / 1000) * RATE * rate)), beats = [], levels = [], said = words.split(/\s+/), starts = [];
  let at = 0.05, n = 0;
  while (at < seconds * rate - 0.12) {
    const word = said[n % said.length], sound = clips[(word.length * 3 + n) % clips.length], long = 0.13 + (word.length % 4) * 0.03, first = Math.floor(at * RATE), loud = 0.45 + ((n * 7) % 5) * 0.12;
    for (let i = 0; i < long * RATE && i < sound.length && first + i < mix.length; i++) mix[first + i] += sound[i] * loud * 1.3 * Math.min(1, (long - i / RATE) / 0.05);
    beats.push({ at: (at / rate) * 1000, length: (long / rate) * 1000, loud });
    if (n < said.length) starts.push((at / rate) * 1000);
    at += long + (n % 5 === 4 ? 0.16 : 0.035);
    n++;
  }
  for (let t = 0; t < ms; t += STEP) levels.push(beats.find((b) => b.at < t + STEP && b.at + b.length > t)?.loud ?? 0.06);
  return { mix, ms, rate, beats, levels, words: said.slice(0, starts.length), starts, isVoice: true };
}
