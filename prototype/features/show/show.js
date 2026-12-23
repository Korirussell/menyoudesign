import { CLIP } from "../../shared/clip-canvas.js";
import { drawShow, preloadShow } from "../../shared/show-canvas.js";

const GAP_MS = 350, NOMINAL_MS = 2500;
const namesOf = (list) => list.join(" and ");

export default {
  methods: {
    showNow() {
      const { show, group } = this.top();
      return this[show + "Show"](group, this._decorate);
    },
    openShow(show) {
      this.go({ s: "show", ...show });
      this.setState({ showSaving: false });
      this.playShow();
    },
    playShow(at = 0) {
      const { place, scenes } = this.showNow();
      this.stopPlay();
      return new Promise((done) => {
        const next = (i) => {
          if (i >= scenes().length || this.top().s !== "show") { this.stopPlay(); return done(); }
          const { who, text, kind = "typed" } = scenes()[i];
          this.setState({ play: { show: true, at: i, who, text } });
          const ms = this.clipSay(place, who, { text, kind });
          this.setState({ play: { ...this.state.play, ms, startedAt: Date.now() } });
          this._next = setTimeout(() => next(i + 1), ms + GAP_MS);
        };
        next(at);
      });
    },
    mountShow(canvas) {
      cancelAnimationFrame(this._showFrame);
      this._showCanvas = canvas;
      if (!canvas) return;
      const frame = () => {
        if (this._showView) drawShow(canvas, { ...this._showView, elapsed: this._showView.startedAt ? Date.now() - this._showView.startedAt : null });
        this._showFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    async saveShow() {
      const { place, file: name, text, scenes } = this.showNow();
      this.setState({ showSaving: true });
      const file = await this.recordClip(this._showCanvas, name, () => this.playShow());
      if (this.top().s !== "show") return;
      this.setState({ showSaving: false });
      if (!file) return this.toast("This browser can't make videos");
      const doodles = [...new Set(scenes().flatMap((x) => x.shows || [x.who]))].filter((who) => this.clipFace(place, who) === "doodle");
      this.askForFaces(place, doodles);
      await this.handOver(file, { text, done: "Video saved" + (doodles.length ? " · " + namesOf(doodles) + " got a buzz to okay their real face" : "") });
    }
  },

  vals({ s, self, t, play, decorate }) {
    self._decorate = decorate;
    if (t.s !== "show") { self._showView = null; return { scrShow: false }; }
    const show = self.showNow(), scenes = show.scenes(), playing = !!(play && play.show), scene = scenes[playing ? play.at : 0];
    self._showView = { scene, head: self.clipHead(show.place, scene.shown || scene.who, playing && !scene.shown), ms: (playing && play.ms) || NOMINAL_MS, startedAt: playing ? play.startedAt : null };
    preloadShow(scenes);
    const doodles = [...new Set(scenes.flatMap((x) => x.shows || [x.who]))].filter((who) => self.clipFace(show.place, who) === "doodle"), out = show.people.filter((who) => !s.blocked[who] && self.clipFace(show.place, who) === "out");
    return {
      scrShow: true, showRef: (self._showRef ||= (el) => self.mountShow(el)), showW: CLIP.w, showH: CLIP.h,
      showNote: [doodles.length && namesOf(doodles) + ": a doodle until they okay their face.", out.length && namesOf(out) + ": left out, like they asked."].filter(Boolean).join(" ") || "Everyone in it okayed their real face.",
      showReplay: () => !s.showSaving && (playing ? self.stopPlay() : self.playShow()), showReplayLabel: playing ? "Stop" : "Play it",
      showSave: () => !s.showSaving && self.saveShow(), showSaveLabel: s.showSaving ? "Making your video…" : "Share it"
    };
  }
};
