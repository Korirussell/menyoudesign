import { LATER } from "../../shared/flags.js";
import { PEOPLE, titleOf } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { foodCounts } from "../../shared/food.js";
import { bookTile } from "../menu-book/menu-book.js";
import { weekLine, groupsWith, longestStreak } from "../../shared/group.js";

const BOOK_TILES = 10, BOOK_FOODS = 3;

const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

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
    const all = visible.filter((p) => p.who === restWho).sort((a, b) => a.mins - b.mins), past = all.filter((p) => p.days > 0);
    const saved = me ? visible.filter((p) => s.saved.includes(p.id)) : [];
    const mineAll = s.posts.filter((p) => p.who === "me");
    const greetingTalking = !!(play && play.greet === restWho && V.on);
    const [ours] = me ? [] : groupsWith(s.groups, restWho).sort((a, b) => b.weeks - a.weeks);
    const fresh = me && s.newHere;

    return {
      restMe: me, restBottom: me ? 84 : 0, restOther: !me, restName: RP.rest, restUser: me ? "kori" : RP.name, restHandle: RP.handle + " · " + RP.kit,
      restAw: ART["aw_" + RP.aw], winArt: ART.win, restHead: headOf(restWho, greetingTalking),
      restTitled: LEVELS && !me, restTitle: "Lv " + lvlFor(restWho) + " · " + titleOf(lvlFor(restWho)), greetScale: greetingTalking ? 1.15 : 1,
      greetText: play && play.greet === restWho ? play.text : "", greeting: !!(play && play.greet === restWho),
      playGreet: () => (play && play.greet ? self.stopPlay() : self.greet(restWho)),
      greetLabel: play && play.greet === restWho ? "Stop" : "Greeting",
      restPosts, todayCount: restPosts.length ? plural(restPosts.length, "dish", "dishes") : "", todayGrid: me || restPosts.length > 0, todayNone: !me && !restPosts.length, todayNoneLine: "Nothing from " + RP.name + " yet today",
      statStreak: longestStreak(s.groups),
      streakShow: !!ours, streakTitle: ours ? plural(ours.weeks, "week", "weeks") + " with " + ours.name : "", streakSub: ours ? weekLine(ours, s.weekLeft) : "",
      bookOn: LATER && all.length + saved.length > 0, bookNew: LATER && all.length + saved.length === 0, pastOn: !LATER && past.length > 0, pastCount: plural(past.length, "dish", "dishes"), pastTiles: LATER ? [] : past.map((p) => ({ ...bookTile(self, p), open: () => self.go({ s: "dish", id: p.id }) })), bookCount: plural(all.length, "dish", "dishes") + (saved.length ? " · " + saved.length + " saved" : ""),
      bookPrompt: me ? "How did I make that?" : "What does " + RP.name + " make?", openBook: () => self.openBook(restWho),
      bookFoods: foodCounts(all).filter(([, n]) => n > 1).slice(0, BOOK_FOODS).map(([food, n]) => ({ label: food + " × " + n, pick: () => self.openBook(restWho, food) })),
      bookTiles: (past.length ? past : all.length ? all : saved).slice(0, BOOK_TILES).map((p) => bookTile(self, p)),
      statDishes: mineAll.length,
      statReviews: mineAll.reduce((a, p) => a + p.reviews.length, 0),
      restMore: () => self.setState({ sheet: "more", sheetPost: null, sheetWho: restWho })
    };
  }
};
