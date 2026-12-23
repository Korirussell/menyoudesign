import { PEOPLE } from "../../shared/data.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { dishView } from "../../shared/dish-view.js";
import { tapAudio } from "../../shared/gibberish.js";
import { SOLO } from "../solo-roast/solo-roast.js";

const REST_MS = 350, ENDING = "your plate's next", ENDING_MS = 1300, FPS = 30, NOMINAL_MS = 3000, MAX_LINES = 5;
const FORMATS = [["video/mp4", "mp4"], ["video/webm", "webm"]];
const namesOf = (list) => list.map((who) => PEOPLE[who].name).join(" and ");
const verb = (list, one, many) => namesOf(list) + " " + (list.length > 1 ? many : one);

export default {
  methods: {
    clipPost(id) { return id === SOLO ? this.state.solo && this.state.solo.post : this.state.posts.find((p) => p.id === id); },
    clipLines(post, review) {
      const said = [review, ...this.comebacksOf(post, review)].filter((line) => this.clipFace(post, line.who) !== "out");
      const rival = said.find((line) => line.who !== review.who);
      return said.filter((line) => line.who === review.who || (rival && line.who === rival.who)).slice(0, MAX_LINES);
    },
    canShare(post, review) {
      const inIt = [review, ...this.comebacksOf(post, review)].some((line) => line.who === "me");
      return !post.demo && (post.who === "me" || inIt) && [post.who, review.who].every((who) => this.clipFace(post, who) !== "out");
    },
    openShare(postId, who) {
      this.go({ s: "share", id: postId });
      this.setState({ share: { who, saving: false } });
      this.playClipOf(postId, who);
    },
    clipRest(ms) {
      return new Promise((done) => {
        clearTimeout(this._next);
        this._next = setTimeout(done, ms);
      });
    },
    async playClipOf(postId, who) {
      const post = this.clipPost(postId), lines = this.clipLines(post, post.reviews.find((r) => r.who === who)), began = Date.now();
      this.stopPlay();
      for (const [i, line] of lines.entries()) {
        this.setState({ play: { clip: true, post: postId, who: line.who, line: i, text: line.text, began } });
        const ms = this.clipSay(post, line.who, { ...line, kind: "typed" });
        this.setState({ play: { ...this.state.play, ms, startedAt: Date.now() } });
        await this.clipRest(ms + REST_MS);
      }
      this.setState({ play: { ...this.state.play, ending: true } });
      await this.clipRest(ENDING_MS);
      this.stopPlay();
    },
    mountClip(canvas) {
      cancelAnimationFrame(this._clipFrame);
      this._clip = canvas;
      if (!canvas) return this._endClip && this._endClip();
      const frame = () => {
        const v = this._clipView, now = Date.now();
        if (v) drawClip(canvas, { ...v, elapsed: v.startedAt ? now - v.startedAt : null, since: v.began ? now - v.began : null });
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
      const file = await this.recordClip(this._clip, "roast", () => this.playClipOf(postId, who));
      if (!this.state.share || !this._clip) return;
      this.setState({ share: { who, saving: false } });
      if (!file) return this.toast("This browser can't make videos");
      const post = this.clipPost(postId), doodles = [...new Set([...this.clipCast(post, post.reviews.find((r) => r.who === who)), post.who])].filter((name) => this.clipFace(post, name) === "doodle");
      if (doodles.length) this.askForFaces(post, doodles);
      await this.handOver(file, { done: "Video saved" + (doodles.length ? " · " + namesOf(doodles) + " got a buzz to okay their real face" : "") });
    },
    clipCast(post, review) { return [...new Set(this.clipLines(post, review).map((line) => line.who))]; },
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
    const post = t.s === "share" && s.share ? self.clipPost(t.id) : null, { who, saving } = s.share || {};
    const review = post && post.reviews.find((r) => r.who === who), now = play && play.clip ? play : null, solo = !!post && post.id === SOLO;
    const lines = review ? self.clipLines(post, review) : [], cast = review ? self.clipCast(post, review) : [];
    const turn = now ? cast.indexOf(now.who) : 0, last = now && lines[now.line - 1], ending = !!(now && now.ending);
    self._clipView = review ? {
      look: solo ? dishView(post) : decorate(post), heads: cast.map((name) => self.clipHead(post, name, !ending && !!now && now.who === name)),
      turn, before: last ? cast.indexOf(last.who) : turn, dish: post.dish, by: self.clipFace(post, post.who) === "doodle" ? "A friend's kitchen" : PEOPLE[post.who].rest,
      text: ending ? ENDING : now ? now.text : lines[0].text, ms: (now && now.ms) || NOMINAL_MS, long: lines.length * NOMINAL_MS,
      startedAt: now && !ending ? now.startedAt : null, began: now ? now.began : null
    } : null;
    if (self._clipView) preloadClip(self._clipView.look, self._clipView.heads);
    const everyone = review && !solo ? [...new Set([review, ...self.comebacksOf(post, review)].map((line) => line.who))] : [];
    const doodles = cast.filter((name) => self.clipFace(post, name) === "doodle"), out = everyone.filter((name) => self.clipFace(post, name) === "out");
    const battle = cast.length > 1, rival = review && self.toAnswer(post, review);
    return {
      scrShare: !!review, clipRef: (self._clipRef ||= (el) => self.mountClip(el)), clipW: CLIP.w, clipH: CLIP.h,
      sharePicks: review && !solo && post.who === "me" ? post.reviews.filter((r) => self.canShare(post, r)).map((r) => {
        const on = r.who === who;
        return {
          head: self.clipHead(post, r.who, false), name: self.clipName(post, r.who), bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A",
          pick: () => {
            if (saving) return;
            self.setState({ share: { who: r.who, saving: false } });
            self.playClipOf(post.id, r.who);
          }
        };
      }) : [],
      shareSolo: solo, shareFriends: !!review && !solo,
      shareNote: [
        doodles.length ? verb(doodles, "is a doodle until they okay their real face.", "are doodles until they okay their real faces.") : "",
        out.length ? verb(out, "said no, so they're left out.", "said no, so they're left out.") : "",
        !doodles.length && !out.length ? (cast.some((name) => name !== "me") ? "Everyone in it okayed their real face." : "Only you are in this one.") : ""
      ].filter(Boolean).join(" "),
      shareNudge: !!review && !solo && !battle && !!rival, shareAnswer: () => !saving && self.openComeback(post.id, who),
      shareReplay: () => !saving && (now ? self.stopPlay() : self.playClipOf(post.id, who)), shareReplayLabel: now ? "Stop" : "Play it",
      shareSave: () => !saving && self.saveClip(post.id, who), shareSaveLabel: saving ? "Making your video…" : "Share it"
    };
  }
};
