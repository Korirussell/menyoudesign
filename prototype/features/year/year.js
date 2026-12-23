import { PEOPLE } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { THIS_YEAR } from "../../shared/cook-day.js";
import { foodCounts } from "../../shared/food.js";
import { CLIP } from "../../shared/clip-canvas.js";
import { drawYear, preloadYear } from "../../shared/year-canvas.js";
import { plural } from "../../shared/context.js";

const MIN_DISHES = 5, ROASTS = 3, TILES = 8, FAN = 5, GAP_MS = 350, NOMINAL_MS = 2500;
const heat = (r) => r.comebacks.length * 100 + (r.reaction ? 50 : 0) + r.text.length;

function roastsOf(dishes, looks) {
  const all = dishes.flatMap((p) => p.reviews.map((r) => ({ post: p, r }))).filter(({ r }) => r.who !== "me" && r.who !== "guest" && looks(r.who) !== "out").sort((a, b) => heat(b.r) - heat(a.r));
  const picked = [];
  for (const x of all) if (picked.length < ROASTS && !picked.some((y) => y.post === x.post) && picked.filter((y) => y.r.who === x.r.who).length < 2) picked.push(x);
  return picked;
}

export default {
  methods: {
    clipLookOf(who) {
      if (this.clipFace) return this.clipFace("year-" + THIS_YEAR.name, who);
      const said = this.state.clipYes.got[who];
      return said ? "real" : said === false ? "out" : "doodle";
    },
    yearDishes() { return this.state.posts.filter((p) => p.who === "me" && p.days <= THIS_YEAR.days).sort((a, b) => b.mins - a.mins); },
    yearScenes(decorate) {
      const dishes = this.yearDishes(), reviews = dishes.flatMap((p) => p.reviews).length, [[food, times]] = foodCounts(dishes), looks = (who) => (this.state.blocked[who] ? "out" : this.clipLookOf(who));
      const roasts = roastsOf(dishes, looks), bitten = dishes.filter((p) => p.bites.length > 1 && !roasts.some((x) => x.post === p)).sort((a, b) => b.bites.length - a.bites.length)[0];
      const owner = PEOPLE.me.rest, sign = [owner, "my " + THIS_YEAR.name];
      return [
        { who: "me", picture: "title", text: "okay. my " + THIS_YEAR.name + " in food. be nice.", year: THIS_YEAR.name, blob: ART.blob_mango, sign },
        { who: "me", picture: "count", text: dishes.length + " dishes. " + (reviews ? plural(reviews, "roast") + ". still cooking." : "not one roast. cowards."), n: dishes.length, unit: "dishes", images: dishes.slice(-TILES).map((p) => p.img), sign },
        times > 2 && { who: "me", picture: "food", text: food + ". " + times + " times. somebody check on me.", line: food + " × " + times, images: dishes.filter((p) => p.food === food).slice(-FAN).map((p) => p.img), sign },
        ...roasts.map(({ post, r }) => ({ who: r.who, doodle: looks(r.who) === "doodle", picture: "dish", text: r.text, look: decorate(post), sign: [post.dish, (looks(r.who) === "doodle" ? "a friend" : PEOPLE[r.who].name) + " said it"] })),
        bitten && { who: "me", picture: "dish", text: "but this one? everybody bit it.", look: decorate(bitten), sign: [bitten.dish, plural(bitten.bites.length, "bite")] },
        { who: "me", picture: "end", text: "same time next year. bring napkins." }
      ].filter(Boolean);
    },
    openYear() {
      this.go({ s: "year" });
      this.setState({ yearSaving: false });
      this.playYear();
    },
    playYear(at = 0) {
      const scenes = this._year;
      this.stopPlay();
      return new Promise((done) => {
        const next = (i) => {
          if (i >= scenes().length || this.top().s !== "year") { this.stopPlay(); return done(); }
          const { who, doodle, text } = scenes()[i];
          this.setState({ play: { year: true, at: i, who: doodle ? "guest" : who, text } });
          const ms = this.say(text, doodle ? "guest" : who, "typed");
          this.setState({ play: { ...this.state.play, ms, startedAt: Date.now() } });
          this._next = setTimeout(() => next(i + 1), ms + GAP_MS);
        };
        next(at);
      });
    },
    mountYear(canvas) {
      cancelAnimationFrame(this._yearFrame);
      this._yearCanvas = canvas;
      if (!canvas) return;
      const frame = () => {
        if (this._yearView) drawYear(canvas, { ...this._yearView, elapsed: this._yearView.startedAt ? Date.now() - this._yearView.startedAt : null });
        this._yearFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    async saveYear() {
      this.setState({ yearSaving: true });
      const file = await this.recordClip(this._yearCanvas, THIS_YEAR.name, () => this.playYear());
      if (this.top().s !== "year") return;
      this.setState({ yearSaving: false });
      if (!file) return this.toast("This browser can't make videos");
      await this.handOver(file, { text: "my " + THIS_YEAR.name + " in food", done: "Video saved" });
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const on = t.s === "year", base = { yearReady: t.s === "you" && !s.newHere && self.yearDishes().length >= MIN_DISHES, yearName: THIS_YEAR.name, openYear: () => self.openYear(), scrYear: on };
    self._year = () => self.yearScenes(decorate);
    if (!on) { self._yearView = null; return base; }
    const scenes = self.yearScenes(decorate), playing = !!(play && play.year), scene = scenes[playing ? play.at : 0], face = headOf(scene.doodle ? "guest" : scene.who, playing);
    self._yearView = { scene, head: face, ms: (playing && play.ms) || NOMINAL_MS, startedAt: playing ? play.startedAt : null };
    preloadYear(scenes);
    const talkers = [...new Set(self.yearDishes().flatMap((p) => p.reviews.map((r) => r.who)))].filter((who) => s.friends.includes(who) && !s.blocked[who]), named = (look) => talkers.filter((who) => self.clipLookOf(who) === look).join(" and ");
    const doodles = named("doodle"), out = named("out");
    return {
      ...base, yearRef: (self._yearRef ||= (el) => self.mountYear(el)), yearW: CLIP.w, yearH: CLIP.h,
      yearNote: [doodles && doodles + " hasn't said yes yet, so that's a doodle.", out && out + " said no, so they're left out."].filter(Boolean).join(" ") || "Everyone in it said yes to clips.",
      yearReplay: () => !s.yearSaving && (playing ? self.stopPlay() : self.playYear()), yearReplayLabel: playing ? "Stop" : "Play it",
      yearSave: () => !s.yearSaving && self.saveYear(), yearSaveLabel: s.yearSaving ? "Making your video…" : "Share it"
    };
  }
};
