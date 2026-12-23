const LINE_WORDS = 3, LINE_LETTERS = 15;
const ENDS = /[.!?…]$/;

export function captionLines(text) {
  const lines = [];
  let line = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line.length && (line.length === LINE_WORDS || line.join("").length + word.length > LINE_LETTERS)) { lines.push(line); line = []; }
    line.push(word);
    if (ENDS.test(word)) { lines.push(line); line = []; }
  }
  if (line.length) lines.push(line);
  return lines;
}

const beats = (word) => Math.ceil(word.replace(/[^a-z0-9]/gi, "").length / 2) + 0.45 + (ENDS.test(word) ? 2.5 : word.endsWith(",") ? 1.5 : 0);

export function captionAt(text, ms, elapsed) {
  const lines = captionLines(text), total = lines.flat().reduce((sum, w) => sum + beats(w), 0);
  let left = (Math.max(0, elapsed) / ms) * total;
  for (const words of lines) for (let i = 0; i < words.length; i++) {
    left -= beats(words[i]);
    if (left < 0) return { words, now: i };
  }
  return { words: lines[lines.length - 1] || [], now: -1 };
}
