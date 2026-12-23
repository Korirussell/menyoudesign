import { SAY, PEOPLE } from "../../shared/data.js";
import { stickerImg } from "../../shared/assets.js";
import { startMic, micLevel, takeRecording } from "../../shared/gibberish.js";
import { talk, stopFlap, followMic } from "../../runtime/talk.js";

const REACTIONS = ["heart", "yum", "star", "chili"];
const MIN_MS = 500, MAX_MS = 5000, STEP_MS = 100, TYPED_MIN = 2, TYPED_MAX = 60, ANSWER_MS = 4500;
const clock = (ms) => "0:0" + Math.min(5, Math.max(1, Math.round(ms / 1000)));
const lastOf = (list) => list[list.length - 1];

export default {
  methods: {
    comebacksOf(post, review) {
      const outside = this.top().s === "web";
      return (review.comebacks || []).filter((c) => !this.state.blocked[c.who] && (!outside || c.who === post.who));
    },
    toAnswer(post, review) {
      return lastOf([review, ...this.comebacksOf(post, review)].filter((line) => line.who !== "me"));
    },
    openComeback(postId, who) {
      this.stopPlay();
      this.setState({ sheet: "comeback", sheetPost: postId, comeback: { who, hold: null, typing: false, text: "" } });
    },
    setComeback(patch) { this.setState({ comeback: { ...this.state.comeback, ...patch } }); },
    patchReview(postId, who, change) {
      this.setState({
        posts: this.state.posts.map((p) => (p.id !== postId ? p : { ...p, reviews: p.reviews.map((r) => (r.who === who ? { ...r, ...change(r) } : r)) }))
      });
    },
    setReaction(reaction) {
      const { sheetPost, comeback: { who } } = this.state;
      this.patchReview(sheetPost, who, () => ({ reaction }));
      if (reaction) this.keepStreaks(who);
    },
    removeComeback(postId, who) {
      this.patchReview(postId, who, (r) => ({ comebacks: r.comebacks.slice(0, -1) }));
    },
    sendComeback(line) {
      const { sheetPost: postId, comeback: { who } } = this.state, post = this.state.posts.find((p) => p.id === postId);
      const target = this.toAnswer(post, post.reviews.find((r) => r.who === who)).who;
      this.patchReview(postId, who, (r) => {
        const said = r.comebacks || [];
        return { comebacks: (said.length && lastOf(said).who === "me" ? said.slice(0, -1) : said).concat([{ who: "me", ...line }]) };
      });
      this.keepStreaks(target);
      this.setState({ sheet: null });
      this.toast("Comeback sent to " + PEOPLE[target].name);
      this.friendAnswers(postId, who, target);
    },
    friendAnswers(postId, who, friend) {
      const text = SAY.comebacks[friend];
      clearTimeout(this._comebackT);
      if (!text) return;
      this._comebackT = setTimeout(() => {
        const post = this.state.posts.find((p) => p.id === postId), review = post && post.reviews.find((r) => r.who === who), said = (review && review.comebacks) || [];
        if (this.state.blocked[friend] || !said.length || lastOf(said).who !== "me" || said.some((c) => c.text === text)) return;
        this.patchReview(postId, who, () => ({ comebacks: said.concat([{ who: friend, kind: "typed", text, dur: "" }]) }));
        this.setState({ notifs: [{ k: "n" + Date.now(), kind: "comeback", icon: "mic", who: friend, text: friend + " had a comeback", sub: "just now · " + post.dish, go: "dish:" + postId }, ...this.state.notifs] });
        this.toast(friend + " had a comeback");
      }, ANSWER_MS);
    },
    sendTyped() {
      const text = this.state.comeback.text.trim();
      if (text.length < TYPED_MIN) return this.toast("Type a little more");
      this.sendComeback({ kind: "typed", text, dur: "" });
    },
    async comebackDown() {
      const open = this.state.comeback;
      if (!open || open.hold) return;
      this.stopPlay();
      this.setComeback({ hold: { ms: 0, levels: [], live: false } });
      talk(this, "v");
      this._comebackUp = () => this.comebackUp();
      addEventListener("pointerup", this._comebackUp, { once: true });
      this._holdT = setInterval(() => this.comebackTick(), STEP_MS);
      try { await startMic(); } catch (e) { return; }
      const now = this.state.comeback;
      if (!now || !now.hold) return takeRecording();
      stopFlap(this, "v");
      this.setComeback({ hold: { ...now.hold, live: true } });
    },
    comebackTick() {
      const hold = this.state.comeback && this.state.comeback.hold;
      if (!hold) return clearInterval(this._holdT);
      const level = hold.live ? micLevel() : 0;
      if (hold.live) followMic(this, "v", level);
      this.setComeback({ hold: { ...hold, ms: hold.ms + STEP_MS, levels: hold.live ? hold.levels.concat([level]) : hold.levels } });
      if (hold.ms + STEP_MS >= MAX_MS) this.comebackUp();
    },
    async comebackUp() {
      const hold = this.state.comeback && this.state.comeback.hold;
      clearInterval(this._holdT);
      removeEventListener("pointerup", this._comebackUp);
      if (!hold) return;
      stopFlap(this, "v");
      this.setComeback({ hold: null });
      this.setState({ v: { on: false, open: false } });
      const buffer = await takeRecording();
      if (hold.ms < MIN_MS) return this.toast("Hold it while you talk");
      if (this.state.sheet !== "comeback") return;
      this.sendComeback({ kind: "voice", text: SAY.comeback, dur: clock(hold.ms), recording: buffer && hold.levels.length ? { buffer, levels: hold.levels, stepMs: STEP_MS } : null });
    }
  },

  vals({ s, self, headOf }) {
    const post = s.sheet === "comeback" && s.comeback ? s.posts.find((p) => p.id === s.sheetPost) : null;
    const review = post && post.reviews.find((r) => r.who === s.comeback.who), { hold, typing, text } = s.comeback || {};
    const line = review && self.toAnswer(post, review), said = review ? self.comebacksOf(post, review) : [], mine = said.length && lastOf(said).who === "me" ? lastOf(said) : null;
    return {
      cbShow: !!line, cbWho: line ? PEOPLE[line.who].name : "", cbTheirs: line ? line.text : "", cbTheirHead: line ? headOf(line.who) : null, cbMyHead: headOf("me", !!hold),
      cbCanReact: !!review && post.who === "me" && review.who !== "me",
      cbReactions: REACTIONS.map((id) => ({
        src: stickerImg(id), label: id, bd: review && review.reaction === id ? "1.6px solid #1A1A1A" : "1.2px solid #EBEBEB",
        pick: () => self.setReaction(review.reaction === id ? null : id)
      })),
      cbSaid: !!mine && !hold, cbMine: mine ? mine.text : "", cbRemove: () => self.removeComeback(post.id, review.who),
      cbTalking: !typing, cbTyping: !!typing, cbText: text || "", cbMax: TYPED_MAX, cbCount: (text || "").length + " / " + TYPED_MAX,
      cbDown: () => self.comebackDown(), cbHoldLabel: hold ? "Recording " + clock(hold.ms) + " · release to send" : mine ? "Hold to redo it" : "Hold to talk · 5 sec",
      cbAa: () => self.setComeback({ typing: !typing }), onCbText: (e) => self.setComeback({ text: e.target.value.slice(0, TYPED_MAX) }), cbSend: () => self.sendTyped()
    };
  }
};
