const quiet = matchMedia("(prefers-reduced-motion: reduce)");
export const still = () => quiet.matches;

export const tilt = { x: 0, turn: 0 };
let wanted = 0, sensed = null;

export function lean(to) { wanted = to; }

export function stepTilt(dt) {
  const to = still() ? 0 : sensed ?? wanted;
  tilt.turn += (to - tilt.turn) * Math.min(1, dt * 12);
  tilt.x = Math.sin((tilt.turn * Math.PI) / 180);
}

export async function sense() {
  if (!matchMedia("(pointer: coarse)").matches || !window.DeviceOrientationEvent) return;
  try {
    const permissions = await window.claude?.use?.("permissions");
    if (permissions && (await permissions.request(["motion"])) === false) return;
    if (DeviceOrientationEvent.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return;
  } catch { return; }
  addEventListener("deviceorientation", (e) => { if (e.gamma != null) sensed = Math.max(-40, Math.min(40, e.gamma)); });
}
export const isSensed = () => sensed != null;
