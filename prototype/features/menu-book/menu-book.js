import { PEOPLE, SOURCES, SAY } from "../../shared/data.js";
import { TABLE_BG } from "../../shared/tables.js";
import { lockedRecipe, knownRecipe, recipeText } from "../../shared/recipe.js";
import { ingredientChips } from "../../shared/ingredients.js";
import { recipeQuestion, sourceView, timesMade, timesLine, foodCounts, agoText } from "../../shared/food.js";

const CARD = {
  cooked: { how: "How it's made" },
  dorm: { how: "The hack" },
  takeout: { how: "The order" }
};
const TOP_FOODS = 4, SAVED = "saved", RECIPE_STARTS_MS = 900;
const KINDS = [["voice", "Voice"], ["typed", "Type"]];
const clock = (ms) => "0:" + ("0" + Math.round(ms / 1000)).slice(-2);

export const bookTile = (self, p) => ({ dish: p.dish, img: p.img, table: TABLE_BG[p.table] || TABLE_BG.plain, miniW: p.photo ? 46 : 56, open: () => self.openRecipe(p.id) });

const words = (p) => [p.dish, p.food, p.cap, recipeText(knownRecipe(p)), sourceView(p.source).name, ...p.ingredients.flatMap((l) => [l.t, l.sub])].join(" ").toLowerCase();
const finds = (p, q) => q.toLowerCase().split(/\s+/).every((word) => words(p).includes(word));

const said = (p) => {
  const r = knownRecipe(p);
  return { says: r ? recipeText(r) : lockedRecipe(p) ? "Review it to hear how" : p.cap, voiced: !!r && r.kind === "voice" };
};

