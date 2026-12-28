import { still } from "../core/dom.js";

let wanted = 0;
export const tilt = { turn: 0, push: 0 };
export const lean = (to) => { wanted = to; };

export function stepTilt(dt) {
  tilt.turn += ((still() ? 0 : wanted) - tilt.turn) * Math.min(1, dt * 12);
  tilt.push = Math.sin((tilt.turn * Math.PI) / 180);
}
