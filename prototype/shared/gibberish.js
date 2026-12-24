export const SOUNDS = ["ba", "ki", "mo"];
const HOUSE_SOUNDS = [...SOUNDS, "pe", "nu", "ta", "ri", "so"];

const FORMANTS = { a: [800, 1250], i: [300, 2250], o: [480, 880], e: [470, 1900], u: [340, 820] };
const NOISY = "kptsr";
const RECORDED_RATE = 1.45;
const MAX_CLIP_S = 1.4;

export const gibberishVoice = (who, settings) => ({ who, f0: 120 + (settings.pitch - 1) * 22, stepMs: 125 - (settings.speed - 1) * 9 });

let ctx = null, out = null;
const live = [];
const recorded = {};

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain();
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setVolume(v) {
  audio();
  out.gain.value = v;
}

export function tapAudio() {
  const tap = audio().createMediaStreamDestination();
  out.connect(tap);
  return { stream: tap.stream, stop: () => out.disconnect(tap) };
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function synth(sound, f0, wobble) {
  const a = audio(), sr = a.sampleRate, len = 0.16, n = Math.floor(sr * len);
  const buf = a.createBuffer(1, n, sr), d = buf.getChannelData(0);
  const [c, v] = sound, [f1, f2] = FORMANTS[v].map((f) => f * wobble), noisy = NOISY.includes(c);
  const amps = [];
  for (let k = 1; k * f0 < 4200; k++) {
    const f = k * f0;
    amps.push([f, Math.exp(-(((f - f1) / 160) ** 2)) + 0.7 * Math.exp(-(((f - f2) / 220) ** 2)) + 0.08 / k]);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, onset = 0.022;
    let s = 0;
    if (t > onset * (noisy ? 1 : 0.4)) for (const [f, amp] of amps) s += amp * Math.sin(2 * Math.PI * f * t * (1 + 0.01 * Math.sin(t * 30)));
    if (noisy && t < onset) s += (Math.random() * 2 - 1) * 0.9 * (1 - t / onset);
    const env = Math.min(1, t / 0.012) * Math.min(1, (len - t) / 0.06);
    d[i] = s * env;
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < n; i++) d[i] = (d[i] / peak) * 0.5;
  return buf;
}

const synthCache = {};
function synthKit(f0, seed) {
  const key = Math.round(f0) + ":" + seed;
  return (synthCache[key] ||= HOUSE_SOUNDS.map((s, i) => synth(s, f0, 1 + (((seed + i * 7) % 9) - 4) * 0.015)));
}

const clipsOf = (who) => (recorded[who] || []).filter(Boolean);

export function stopGibberish() {
  while (live.length) try { live.pop().stop(); } catch (e) {}
}

const MAX_FADE_S = 0.2;

function playClip(buf, at, rate, maxS, gainV, bend = 1) {
  const a = audio(), src = a.createBufferSource(), g = a.createGain();
  src.buffer = buf;
  src.playbackRate.setValueAtTime(rate, at);
  if (bend !== 1) src.playbackRate.linearRampToValueAtTime(rate * bend, at + maxS);
  const dur = Math.min(buf.duration / rate, maxS), fade = Math.min(dur * 0.3, MAX_FADE_S);
  g.gain.setValueAtTime(gainV, at);
  g.gain.setValueAtTime(gainV, at + dur - fade);
  g.gain.linearRampToValueAtTime(0, at + dur);
  src.connect(g).connect(out);
  src.start(at);
  src.stop(at + dur + 0.02);
  live.push(src);
}

const RISE = [1.42, 1.24, 1.1];
const WORD = /[a-z0-9']/i;
const syllablesOf = (w) => Math.ceil(w.length / 2);
const isShouted = (w) => /[A-Z]{2}/.test(w) && w === w.toUpperCase();

function phrasesOf(text) {
  const tokens = text.match(/[a-z0-9']+|\.{2,}|…|[.,!?]+/gi) || [], phrases = [];
  let words = [];
  for (const w of tokens) {
    if (WORD.test(w)) { words.push(w); continue; }
    phrases.push({ words, mark: w });
    words = [];
  }
  if (words.length) phrases.push({ words, mark: "" });
  return phrases;
}

function scoreOf(text, stepMs) {
  const notes = [];
  let t = 0;
  for (const { words, mark } of phrasesOf(text)) {
    const asks = mark.includes("?"), bounces = mark.includes("!"), drags = /\.{2,}|…/.test(mark);
    let left = words.reduce((n, w) => n + syllablesOf(w), 0), n = 0;
    words.forEach((w, wi) => {
      const shout = isShouted(w), drag = drags && wi >= words.length - 2;
      const len = stepMs * (shout ? 0.72 : 1) * (drag ? 2.3 : 1);
      for (let i = 0; i < w.length; i += 2) {
        left--;
        notes.push({
          at: t, len, chunk: w.slice(i, i + 2).toLowerCase(), shout, hop: bounces && n % 2 === 0,
          pitch: (shout ? 1.12 : 1) * (asks && left < 3 ? RISE[left] : 1) * (bounces ? (n % 2 ? 0.92 : 1.26) : 1) * (drag ? 0.88 : 1),
          bend: drag ? 0.72 : asks && left === 0 ? 1.25 : 1, gain: shout ? 1.7 : drag ? 0.8 : 1, loud: shout ? 1 : drag ? 0.3 : bounces ? 0.65 : 0.45
        });
        t += len;
        n++;
      }
      t += stepMs * 0.45;
    });
    t += stepMs * (drags ? 4 : mark === "," ? 1.5 : mark ? 2.5 : 0);
  }
  return { notes, ms: Math.round(t + 50) };
}

const HOUSE_SPREAD = 0.022, OWN_SPREAD = 0.05;

export function speakGibberish(text, voice) {
  const a = audio();
  stopGibberish();
  const { f0, stepMs, who } = voice, clips = clipsOf(who), synthed = synthKit(f0, hash(who) % 97);
  const t0 = a.currentTime + 0.05, { notes, ms } = scoreOf(text, stepMs);
  for (const n of notes) {
    const h = hash(n.chunk), step = ((h >> 4) % 9) - 4, clip = clips[h % clips.length], rate = (1 + step * (clip ? OWN_SPREAD : HOUSE_SPREAD)) * n.pitch;
    if (clip) playClip(clip, t0 + n.at / 1000, RECORDED_RATE * (f0 / 180) * rate, (n.len * 1.3) / 1000, 0.6 * n.gain, n.bend);
    else playClip(synthed[h % HOUSE_SOUNDS.length], t0 + n.at / 1000, n.len > stepMs ? rate * 0.6 : rate, (n.len * 1.15) / 1000, 0.3 * n.gain, n.bend);
  }
  return { ms, beats: notes.map(({ at, len, loud, shout, hop }) => ({ at, len, loud, shout, hop })) };
}

export function pokeSound(voice) {
  const pick = Math.random(), clips = clipsOf(voice.who), clip = clips[Math.floor(pick * clips.length)], at = audio().currentTime + 0.01;
  if (clip) playClip(clip, at, RECORDED_RATE * (voice.f0 / 180) * 1.15, 0.3, 0.8, 1.3);
  else playClip(synthKit(voice.f0, hash(voice.who) % 97)[Math.floor(pick * HOUSE_SOUNDS.length)], at, 1.15, 0.2, 0.35, 1.3);
}

export function crunch() {
  const a = audio(), sr = a.sampleRate, buf = a.createBuffer(1, Math.floor(sr * 0.3), sr), d = buf.getChannelData(0);
  const cracks = Array.from({ length: 9 }, (_, i) => ({ at: i * 0.024 + Math.random() * 0.012, amp: 0.4 + Math.random() * 0.6 }));
  for (let i = 0; i < d.length; i++) {
    const t = i / sr;
    d[i] = cracks.reduce((v, c) => (t < c.at ? v : v + (Math.random() * 2 - 1) * c.amp * Math.exp(-(t - c.at) * 160)), 0) * 0.5;
  }
  playClip(buf, a.currentTime + 0.01, 1, 0.3, 0.7);
}

export function playRecording(buffer) {
  stopGibberish();
  playClip(buffer, audio().currentTime + 0.02, 1, buffer.duration, 1);
  return Math.round(buffer.duration * 1000);
}

let mic = null;

export async function startMic() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream), chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const ear = audio().createAnalyser();
  ear.fftSize = 1024;
  audio().createMediaStreamSource(stream).connect(ear);
  rec.start();
  mic = { stream, rec, chunks, ear, wave: new Float32Array(ear.fftSize) };
}

export function micLevel() {
  if (!mic) return 0;
  mic.ear.getFloatTimeDomainData(mic.wave);
  return Math.min(1, Math.sqrt(mic.wave.reduce((sum, v) => sum + v * v, 0) / mic.wave.length) * 5);
}

function trim(buf) {
  const a = audio(), d = buf.getChannelData(0), sr = buf.sampleRate, win = Math.floor(sr * 0.01);
  let peak = 0;
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  const gate = peak * 0.12;
  let start = 0, end = d.length;
  while (start < d.length && Math.abs(d[start]) < gate) start += win;
  while (end > start && Math.abs(d[end - 1]) < gate) end -= win;
  start = Math.max(0, start - win * 2);
  end = Math.min(d.length, end + win * 4, start + Math.floor(sr * MAX_CLIP_S));
  const out = a.createBuffer(1, Math.max(1, end - start), sr), o = out.getChannelData(0);
  for (let i = start; i < end; i++) o[i - start] = (d[i] / (peak || 1)) * 0.8;
  return out;
}

export function takeRecording() {
  if (!mic) return Promise.resolve(null);
  const { stream, rec, chunks } = mic;
  mic = null;
  return new Promise((done) => {
    rec.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      try { done(await audio().decodeAudioData(await new Blob(chunks).arrayBuffer())); } catch (e) { done(null); }
    };
    rec.stop();
  });
}

export async function stopMic(who, idx) {
  const buf = await takeRecording();
  if (!buf) return false;
  (recorded[who] ||= [])[idx] = trim(buf);
  return true;
}

export function forgetSounds(who) { delete recorded[who]; }

export function playSound(who, idx, f0) {
  const clip = (recorded[who] || [])[idx];
  stopGibberish();
  if (clip) playClip(clip, audio().currentTime + 0.02, RECORDED_RATE * (f0 / 180), MAX_CLIP_S, 0.9);
  else playClip(synthKit(f0, hash(who) % 97)[idx], audio().currentTime + 0.02, 1, 0.4, 0.35);
}
