import { hash, pick } from "../core/dom.js";

export const RATE = 24000, USUAL = 45, USUAL_SPEED = 1.45;
const SOUNDS = [[false, "a"], [true, "i"], [false, "o"], [true, "e"], [false, "u"], [true, "a"], [true, "i"], [true, "o"]];
const FORMANTS = { a: [800, 1250], i: [300, 2250], o: [480, 880], e: [470, 1900], u: [340, 820] };
const RISE = [1.42, 1.24, 1.1];
const TAU = 2 * Math.PI;
const kits = {}, own = {}, squeaks = {};

export const learn = (who, clips) => { if (clips?.length) own[who] = clips; else delete own[who]; };
export const tune = (who, squeak) => { squeaks[who] = squeak; };
export const isTaught = (who) => !!own[who];

export function speedOf(who) {
  const squeak = Math.min(100, Math.max(0, squeaks[who] ?? USUAL));
  return squeak < USUAL ? 0.85 + ((USUAL_SPEED - 0.85) * squeak) / USUAL : USUAL_SPEED + ((2.2 - USUAL_SPEED) * (squeak - USUAL)) / (100 - USUAL);
}

function voiceOf(id) {
  const n = hash(id);
  return { who: id, pitch: 120 + ((n % 1009) / 1008) * 160, step: 125 - (2 + ((n >>> 10) % 4)) * 9, throat: 0.86 + (((n >>> 14) % 101) / 100) * 0.28, seed: n % 97 };
}

function synth([noisy, vowel], pitch, wobble) {
  const length = 0.16, onset = 0.022, low = FORMANTS[vowel][0] * wobble, high = FORMANTS[vowel][1] * wobble;
  const tones = Array.from({ length: Math.floor(4200 / pitch) }, (_, i) => {
    const f = (i + 1) * pitch;
    return [f, Math.exp(-(((f - low) / 160) ** 2)) + 0.7 * Math.exp(-(((f - high) / 220) ** 2)) + 0.08 / (i + 1)];
  });
  const wave = new Float32Array(Math.floor(RATE * length));
  let peak = 0.001;
  for (let i = 0; i < wave.length; i++) {
    const t = i / RATE, sway = 1 + 0.01 * Math.sin(t * 30);
    let level = 0;
    if (t > onset * (noisy ? 1 : 0.4)) for (const [f, loud] of tones) level += loud * Math.sin(TAU * f * t * sway);
    if (noisy && t < onset) level += (Math.random() * 2 - 1) * 0.9 * (1 - t / onset);
    wave[i] = level * Math.min(1, t / 0.012) * Math.min(1, (length - t) / 0.06);
    peak = Math.max(peak, Math.abs(wave[i]));
  }
  return wave.map((v) => (v / peak) * 0.5);
}

const kit = (voice) => (kits[voice.who] ||= SOUNDS.map((sound, i) => synth(sound, voice.pitch, voice.throat * (1 + (((voice.seed + i * 7) % 9) - 4) * 0.015))));

function add(clip, mix, start, speed, longest, gain, bend) {
  const length = Math.min(clip.length / RATE / speed, longest), first = Math.floor(start * RATE);
  let place = 0;
  for (let i = 0; i < Math.floor(length * RATE); i++) {
    const t = i / RATE, whole = Math.floor(place);
    if (whole + 1 >= clip.length || first + i >= mix.length) return;
    const part = place - whole;
    mix[first + i] += (clip[whole] * (1 - part) + clip[whole + 1] * part) * gain * Math.min(1, (length - t) / (length * 0.3));
    place += speed * (1 + ((bend - 1) * t) / longest);
  }
}

const STOPS = { ".": ".", ",": ",", "!": "!", "?": "?", "…": "…" };

