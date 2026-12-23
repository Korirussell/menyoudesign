import { SAY, XP, PEOPLE } from "../../shared/data.js";
import { startersFor } from "../../shared/starter-lines.js";
import { ART } from "../../shared/assets.js";
import { LATER } from "../../shared/flags.js";
import { talk, stopFlap, followMic } from "../../runtime/talk.js";
import { stopGibberish, startMic, micLevel, takeRecording } from "../../shared/gibberish.js";

const MIN_MS = 2000, MAX_MS = 20000, CANCEL_DX = -90, TYPED_MIN = 3, TYPED_MAX = 80, STEP_MS = 100;
const UNDO_MS = 5000, UNDO_AFTER_HEARING_MS = 3000;
const DISH_BAR = 154, TAB_BAR = 96;
const HUSH = { play: null, v: { on: false, open: false } };

export default {
  methods: {
    stopPlay() {
      clearTimeout(this._next);
      stopFlap(this, "v");
      stopGibberish();
      try { speechSynthesis.cancel(); } catch (e) {}
      this.stopReacting();
      if (this.state.play) this.setState(HUSH);
    },
    playReview(postId, who, all) {
      const p = this.state.posts.find((x) => x.id === postId), r = p && p.reviews.find((x) => x.who === who);
      if (!r) return this.setState(HUSH);
      this.setState({ play: { post: postId, review: who, who, text: r.text }, seen: { ...this.state.seen, [postId]: true } });
      const ms = this.say(r.text, who, r.kind, r.recording);
      clearTimeout(this._next);
      this._next = setTimeout(() => this.playComeback(postId, who, 0, all), Math.max(1800, ms + 500));
    },
    playComeback(postId, who, i, all) {
      const p = this.state.posts.find((x) => x.id === postId), r = p.reviews.find((x) => x.who === who), line = r && this.comebacksOf(p, r)[i];
      if (!line) return this.playAfter(postId, who, all);
      this.setState({ play: { post: postId, review: who, comeback: i, who: line.who, text: line.text } });
      const ms = this.say(line.text, line.who, line.kind, line.recording);
      clearTimeout(this._next);
      this._next = setTimeout(() => this.playComeback(postId, who, i + 1, all), Math.max(1800, ms + 500));
    },
    playAfter(postId, who, all) {
      const shown = this.state.posts.find((x) => x.id === postId).reviews.filter((r) => !this.state.blocked[r.who]);
      const next = shown[shown.findIndex((r) => r.who === who) + 1];
      if (all && next) this.playReview(postId, next.who, true);
      else this.setState(HUSH);
    },
    playCaption(postId) {
      const p = this.state.posts.find((x) => x.id === postId);
      if (!p || !p.cap) return;
      this.stopPlay();
      this.setState({ play: { post: postId, cap: true, who: p.who, text: p.cap } });
      const ms = this.say(p.cap, p.who, p.capKind);
      this._next = setTimeout(() => this.setState(HUSH), Math.max(1800, ms + 500));
    },
    postReview(postId, review) {
      const clip = this.clipTalk(postId);
      if (clip) return clip.say(review);
      const before = this.state.posts.find((p) => p.id === postId);
      const { groups } = this.state;
      const already = before.reviews.some((x) => x.who === "me");
      const mine = { who: "me", ...review };
      const posts = this.state.posts.map((p) => (p.id !== postId ? p : { ...p, reviews: p.reviews.filter((x) => x.who !== "me").concat([mine]) }));
      this.setState({ posts });
      const kept = this.keepStreaks(before.who);
      const gain = already ? 0 : XP.reviewGiven + kept * XP.streakWeek, extra = kept ? " · streak kept ✓" : "";
      const thanks = () => (gain ? this.gainXp(gain, "review posted" + extra) : this.toast("Review replaced"));
      if (review.kind === "typed") return thanks();
      this.offerUndo({ text: already ? "New review goes out" : "Your review goes out", revert: () => this.takeBack(before, groups), hear: () => this.playReview(postId, "me", false), then: () => { thanks(); this.askForSounds(); } });
    },
    takeBack(before, groups) {
      this.setState({ groups, posts: this.state.posts.map((p) => (p.id === before.id ? { ...p, reviews: before.reviews } : p)) });
    },
    offerUndo(undo) {
      this.closeUndo();
      this.setState({ undo });
      this._undoT = setTimeout(() => this.closeUndo(), UNDO_MS);
    },
    closeUndo() {
      const { undo } = this.state;
      clearTimeout(this._undoT);
      if (!undo) return;
      this.setState({ undo: null });
      if (undo.then) undo.then();
    },
    undoIt() {
      const { undo } = this.state;
      clearTimeout(this._undoT);
      this.stopPlay();
      this.setState({ undo: null });
      undo.revert();
      this.toast("Taken back · nobody heard it");
    },
    hearUndo() {
      const { undo } = this.state;
      this.stopPlay();
      undo.hear();
      clearTimeout(this._undoT);
      this.setState({ undo: { ...undo, held: true } });
      const wait = () => {
        const { play, undo: now } = this.state;
        if (!now) return;
        if (play) return void (this._undoT = setTimeout(wait, 200));
        this.setState({ undo: { ...now, held: false, ms: UNDO_AFTER_HEARING_MS } });
        this._undoT = setTimeout(() => this.closeUndo(), UNDO_AFTER_HEARING_MS);
      };
      this._undoT = setTimeout(wait, 200);
    },
    openType(postId, line = "") {
      this.stopPlay();
      this.setState({ sheet: "type", sheetPost: postId, typed: line, moreLines: 0 });
    },
    hearTyped() {
      const text = (this.state.typed || "").trim();
      if (!text) return;
      this.stopPlay();
      this.setState({ play: { typing: true, who: "me", text } });
      const ms = this.say(text, "me");
      this._next = setTimeout(() => this.setState(HUSH), ms + 400);
    },
    postTyped() {
      const text = (this.state.typed || "").trim();
      if (text.length < TYPED_MIN) { this.toast("Type a little more · at least 3 letters"); return; }
      const postId = this.state.sheetPost;
      this.stopPlay();
      this.setState({ sheet: null, typed: "" });
      this.postReview(postId, { kind: "typed", text, dur: "" });
    },
    async listen() {
      talk(this, "v");
      try { await startMic(); } catch (e) { return; }
      const r = this.state.rec;
      if (!r) return takeRecording();
      stopFlap(this, "v");
      this.setState({ rec: { ...r, live: true, levels: [] } });
    },
    startRec(postId, e) {
      if (this.state.rec) return;
      const x0 = (e && e.clientX) || 0;
      this.stopPlay();
      const clip = this.clipTalk(postId), post = this.state.posts.find((x) => x.id === postId);
      const said = clip ? clip.lines : SAY.me, line = said[this.state.sayIdx % said.length];
      this.setState({ rec: { post: postId, ms: 0, dx: 0, line, who: clip ? clip.who : post.who }, sayIdx: this.state.sayIdx + 1 });
      this.listen();
      this._recT = setInterval(() => {
        const r = this.state.rec;
        if (!r) return;
        const ms = r.ms + STEP_MS;
        if (r.live) {
          const level = micLevel();
          followMic(this, "v", level);
          this.setState({ rec: { ...r, ms, levels: r.levels.concat([level]) } });
        } else {
          if (ms % 3200 === 0) talk(this, "v");
          this.setState({ rec: { ...r, ms } });
        }
        if (ms >= MAX_MS) this.endRec();
      }, STEP_MS);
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
    async endRec() {
      const r = this.state.rec;
      if (!r) return;
      clearInterval(this._recT); stopFlap(this, "v");
      this.releaseRecPointer();
      this.setState({ rec: null, v: { on: false, open: false } });
      const buffer = await takeRecording();
      if (r.dx < CANCEL_DX) { this.toast("Review cancelled"); return; }
      if (r.ms < MIN_MS) { this.toast("Hold a little longer · at least 2 seconds"); return; }
      const recording = buffer && r.levels.length ? { buffer, levels: r.levels, stepMs: STEP_MS } : null;
      this.postReview(r.post, { kind: "voice", recording, text: r.line, dur: "0:" + ("0" + Math.min(20, Math.round(r.ms / 1000))).slice(-2) });
    }
  },

  vals({ s, self, t, V, play, headOf }) {
    const rec = s.rec, recClip = rec && self.clipTalk(rec.post), typing = !!(play && play.typing && V.on);
    const tp = s.sheet === "type" ? s.posts.find((p) => p.id === s.sheetPost) : null, typed = s.typed || "";
    return {
      undoShow: !!s.undo, undoUp: t.s === "dish" ? DISH_BAR : TAB_BAR, undoText: s.undo ? s.undo.text : "", undoBar: s.undo && !s.undo.held ? `animation:drain ${s.undo.ms || UNDO_MS}ms linear both` : "", undoIt: () => self.undoIt(), undoHear: () => self.hearUndo(),
      typeShow: !!tp, typeWho: tp ? (tp.who === "me" ? "your" : PEOPLE[tp.who].name + "'s") : "", typeImg: tp ? tp.img : "",
      typeVal: typed, typeCount: typed.length + " / " + TYPED_MAX, typeMax: TYPED_MAX,
      onTyped: (e) => self.setState({ typed: e.target.value.slice(0, TYPED_MAX) }),
      typeHead: headOf("me", typing), typeHouse: !s.voice.sounds, typeMine: !!s.voice.sounds, typeOwn: LATER, typeTeach: () => self.openTeach(s.sheetPost),
      typeBubble: typed.trim() || "…", typeTalking: typing, typeScale: typing ? 1.1 : 1,
      hearTyped: () => (play && play.typing ? self.stopPlay() : self.hearTyped()), hearLabel: play && play.typing ? "Stop" : "Hear it",
      postTyped: () => self.postTyped(),
      typeStarters: tp ? startersFor(tp, s.moreLines).map(({ label, text }) => ({ label, text, on: text === typed ? "#1A1A1A" : "#E2E2E2", pick: () => self.setState({ typed: text }) })) : [], typeMore: () => self.setState({ moreLines: s.moreLines + 1 }),
      recStarters: rec && !recClip ? startersFor(s.posts.find((p) => p.id === rec.post)) : [],
      recShow: !!rec,
      recImg: rec ? (recClip ? recClip.img : (s.posts.find((p) => p.id === rec.post) || {}).img) : "",
      recSec: rec ? "0:" + ("0" + Math.floor(rec.ms / 1000)).slice(-2) : "",
      recLine: rec ? rec.line.slice(0, Math.max(1, Math.floor(rec.line.length * Math.min(1, rec.ms / 2600)))) + (rec.ms < 2600 ? "—" : "") : "",
      recHead: headOf("me", !!rec),
      recHint: rec && rec.dx < CANCEL_DX ? "Release to cancel" : rec && rec.ms < MIN_MS ? "Keep holding · min 2 sec" : "Release to post · slide ← to cancel",
      recShift: rec ? Math.max(-120, rec.dx) : 0,
      recWho: rec ? (rec.who === "me" ? "your" : PEOPLE[rec.who].name + "'s") : "",
      recBars: Array.from({ length: 19 }, (_, i) => ({
        h: rec ? 4 + Math.abs(Math.sin(i * 1.7 + rec.ms / 90)) * (V.open ? 6 + V.loud * 32 : 6) : 6
      })),
      recArt: ART.rec
    };
  }
};
