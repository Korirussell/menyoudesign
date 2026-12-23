import { SAY, PEOPLE } from "../../shared/data.js";
import { stickerImg } from "../../shared/assets.js";
import { startMic, micLevel, takeRecording } from "../../shared/gibberish.js";
import { talk, stopFlap, followMic } from "../../runtime/talk.js";

const REACTIONS = ["heart", "yum", "star", "chili"];
const MIN_MS = 500, MAX_MS = 5000, STEP_MS = 100;
const clock = (ms) => "0:0" + Math.min(5, Math.max(1, Math.round(ms / 1000)));

export default {
  methods: {
    openReply(postId, who) {
      this.stopPlay();
      this.setState({ sheet: "reply", sheetPost: postId, reply: { who, hold: null } });
    },
    setReply(patch) {
      const { sheetPost, reply: { who } } = this.state;
      this.setState({
        posts: this.state.posts.map((p) => (p.id !== sheetPost ? p : {
          ...p, reviews: p.reviews.map((r) => (r.who === who ? { ...r, reply: { ...r.reply, ...patch } } : r))
        }))
      });
      if (patch.reaction || patch.thanks) this.keepStreaks(who);
    },
    async thanksDown() {
      const open = this.state.reply;
      if (!open || open.hold) return;
      this.stopPlay();
      this.setState({ reply: { ...open, hold: { ms: 0, levels: [], live: false } } });
      talk(this, "v");
      this._thanksUp = () => this.thanksUp();
      addEventListener("pointerup", this._thanksUp, { once: true });
      this._thanksT = setInterval(() => this.thanksTick(), STEP_MS);
      try { await startMic(); } catch (e) { return; }
      const now = this.state.reply;
      if (!now || !now.hold) return takeRecording();
      stopFlap(this, "v");
      this.setState({ reply: { ...now, hold: { ...now.hold, live: true } } });
    },
    thanksTick() {
      const reply = this.state.reply, hold = reply && reply.hold;
      if (!hold) return clearInterval(this._thanksT);
      const level = hold.live ? micLevel() : 0;
      if (hold.live) followMic(this, "v", level);
      this.setState({ reply: { ...reply, hold: { ...hold, ms: hold.ms + STEP_MS, levels: hold.live ? hold.levels.concat([level]) : hold.levels } } });
      if (hold.ms + STEP_MS >= MAX_MS) this.thanksUp();
    },
    async thanksUp() {
      const reply = this.state.reply, hold = reply && reply.hold;
      clearInterval(this._thanksT);
      removeEventListener("pointerup", this._thanksUp);
      if (!hold) return;
      stopFlap(this, "v");
      this.setState({ reply: { ...reply, hold: null }, v: { on: false, open: false } });
      const buffer = await takeRecording();
      if (hold.ms < MIN_MS) return this.toast("Hold it while you say thanks");
      if (!this.state.reply) return;
      this.setReply({ thanks: { text: SAY.thanks, dur: clock(hold.ms), recording: buffer && hold.levels.length ? { buffer, levels: hold.levels, stepMs: STEP_MS } : null } });
      this.setState({ sheet: null });
      this.toast("Thanks sent to " + PEOPLE[reply.who].name);
    }
  },

  vals({ s, self, headOf }) {
    const post = s.sheet === "reply" && s.reply ? s.posts.find((p) => p.id === s.sheetPost) : null;
    const review = post && post.reviews.find((r) => r.who === s.reply.who), hold = post && s.reply.hold, given = (review && review.reply) || {};
    return {
      replyShow: !!review, replyWho: review ? PEOPLE[review.who].name : "", replyText: review ? review.text : "",
      replyTheirHead: review ? headOf(review.who) : null, replyMyHead: headOf("me", !!hold),
      replyReactions: REACTIONS.map((id) => ({
        src: stickerImg(id), label: id, bd: given.reaction === id ? "1.6px solid #1A1A1A" : "1.2px solid #EBEBEB",
        pick: () => self.setReply({ reaction: given.reaction === id ? null : id })
      })),
      thanksDown: () => self.thanksDown(), thanksHolding: !!hold,
      thanksLabel: hold ? "Recording " + clock(hold.ms) + " · release to send" : given.thanks ? "Hold to redo your thank-you" : "Hold to say thanks · 5 sec",
      hasThanks: !!given.thanks && !hold, thanksLine: given.thanks ? "Thank-you sent · " + given.thanks.dur : "",
      removeThanks: () => self.setReply({ thanks: null })
    };
  }
};
