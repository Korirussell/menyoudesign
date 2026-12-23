import { PEOPLE } from "../../shared/data.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { tapAudio } from "../../shared/gibberish.js";

const TAIL_MS = 700, FPS = 30, NOMINAL_MS = 3000;
const FORMATS = [["video/mp4", "mp4"], ["video/webm", "webm"]];
const others = (post, review) => [post.who, review.who].filter((who) => who !== "me");

export default {
  methods: {
    canShare(post, review) {
      return (post.who === "me" || review.who === "me") && !post.demo && this.clipFace(post, post.who) !== "out" && this.clipFace(post, review.who) !== "out";
    },
    openShare(postId, who) {
      this.go({ s: "share", id: postId });
      this.setState({ share: { who, saving: false } });
      this.playClipOf(postId, who);
    },
    playClipOf(postId, who) {
      const post = this.state.posts.find((p) => p.id === postId), r = post.reviews.find((x) => x.who === who);
      this.stopPlay();
      this.setState({ play: { clip: true, post: postId, who, text: r.text } });
      const ms = this.clipSay(post, who, { text: r.text, kind: "typed", recording: r.recording });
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
    async recordClip(canvas, name, play) {
      const format = window.MediaRecorder && FORMATS.find(([type]) => MediaRecorder.isTypeSupported(type));
      if (!format) return null;
      const sound = tapAudio(), picture = canvas.captureStream(FPS), parts = [];
      const rec = new MediaRecorder(new MediaStream([...picture.getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: format[0], videoBitsPerSecond: 8e6 });
      rec.ondataavailable = (e) => parts.push(e.data);
      const ended = new Promise((done) => { rec.onstop = done; });
      rec.start();
      this._endClip = () => { if (rec.state !== "inactive") rec.stop(); };
      play().then(this._endClip);
      await ended;
      sound.stop();
      picture.getTracks().forEach((track) => track.stop());
      return new File(parts, `menyou-${name}.${format[1]}`, { type: format[0] });
    },
    async saveClip(postId, who) {
      this.setState({ share: { who, saving: true } });
      const file = await this.recordClip(this._clip, who, () => this.playClipOf(postId, who));
      if (!this.state.share || !this._clip) return;
      this.setState({ share: { who, saving: false } });
      if (!file) return this.toast("This browser can't make videos");
      const post = this.state.posts.find((p) => p.id === postId);
      this.askForFaces(post, others(post, { who }));
      await this.handOver(file, { done: "Video saved" });
    },
    async handOver(file, { text, done }) {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { return await navigator.share({ files: [file], text }); } catch (e) { if (e.name === "AbortError") return; }
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      this.toast(done);
    }
  },

  vals({ s, self, t, play, decorate }) {
    const post = t.s === "share" && s.share ? s.posts.find((p) => p.id === t.id) : null, { who, saving } = s.share || {};
    const review = post && post.reviews.find((r) => r.who === who), playing = !!(play && play.clip);
    self._clipView = review ? {
      look: decorate(post), head: self.clipHead(post, who, playing), dish: post.dish, by: self.clipFace(post, post.who) === "doodle" ? "A friend's kitchen" : PEOPLE[post.who].rest, text: review.text,
      ms: (playing && play.ms) || NOMINAL_MS, startedAt: playing ? play.startedAt : null
    } : null;
    if (self._clipView) preloadClip(self._clipView.look, self._clipView.head);
    const other = review ? others(post, review)[0] : "", left = review && post.who === "me" ? post.reviews.filter((r) => self.clipFace(post, r.who) === "out").map((r) => r.who) : [];
    return {
      scrShare: !!review, clipRef: (self._clipRef ||= (el) => self.mountClip(el)), clipW: CLIP.w, clipH: CLIP.h,
      sharePicks: review && post.who === "me" ? post.reviews.filter((r) => self.clipFace(post, r.who) !== "out").map((r) => {
        const on = r.who === who;
        return {
          head: self.clipHead(post, r.who), name: self.clipName(post, r.who), bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A",
          pick: () => {
            if (saving) return;
            self.setState({ share: { who: r.who, saving: false } });
            self.playClipOf(post.id, r.who);
          }
        };
      }) : [],
      shareNote: (!other ? "Only you are in this one." : self.clipFace(post, other) === "doodle" ? other + " is a doodle until they okay their real face. We ask when you share it." : other + " okayed their real face in this one.") + (left.length ? " " + left.join(" and ") + " said no, so they're left out." : ""),
      shareReplay: () => !saving && (playing ? self.stopPlay() : self.playClipOf(post.id, who)), shareReplayLabel: playing ? "Stop" : "Play it",
      shareSave: () => !saving && self.saveClip(post.id, who), shareSaveLabel: saving ? "Making your video…" : "Share it"
    };
  }
};
