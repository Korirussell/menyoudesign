import { crunch } from "../../shared/gibberish.js";

const BEATS = [["lunge", 40], ["bite", 330], ["chew-open", 520], ["chew", 640], ["chew-open", 760], ["chew", 880], ["out", 1050], [null, 1400]];

export default {
  methods: {
    chomp(postId, who = "me") {
      const post = this.state.posts.find((p) => p.id === postId);
      if (this.state.chomp) return;
      if (post.bites.includes(who)) return this.toast("One bite each · leave some for the others");
      this.stopPlay();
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
