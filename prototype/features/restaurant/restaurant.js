import { PEOPLE, titleOf } from "../../shared/data.js";
import { ART, DISH } from "../../shared/assets.js";

const MY_BOOK = ["pancakes", "pasta", "salad", "tacos", "dumplings"];
const MY_BOOK_2 = ["ramen", "burger", "shortcake", "pancakes", "salad"];

export default {
  methods: {
    greet(who) {
      const p = PEOPLE[who];
      this.stopPlay();
      const line = "welcome to " + p.rest + "! " + (who === "me" ? "today's special is whatever i burned least." : "pull up a chair.");
      this.setState({ play: { greet: who, who, text: who === "me" ? "welcome in! today's special is a croffle" : "welcome to " + p.rest.toLowerCase() } });
      const ms = this.say(line, who);
      this._next = setTimeout(() => this.setState({ play: null, v: { on: false, open: false } }), ms + 500);
    }
  },

  vals({ s, self, t, V, play, visible, decorate, headOf, lvlFor, LEVELS }) {
    const restWho = t.s === "rest" ? t.who : "me", RP = PEOPLE[restWho], me = restWho === "me";
    const restPosts = visible.filter((p) => p.who === restWho && p.days === 0).map(decorate);
    const pastPosts = visible.filter((p) => p.who === restWho && p.days > 0).sort((a, b) => a.mins - b.mins).map(decorate);
    const mineAll = s.posts.filter((p) => p.who === "me");
    const greetingTalking = !!(play && play.greet === restWho && V.on);
    const k = s.streaks[restWho];
    const slots = [];
    for (let i = restPosts.length; i < 3; i++) slots.push({ k: i, label: me ? "+ Snap" : "Empty", snap: () => me && self.openCam() });
    const fresh = me && s.newHere;
    const book = fresh ? [] : me ? MY_BOOK : RP.book, book2 = fresh ? [] : me ? MY_BOOK_2 : RP.book.slice().reverse();

    return {
      restMe: me, restBottom: me ? 84 : 0, restOther: !me, restName: RP.rest, restUser: me ? "kori" : RP.name, restHandle: RP.handle + " · " + RP.kit,
      restAw: ART["aw_" + RP.aw], winArt: ART.win, restHead: headOf(restWho, greetingTalking),
      restTitled: LEVELS && !me, restTitle: "Lv " + lvlFor(restWho) + " · " + titleOf(lvlFor(restWho)), greetScale: greetingTalking ? 1.15 : 1,
      greetText: play && play.greet === restWho ? play.text : "", greeting: !!(play && play.greet === restWho),
      playGreet: () => (play && play.greet ? self.stopPlay() : self.greet(restWho)),
      greetLabel: play && play.greet === restWho ? "Stop" : "Greeting",
      restPosts, slots, todayCount: restPosts.length + " of 3",
      bookOn: !fresh, bookNew: fresh, statStreak: fresh ? 0 : 21,
      streakShow: !me && restWho !== "founders",
      streakTitle: !k || k.st === "none" ? "Start a review streak" : k.days + "-day review streak",
      streakLeft: k && k.st !== "none" ? k.left + "h left" : "", freezeLine: s.freezes + " streak freeze ready · saves you once if time runs out",
      streakSub: !k ? "" : k.st === "yours" ? RP.name + " reviewed you · your turn, no rush" : k.st === "theirs" ? "you reviewed · waiting on " + RP.name : k.st === "both" ? "you both reviewed · kept ✓" : "review each other within 48 hours to start one",
      pastPosts, book: book.slice(0, 5 - Math.min(5, pastPosts.length)).map((b) => ({ img: DISH[b] })),
      book2: book2.map((b) => ({ img: DISH[b] })),
      statDishes: (fresh ? 0 : 41) + mineAll.length,
      statReviews: (fresh ? 0 : 118) + mineAll.reduce((a, p) => a + p.reviews.length, 0),
      restMore: () => self.setState({ sheet: "more", sheetPost: null, sheetWho: restWho })
    };
  }
};
