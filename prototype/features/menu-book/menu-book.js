import { PEOPLE, SOURCES, SAY } from "../../shared/data.js";
import { TABLE_BG } from "../../shared/tables.js";
import { sourceView, timesMade, timesLine, foodCounts, agoText } from "../../shared/food.js";

const CARD = {
  cooked: { how: "How it's made", tell: "how you made it" },
  dorm: { how: "The hack", tell: "how you made it" },
  takeout: { how: "The order", tell: "where it's from" }
};
const TOP_FOODS = 4;

export const bookTile = (self, p) => ({ dish: p.dish, img: p.img, table: TABLE_BG[p.table] || TABLE_BG.plain, miniW: p.photo ? 46 : 56, open: () => self.openRecipe(p.id) });

const words = (p) => [p.dish, p.food, p.cap, sourceView(p.source).name, ...p.labels.flatMap((l) => [l.t, l.sub])].join(" ").toLowerCase();
const finds = (p, q) => q.toLowerCase().split(/\s+/).every((word) => words(p).includes(word));

export default {
  methods: {
    openBook(who, q = "") {
      this.go({ s: "book" });
      this.setState({ book: { who, q, source: null } });
    },
    openRecipe(id) { this.go({ s: "recipe", id }); },
    seeDishOf(id) {
      const under = this.state.route[this.state.route.length - 2];
      if (under && under.s === "dish" && under.id === id) this.back();
      else this.go({ s: "dish", id });
    },
    tellRecipe(id, ms) {
      const capDur = "0:" + ("0" + Math.round(ms / 1000)).slice(-2);
      this.setState({ posts: this.state.posts.map((p) => (p.id === id ? { ...p, cap: SAY.recipe, capKind: "voice", capDur } : p)) });
      this.toast("Saved to your menu book");
    }
  },

  vals({ s, self, t, visible, decorate }) {
    const book = s.book || { who: "me", q: "", source: null }, mine = book.who === "me", q = book.q.trim();
    const open = t.s === "book", all = open ? visible.filter((p) => p.who === book.who).sort((a, b) => a.mins - b.mins) : [];
    const tagged = all.filter((p) => !book.source || p.source === book.source), found = q ? tagged.filter((p) => finds(p, q)) : tagged;
    const setBook = (patch) => self.setState({ book: { ...book, ...patch } });
    const chip = (on) => ({ bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", bd: on ? "#1A1A1A" : "#DADADA" });

    const post = t.s === "recipe" ? visible.find((p) => p.id === t.id) : null, card = post ? decorate(post) : {};
    const others = post ? visible.filter((p) => p.who === post.who && p.food === post.food && p.id !== post.id).sort((a, b) => a.mins - b.mins) : [];
    const kind = CARD[post ? post.source : "cooked"], recording = !!(post && s.capRec);
    return {
      scrBook: open, bookTitle: mine ? "Your menu book" : PEOPLE[book.who].name + "'s menu book", bookQ: book.q,
      bookFind: (e) => setBook({ q: e.target.value }), bookClear: () => setBook({ q: "" }), bookHasQ: !!book.q,
      bookSources: [{ id: null, name: "All" }, ...SOURCES].map((x) => ({ name: x.name, ...chip(book.source === x.id), pick: () => setBook({ source: x.id }) })),
      bookTop: foodCounts(all).filter(([, n]) => n > 1).slice(0, TOP_FOODS).map(([food, n]) => ({ label: food + " × " + n, ...chip(q === food), pick: () => setBook({ q: q === food ? "" : food }) })),
      bookFound: found.length + (found.length === 1 ? " dish" : " dishes"), bookNone: found.length === 0,
      bookRows: found.map((p) => ({ ...bookTile(self, p), line: timesLine(timesMade(s.posts, p), p) + " · " + agoText(p.ago), says: p.cap, voiced: p.capKind === "voice", typed: !!p.cap && p.capKind !== "voice", source: sourceView(p.source) })),

      scrRecipe: !!post, rc: card, rcTitle: card.cardName, rcTellLabel: "Hold and say " + kind.tell, rcHow: kind.how,
      rcTable: post ? TABLE_BG[post.table] || TABLE_BG.plain : "", rcTimes: post ? timesLine(timesMade(s.posts, post), post) : "",
      rcBy: post ? (card.mine ? "Your kitchen" : post.who === "founders" ? card.rest : PEOPLE[post.who].name + "'s kitchen") + " · " + agoText(post.ago) : "",
      rcHead: card.popHead || card.head, rcPlayLabel: card.capOn ? "■ Stop" : card.capVoice ? "▶ " + card.capDur : "▶ Hear it",
      rcAsk: !!post && !post.cap && card.mine, rcQuiet: !!post && !post.cap && !card.mine, rcRecording: recording, rcHold: !recording,
      rcTell: () => self.startCapRec((ms) => self.tellRecipe(post.id, ms)),
      rcParts: (post ? post.labels : []).map((l) => ({ t: l.t, sub: l.sub })), rcHasParts: !!post && post.labels.length > 0,
      rcSeeDish: () => self.seeDishOf(post.id), rcSeeLabel: card.nrev ? "See the dish and " + card.nrev + (card.nrev === 1 ? " review" : " reviews") : "See the dish",
      rcOthers: others.map((p) => bookTile(self, p)), rcHasOthers: others.length > 0,
      rcOthersLabel: post ? (others.length === 1 ? "The other time" : "The other " + others.length + " times") : ""
    };
  }
};
