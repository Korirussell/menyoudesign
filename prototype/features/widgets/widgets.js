import { PEOPLE } from "../../shared/data.js";

const STATES = [["new", "New dish"], ["bite", "Bite"], ["review", "Review"]];
const bare = (d) => ({ ...d, labels: [], crowdBehind: false, crowdFront: false, playing: false, chomping: false });
const namesOf = (list) => (list.length > 2 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list.join(" and "));

export default {
  methods: {
    friendBites(postId, who) {
      const post = this.state.posts.find((p) => p.id === postId);
      if (!post || post.bites.includes(who)) return;
      this.setState({ posts: this.state.posts.map((p) => (p.id === postId ? { ...p, bites: p.bites.concat([who]) } : p)), bite: { post: postId } });
    }
  },

  vals({ s, self, t, feed, visible, decorate, headOf, LEVELS }) {
    const mine = visible.filter((p) => p.who === "me").sort((a, b) => a.mins - b.mins);
    const friendDish = feed.find((p) => !p.mine);
    const live = s.drop ? "review" : s.bite ? "bite" : "new", state = s.widgetShown || live;
    const reviewed = s.drop ? mine.find((p) => p.id === s.drop.post) : mine.find((p) => p.reviews.length);
    const review = reviewed && (reviewed.reviews.find((r) => s.drop && r.who === s.drop.who) || reviewed.reviews[reviewed.reviews.length - 1]);
    const bitten = (s.bite && mine.find((p) => p.id === s.bite.post)) || mine.find((p) => p.bites.length), biters = bitten ? bitten.bites.filter((b) => !s.blocked[b]) : [];
    const shows = { new: !!friendDish, bite: !!bitten, review: !!review };
    return {
      wPost: friendDish || null, wNew: state === "new" && shows.new, wBite: state === "bite" && shows.bite, wReview: state === "review" && shows.review,
      wStates: STATES.filter(([id]) => shows[id]).map(([id, label]) => ({ label, bg: state === id ? "#1A1A1A" : "#FFF", fg: state === id ? "#FFF" : "#1A1A1A", pick: () => self.setState({ widgetShown: id }) })),
      biteDish: bitten ? bare(decorate(bitten)) : null, biteName: bitten ? bitten.dish : "", biteLine: namesOf(biters.map((b) => PEOPLE[b].name)) + " took a bite", biteHeads: biters.slice(0, 3).map((b) => headOf(b)),
      openBite: () => bitten && self.go({ s: "dish", id: bitten.id }),
      dropDish: reviewed ? bare(decorate(reviewed)) : null, dropWho: review ? PEOPLE[review.who].name : "", dropHead: review ? headOf(review.who) : null,
      dropText: review ? review.text : "", dropDur: review && review.dur ? review.dur : "typed", dropXp: LEVELS,
      openWPost: () => friendDish && self.go({ s: "dish", id: friendDish.id }),
      openDrop: () => { if (review) { self.go({ s: "dish", id: reviewed.id }); self.playReview(reviewed.id, review.who, false); } }
    };
  }
};