function phrases(text) {
  const out = [];
  let words = [], word = "", mark = "";
  const endWord = () => { if (word) { words.push(word); word = ""; } };
  const endPhrase = () => { if (mark) { out.push([words, mark]); words = []; mark = ""; } };
  for (const letter of text) {
    if (STOPS[letter]) { endWord(); mark += STOPS[letter]; continue; }
    endPhrase();
    if (/[\p{L}\p{N}'’]/u.test(letter)) { word += letter; continue; }
    endWord();
    if (/\p{Extended_Pictographic}/u.test(letter)) words.push(letter);
  }
  endWord();
  endPhrase();
  if (words.length) out.push([words, ""]);
  return out;
}

const beatsIn = (word) => Math.floor((word.length + 1) / 2);

function score(text, step) {
  const notes = [];
  let t = 0;
  for (const [words, mark] of phrases(text)) {
    const asks = mark.includes("?"), bounces = mark.includes("!"), drags = mark.includes("..") || mark.includes("…");
    let left = words.reduce((sum, w) => sum + beatsIn(w), 0), n = 0;
    words.forEach((word, w) => {
      const shout = word === word.toUpperCase() && (word.match(/\p{Lu}/gu) || []).length > 1, drag = drags && w >= words.length - 2;
      const length = step * (shout ? 0.72 : 1) * (drag ? 2.3 : 1), letters = word.toLowerCase();
      for (let i = 0; i < letters.length; i += 2) {
        left--;
        let pitch = shout ? 1.12 : 1;
        if (asks && left < 3 && left >= 0) pitch *= RISE[left];
        if (bounces) pitch *= n % 2 ? 0.92 : 1.26;
        if (drag) pitch *= 0.88;
        notes.push({ at: t, length, pitch, bend: drag ? 0.72 : asks && left === 0 ? 1.25 : 1, gain: shout ? 1.7 : drag ? 0.8 : 1, loud: shout ? 1 : drag ? 0.3 : bounces ? 0.65 : 0.45, chunk: letters.slice(i, i + 2), shout, hop: bounces && n % 2 === 0 });
        t += length;
        n++;
      }
      t += step * 0.45;
    });
    t += step * (drags ? 4 : mark === "," ? 1.5 : mark ? 2.5 : 0);
  }
  return [notes, t + 50];
}

const wordBeats = (word) => word.split(/[^\p{L}\p{N}'’]+/u).filter(Boolean).reduce((sum, w) => sum + beatsIn(w), 0);

export function speak(text, who) {
  const voice = voiceOf(who), squeak = speedOf(who) / USUAL_SPEED, step = voice.step / Math.sqrt(squeak), tail = Math.min(1, squeak ** 0.12);
  const [notes, ms] = score(text, step), mine = own[who], sounds = mine || kit(voice), mix = new Float32Array(Math.floor(((ms + 400) / 1000) * RATE));
  for (const note of notes) {
    const h = hash(note.chunk), sound = sounds[h % sounds.length], speed = (1 + (((h >>> 4) % 9) - 4) * (mine ? 0.05 : 0.022)) * note.pitch * squeak;
    if (mine) add(sound, mix, note.at / 1000, speed * USUAL_SPEED, (note.length * 1.3 * tail) / 1000, 0.6 * note.gain, note.bend);
    else add(sound, mix, note.at / 1000, note.length > step ? speed * 0.6 : speed, (note.length * 1.15 * tail) / 1000, 0.6 * note.gain, note.bend);
  }
  let counted = 0;
  const words = text.split(/\s+/).filter(Boolean), starts = words.map((word) => {
    const at = notes.length ? notes[Math.min(counted, notes.length - 1)].at : 0;
    counted += wordBeats(word);
    return at;
  });
  return { mix, ms, words, starts, beats: notes.map(({ at, length, loud }) => ({ at, length, loud })) };
}

export function poke(who) {
  const mix = new Float32Array(Math.floor(0.3 * RATE)), mine = own[who], speed = speedOf(who);
  add(pick(mine || kit(voiceOf(who))), mix, 0, 1.15 * (mine ? speed : speed / USUAL_SPEED), mine ? 0.28 : 0.2, 0.7, 1.3);
  return mix;
}

export function alone(clip, who) {
  const speed = speedOf(who), ms = (clip.length / RATE / speed) * 1000, mix = new Float32Array(Math.floor(((ms + 100) / 1000) * RATE));
  add(clip, mix, 0, speed, ms / 1000, 0.7, 1);
  return { mix, ms, words: [], starts: [], beats: [{ at: 0, length: ms, loud: 0.8 }] };
}

export const pitchOf = (who) => voiceOf(who).pitch;