export default {
  methods: {
    openBook(who, q = "") {
      this.go({ s: "book" });
      this.setState({ book: { who, q, source: null } });
    },
    openRecipe(id) {
      this.go({ s: "recipe", id });
      this.setState({ fixing: null, adding: null });
    },
    seeDishOf(id) {
      const under = this.state.route[this.state.route.length - 2];
      if (under && under.s === "dish" && under.id === id) this.back();
      else this.go({ s: "dish", id });
    },
    changePost(id, patch) { this.setState({ posts: this.state.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }); },
    openTell(id) {
      const r = this.state.posts.find((p) => p.id === id).recipe;
      this.stopPlay();
      this.setState({ sheet: "tell", sheetPost: id, capRec: null, tell: { kind: r ? r.kind : "voice", text: r && r.kind === "typed" ? r.text : "", place: r ? r.place : "", dur: r && r.kind === "voice" ? r.dur : "", said: r && r.kind === "voice" ? r.text : "" } });
    },
    saveTell() {
      const { tell, sheetPost } = this.state, order = this.state.posts.find((p) => p.id === sheetPost).source === "takeout";
      const text = tell.text.trim(), place = tell.place.trim();
      if (order ? !place && !text : tell.kind === "voice" ? !tell.dur : !text) return this.toast(order ? "Add the place or your order" : "Say it or type it first");
      this.stopPlay();
      this.changePost(sheetPost, { recipe: order ? { kind: "typed", text, dur: "", place } : tell.kind === "voice" ? { kind: "voice", text: tell.said, dur: tell.dur, place: "" } : { kind: "typed", text, dur: "", place: "" } });
      this.setState({ sheet: null, tell: null });
      this.toast("Saved to your menu book");
    },
    playRecipe(id) {
      const p = this.state.posts.find((x) => x.id === id), r = knownRecipe(p);
      if (!r) return;
      this.stopPlay();
      this.setState({ play: { post: id, recipe: true, who: p.who, text: r.text } });
      const ms = this.say(recipeText(r), p.who, r.kind);
      this._next = setTimeout(() => this.stopPlay(), Math.max(1800, ms + 500));
    },
    recipeOpened(id, wasLocked) {
      const here = () => this.top().s === "recipe" && this.top().id === id;
      if (wasLocked && here()) this._next = setTimeout(() => here() && !this.state.sheet && this.playRecipe(id), RECIPE_STARTS_MS);
    },
    toggleSaved(id) {
      const { saved } = this.state, on = saved.includes(id);
      this.setState({ saved: on ? saved.filter((x) => x !== id) : saved.concat([id]) });
      this.toast(on ? "Taken out of your menu book" : "Saved to your menu book");
    }
  },

  vals({ s, self, t, play, visible, decorate }) {
    const book = s.book || { who: "me", q: "", source: null }, mine = book.who === "me", q = book.q.trim();
    const open = t.s === "book", all = open ? visible.filter((p) => p.who === book.who || (mine && s.saved.includes(p.id))).sort((a, b) => a.mins - b.mins) : [];
    const tagged = all.filter((p) => !book.source || (book.source === SAVED ? p.who !== book.who : p.source === book.source)), found = q ? tagged.filter((p) => finds(p, q)) : tagged;
    const setBook = (patch) => self.setState({ book: { ...book, ...patch } });
    const chip = (on) => ({ bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", bd: on ? "#1A1A1A" : "#DADADA" });

    const post = t.s === "recipe" ? visible.find((p) => p.id === t.id) : null, card = post ? decorate(post) : {};
    const others = post ? visible.filter((p) => p.who === post.who && p.food === post.food && p.id !== post.id).sort((a, b) => a.mins - b.mins) : [];
    const kind = CARD[post ? post.source : "cooked"];
    const recipe = post && knownRecipe(post), locked = !!post && lockedRecipe(post), telling = !!(play && play.recipe), fixing = !!post && card.mine && s.fixing === post.id;
    const telled = s.sheet === "tell" && s.tell ? s.posts.find((p) => p.id === s.sheetPost) : null, tell = s.tell || {}, order = !!telled && telled.source === "takeout";
    const setTell = (patch) => self.setState({ tell: { ...self.state.tell, ...patch } });
    return {
      scrBook: open, bookTitle: mine ? "Your menu book" : PEOPLE[book.who].name + "'s menu book", bookQ: book.q,
      bookFind: (e) => setBook({ q: e.target.value }), bookClear: () => setBook({ q: "" }), bookHasQ: !!book.q,
      bookSources: [{ id: null, name: "All" }, ...SOURCES, ...(mine && s.saved.length ? [{ id: SAVED, name: "Saved" }] : [])].map((x) => ({ name: x.name, ...chip(book.source === x.id), pick: () => setBook({ source: x.id }) })),
      bookTop: foodCounts(all.filter((p) => p.who === book.who)).filter(([, n]) => n > 1).slice(0, TOP_FOODS).map(([food, n]) => ({ label: food + " × " + n, ...chip(q === food), pick: () => setBook({ q: q === food ? "" : food }) })),
      bookFound: found.length + (found.length === 1 ? " dish" : " dishes"), bookNone: found.length === 0,
      bookRows: found.map((p) => ({ ...bookTile(self, p), line: (p.who === book.who ? timesLine(timesMade(s.posts, p), p) : "from " + PEOPLE[p.who].name) + " · " + agoText(p.ago), ...said(p), source: sourceView(p.source) })),

      scrRecipe: !!post, rc: card, rcTitle: card.cardName, rcHow: kind.how,
      rcTable: post ? TABLE_BG[post.table] || TABLE_BG.plain : "", rcTimes: post ? timesLine(timesMade(s.posts, post), post) : "",
      rcBy: post ? (card.mine ? "Your kitchen" : post.who === "founders" ? card.rest : PEOPLE[post.who].name + "'s kitchen") + " · " + agoText(post.ago) : "",
      rcHead: card.popHead || card.head, rcSaid: recipe ? recipe.text : "", rcPlace: recipe ? recipe.place : "", rcPlay: () => (telling ? self.stopPlay() : self.playRecipe(post.id)), rcPlayLabel: telling ? "■ Stop" : recipe && recipe.dur ? "▶ " + recipe.dur : "▶ Hear it",
      rcTold: !!recipe, rcLocked: locked, rcBottom: locked ? 142 : 0, rcLockLine: post ? PEOPLE[post.who].name + " tells you once you've reviewed it." : "",
      rcAsk: !!post && !recipe && card.mine, rcQuiet: !!post && !post.recipe && !card.mine, rcQuietLine: post ? PEOPLE[post.who].name + " hasn't said yet." : "", rcTell: () => self.openTell(post.id), rcTellLabel: post ? recipeQuestion(post.source) : "", rcRedo: !!recipe && card.mine,
      rcTheirs: !!post && !card.mine, rcSave: () => self.toggleSaved(post.id), rcSaveLabel: post && s.saved.includes(post.id) ? "Saved ✓" : "Save",
      rcParts: post ? post.ingredients : [], rcHasParts: !!post && (post.ingredients.length > 0 || card.mine), rcFixing: fixing, rcListing: !fixing,
      rcChips: fixing ? ingredientChips(self, post.ingredients, (ingredients) => self.changePost(post.id, { ingredients, checked: true })) : {},
      rcCanFix: !!post && card.mine, rcFixLabel: fixing ? "Done" : "Fix", rcFix: () => self.setState({ fixing: fixing ? null : post.id, adding: null }),
      rcGuessed: !!post && !post.checked && post.ingredients.length > 0, rcGuessLine: card.mine ? "Guessed from the photo" : post ? "Guessed from the photo · " + PEOPLE[post.who].name + " hasn't checked" : "", rcRight: () => self.changePost(post.id, { checked: true }),

      tellShow: !!telled, tellTitle: telled ? recipeQuestion(telled.source) : "", tellSub: order ? "It goes on the order card in your menu book." : "Kept in your menu book. Friends hear it after they review.",
      tellOrder: order, tellHow: !!telled && !order, tellPlace: tell.place, tellText: tell.text,
      onTellPlace: (e) => setTell({ place: e.target.value }), onTellText: (e) => setTell({ text: e.target.value }),
      tellKinds: KINDS.map(([id, name]) => ({ name, ...chip(tell.kind === id), pick: () => setTell({ kind: id }) })), tellTyping: tell.kind === "typed",
      tellEmpty: tell.kind === "voice" && !tell.dur && !s.capRec, tellRecording: tell.kind === "voice" && !!s.capRec, tellHas: tell.kind === "voice" && !!tell.dur && !s.capRec, tellSec: tell.dur,
      tellHold: () => self.startCapRec((ms) => setTell({ dur: clock(ms), said: SAY.recipe })), tellClear: () => setTell({ dur: "", said: "" }),
      tellHear: () => { const ms = self.say(tell.said, "me", "voice"); clearTimeout(self._next); self._next = setTimeout(() => self.stopPlay(), ms); },
      tellSave: () => self.saveTell(),
      rcSeeDish: () => self.seeDishOf(post.id), rcSeeLabel: card.nrev ? "See the dish and " + card.nrev + (card.nrev === 1 ? " review" : " reviews") : "See the dish",
      rcOthers: others.map((p) => bookTile(self, p)), rcHasOthers: others.length > 0,
      rcOthersLabel: post ? (others.length === 1 ? "The other time" : "The other " + others.length + " times") : ""
    };
  }
};
