export const SOUNDS = ["ba", "ki", "mo", "pe", "nu", "ta", "ri", "so"];

const FORMANTS = { a: [800, 1250], i: [300, 2250], o: [480, 880], e: [470, 1900], u: [340, 820] };
const NOISY = "kptsr";
const RECORDED_RATE = 1.45;
const MAX_CLIP_S = 1.4;

export const gibberishVoice = (who, settings) => ({ who, f0: 120 + (settings.pitch - 1) * 22, stepMs: 125 - (settings.speed - 1) * 9 });

let ctx = null;
const live = [];
const recorded = {};

function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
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
  return (synthCache[key] ||= SOUNDS.map((s, i) => synth(s, f0, 1 + (((seed + i * 7) % 9) - 4) * 0.015)));
}

export function kitFor(who) {
  const mine = recorded[who] || [];
  return { clips: SOUNDS.map((_, i) => mine[i] || null), real: mine.filter(Boolean).length };
}

export function stopGibberish() {
  while (live.length) try { live.pop().stop(); } catch (e) {}
}

function playClip(buf, at, rate, maxS, gainV) {
  const a = audio(), src = a.createBufferSource(), g = a.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const dur = Math.min(buf.duration / rate, maxS);
  g.gain.setValueAtTime(gainV, at);
  g.gain.setValueAtTime(gainV, at + dur * 0.7);
  g.gain.linearRampToValueAtTime(0, at + dur);
  src.connect(g).connect(a.destination);
  src.start(at);
  src.stop(at + dur + 0.02);
  live.push(src);
}

export function speakGibberish(text, voice) {
  const a = audio();
  stopGibberish();
  const { f0, stepMs, who } = voice, kit = kitFor(who), synthed = synthKit(f0, hash(who) % 97);
  const beats = [];
  const words = text.toLowerCase().match(/[a-z0-9']+|[.,!?]/g) || [];
  const t0 = a.currentTime + 0.05;
  let t = 0;
  const asking = /\?\s*$/.test(text);
  const total = words.filter((w) => /[a-z0-9]/.test(w)).reduce((n, w) => n + Math.ceil(w.length / 2), 0);
  let said = 0;
  for (const w of words) {
    if (/[.,!?]/.test(w)) { t += stepMs * (w === "," ? 1.5 : 2.5); continue; }
    for (let i = 0; i < w.length; i += 2) {
      const chunk = w.slice(i, i + 2), h = hash(chunk), idx = h % SOUNDS.length;
      const lift = asking && total - said <= 3 ? 1.18 : 1;
      const jitter = 1 + (((h >> 4) % 9) - 4) * 0.022;
      const clip = kit.clips[idx];
      if (clip) playClip(clip, t0 + t / 1000, RECORDED_RATE * (f0 / 180) * jitter * lift, (stepMs * 1.3) / 1000, 0.9);
      else playClip(synthed[idx], t0 + t / 1000, jitter * lift, (stepMs * 1.15) / 1000, 0.35);
      beats.push({ at: t, len: stepMs * 0.75 });
      t += stepMs;
      said++;
    }
    t += stepMs * 0.45;
  }
  return { ms: Math.round(t + 50), beats };
}

let mic = null;

export async function startMic() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream), chunks = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  rec.start();
  mic = { stream, rec, chunks };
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

export function stopMic(who, idx) {
  if (!mic) return Promise.resolve(false);
  const { stream, rec, chunks } = mic;
  mic = null;
  return new Promise((done) => {
    rec.onstop = async () => {
      stream.getTracks().forEach((tr) => tr.stop());
      try {
        const buf = await audio().decodeAudioData(await new Blob(chunks).arrayBuffer());
        (recorded[who] ||= [])[idx] = trim(buf);
        done(true);
      } catch (e) { done(false); }
    };
    rec.stop();
  });
}

export function forgetSounds(who) { delete recorded[who]; }

export function playSound(who, idx, f0) {
  const clip = kitFor(who).clips[idx];
  stopGibberish();
  if (clip) playClip(clip, audio().currentTime + 0.02, RECORDED_RATE * (f0 / 180), MAX_CLIP_S, 0.9);
  else playClip(synthKit(f0, hash(who) % 97)[idx], audio().currentTime + 0.02, 1, 0.4, 0.35);
}
