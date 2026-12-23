import { DISH } from "./assets.js";

const W = 300, H = 291, HEAD = { w: 212, h: 271 };
const VIEW = { w: 358, h: 440 }, OVAL = { x: 79, y: 86, w: 200, h: 256 };

let stream = null;

export async function startSelfie(videoId, stillWanted, facing = "user") {
  stopSelfie();
  try {
    const live = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing } });
    const video = document.getElementById(videoId);
    if (!stillWanted() || !video) return live.getTracks().forEach((t) => t.stop());
    stream = live;
    video.srcObject = live;
    await video.play();
  } catch (e) {}
}

export function stopSelfie() {
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
}

export function snapSelfie(videoId) {
  const video = document.getElementById(videoId);
  if (!stream || !video || !video.videoWidth) return null;
  const zoom = Math.max(VIEW.w / video.videoWidth, VIEW.h / video.videoHeight);
  const sw = OVAL.w / zoom, sh = OVAL.h / zoom;
  const sx = video.videoWidth / 2 + (OVAL.x - VIEW.w / 2) / zoom, sy = video.videoHeight / 2 + (OVAL.y - VIEW.h / 2) / zoom;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H }), g = canvas.getContext("2d");
  const oval = (grow) => { g.beginPath(); g.ellipse(W / 2, H / 2, HEAD.w / 2 + grow, HEAD.h / 2 + grow, 0, 0, Math.PI * 2); };
  oval(9); g.fillStyle = "#1A1A1A"; g.fill();
  oval(7); g.fillStyle = "#FFF"; g.fill();
  oval(0); g.clip();
  g.translate(W, 0); g.scale(-1, 1);
  g.drawImage(video, sx, sy, sw, sh, (W - HEAD.w) / 2, (H - HEAD.h) / 2, HEAD.w, HEAD.h);
  return canvas.toDataURL("image/webp", 0.9);
}

const DOUBLE_TAP_MS = 500;
const CUES = { ready: "normal face", open: "yell at the food!" };

export function nextSnap(selfie, videoId, standIn) {
  const { step, c, at } = selfie;
  if (step === "ready") return { step: "open", c: snapSelfie(videoId) || standIn(false), at: Date.now() };
  if (step !== "open" || Date.now() - at < DOUBLE_TAP_MS) return selfie;
  const o = snapSelfie(videoId) || standIn(true);
  stopSelfie();
  return { step: "got", c, o };
}

export const selfieView = (id, { step }, standIn) => ({ id, standIn: standIn(step === "open"), cue: CUES[step] || "", flash: step === "open", yelling: step === "open", food: DISH.pancakes });
export const shotLine = ({ step }) => (step === "open" ? "Picture 2 of 2" : "Picture 1 of 2");
