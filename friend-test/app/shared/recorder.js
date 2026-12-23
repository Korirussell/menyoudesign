import { audio, stopGibberish } from "../kitchen/gibberish.js";

const BITS = 48000;
const TYPES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"];
let mic = null, playing = null;

const session = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };
const hangUp = (stream) => stream.getTracks().forEach((t) => t.stop());

export async function askForMic() {
  session("play-and-record");
  try { hangUp(await navigator.mediaDevices.getUserMedia({ audio: true })); } finally { session("playback"); }
}

export async function startMic(stillWanted) {
  session("play-and-record");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  if (!stillWanted()) { hangUp(stream); session("playback"); return false; }
  const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: BITS }), chunks = [], ear = audio().createAnalyser();
  rec.ondataavailable = (e) => chunks.push(e.data);
  ear.fftSize = 1024;
  audio().createMediaStreamSource(stream).connect(ear);
  rec.start();
  mic = { stream, rec, chunks, ear, wave: new Float32Array(ear.fftSize) };
  return true;
}

export function micLevel() {
  if (!mic) return 0;
  mic.ear.getFloatTimeDomainData(mic.wave);
  return Math.min(1, Math.sqrt(mic.wave.reduce((sum, v) => sum + v * v, 0) / mic.wave.length) * 5);
}

export function takeRecording() {
  if (!mic) return Promise.resolve(null);
  const { stream, rec, chunks } = mic;
  mic = null;
  return new Promise((done) => {
    rec.onstop = () => {
      hangUp(stream);
      session("playback");
      const blob = new Blob(chunks, { type: rec.mimeType.split(";")[0] });
      done(blob.size ? blob : null);
    };
    rec.stop();
  });
}

const heard = {};

export async function loadRecording(url, path) {
  return (heard[path] ||= await audio().decodeAudioData(await (await fetch(url)).arrayBuffer()));
}

export function playRecording(buffer) {
  stopRecording();
  stopGibberish();
  const a = audio();
  playing = a.createBufferSource();
  playing.buffer = buffer;
  playing.connect(a.destination);
  playing.start();
  return Math.round(buffer.duration * 1000);
}

export function stopRecording() {
  if (playing) try { playing.stop(); } catch (e) {}
  playing = null;
}

export function wakeSound() {
  if (navigator.audioSession && !mic) session("playback");
  audio();
}
