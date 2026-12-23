const FLAP = { openMinMs: 80, openMaxMs: 130, minClosedMs: 90, minRate: 4, maxRate: 7.5, jitter: 0.2, doubleFlapChance: 0.12, doubleFlapGapMs: 100 };
const SPEECH = [[0, .1], [180, .7], [420, .9], [700, .5], [900, .8], [1150, .05], [1400, .85], [1700, .6], [1950, 1], [2250, .4], [2400, .02], [2650, .75], [3000, .55], [3250, 0]];
function speechAt(t) { for (var i = SPEECH.length - 1; i >= 0; i--) if (t >= SPEECH[i][0]) return SPEECH[i][1]; return 0; }
const SHUT = { open: false, loud: 0, side: 1 };
function mouth(comp, key, on, loud, extra) {
  if (!loud) return comp.setState({ [key]: { ...comp.state[key], on, open: false, loud: 0 } });
  comp.setState({ [key]: { on, open: true, loud, side: -((comp.state[key] || {}).side || 1), ...extra } });
}
export function talk(comp, key) {
  var t0 = Date.now(), set = function (o) { var p = {}; p[key] = o; comp.setState(p); };
  clearTimeout(comp["_ft" + key]); clearTimeout(comp["_ct" + key]);
  set({ on: true, open: false });
  var step = function (dbl) {
    var t = Date.now() - t0;
    if (t > SPEECH[SPEECH.length - 1][0]) { set({ on: false, open: false }); return; }
    var loud = speechAt(t);
    if (loud < 0.18) { comp["_ft" + key] = setTimeout(function () { step(false); }, 60); return; }
    var openMs = FLAP.openMinMs + Math.random() * (FLAP.openMaxMs - FLAP.openMinMs);
    mouth(comp, key, true, loud);
    comp["_ct" + key] = setTimeout(function () { mouth(comp, key, true, 0); }, openMs);
    if (!dbl && Math.random() < FLAP.doubleFlapChance) { comp["_ft" + key] = setTimeout(function () { step(true); }, openMs + FLAP.doubleFlapGapMs); return; }
    var rate = FLAP.minRate + (FLAP.maxRate - FLAP.minRate) * loud;
    var gap = 1000 / rate * (1 + (Math.random() * 2 - 1) * FLAP.jitter);
    comp["_ft" + key] = setTimeout(function () { step(false); }, Math.max(gap, openMs + FLAP.minClosedMs));
  };
  comp["_ft" + key] = setTimeout(function () { step(false); }, 200);
}
export function flapTo(comp, key, beats, ms) {
  stopFlap(comp, key);
  var timers = [];
  comp.setState({ [key]: { on: true, ...SHUT } });
  beats.forEach(function (b) {
    timers.push(setTimeout(function () { mouth(comp, key, true, b.loud, { shout: b.shout, hop: b.hop }); }, b.at + 50));
    timers.push(setTimeout(function () { mouth(comp, key, true, 0); }, b.at + 50 + b.len * 0.8));
  });
  timers.push(setTimeout(function () { comp.setState({ [key]: { on: false, ...SHUT } }); }, ms + 80));
  comp["_beats" + key] = timers;
}
export const QUIET = 0.12;
export function flapLoudness(comp, key, levels, stepMs) {
  flapTo(comp, key, levels.map(function (loud, i) { return { at: i * stepMs, len: stepMs * 1.2, loud: loud > QUIET ? loud : 0 }; }), levels.length * stepMs);
}
export function followMic(comp, key, level) {
  mouth(comp, key, true, level > QUIET ? level : 0);
}
export function stopFlap(comp, key) {
  (comp["_beats" + key] || []).forEach(clearTimeout);
  comp["_beats" + key] = [];
  clearTimeout(comp["_ft" + key]); clearTimeout(comp["_ct" + key]);
}
