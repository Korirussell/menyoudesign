import { PEOPLE } from "../../shared/data.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { tapAudio } from "../../shared/gibberish.js";

const TAIL_MS = 700, FPS = 30;
const FORMATS = [["video/mp4", "mp4"], ["video/webm", "webm"]];
const shown = (post, review) => [post.who, review.who].filter((who) => who !== "me");
const hidden = (post, review) => shown(post, review).find((who) => !PEOPLE[who].inVideos);

export default {
  methods: {
    canShare(post, review) { return (post.who === "me" || review.who === "me") && !hidden(post, review); },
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
        if (this._clipView) drawClip(canvas, this._clipView);
        this._clipFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    async saveClip(postId, who) {
      const format = window.MediaRecorder && FORMATS.find(([type]) => MediaRecorder.isTypeSupported(type));
      if (!format) return this.toast("This browser can't make videos");
      this.setState({ share: { who, saving: true } });
      const sound = tapAudio(), picture = this._clip.captureStream(FPS), parts = [];
      const rec = new MediaRecorder(new MediaStream([...picture.getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: format[0], videoBitsPerSecond: 5e6 });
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

  vals({ s, self, t, play, decorate, headOf }) {
    const post = t.s === "share" && s.share ? s.posts.find((p) => p.id === t.id) : null, { who, saving } = s.share || {};
    const review = post && post.reviews.find((r) => r.who === who), playing = !!(play && play.clip);
    self._clipView = review ? {
      look: decorate(post), head: headOf(who, playing), dish: post.dish, by: PEOPLE[post.who].rest, text: review.text
    } : null;
    if (self._clipView) preloadClip(self._clipView.look, self._clipView.head);
    const others = review ? shown(post, review) : [];
    return {
      scrShare: !!review, clipRef: (self._clipRef ||= (el) => self.mountClip(el)), clipW: CLIP.w, clipH: CLIP.h,
      sharePicks: review && post.who === "me" ? post.reviews.map((r) => {
        const off = !!hidden(post, r), on = r.who === who;
        return {
          head: headOf(r.who), name: r.who, op: off ? 0.35 : 1, line: on ? "1.5px solid #1A1A1A" : "1.5px solid transparent",
          pick: () => {
            if (saving) return;
            if (off) return self.toast(r.who + " keeps out of videos");
            self.setState({ share: { who: r.who, saving: false } });
            self.playClipOf(post.id, r.who);
          }
        };
      }) : [],
      shareNote: others.length ? "This leaves MenYou. " + others.join(" and ") + " said friends can share them, and can turn it off anytime." : "This leaves MenYou. It's only you in this one.",
      shareReplay: () => !saving && (playing ? self.stopPlay() : self.playClipOf(post.id, who)), shareReplayLabel: playing ? "Stop" : "Play it",
      shareSave: () => !saving && self.saveClip(post.id, who), shareSaveLabel: saving ? "Making your video…" : "Save video"
    };
  }
};
