import { PEOPLE } from "../../shared/data.js";
import { SOUNDS, startMic, stopMic, playSound, forgetSounds, gibberishVoice } from "../../shared/gibberish.js";

const MAX_HOLD_MS = 1500;
const SAMPLE = "hi! welcome to my kitchen, you have to try the croffle";

export default {
  methods: {
    openTeach() {
      this.go({ s: "teach" });
      this.setState({ teach: { got: SOUNDS.map(() => false), hold: null } });
    },
    async teachDown(i) {
      const t = this.state.teach;
      if (!t || t.hold !== null) return;
      this.stopPlay();
      this.setState({ teach: { ...t, hold: i } });
      this._teachUp = () => this.teachUp();
      addEventListener("pointerup", this._teachUp, { once: true });
      clearTimeout(this._teachT);
      this._teachT = setTimeout(() => this.teachUp(), MAX_HOLD_MS);
      try { await startMic(); this._micLive = true; } catch (e) { this._micLive = false; }
    },
    async teachUp() {
      const t = this.state.teach;
      if (!t || t.hold === null) return;
      clearTimeout(this._teachT);
      removeEventListener("pointerup", this._teachUp);
      const i = t.hold, real = this._micLive && (await stopMic("me", i));
      if (!real && !this._warnedMic) { this._warnedMic = true; this.toast("No mic here · using a stand-in sound"); }
      const got = t.got.map((g, j) => g || j === i);
      this.setState({ teach: { got, hold: null } });
      playSound("me", i, gibberishVoice("me", this.state.voice).f0);
    }
  },

  vals({ s, self, V, play, hatFill }) {
    const t = s.teach || { got: SOUNDS.map(() => false), hold: null };
    const n = t.got.filter(Boolean).length, hearing = !!(play && play.greet === "teach");
    return {
      scrTeach: s.route[s.route.length - 1].s === "teach",
      teachCount: n + " of 8",
      teachTiles: SOUNDS.map((snd, i) => {
        const rec = t.hold === i, has = t.got[i];
        return {
          snd, down: () => self.teachDown(i),
          bg: rec ? "#1A1A1A" : "#FFF", fg: rec ? "#FFF" : has ? "#1A1A1A" : "#9A9A9A",
          bd: rec || has ? "1.6px solid #1A1A1A" : "1.2px dashed #D0D0D0", sub: rec ? "● listening" : has ? "✓ got it" : "hold"
        };
      }),
      teachFace: hearing && V.open ? PEOPLE.me.o : PEOPLE.me.c, teachHat: hatFill,
      teachScale: hearing && V.on ? 1.12 : 1,
      teachBubble: hearing ? play.text : t.hold !== null ? "say “" + SOUNDS[t.hold] + "”" : "teach me to talk!",
      teachHear: () => {
        if (hearing) return self.stopPlay();
        if (!n) return self.toast("Record a sound first");
        self.setState({ play: { greet: "teach", who: "me", text: SAMPLE } });
        const ms = self.say(SAMPLE, "me");
        clearTimeout(self._next);
        self._next = setTimeout(() => self.setState({ play: null }), ms + 400);
      },
      teachHearLabel: hearing ? "Stop" : "Hear my gibberish",
      teachDoneLabel: n === 8 ? "Done" : "Skip · use the house gibberish",
      teachDone: () => {
        self.stopPlay();
        if (n === 8) { self.setState({ voice: { ...s.voice, sounds: 8 } }); self.back(); self.toast("Your chef talks like you now"); return; }
        forgetSounds("me");
        self.setState({ voice: { ...s.voice, sounds: 0 } });
        self.back();
        self.toast("Using the house gibberish · record anytime in settings");
      }
    };
  }
};
