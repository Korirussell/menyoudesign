import { LATER } from "../../shared/flags.js";
import { SOUNDS, playSound, gibberishVoice } from "../../shared/gibberish.js";

const SLIDERS = [["pitch", "Pitch", "low", "high"], ["speed", "Speed", "slow", "fast"]];
const TEST_LINE = "welcome in! table for one?";
const roll = () => 1 + Math.floor(Math.random() * 8);

export default {
  vals({ s, self, V, play, headOf }) {
    const v = s.voice, testing = !!(play && play.greet === "voice");
    return {
      voiceOwn: LATER, voiceNote: LATER ? "Your chef says your greeting, typed reviews and typed captions in this gibberish. Voice notes are always your real voice." : "Your chef says your greeting, typed reviews and typed captions in the house voice. Make it higher, lower, faster or slower. Voice notes are always your real voice.",
      voiceSounds: SOUNDS.map((snd, i) => {
        const has = i < v.sounds;
        return { snd, bg: has ? "#1A1A1A" : "#FFF", fg: has ? "#FFF" : "#9A9A9A", bd: has ? "#1A1A1A" : "#D0D0D0", hear: () => playSound("me", i, gibberishVoice("me", v).f0) };
      }),
      voiceSoundsLine: v.sounds ? v.sounds + " sounds in your voice" : "Using the house gibberish",
      reRecord: () => self.openTeach(),
      sliders: SLIDERS.map(([id, label, lo, hi]) => ({
        label, lo, hi, val: v[id],
        set: (e) => self.setState({ voice: { ...s.voice, [id]: parseInt(e.target.value, 10) || 4 } })
      })),
      voiceTest: () => {
        if (testing) return self.stopPlay();
        self.setState({ play: { greet: "voice", who: "me", text: TEST_LINE } });
        const ms = self.say(TEST_LINE, "me");
        clearTimeout(self._next);
        self._next = setTimeout(() => self.setState({ play: null }), ms + 400);
      },
      voiceTestLabel: testing ? "Stop" : "Test it",
      voiceTalking: testing && V.on,
      voiceHead: headOf("me", testing),
      voiceBubble: testing ? play.text : "",
      voiceScale: testing && V.on ? 1.15 : 1,
      voiceRandom: () => self.setState({ voice: { ...s.voice, pitch: roll(), speed: roll() } })
    };
  }
};
