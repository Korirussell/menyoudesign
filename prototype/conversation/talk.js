import { gibberishVoice, speakGibberish, stopGibberish } from "../shared/gibberish.js";

const SPOKEN = /[a-z0-9']+/gi;
let current = null;

const beatsIn = (word) => (word.match(SPOKEN) || []).reduce((n, w) => n + Math.ceil(w.length / 2), 0);

export function hush() {
  if (!current) return;
  const { end } = current;
  current = null;
  stopGibberish();
  end(false);
}

export function speak(person, text, { onWord, onMouth }) {
  hush();
  const { beats, ms } = speakGibberish(text, gibberishVoice(person.id, person.voice)), words = text.split(" ");
  let counted = 0;
  const starts = words.map((w) => { const at = beats[Math.min(counted, beats.length - 1)]?.at ?? 0; counted += beatsIn(w); return at; });
  const t0 = performance.now();
  return new Promise((done) => {
    const mine = { end: (whole) => { onMouth(0); done(whole); } };
    current = mine;
    let said = -1;
    const frame = () => {
      if (current !== mine) return;
      const t = performance.now() - t0;
      let now = said;
      while (now + 1 < words.length && starts[now + 1] <= t) now++;
      if (now !== said) onWord((said = now));
      const beat = beats.findLast((b) => b.at <= t), gone = beat ? (t - beat.at) / beat.len : 2;
      onMouth(beat && gone < 0.72 ? Math.max(0.35, beat.loud) : 0);
      if (t >= ms) { current = null; mine.end(true); } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
