import { PEOPLE, SAY, XP } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { talk } from "../../runtime/talk.js";

const MIN_MS = 2000, MAX_MS = 20000, CANCEL_DX = -90;

export default {
  methods: {
    stopPlay() {
      clearTimeout(this._ftv); clearTimeout(this._ctv); clearTimeout(this._next);
      try { speechSynthesis.cancel(); } catch (e) {}
      if (this.state.play) this.setState({ play: null, v: { on: false, open: false } });
    },
    playReview(postId, idx, all) {
      const p = this.state.posts.find((x) => x.id === postId);
      if (!p || idx >= p.reviews.length) { this.setState({ play: null, v: { on: false, open: false } }); return; }
      const r = p.reviews[idx];
      this.setState({ play: { post: postId, idx, who: r.who, text: r.text }, seen: { ...this.state.seen, [postId]: true } });
      talk(this, "v");
      this.say(r.text, r.who);
      clearTimeout(this._next);
      this._next = setTimeout(() => {
        if (all) this.playReview(postId, idx + 1, true);
        else this.setState({ play: null, v: { on: false, open: false } });
      }, 3500);
    },
    startRec(postId, e) {
      if (this.state.rec) return;
      const x0 = (e && e.clientX) || 0;
      this.stopPlay();
      const post = this.state.posts.find((x) => x.id === postId);
      const line = SAY.me[this.state.sayIdx % SAY.me.length];
      this.setState({ rec: { post: postId, ms: 0, dx: 0, line, who: post ? post.who : "" }, sayIdx: this.state.sayIdx + 1 });
      talk(this, "v");
      this._recT = setInterval(() => {
        const r = this.state.rec;
        if (!r) return;
        const ms = r.ms + 100;
        if (ms % 3200 === 0) talk(this, "v");
        this.setState({ rec: { ...r, ms } });
        if (ms >= MAX_MS) this.endRec();
      }, 100);
      this._mv = (ev) => { const r = this.state.rec; if (r) this.setState({ rec: { ...r, dx: Math.min(0, (ev.clientX || 0) - x0) } }); };
      this._up = () => this.endRec();
      addEventListener("pointermove", this._mv);
      addEventListener("pointerup", this._up);
    },
    releaseRecPointer() {
      if (!this._up) return;
      removeEventListener("pointerup", this._up);
      removeEventListener("pointermove", this._mv);
      this._up = null;
    },
    endRec() {
      const r = this.state.rec;
      if (!r) return;
      clearInterval(this._recT); clearTimeout(this._ftv); clearTimeout(this._ctv);
      this.releaseRecPointer();
      this.setState({ rec: null, v: { on: false, open: false } });
      if (r.dx < CANCEL_DX) { this.toast("Review cancelled"); return; }
      if (r.ms < MIN_MS) { this.toast("Hold a little longer · at least 2 seconds"); return; }

      const before = this.state.posts.find((p) => p.id === r.post);
      const already = before.reviews.some((x) => x.who === "me");
      const mine = { who: "me", text: r.line, dur: "0:0" + Math.min(9, Math.round(r.ms / 1000)) };
      const posts = this.state.posts.map((p) => (p.id !== r.post ? p : { ...p, reviews: p.reviews.filter((x) => x.who !== "me").concat([mine]) }));

      const streaks = { ...this.state.streaks }, k = streaks[before.who];
      let gain = already ? 0 : XP.reviewGiven, extra = "";
      if (!already && k) {
        if (k.st === "yours") { streaks[before.who] = { days: k.days, st: "both" }; gain += XP.streakDay; extra = " · streak kept with " + before.who; }
        else if (k.st === "none") streaks[before.who] = { days: 0, st: "theirs" };
      }
      this.setState({ posts, streaks });
      if (gain) this.gainXp(gain, "review posted" + extra);
      else this.toast("Review replaced");
    }
  },

  vals({ s, V }) {
    const rec = s.rec;
    return {
      recShow: !!rec,
      recImg: rec ? (s.posts.find((p) => p.id === rec.post) || {}).img : "",
      recSec: rec ? "0:" + ("0" + Math.floor(rec.ms / 1000)).slice(-2) : "",
      recLine: rec ? rec.line.slice(0, Math.max(1, Math.floor(rec.line.length * Math.min(1, rec.ms / 2600)))) + (rec.ms < 2600 ? "—" : "") : "",
      recFace: V.open ? PEOPLE.me.o : PEOPLE.me.c,
      recHint: rec && rec.dx < CANCEL_DX ? "Release to cancel" : rec && rec.ms < MIN_MS ? "Keep holding · min 2 sec" : "Release to post · slide ← to cancel",
      recShift: rec ? Math.max(-120, rec.dx) : 0,
      recWho: rec ? (rec.who === "me" ? "your" : rec.who + "'s") : "",
      recBars: Array.from({ length: 19 }, (_, i) => ({
        h: rec ? (V.open ? 8 + Math.abs(Math.sin(i * 1.7 + rec.ms / 90)) * 30 : 4 + Math.abs(Math.sin(i * 2.3 + rec.ms / 150)) * 10) : 6
      })),
      recArt: ART.rec
    };
  }
};
