import { BLOCKED_WORDS } from "./data.js";

const LOOKALIKES = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
const CONTACT = /https?:|www\.|\.(com|net|org|io|me|gg|app)\b|(^|\s)@\w|(\d[\s().-]?){7,}/i;
const WHY = {
  body: "That sounds like it's about somebody's body. Keep it about the food.",
  eating: "That sounds like it's about how much somebody eats. Keep it about the food.",
  hate: "That one's not going on anyone's plate. Keep it about the food.",
  contact: "No links, numbers or usernames here. Just the food."
};

function plain(text) {
  const words = text.toLowerCase().replace(/['’]/g, "").split(/\s+/)
    .map((w) => (/[a-z]/.test(w) ? w.replace(/[013457@$]|!(?=[a-z])/g, (c) => LOOKALIKES[c]) : w).replace(/[^a-z0-9]+/g, " ").replace(/(.)\1{2,}/g, "$1").trim());
  return ` ${words.join(" ").replace(/\b[a-z]( [a-z]\b)+/g, (spelled) => spelled.replace(/ /g, ""))} `.replace(/ +/g, " ");
}

export function whyBlocked(text) {
  if (CONTACT.test(text)) return WHY.contact;
  const said = plain(text), kind = Object.keys(BLOCKED_WORDS).find((k) => BLOCKED_WORDS[k].some((phrase) => said.includes(` ${phrase} `)));
  return kind ? WHY[kind] : null;
}
