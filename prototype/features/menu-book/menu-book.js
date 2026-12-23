import { PEOPLE, SOURCES, SAY, toParts } from "../../shared/data.js";
import { AI_RECIPES, LATER } from "../../shared/flags.js";
import { TABLE_BG } from "../../shared/tables.js";
import { recipeText, stepsFrom, mergeParts, written, shoppingList } from "../../shared/recipe.js";
import { recipeQuestion, ateOut, hasCard, verdictsFor, verdictName, sourceView, timesMade, timesLine, foodCounts, agoText } from "../../shared/food.js";

const CARD = {
  cooked: { how: "How it's made" },
  dorm: { how: "The hack" },
  takeout: { how: "The order" },
  dining: { how: "What to get" }
};
const TOP_FOODS = 4, SAVED = "saved", WRITING_MS = 1700;
const KINDS = [["voice", "Voice"], ["typed", "Type"]];
const clock = (ms) => "0:" + ("0" + Math.round(ms / 1000)).slice(-2);

export const bookTile = (self, p) => ({ dish: p.dish, img: p.img, table: TABLE_BG[p.table] || TABLE_BG.plain, miniW: p.hasPlate ? 46 : 54, open: () => self.openRecipe(p.id) });

const words = (p) => [p.dish, p.food, p.cap, recipeText(p.recipe), ...(AI_RECIPES && p.recipe ? p.recipe.steps : []), sourceView(p.source).name, verdictName(p.verdict, p.source), ...p.ingredients.flatMap((l) => [l.t, l.sub])].join(" ").toLowerCase();
const finds = (p, q) => q.toLowerCase().split(/\s+/).every((word) => words(p).includes(word));

const said = (p) => ({ says: p.recipe ? recipeText(p.recipe) : p.cap, voiced: !!p.recipe && p.recipe.kind === "voice" });
const myRecipe = (food) => SAY.recipes[food] || SAY.recipes.other;
const swap = (list, i, x) => list.map((y, j) => (j === i ? x : y));
const without = (list, i) => list.filter((_, j) => j !== i);
const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : list.concat([x]));

