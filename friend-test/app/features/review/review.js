import { ask, Refused } from "../../shared/api.js";
import { askForMic, startMic, micLevel, takeRecording, wakeSound } from "../../shared/recorder.js";
import { followMic, stopFlap } from "../../kitchen/talk.js";
import { LEVEL_MS } from "../../shared/talking.js";

const MIN_MS = 2000, MAX_MS = 20000, CANCEL_DX = -90, TYPED_MIN = 3, TYPED_MAX = 80;

export default {
  methods: {
    async holdToReview(dish, e) {
      if (this.state.rec || this.state.busy) return;
      wakeSound();
      this.hush();
      if (!this._micReady) return this.busyWith(async () => {
        try { await askForMic(); } catch (err) { throw new Error("The mic is off. Allow it for MenYou, or tap Aa to type"); }
        this._micReady = true;
        this.toast("Mic's on. Now hold to record");
      });
      const x0 = e.clientX, hold = { dish: dish.id, ms: 0, dx: 0, levels: [], live: false };
      this.setState({ rec: hold });
      const move = (ev) => { if (this.state.rec) this.setState({ rec: { ...this.state.rec, dx: Math.min(0, ev.clientX - x0) } }); };
      const release = () => this.endReview();
      addEventListener("pointermove", move);
      for (const end of ["pointerup", "pointercancel"]) addEventListener(end, release);
      document.addEventListener("visibilitychange", release);
      this._letGo = () => {
        removeEventListener("pointermove", move);
        for (const end of ["pointerup", "pointercancel"]) removeEventListener(end, release);
        document.removeEventListener("visibilitychange", release);
      };
      try {
        if (!(await startMic(() => !!this.state.rec))) return;
      } catch (err) {
        this._micReady = false;
        this.dropRecording();
        return this.toast("The mic didn't open. Try again, or tap Aa to type");
      }
      this.setState({ rec: { ...this.state.rec, live: true } });
      const startedAt = Date.now();
      this._recT = setInterval(() => {
        const r = this.state.rec, level = micLevel(), ms = Date.now() - startedAt;
        followMic(this, "v", level);
        this.setState({ rec: { ...r, ms, levels: r.levels.concat([Math.round(level * 100) / 100]) } });
        if (ms >= MAX_MS) this.endReview();
      }, LEVEL_MS);
    },
    dropRecording() {
      clearInterval(this._recT);
      if (this._letGo) this._letGo();
      this._letGo = null;
      stopFlap(this, "v");
      this.setState({ rec: null, v: { on: false, open: false } });
    },
    async endReview() {
      const r = this.state.rec;
      if (!r) return;
      this.dropRecording();
      const recording = await takeRecording();
      if (r.dx < CANCEL_DX) return this.toast("Review cancelled");
      if (r.ms < MIN_MS) return this.toast("Hold a little longer · at least 2 seconds");
      if (!recording) return this.toast("That didn't record. Try again");
      this.sendReview({ dish: r.dish, kind: "voice", levels: r.levels }, { recording });
    },
    async sendReview(body, files = {}) {
      this.setState({ unsent: null });
      this.toast("Sending your review…");
      try {
        await ask("review", body, files);
      } catch (e) {
        if (!(e instanceof Refused)) this.setState({ unsent: { body, files } });
        return this.toast(e.message);
      }
      await this.refreshQuietly();
      this.toast("Your head's on their plate");
      this.offerPush();
    },
    resend() { this.sendReview(this.state.unsent.body, this.state.unsent.files); },
    openType(dish) {
      this.hush();
      this.setState({ sheet: "type", typeFor: dish.id, typed: "" });
    },
    hearTyped() {
      wakeSound();
      this.hush();
      const ms = this.sayWords(this.state.typed, this.state.feed.me);
      this._next = setTimeout(() => this.hush(), ms + 200);
    },
    sendTyped() {
      const words = this.state.typed.trim();
      this.hush();
      this.setState({ sheet: null });
      this.sendReview({ dish: this.state.typeFor, kind: "typed", words });
    }
  },
  vals({ s, self, headOf, me }) {
    const r = s.rec, cancelling = !!r && r.dx < CANCEL_DX, short = s.typed.trim().length < TYPED_MIN;
    return {
      onType: s.sheet === "type", typed: s.typed, typeWords: (e) => self.setState({ typed: e.target.value.slice(0, TYPED_MAX) }), typedCount: s.typed.length + " / " + TYPED_MAX,
      tooShort: short, hearTyped: () => self.hearTyped(), sendTyped: () => self.sendTyped(), closeSheet: () => { self.hush(); self.setState({ sheet: null }); }, typingHead: me ? headOf(me, true) : {},
      recording: !!r, recHead: r ? headOf(me, true) : {}, recTime: r ? "0:" + String(Math.floor(r.ms / 1000)).padStart(2, "0") : "",
      recHint: !r ? "" : !r.live ? "Opening the mic…" : cancelling ? "Let go to cancel" : "Let go to send · slide left to cancel"
    };
  }
};
