import { PEOPLE } from "../../shared/data.js";
import { crunch } from "../../shared/gibberish.js";

const BEATS = [["lunge", 40], ["bite", 330], ["chew-open", 520], ["chew", 640], ["chew-open", 760], ["chew", 880], ["out", 1050], [null, 1400]];

const FIRST_LOOK_MS = 1600, CAUGHT_AT = 0.62, GONE_BELOW = 1.3, CAUGHT_MS = 620, RUN_MS = 420, DOUBLE_TAP_MS = 260;

export default {
  methods: {
    munchFace: (headOf) => (who, open) => ({ ...headOf(who), who: null, open, face: PEOPLE[who].c, openFace: PEOPLE[who].o, loud: open ? 0.7 : 0 }),
    watchFeed(el) {
      this._feedEl = el;
      clearTimeout(this._munchT);
      if (el) this._munchT = setTimeout(() => this.watchMunch(), FIRST_LOOK_MS);
    },
    watchMunch() {
      if (!this._feedEl) return;
      const view = this._feedEl.getBoundingClientRect(), { munch } = this.state;
      for (const card of this._feedEl.querySelectorAll("[data-post]")) {
        const box = card.getBoundingClientRect(), at = (box.top + box.height / 2 - view.top) / view.height, id = card.dataset.post;
        if (at < CAUGHT_AT && !munch[id]) this.catchMunchers(id);
        if (at > GONE_BELOW && munch[id] === "gone") this.setMunch(id, undefined);
      }
    },
    setMunch(id, phase) { this.setState({ munch: { ...this.state.munch, [id]: phase } }); },
    catchMunchers(id) {
      this.setMunch(id, "caught");
      setTimeout(() => this.setMunch(id, "run"), CAUGHT_MS);
      setTimeout(() => this.setMunch(id, "gone"), CAUGHT_MS + RUN_MS);
    },
    tapDish(id, mine) {
      clearTimeout(this._tapT);
      if (this._tapped === id && !mine) { this._tapped = null; return this.chomp(id); }
      this._tapped = id;
      this._tapT = setTimeout(() => {
        this._tapped = null;
        if (this.top().s === "dish") return;
        this.go({ s: "dish", id });
        this.setState({ seen: { ...this.state.seen, [id]: true } });
      }, mine ? 0 : DOUBLE_TAP_MS);
    },
    chomp(postId, who = "me") {
      const post = this.state.posts.find((p) => p.id === postId);
      if (this.state.chomp) return;
      if (post.bites.includes(who)) return this.toast("One chomp each · leave some for the others");
      this.stopPlay();
      this.setMunch(postId, "gone");
      const slot = post.bites.length;
      this.setState({ chomp: { post: postId, who, slot, phase: "in" }, seen: { ...this.state.seen, [postId]: true } });
      const beat = ([[phase, at], ...rest], since) => {
        this._chompT = setTimeout(() => {
          if (phase === "bite") {
            crunch();
            this.setState({ posts: this.state.posts.map((p) => (p.id === postId ? { ...p, bites: p.bites.concat([who]) } : p)) });
          }
          this.setState({ chomp: phase && { ...this.state.chomp, phase } });
          if (rest.length) beat(rest, at);
        }, at - since);
      };
      beat(BEATS, 0);
    }
  },

  vals() { return {}; }
};
