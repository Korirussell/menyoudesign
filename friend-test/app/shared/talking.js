import { speakGibberish, stopGibberish } from "../kitchen/gibberish.js";
import { flapTo, flapLoudness, stopFlap } from "../kitchen/talk.js";
import { reactionsIn, REACTION_MS } from "../kitchen/reactions.js";
import { playRecording, stopRecording } from "./recorder.js";
import { voiceOf } from "./voices.js";

const TOAST_MS = 3000;
export const LEVEL_MS = 100;

export default {
  methods: {
    toast(text) {
      clearTimeout(this._toastT);
      this.setState({ toast: text });
      this._toastT = setTimeout(() => this.setState({ toast: "" }), TOAST_MS);
    },
    async busyWith(work) {
      if (this.state.busy) return;
      this.setState({ busy: true });
      try { await work(); } catch (e) { this.toast(e.message); } finally { this.setState({ busy: false }); }
    },
    sayWords(words, who) {
      const { ms, beats } = speakGibberish(words, voiceOf(who));
      flapTo(this, "v", beats, ms);
      this._fx = reactionsIn(words).flatMap(({ id, at }) => [
        setTimeout(() => this.setState({ fx: id }), at * ms),
        setTimeout(() => this.setState({ fx: null }), at * ms + REACTION_MS)
      ]);
      return ms;
    },
    sayRecording(buffer, levels) {
      const ms = playRecording(buffer);
      flapLoudness(this, "v", levels, LEVEL_MS);
      return ms;
    },
    hush() {
      clearTimeout(this._next);
      (this._fx || []).forEach(clearTimeout);
      stopGibberish();
      stopRecording();
      stopFlap(this, "v");
      this.setState({ play: null, fx: null, v: { on: false, open: false } });
    }
  },
  vals: ({ s }) => ({ toastText: s.toast, busy: s.busy })
};
