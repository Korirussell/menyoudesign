import { LEVELS } from "./flags.js";

export const HAT = {
  puff: "M8.5 25C2.5 24.5 1 15.5 6 12.2C4.6 5.6 12.4 2 17 5.6C19.2 0.8 27.6 0.6 28.6 5.8C33.6 3 40.4 8 36.4 14C40 18.6 36.6 25 31.5 25Z",
  folds: "M14.5 24C13.4 19 14.2 14 16.6 10.6M25.5 24C26.6 19 25.8 14 23.4 10.6",
  band: "M8.5 23.5H31.5L30.6 32.6Q20 35 9.4 32.6Z"
};
export const LIP_LINE = 0.72;
export const jawStretch = (loud) => 0.75 + loud * 0.65;
export const headTilt = (loud, side) => side * loud * 13;

export function chefHead({ of: head, size, badge, still }, scope) {
  const n = Number(size), h = head || {}, loud = h.loud || 0, b = Math.max(14, Math.round(n / 3));
  return {
    w: n, h: n - 1, face: h.open ? h.openFace : h.face, open: !!h.open, hat: h.hat, HAT,
    lean: `transform:rotate(${h.open ? headTilt(loud, h.side || 1) : 0}deg)`,
    topClip: h.open ? `clip-path:inset(-10% -10% ${(1 - LIP_LINE) * 100}% -10%)` : "",
    jaw: `clip-path:inset(${LIP_LINE * 100}% -10% -10% -10%);transform-origin:50% ${LIP_LINE * 100}%;transform:scaleY(${jawStretch(loud)})`,
    cls: "hd" + (h.shout ? " shout" : "") + (h.hop ? " hop" : "") + (h.fx === "smoke" ? " sooty" : ""),
    hatCls: "hat" + (h.fx === "hat" ? " hatpop" : ""),
    steam: h.fx === "steam", smoke: h.fx === "smoke", kiss: h.fx === "kiss",
    badge: LEVELS && badge != null, lvl: h.lvl, b, bf: Math.max(8, Math.round(b * 0.55)),
    poke: still == null && h.who ? (e) => scope.pokeHead(e, h.who) : undefined
  };
}
