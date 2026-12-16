import { PEOPLE, VOICES } from "../../shared/data.js";
import { talk } from "../../runtime/talk.js";

const SLIDERS = [["pitch", "Pitch", "low", "high"], ["speed", "Speed", "slow", "fast"], ["quality", "Quality", "robot", "clear"], ["tone", "Tone", "tin", "warm"], ["inton", "Intonation", "flat", "drama"]];
const TEST_LINE = "welcome in! table for one?";
const roll = (lo, span) => lo + Math.floor(Math.random() * span);

export default {
  vals({ s, self, V, play }) {
    const v = s.voice, testing = !!(play && play.greet === "voice");
    return {
      voices: VOICES.map((p) => {
        const on = v.preset === p[0];
        return {
          name: p[1], tag: p[2], bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A",
          pick: () => self.setState({ voice: { preset: p[0], pitch: p[3], speed: p[4], quality: p[5], tone: p[6], inton: p[7] } })
        };
      }),
      sliders: SLIDERS.map(([id, label, lo, hi]) => ({
        label, lo, hi, val: v[id],
        set: (e) => self.setState({ voice: { ...s.voice, [id]: parseInt(e.target.value, 10) || 4, preset: "custom" } })
      })),
      voiceTest: () => {
        self.setState({ play: { greet: "voice", who: "me", text: TEST_LINE } });
        talk(self, "v");
        self.say(TEST_LINE, "me");
        clearTimeout(self._next);
        self._next = setTimeout(() => self.setState({ play: null }), 3500);
      },
      voiceTalking: testing && V.on,
      voiceFace: testing && V.open ? PEOPLE.me.o : PEOPLE.me.c,
      voiceBubble: testing ? play.text : "",
      voiceScale: testing && V.on ? 1.15 : 1,
      voiceRandom: () => self.setState({ voice: { preset: "custom", pitch: roll(1, 8), speed: roll(2, 6), quality: roll(1, 8), tone: roll(1, 8), inton: roll(1, 8) } })
    };
  }
};
