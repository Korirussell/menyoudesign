import { PEOPLE, NAME_WORDS, titleOf, restaurantName } from "../../shared/data.js";
import { ART, DISH } from "../../shared/assets.js";
import { talk } from "../../runtime/talk.js";

const MY_BOOK = ["pancakes", "pasta", "salad", "tacos", "dumplings"];
const MY_BOOK_2 = ["ramen", "burger", "shortcake", "pancakes", "salad"];
const WORD_SLOTS = { first: "Pick a vibe", second: "Pick a place" };
const nameSize = (text) => Math.max(20, Math.min(32, Math.floor(700 / text.length)));

export default {
  methods: {
    openName(setup) {
      this.go({ s: "name", setup: !!setup });
      this.setState({ nameDraft: setup ? { first: null, second: null, tried: false } : { ...this.state.restaurant, tried: false } });
    },
    saveName() {
      const d = this.state.nameDraft, setup = this.top().setup;
      if (!d.first || !d.second) { this.setState({ nameDraft: { ...d, tried: true } }); return; }
      const changed = d.first !== this.state.restaurant.first || d.second !== this.state.restaurant.second;
      const full = restaurantName(PEOPLE.me.name, d);
      this.setState({ restaurant: { first: d.first, second: d.second }, nameDraft: null });
      if (setup) { this.root("you"); this.toast(full + " is open"); }
      else { this.back(); if (changed) this.toast("You're now " + full); }
    },
    greet(who) {
      const p = { ...PEOPLE[who], rest: who === "me" ? restaurantName(PEOPLE.me.name, this.state.restaurant) : PEOPLE[who].rest };
      this.stopPlay();
      const line = "welcome to " + p.rest + "! " + (who === "me" ? "today's special is whatever i burned least." : "pull up a chair.");
      this.setState({ play: { greet: who, who, text: who === "me" ? "welcome in! today's special is a croffle" : "welcome to " + p.rest.toLowerCase() } });
      talk(this, "v");
      this.say(line, who);
      this._next = setTimeout(() => this.setState({ play: null, v: { on: false, open: false } }), 3500);
    }
  },

  vals({ s, self, t, V, play, visible, decorate, faceOf, hatOf, lvlFor, restOf }) {
    const restWho = t.s === "rest" ? t.who : "me", RP = PEOPLE[restWho], me = restWho === "me";
    const draft = s.nameDraft || { first: null, second: null, tried: false };
    const preview = restaurantName(PEOPLE.me.name, { first: draft.first || "___", second: draft.second || "___" });
    const wordField = (slot) => {
      const word = draft[slot], missing = !word && draft.tried;
      return {
        label: WORD_SLOTS[slot], word: word || "Pick a word", fg: word ? "#1A1A1A" : "#9A9A9A",
        border: missing ? "1.2px solid #D0453A" : word ? "1.2px solid #DADADA" : "1.2px dashed #D0D0D0",
        open: () => self.setState({ sheet: "nameWord", nameSheet: slot })
      };
    };
    const sheetSlot = s.nameSheet || "first";
    const restPosts = visible.filter((p) => p.who === restWho).map(decorate);
    const mineAll = s.posts.filter((p) => p.who === "me");
    const greetingTalking = !!(play && play.greet === restWho && V.on);
    const k = s.streaks[restWho];
    const slots = [];
    for (let i = restPosts.length; i < 3; i++) slots.push({ k: i, label: me ? "+ Snap" : "Empty", snap: () => me && self.openCam() });
    const book = me ? MY_BOOK : RP.book, book2 = me ? MY_BOOK_2 : RP.book.slice().reverse();

    return {
      restMe: me, restBottom: me ? 84 : 0, restOther: !me, restName: restOf(restWho), restNameSize: nameSize(restOf(restWho)), restUser: me ? "kori" : RP.name, restHandle: RP.handle + " · " + RP.kit,
      restAw: ART["aw_" + RP.aw], winArt: ART.win, restFace: faceOf(restWho, greetingTalking), restHat: hatOf(restWho), restLvl: lvlFor(restWho),
      restTitle: "Lv " + lvlFor(restWho) + " · " + titleOf(lvlFor(restWho)), greetScale: greetingTalking ? 1.15 : 1,
      greetText: play && play.greet === restWho ? play.text : "", greeting: !!(play && play.greet === restWho),
      playGreet: () => (play && play.greet ? self.stopPlay() : self.greet(restWho)),
      greetLabel: play && play.greet === restWho ? "Stop" : "Greeting",
      restPosts, slots, todayCount: restPosts.length + " of 3",
      streakShow: !me,
      streakTitle: !k || k.st === "none" ? "Start a review streak" : k.days + "-day review streak",
      streakSub: !k ? "" : k.st === "yours" ? RP.name + " reviewed you today · your turn to keep it" : k.st === "theirs" ? "you reviewed today · waiting on " + RP.name : k.st === "both" ? "you both reviewed today · kept ✓" : "you both need to review each other today",
      book: book.map((b) => ({ img: DISH[b] })),
      book2: book2.map((b) => ({ img: DISH[b] })),
      statDishes: 41 + mineAll.length,
      statReviews: 118 + mineAll.reduce((a, p) => a + p.reviews.length, 0),
      restMore: () => self.setState({ sheet: "more", sheetPost: null, sheetWho: restWho }),
      editName: () => self.openName(false),

      scrName: t.s === "name", nameSetup: !!t.setup, nameEdit: !t.setup,
      nameTitle: t.setup ? "Name your restaurant" : "Restaurant name",
      nameCta: t.setup ? "Open my restaurant" : "Save",
      namePreview: preview, namePreviewSize: nameSize(preview), nameOwner: preview.split(" ")[0],
      myAw: ART["aw_" + PEOPLE.me.aw],
      wordFirst: wordField("first"), wordSecond: wordField("second"),
      nameMissing: draft.tried && (!draft.first || !draft.second),
      nameSave: () => self.saveName(),

      sheetNameWord: s.sheet === "nameWord", wordSheetTitle: WORD_SLOTS[sheetSlot], wordSheetCount: "A to Z · " + NAME_WORDS[sheetSlot].length + " words",
      wordOptions: NAME_WORDS[sheetSlot].map((w) => {
        const on = draft[sheetSlot] === w;
        return { w, on, weight: on ? 500 : 400, pick: () => self.setState({ nameDraft: { ...draft, [sheetSlot]: w }, sheet: null }) };
      })
    };
  }
};
