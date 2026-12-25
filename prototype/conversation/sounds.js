import { audio, setVolume, crunch, pokeSound } from "../shared/gibberish.js";

let silent = false, out = null;

function bus() {
  const a = audio();
  if (!out) { out = a.createGain(); out.connect(a.destination); out.gain.value = silent ? 0 : 1; }
  return a;
}

export function setSilent(on) {
  silent = on;
  bus();
  out.gain.value = on ? 0 : 1;
  setVolume(on ? 0 : 1);
}

function tone(from, to, time, loud, kind = "triangle", wait = 0) {
  const a = bus(), o = a.createOscillator(), g = a.createGain(), at = a.currentTime + wait;
  o.type = kind;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + time);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, at + time);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + time + 0.02);
}

function hiss(time, loud, pitch, wait = 0) {
  const a = bus(), buf = a.createBuffer(1, Math.floor(a.sampleRate * time), a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = a.createBufferSource(), band = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf;
  band.type = "bandpass";
  band.frequency.value = pitch;
  band.Q.value = 0.8;
  g.gain.value = loud;
  src.connect(band).connect(g).connect(out);
  src.start(a.currentTime + wait);
}

export const cough = (low) => { hiss(0.2, 0.55, 900); tone(low * 1.5, low * 0.8, 0.2, 0.16, "sawtooth"); tone(420, 900, 0.09, 0.12, "sine", 0.16); };
export const pop = () => tone(320, 760, 0.1, 0.16, "sine");
export const click = () => { hiss(0.03, 0.5, 3200); tone(1500, 900, 0.03, 0.1, "square"); };
export const swat = () => { hiss(0.12, 0.9, 1500); tone(200, 60, 0.16, 0.3); };
export const shutter = () => { hiss(0.05, 0.5, 2600); hiss(0.06, 0.4, 1800, 0.08); };
export const bite = () => { bus(); crunch(); };
export const poke = (voice) => { bus(); pokeSound(voice); };
export const slurp = () => { for (let i = 0; i < 3; i++) { hiss(0.11, 0.4, 700 + i * 260, i * 0.13); tone(180 + i * 40, 420 + i * 60, 0.1, 0.07, "sine", i * 0.13); } };
export const whoosh = () => { hiss(0.24, 0.45, 500); tone(700, 160, 0.26, 0.05, "sine"); };
export const thud = () => { hiss(0.09, 0.7, 260); tone(120, 45, 0.2, 0.4, "sine"); };
export const clink = () => { tone(2100, 1900, 0.3, 0.12, "sine"); tone(3150, 2900, 0.22, 0.06, "sine", 0.02); };
export const shine = () => [660, 880, 1320].forEach((f, i) => tone(f, f * 1.01, 0.34, 0.11, "sine", i * 0.09));
export const buzz = () => { tone(150, 140, 0.13, 0.12, "square"); tone(150, 140, 0.13, 0.12, "square", 0.19); };
