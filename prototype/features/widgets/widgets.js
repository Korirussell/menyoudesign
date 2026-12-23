import { PEOPLE } from "../../shared/data.js";
import { plural } from "../../shared/context.js";

const MOMENTS = [["new", "New dish"], ["bite", "Chomp"], ["review", "Review"]];
const SIZES = [["small", "Small"], ["medium", "Medium"], ["large", "Large"]];
const DISH_W = 358, DISH_SHOWN = { small: 170, medium: 200, large: DISH_W };
const ADD_STEPS = ["Hold an empty spot until the apps wiggle", "Tap Edit, then Add Widget", "Search MenYou and tap Add"], STEP_S = 3;
const APPS = ["Photos", "Music", "MenYou", "Notes"];
const bare = (d) => ({ ...d, labels: [], crowdBehind: false, crowdFront: false, playing: false, chomping: false, munching: false });
const namesOf = (list) => (list.length > 2 ? list.slice(0, -1).join(", ") + " and " + list[list.length - 1] : list.join(" and "));
const chip = (on) => ({ bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A" });

export default {
  methods: {
    offerWidget() {
      if (this.state.widgetOffered) return false;
      this.setState({ sheet: "add-widget", widgetOffered: true });
      return true;
    },
    showWidgetSteps() { this.setState({ sheet: "add-widget" }); },
    leaveWidgetOffer(added) {
      this.setState({ sheet: null });
      if (added) this.toast("Demo · your iPhone's home screen opens here");
      if (this.state.posts.some((p) => p.who === "me")) this.askForNotifs();
    },
    afterPosting() {
      this.root("feed");
      if (!this.offerWidget()) this.askForNotifs();
    },
    friendBites(postId, who) {
      const post = this.state.posts.find((p) => p.id === postId);
      if (!post || post.bites.includes(who)) return;
      this.setState({ posts: this.state.posts.map((p) => (p.id === postId ? { ...p, bites: p.bites.concat([who]) } : p)), bite: { post: postId } });
    }
  },

  vals({ s, self, feed, visible, decorate, headOf }) {
    const mine = visible.filter((p) => p.who === "me").sort((a, b) => a.mins - b.mins);
    const friendDish = visible.find((p) => feed.some((f) => f.id === p.id && !f.mine));
    const reviewed = s.drop ? mine.find((p) => p.id === s.drop.post) : mine.find((p) => p.reviews.length);
    const review = reviewed && (reviewed.reviews.find((r) => s.drop && r.who === s.drop.who) || reviewed.reviews[reviewed.reviews.length - 1]);
    const bitten = (s.bite && mine.find((p) => p.id === s.bite.post)) || mine.find((p) => p.bites.length), biters = bitten ? bitten.bites.filter((b) => !s.blocked[b]) : [];
    const moments = {
      new: friendDish && { post: friendDish, head: headOf(friendDish.who), who: PEOPLE[friendDish.who].name, line: "tap to take a chomp", fresh: true, open: () => self.go({ s: "dish", id: friendDish.id }) },
      bite: bitten && { post: bitten, heads: biters.slice(0, 3).map((b) => headOf(b)), who: plural(biters.length, "chomp"), line: namesOf(biters.map((b) => PEOPLE[b].name)) + (s.bite ? " just took a chomp" : " took a chomp"), open: () => self.go({ s: "dish", id: bitten.id }) },
      review: review && {
        post: reviewed, pop: headOf(review.who), said: review.text, who: PEOPLE[review.who].name, line: PEOPLE[review.who].name + " reviewed your dish", dur: "▶ " + (review.dur || "typed"),
        open: () => { self.go({ s: "dish", id: reviewed.id }); self.playReview(reviewed.id, review.who, false); }
      }
    };
    const live = s.drop ? "review" : s.bite ? "bite" : "new", moment = s.widgetShown || live, size = s.widgetSize, shown = moments[moment];
    const w = shown && { ...shown, post: null, dish: bare(decorate(shown.post)), name: shown.post.dish, talks: !!shown.pop, bitten: !!shown.heads, scale: DISH_SHOWN[size] / DISH_W };
    const offered = friendDish || mine[0] || visible[0];
    return {
      sheetAddWidget: s.sheet === "add-widget" && !!offered, addTitle: friendDish || !mine[0] ? "Friends' food, right on your home screen" : "See who chomps it, right on your home screen",
      addDish: offered && bare(decorate(offered)), addHead: headOf(friendDish ? friendDish.who : "me"), addName: friendDish ? PEOPLE[friendDish.who].name : "waiting for a chomp", addScale: DISH_SHOWN.small / DISH_W * 0.86,
      addSteps: ADD_STEPS.map((text, i) => ({ n: i + 1, text, css: "animation-delay:" + (i - ADD_STEPS.length) * STEP_S + "s" })), addNow: () => self.leaveWidgetOffer(true), addLater: () => self.leaveWidgetOffer(false), addHow: () => self.showWidgetSteps(),
      w: w || {}, wSmall: !!w && size === "small", wMedium: !!w && size === "medium", wLarge: !!w && size === "large", wWide: size !== "small",
      wMoments: MOMENTS.filter(([id]) => moments[id]).map(([id, label]) => ({ label, ...chip(moment === id), pick: () => self.setState({ widgetShown: id }) })),
      wSizes: SIZES.map(([id, label]) => ({ label, ...chip(size === id), pick: () => self.setState({ widgetSize: id }) })),
      wApps: APPS.map((name) => ({ name, bg: name === "MenYou" ? "#1A1A1A" : "#FFF" }))
    };
  }
};
