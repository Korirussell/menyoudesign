import { PEOPLE } from "../../shared/data.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { tapAudio } from "../../shared/gibberish.js";

const TAIL_MS = 700, FPS = 30;
const FORMATS = [["video/mp4", "mp4"], ["video/webm", "webm"]];
const ANSWER_MS = 4000, NOMINAL_MS = 3000;
const others = (post, review) => [post.who, review.who].filter((who) => who !== "me");
const never = (post, review) => others(post, review).find((who) => PEOPLE[who].videoAsks === "never");
const SAVE_LABELS = { free: "Save video", yes: "Save video", waiting: "Waiting for a yes", no: "Not this one", never: "Stays in MenYou", always: "Save video" };
const CAN_LEAVE = ["free", "yes", "always"];

export default {
  methods: {
    canShare(post, review) { return (post.who === "me" || review.who === "me") && review.who !== "guest" && !post.demo && !never(post, review); },
    clipAnswer(post, review) {
      if (!others(post, review).length) return "free";
      if (never(post, review)) return "never";
      if (this.state.alwaysYes.got[others(post, review)[0]]) return "always";
      const ask = this.state.clipAsks.find((a) => a.from === "me" && a.post === post.id && a.who === review.who);
      return ask ? ask.answer : "unasked";
    },
    clipCanLeave(post, review) { return CAN_LEAVE.includes(this.clipAnswer(post, review)); },
    askForClip(postId, who) {
      const post = this.state.posts.find((p) => p.id === postId), to = others(post, { who })[0];
      this.setState({ clipAsks: this.state.clipAsks.concat([{ post: postId, who, from: "me", to, answer: "waiting" }]) });
      this.toast("Asked " + to + " · it saves once they say yes");
      setTimeout(() => {
        const asked = (a) => a.from === "me" && a.post === postId && a.who === who && a.answer === "waiting";
        if (!this.state.clipAsks.some(asked)) return;
        this.setState({ clipAsks: this.state.clipAsks.map((a) => (asked(a) ? { ...a, answer: "yes" } : a)) });
        this.toast(to + " said yes to this clip");
      }, ANSWER_MS);
    },
    answerClip(ask, answer) {
      this.setState({ clipAsks: this.state.clipAsks.map((a) => (a === ask ? { ...a, answer } : a)) });
      this.back();
      this.toast(answer === "yes" ? ask.from + " can share this clip" : "Not shared · " + ask.from + " just sees a no");
    },
    setAlwaysYes(who, on) {
      this.setState({ alwaysYes: { ...this.state.alwaysYes, given: { ...this.state.alwaysYes.given, [who]: on } } });
    },
    alwaysYesTo(ask) {
      this.setAlwaysYes(ask.from, true);
      this.setState({ clipAsks: this.state.clipAsks.map((a) => (a.to === "me" && a.from === ask.from && a.answer === "waiting" ? { ...a, answer: "yes" } : a)) });
      this.back();
      this.toast(ask.from + " can share clips of you now · stop it any time in settings");
      const dish = this.state.posts.find((p) => p.id === ask.post).dish;
      this._sharedT = setTimeout(() => this.setState({
        notifs: [{ k: "n" + Date.now(), kind: "shared", icon: "mic", who: ask.from, text: ask.from + " shared a clip of you", sub: "just now · " + dish + " · you always say yes", go: "dish:" + ask.post }, ...this.state.notifs]
      }), ANSWER_MS);
    },
    refuseClips() {
      this.setState({ videoAsks: "never", alwaysYes: { ...this.state.alwaysYes, given: {} }, clipAsks: this.state.clipAsks.map((a) => (a.to === "me" && a.answer === "waiting" ? { ...a, answer: "no" } : a)) });
    },
    stopClipAsks() {
      this.refuseClips();
      this.back();
      this.toast("Nobody can ask now · change it in settings");
    },
    openClipAsk(ask) {
      this.go({ s: "share", id: ask.post, ask: true });
      this.setState({ share: { who: ask.who, saving: false } });
      this.playClipOf(ask.post, ask.who);
    },
    openShare(postId, who) {
      this.go({ s: "share", id: postId });
      this.setState({ share: { who, saving: false } });
      this.playClipOf(postId, who);
    },
    playClipOf(postId, who) {
      const r = this.state.posts.find((p) => p.id === postId).reviews.find((x) => x.who === who);
      this.stopPlay();
      this.setState({ play: { clip: true, post: postId, who, text: r.text } });
      const ms = this.say(r.text, who, "typed", r.recording);
      this.setState({ play: { ...this.state.play, ms, startedAt: Date.now() } });
      return new Promise((done) => {
        clearTimeout(this._next);
        this._next = setTimeout(() => { this.stopPlay(); done(); }, ms + TAIL_MS);
      });
    },
    mountClip(canvas) {
      cancelAnimationFrame(this._clipFrame);
      this._clip = canvas;
      if (!canvas) return;
      const frame = () => {
        if (this._clipView) drawClip(canvas, { ...this._clipView, elapsed: this._clipView.startedAt ? Date.now() - this._clipView.startedAt : null });
        this._clipFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    async saveClip(postId, who) {
      const format = window.MediaRecorder && FORMATS.find(([type]) => MediaRecorder.isTypeSupported(type));
      if (!format) return this.toast("This browser can't make videos");
      this.setState({ share: { who, saving: true } });
      const sound = tapAudio(), picture = this._clip.captureStream(FPS), parts = [];
      const rec = new MediaRecorder(new MediaStream([...picture.getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: format[0], videoBitsPerSecond: 8e6 });
      rec.ondataavailable = (e) => parts.push(e.data);
      const ended = new Promise((done) => { rec.onstop = done; });
      rec.start();
      this._endClip = () => { if (rec.state !== "inactive") rec.stop(); };
      this.playClipOf(postId, who).then(this._endClip);
      await ended;
      sound.stop();
      picture.getTracks().forEach((track) => track.stop());
      if (!this.state.share || !this._clip) return;
      this.setState({ share: { who, saving: false } });
      await this.handOver(new File(parts, `menyou-${who}.${format[1]}`, { type: format[0] }));
    },
    async handOver(file) {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === "AbortError") return; }
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      this.toast("Video saved");
    }
  },

  vals({ s, self, t, play, decorate, headOf, friendsShown }) {
    const given = friendsShown.filter((f) => s.alwaysYes.given[f]);
    const post = t.s === "share" && s.share ? s.posts.find((p) => p.id === t.id) : null, { who, saving } = s.share || {};
    const review = post && post.reviews.find((r) => r.who === who), playing = !!(play && play.clip);
    self._clipView = review ? {
      look: decorate(post), head: headOf(who, playing), dish: post.dish, by: PEOPLE[post.who].rest, text: review.text,
      ms: (playing && play.ms) || NOMINAL_MS, startedAt: playing ? play.startedAt : null
    } : null;
    if (self._clipView) preloadClip(self._clipView.look, self._clipView.head);
    const asked = !!(review && t.ask), ask = asked && s.clipAsks.find((a) => a.to === "me" && a.post === post.id && a.who === who);
    const answer = review && !asked ? self.clipAnswer(post, review) : "", other = review ? others(post, review)[0] : "";
    const notes = {
      free: "Only you are in this one, so it's yours to share.",
      unasked: "Off until " + other + " says yes to this exact clip.",
      waiting: other + " sees this same clip and picks yes or no.",
      yes: other + " said yes to this clip. New clips need a new yes.",
      no: other + " said no to this one. It stays in MenYou.",
      always: other + " always says yes to you, and can stop any time.",
      never: other + " keeps out of videos."
    };
    return {
      sheetAlways: s.sheet === "always", openAlways: () => self.setState({ sheet: "always" }), alwaysNames: given.length ? given.join(", ") : "nobody", alwaysNobody: !friendsShown.length,
      alwaysPeople: friendsShown.map((name) => {
        const on = !!s.alwaysYes.given[name];
        return { name, head: headOf(name), bg: on ? "#1A1A1A" : "#DADADA", kx: on ? 20 : 2, flip: () => self.setAlwaysYes(name, !on) };
      }),
      scrShare: !!review, clipRef: (self._clipRef ||= (el) => self.mountClip(el)), clipW: CLIP.w, clipH: CLIP.h,
      sharePicks: review && !asked && post.who === "me" ? post.reviews.filter((r) => r.who !== "guest").map((r) => {
        const off = !!never(post, r), on = r.who === who;
        return {
          head: headOf(r.who), name: r.who, op: off ? 0.4 : 1, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A",
          pick: () => {
            if (saving) return;
            if (off) return self.toast(r.who + " keeps out of videos");
            self.setState({ share: { who: r.who, saving: false } });
            self.playClipOf(post.id, r.who);
          }
        };
      }) : [],
      shareMine: !!review && !asked, shareAsked: asked,
      shareNote: notes[answer] || "",
      shareReplay: () => !saving && (playing ? self.stopPlay() : self.playClipOf(post.id, who)), shareReplayLabel: playing ? "Stop" : "Play it",
      shareSaveOp: ["waiting", "no", "never"].includes(answer) ? 0.35 : 1,
      shareSave: () => {
        if (saving) return;
        if (answer === "unasked") return self.askForClip(post.id, who);
        if (CAN_LEAVE.includes(answer)) self.saveClip(post.id, who);
      },
      shareSaveLabel: saving ? "Making your video…" : answer === "unasked" ? "Ask " + other : SAVE_LABELS[answer],
      askTitle: asked ? other + " wants to share this" : "", askNote: "It leaves MenYou, like on TikTok or in a text. Yes covers this clip only.", askAlways: () => self.alwaysYesTo(ask), askAlwaysLabel: "Always yes to " + other,
      askYes: () => self.answerClip(ask, "yes"), askNo: () => self.answerClip(ask, "no"), askNever: () => self.stopClipAsks()
    };
  }
};
