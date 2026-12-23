import { PEOPLE } from "../../shared/data.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { tapAudio } from "../../shared/gibberish.js";

const TAIL_MS = 700, FPS = 30, NOMINAL_MS = 3000;
const FORMATS = [["video/mp4", "mp4"], ["video/webm", "webm"]];
const others = (post, review) => [post.who, review.who].filter((who) => who !== "me");

export default {
  methods: {
    saidNo(post, review) { return others(post, review).find((who) => !this.state.clipYes.got[who]); },
    clipCanLeave(post, review) { return review.who !== "guest" && !this.saidNo(post, review); },
    canShare(post, review) { return (post.who === "me" || review.who === "me") && !post.demo && this.clipCanLeave(post, review); },
    setClipYes(names, on) {
      const { clipYes } = this.state;
      this.setState({ clipYes: { ...clipYes, given: { ...clipYes.given, ...Object.fromEntries(names.map((who) => [who, on])) } } });
    },
    askAboutClips(who) { this.setState({ sheet: "clip-ask", clipAskOf: who }); },
    answerClips(yes) {
      const { clipAskOf, group } = this.state;
      this.setClipYes(clipAskOf ? [clipAskOf] : group.members, yes);
      this.setState({ sheet: null });
      this.toast(yes ? "You'll see every clip they share" : "You're left out of their clips");
    },
    stopClips(who) {
      this.setClipYes([who], false);
      this.back();
      this.toast("No new clips of you from " + who);
    },
    openSharedClip(postId, who) {
      this.go({ s: "share", id: postId, theirs: true });
      this.setState({ share: { who, saving: false } });
      this.playClipOf(postId, who);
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
      const post = this.state.posts.find((p) => p.id === postId), [seenBy] = others(post, { who });
      await this.handOver(file, { done: "Video saved" + (seenBy ? " · " + seenBy + " can see you shared it" : "") });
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

  vals({ s, self, t, play, decorate, headOf, friendsShown }) {
    const post = t.s === "share" && s.share ? s.posts.find((p) => p.id === t.id) : null, { who, saving } = s.share || {};
    const review = post && post.reviews.find((r) => r.who === who), playing = !!(play && play.clip), theirs = !!(review && t.theirs);
    self._clipView = review ? {
      look: decorate(post), head: headOf(who, playing), dish: post.dish, by: PEOPLE[post.who].rest, text: review.text,
      ms: (playing && play.ms) || NOMINAL_MS, startedAt: playing ? play.startedAt : null
    } : null;
    if (self._clipView) preloadClip(self._clipView.look, self._clipView.head);
    const other = review ? others(post, review)[0] : "", left = review && post.who === "me" ? post.reviews.filter((r) => r.who !== "guest" && self.saidNo(post, r)).map((r) => r.who) : [];
    const yes = friendsShown.filter((f) => s.clipYes.given[f]), asker = s.clipAskOf;
    return {
      sheetClips: s.sheet === "clips", openClips: () => self.setState({ sheet: "clips" }), clipNames: yes.length ? yes.join(", ") : "nobody", clipNobody: !friendsShown.length,
      clipPeople: friendsShown.map((name) => {
        const on = !!s.clipYes.given[name];
        return { name, head: headOf(name), bg: on ? "#1A1A1A" : "#DADADA", kx: on ? 20 : 2, flip: () => self.setClipYes([name], !on) };
      }),
      sheetClipAsk: s.sheet === "clip-ask", clipAskWho: asker || "your group", clipAskHeads: (asker ? [asker] : s.group.members).map((f) => headOf(f)),
      clipAskYes: () => self.answerClips(true), clipAskNo: () => self.answerClips(false),

      scrShare: !!review, clipRef: (self._clipRef ||= (el) => self.mountClip(el)), clipW: CLIP.w, clipH: CLIP.h,
      sharePicks: review && !theirs && post.who === "me" ? post.reviews.filter((r) => self.clipCanLeave(post, r)).map((r) => {
        const on = r.who === who;
        return {
          head: headOf(r.who), name: r.who, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A",
          pick: () => {
            if (saving) return;
            self.setState({ share: { who: r.who, saving: false } });
            self.playClipOf(post.id, r.who);
          }
        };
      }) : [],
      shareMine: !!review && !theirs, shareTheirs: theirs,
      shareNote: (other ? other + " said yes to clips and sees that you shared it." : "Only you are in this one.") + (left.length ? " " + left.join(" and ") + " said no, so they're left out." : ""),
      shareReplay: () => !saving && (playing ? self.stopPlay() : self.playClipOf(post.id, who)), shareReplayLabel: playing ? "Stop" : "Play it",
      shareSave: () => !saving && self.saveClip(post.id, who), shareSaveLabel: saving ? "Making your video…" : "Share it",
      theirsTitle: theirs ? other + " shared this clip of you" : "", theirsFine: () => self.back(), theirsStop: () => self.stopClips(other), theirsStopLabel: "No more from " + other
    };
  }
};