export default {
  methods: {
    openBook(who, q = "") {
      this.go({ s: "book" });
      this.setState({ book: { who, q, source: null } });
    },
    openRecipe(id) {
      if (!hasCard(this.state.posts.find((p) => p.id === id).source)) return this.go({ s: "dish", id });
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
      const { recipe: r, verdict, source } = this.state.posts.find((p) => p.id === id);
      this.stopPlay();
      this.setState({ sheet: "tell", sheetPost: id, capRec: null, tell: { verdict, source: hasCard(source) ? source : "takeout", kind: r ? r.kind : "voice", text: r && r.kind === "typed" ? r.text : "", place: r ? r.place : "", dur: r && r.kind === "voice" ? r.dur : "", said: r && r.kind === "voice" ? r.text : "" } });
    },
    saveTell() {
      const { tell, sheetPost: id } = this.state, { recipe } = this.state.posts.find((p) => p.id === id), { source } = tell, order = ateOut(source);
      const text = tell.text.trim(), place = tell.place.trim(), voice = tell.kind === "voice";
      if (order ? !place : voice ? !tell.dur : !text) return this.toast(order ? "Add the place first" : "Say it or type it first");
      this.stopPlay();
      this.setState({ sheet: null, tell: null });
      if (!order && recipe && recipe.text === (voice ? tell.said : text)) return;
      const told = voice && !order ? { kind: "voice", text: tell.said, dur: tell.dur, place: "", steps: [] } : { kind: "typed", text, dur: "", place, steps: [] };
      if (!order && AI_RECIPES) return this.writeRecipe(id, told);
      this.changePost(id, { recipe: told, source, verdict: tell.verdict });
      this.toast(order ? (this.groupsNow().length ? "Saved · it counts on your group's list" : "Saved") : "Saved to your menu book");
    },
    writeRecipe(id, recipe) {
      const post = this.state.posts.find((p) => p.id === id), heard = recipe.kind === "voice" ? myRecipe(post.food) : { steps: stepsFrom(recipe.text), ingredients: [] };
      this.changePost(id, { recipe: { ...recipe, steps: [] } });
      if (this.top().s !== "recipe" || this.top().id !== id) this.openRecipe(id);
      this.setState({ writing: id, fixing: null });
      setTimeout(() => {
        const now = this.state.posts.find((p) => p.id === id);
        if (this.state.writing === id) this.setState({ writing: null });
        if (now && now.recipe && !now.recipe.steps.length) this.changePost(id, { recipe: { ...now.recipe, steps: heard.steps }, ingredients: mergeParts(now.ingredients, toParts(heard.ingredients)), checked: false });
      }, WRITING_MS);
    },
    askRecipe(id) {
      const post = this.state.posts.find((p) => p.id === id), answer = SAY.answer;
      this.changePost(id, { askedBy: post.askedBy.concat(["me"]) });
      this.toast(PEOPLE[post.who].name + (post.askedBy.length ? " sees it under the dish" : " gets one buzz about it"));
      if (answer.dish === id) setTimeout(() => this.friendTells(id), answer.afterSeconds * 1000);
    },
    friendTells(id) {
      const post = this.state.posts.find((p) => p.id === id), a = SAY.answer;
      if (!post || post.recipe || !post.askedBy.includes("me") || this.state.blocked[post.who]) return;
      const name = PEOPLE[post.who].name;
      this.changePost(id, { recipe: { kind: "voice", text: a.text, dur: a.duration, place: "", steps: AI_RECIPES ? a.steps : [] }, ingredients: AI_RECIPES ? mergeParts(post.ingredients, toParts(a.ingredients)) : post.ingredients });
      this.setState({ notifs: [{ k: "n" + Date.now(), kind: "recipe", icon: "mic", who: post.who, text: name + " told you how they made it", sub: post.dish + " · just now", go: "recipe:" + id }, ...this.state.notifs] });
      this.toast(name + " told you how they made it");
    },
    setVerdict(id, verdict) { this.changePost(id, { verdict: this.state.posts.find((p) => p.id === id).verdict === verdict ? null : verdict }); },
    fixRecipe(id) {
      const post = this.state.posts.find((p) => p.id === id);
      if (this.state.fixing !== id) return this.setState({ fixing: id });
      this.changePost(id, { ingredients: written(post.ingredients), recipe: post.recipe && { ...post.recipe, steps: post.recipe.steps.map((t) => t.trim()).filter(Boolean) } });
      this.setState({ fixing: null });
    },
    openShopping(id) {
      this.stopPlay();
      this.setState({ sheet: "shopping", sheetPost: id, adding: null });
    },
    setShopping(id, change) {
      const list = this.state.shopping[id] || { ticked: [], removed: [], added: [] };
      this.setState({ shopping: { ...this.state.shopping, [id]: { ...list, ...change(list) } } });
    },
    addShopping(id) {
      const t = (this.state.adding || "").trim();
      this.setState({ adding: "" });
      if (t) this.setShopping(id, (l) => ({ added: l.added.concat([{ t, amount: "" }]), removed: l.removed.filter((x) => x !== t) }));
    },
    async copyShopping(list) {
      try {
        await navigator.clipboard.writeText(list.map((x) => [x.t, x.amount].filter(Boolean).join(" · ")).join("\n"));
        this.toast("Copied · paste it anywhere");
      } catch (e) { this.toast("Couldn't copy it"); }
    },
    playRecipe(id) {
      const p = this.state.posts.find((x) => x.id === id), r = p.recipe;
      if (!r) return;
      this.stopPlay();
      this.setState({ play: { post: id, recipe: true, who: p.who, text: r.text } });
      const ms = this.say(recipeText(r), p.who, r.kind);
      this._next = setTimeout(() => this.stopPlay(), Math.max(1800, ms + 500));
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
    const recipe = post && post.recipe, name = post ? PEOPLE[post.who].name : "", telling = !!(play && play.recipe), fixing = !!post && card.mine && s.fixing === post.id, writing = !!post && s.writing === post.id;
    const parts = post ? written(post.ingredients) : [], ordered = !!post && ateOut(post.source), steps = AI_RECIPES && recipe ? recipe.steps : [], wrote = steps.length > 0;
    const setParts = (ingredients) => self.changePost(post.id, { ingredients, checked: true }), setSteps = (next) => self.changePost(post.id, { recipe: { ...recipe, steps: next }, checked: true });
    const buying = s.sheet === "shopping" ? visible.find((p) => p.id === s.sheetPost) : null, listOf = (p) => shoppingList(p.ingredients, s.shopping[p.id]), shop = buying ? listOf(buying) : [], got = post ? listOf(post).filter((x) => x.got).length : 0;
    const telled = s.sheet === "tell" && s.tell ? s.posts.find((p) => p.id === s.sheetPost) : null, tell = s.tell || {}, order = !!telled && ateOut(tell.source);
    const setTell = (patch) => self.setState({ tell: { ...self.state.tell, ...patch } });
    return {
      scrBook: open, bookTitle: mine ? "Your menu book" : PEOPLE[book.who].name + "'s menu book", bookQ: book.q,
      bookFind: (e) => setBook({ q: e.target.value }), bookClear: () => setBook({ q: "" }), bookHasQ: !!book.q,
      bookSources: [{ id: null, name: "All" }, ...SOURCES, ...(mine && s.saved.length ? [{ id: SAVED, name: "Saved" }] : [])].map((x) => ({ name: x.name, ...chip(book.source === x.id), pick: () => setBook({ source: x.id }) })),
      bookTop: foodCounts(all.filter((p) => p.who === book.who)).filter(([, n]) => n > 1).slice(0, TOP_FOODS).map(([food, n]) => ({ label: food + " × " + n, ...chip(q === food), pick: () => setBook({ q: q === food ? "" : food }) })),
      bookFound: found.length + (found.length === 1 ? " dish" : " dishes"), bookNone: found.length === 0,
      bookRows: found.map((p) => ({ ...bookTile(self, p), line: (p.who === book.who ? timesLine(timesMade(s.posts, p), p) : "from " + PEOPLE[p.who].name) + " · " + agoText(p.ago) + (p.verdict ? " · " + verdictName(p.verdict, p.source).toLowerCase() : ""), ...said(p), source: sourceView(p.source) })),

      scrRecipe: !!post, rc: card, rcTitle: card.cardName, rcHow: kind.how,
      rcTable: post ? TABLE_BG[post.table] || TABLE_BG.plain : "", rcTimes: post ? timesLine(timesMade(s.posts, post), post) : "",
      rcBy: post ? (card.mine ? "Your kitchen" : post.who === "founders" ? card.rest : PEOPLE[post.who].name + "'s kitchen") + " · " + agoText(post.ago) : "",
      rcHead: card.popHead || card.head, rcSaid: recipe ? recipe.text : "", rcPlace: recipe ? recipe.place : "", rcPlay: () => (telling ? self.stopPlay() : self.playRecipe(post.id)), rcPlayLabel: telling ? "■ Stop" : recipe && recipe.dur ? "▶ " + recipe.dur : "▶ Hear it",
      rcTold: !!recipe, rcTell: () => self.openTell(post.id), rcTellLabel: post ? recipeQuestion(post.source) : "", rcNeeds: !!post && !recipe && card.mine, rcRedo: !!recipe && card.mine && !writing, rcRedoLabel: ordered ? "Change" : "Say it again",
      rcQuiet: !!post && !recipe && !card.mine, rcQuietLine: card.asked ? "Asked ✓ · " + name + " sees it under the dish" : name + " hasn't said yet.",
      rcTheirs: LATER && !!post && !card.mine, rcSave: () => self.toggleSaved(post.id), rcSaveLabel: post && s.saved.includes(post.id) ? "Saved ✓" : "Save",
      rcMine: LATER && !!post && card.mine && !writing, rcAmounts: AI_RECIPES, rcFixing: fixing, rcListing: !fixing, rcFixLabel: fixing ? "Done" : "Edit", rcFix: () => self.fixRecipe(post.id),
      rcWriting: writing, rcNotWriting: !writing, rcParts: parts.map((x) => ({ t: x.t, side: (AI_RECIPES && x.amount) || x.sub })), rcHasParts: !writing && (parts.length > 0 || fixing),
      rcSteps: steps.map((t, i) => ({ n: i + 1, t })), rcHasSteps: !writing && !ordered && (wrote || (AI_RECIPES && fixing && !!recipe)),
      rcPartRows: fixing ? post.ingredients.map((x, i) => ({ t: x.t, amount: x.amount, name: (e) => setParts(swap(post.ingredients, i, { ...x, t: e.target.value })), much: (e) => setParts(swap(post.ingredients, i, { ...x, amount: e.target.value })), remove: () => setParts(without(post.ingredients, i)) })) : [],
      rcStepRows: fixing ? steps.map((t, i) => ({ n: i + 1, t, set: (e) => setSteps(swap(steps, i, e.target.value)), remove: () => setSteps(without(steps, i)) })) : [],
      rcAddPart: () => setParts(post.ingredients.concat([{ t: "", sub: "", amount: "" }])), rcAddStep: () => setSteps(steps.concat([""])),
      rcUnchecked: !!post && !post.checked && !fixing && !writing && (parts.length > 0 || wrote), rcGuessLine: (wrote ? "Written up from " + (card.mine ? "what you said" : "what " + name + " said") : "Guessed from the photo") + (card.mine ? "" : " · " + name + " hasn't checked"), rcRight: () => self.changePost(post.id, { checked: true }),
      rcShop: AI_RECIPES && !!post && !ordered && !fixing && !writing && parts.length > 0, rcShopLabel: got ? "Shopping list · got " + got + " of " + listOf(post).length : "Shopping list", rcOpenShop: () => self.openShopping(post.id),
      rcVerdictMine: ordered && card.mine, rcVerdicts: post ? verdictsFor(post.source).map(([id, label]) => ({ label, ...chip(post.verdict === id), pick: () => self.setVerdict(post.id, id) })) : [],
      rcRank: ordered && recipe && recipe.place ? self.rankLine(post) : "", rcRanked: ordered && !!recipe && !!recipe.place && !!self.rankLine(post), rcOpenSpots: () => self.openSpots(),
      rcVerdictTheirs: ordered && !card.mine && !!post.verdict, rcVerdictLine: post && post.verdict === "skip" ? name + " says skip it" : name + (post && post.source === "dining" ? " would get it again" : " would order it again"),

      shopShow: !!buying, shopFor: buying ? "for " + buying.dish + " · only you see this" : "", shopNone: shop.length === 0, shopSome: shop.length > 0,
      shopRows: shop.map((x) => ({ ...x, mark: x.got ? "✓" : "", bg: x.got ? "#1A1A1A" : "#FFF", fg: x.got ? "#9A9A9A" : "#1A1A1A", line: x.got ? "line-through" : "none", tick: () => self.setShopping(buying.id, (l) => ({ ticked: toggle(l.ticked, x.t) })), remove: () => self.setShopping(buying.id, (l) => ({ removed: l.removed.concat([x.t]), added: l.added.filter((y) => y.t !== x.t), ticked: l.ticked.filter((y) => y !== x.t) })) })),
      shopVal: s.adding || "", shopType: (e) => self.setState({ adding: e.target.value }), shopKey: (e) => { if (e.key === "Enter") self.addShopping(buying.id); }, shopAdd: () => self.addShopping(buying.id), shopCopy: () => self.copyShopping(shop.filter((x) => !x.got)),

      tellShow: !!telled, tellTitle: telled ? recipeQuestion(tell.source) : "", tellSub: order ? "It counts on your group's list of where to eat." : AI_RECIPES ? "We write it up as ingredients and steps." : "Kept in your menu book. Friends can hear it.",
      tellOrder: order, tellPlaceHint: tell.source === "dining" ? "North dining hall" : "The truck by the library", tellTextHint: tell.source === "dining" ? "The taco bar, skip the pasta" : "Three al pastor, extra green sauce", tellSpots: SOURCES.filter((x) => x.eatenOut).map((x) => ({ name: x.name, ...chip(tell.source === x.id), pick: () => setTell({ source: x.id }) })), tellHow: !!telled && !order, tellPlace: tell.place, tellKnown: order ? self.knownSpots(tell.place, tell.source).map((place) => ({ place, pick: () => setTell({ place }) })) : [], tellText: tell.text,
      onTellPlace: (e) => setTell({ place: e.target.value }), onTellText: (e) => setTell({ text: e.target.value }),
      tellKinds: KINDS.map(([id, name]) => ({ name, ...chip(tell.kind === id), pick: () => setTell({ kind: id }) })), tellTyping: tell.kind === "typed",
      tellEmpty: tell.kind === "voice" && !tell.dur && !s.capRec, tellRecording: tell.kind === "voice" && !!s.capRec, tellHas: tell.kind === "voice" && !!tell.dur && !s.capRec, tellSec: tell.dur,
      tellHold: () => self.startCapRec((ms) => setTell({ dur: clock(ms), said: myRecipe(telled.food).text })), tellClear: () => setTell({ dur: "", said: "" }),
      tellHear: () => { const ms = self.say(tell.said, "me", "voice"); clearTimeout(self._next); self._next = setTimeout(() => self.stopPlay(), ms); },
      tellVerdicts: verdictsFor(tell.source).map(([id, label]) => ({ label, ...chip(tell.verdict === id), pick: () => setTell({ verdict: tell.verdict === id ? null : id }) })),
      tellSave: () => self.saveTell(),
      rcSeeDish: () => self.seeDishOf(post.id), rcSeeLabel: card.nrev ? "See the dish and " + card.nrev + (card.nrev === 1 ? " review" : " reviews") : "See the dish",
      rcOthers: others.map((p) => bookTile(self, p)), rcHasOthers: others.length > 0,
      rcOthersLabel: post ? (others.length === 1 ? "The other time" : "The other " + others.length + " times") : ""
    };
  }
};
