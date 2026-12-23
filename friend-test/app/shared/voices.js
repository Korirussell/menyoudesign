import { gibberishVoice } from "../kitchen/gibberish.js";

export function voiceOf(id) {
  const n = [...id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return gibberishVoice(id, { pitch: 1 + (n % 8), speed: 3 + ((n >> 5) % 4) });
}
