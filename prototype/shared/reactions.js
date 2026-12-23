export const REACTION_MS = 1700;

const WORDS = [
  ["steam", /\b(spicy|spice|chili)\b/i],
  ["hat", /\b10\/10\b|\bten out of ten\b/i],
  ["smoke", /\b(burnt|burned)\b/i],
  ["kiss", /\bchef'?s kiss\b/i]
];

export function reactionsIn(text) {
  return WORDS
    .map(([id, word]) => ({ id, at: text.search(word) / text.length }))
    .filter((r) => r.at >= 0)
    .sort((a, b) => a.at - b.at);
}
