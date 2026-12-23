import { SAY } from "../../shared/data.js";
import { PHOTO } from "../../shared/assets.js";
import { readPhoto } from "../../shared/food-photo.js";

export const SOLO = "solo";
const HOUSE = "house", NO_NAME = "mystery plate", TYPED_MIN = 3, TYPED_MAX = 80, NAME_MAX = 24;
const START = { step: "pick", photo: null, name: "", text: "", typing: false, answer: 0, post: null };

export default {
  methods: {
    openSolo() {
      this.go({ s: "solo" });
      this.setState({ solo: { ...START, answer: Math.floor(Math.random() * SAY.house.length) } });
    },
    setSolo(patch) { this.setState({ solo: { ...this.state.solo, ...patch } }); },
    async pickPhoto(e) {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try { this.setSolo({ photo: await readPhoto(file), step: "roast" }); } catch (err) { this.toast("Couldn't open that one · try another photo"); }
    },
    sayRoast(line) {
      const { photo, name, answer, post } = this.state.solo, mine = { who: "me", ...line };
      const [first] = post ? post.reviews : [], again = first && this.state.solo.step === "last";
      const review = again ? { ...first, comebacks: [first.comebacks[0], mine] } : { ...mine, comebacks: [this.houseLine(answer)] };
      this.setSolo({
        text: "", typing: false, step: "done",
        post: { id: SOLO, who: "me", dish: name.trim() || NO_NAME, view: "photo", photo: true, full: photo, img: photo, bites: [], reviews: [review] }
      });
      this.openShare(SOLO, "me");
    },
    houseLine: (i) => ({ who: HOUSE, kind: "typed", text: SAY.house[i % SAY.house.length], dur: "" }),
    shuffleHouse() {
      const { answer, post } = this.state.solo, [review] = post.reviews, next = answer + 1;
      this.setSolo({ answer: next, post: { ...post, reviews: [{ ...review, comebacks: [this.houseLine(next), ...review.comebacks.slice(1)] }] } });
      this.playClipOf(SOLO, "me");
    },
    lastWord() {
      this.back();
      this.setSolo({ step: "last" });
    },
    backToClip() {
      this.setSolo({ step: "done" });
      this.openShare(SOLO, "me");
    },
    fixWords() {
      this.back();
      this.setSolo({ step: "words" });
    },
    setWords(i, text) {
      const { post } = this.state.solo, [review] = post.reviews, comebacks = review.comebacks.map((c, j) => (j === i - 1 ? { ...c, text } : c));
      this.setSolo({ post: { ...post, reviews: [{ ...review, text: i ? review.text : text, comebacks }] } });
    },
    typeRoast() {
      const text = this.state.solo.text.trim();
      if (text.length < TYPED_MIN) return this.toast("Type a little more · at least 3 letters");
      this.sayRoast({ kind: "typed", text, dur: "" });
    },
    leaveSolo() {
      const { step, photo } = this.state.solo;
      if (step === "roast" && photo) return this.setSolo({ step: "pick", photo: null });
      if (step === "last" || step === "words") return this.backToClip();
      this.back();
    }
  },

  vals({ s, self, t, headOf }) {
    const solo = s.solo || START, open = t.s === "solo", last = solo.step === "last", words = solo.step === "words", lines = words ? [solo.post.reviews[0], ...solo.post.reviews[0].comebacks] : [], heard = last && solo.post ? solo.post.reviews[0].comebacks[0].text : "", full = !!(solo.post && solo.post.reviews[0].comebacks.length > 1);
    return {
      scrSolo: open, soloPick: solo.step === "pick", soloTalk: solo.step !== "pick", soloFirst: solo.step !== "pick" && !last && !words, soloLast: last, soloWords: words, soloSay: !words,
      soloTitle: solo.step === "pick" ? "Roast a plate" : last ? "Get the last word" : words ? "Fix your words" : "Say it to its face", soloBack: () => self.leaveSolo(),
      soloFile: (e) => self.pickPhoto(e), soloDemo: () => self.setSolo({ photo: PHOTO, step: "roast" }),
      soloPhoto: solo.photo, soloHead: headOf("me"), soloHouse: headOf(HOUSE), soloHeard: heard, soloDoodle: !!s.me.doodle, soloFace: () => self.openFace(),
      soloName: solo.name, soloNameMax: NAME_MAX, onSoloName: (e) => self.setSolo({ name: e.target.value.slice(0, NAME_MAX) }),
      soloIdeas: SAY.roasts.map((text) => ({ text, pick: () => self.setSolo({ typing: true, text }) })),
      soloTyping: solo.typing, soloHolding: !solo.typing, soloText: solo.text, soloMax: TYPED_MAX, onSoloText: (e) => self.setSolo({ text: e.target.value.slice(0, TYPED_MAX) }),
      soloAa: () => self.setSolo({ typing: !solo.typing }), soloSend: () => self.typeRoast(), soloHold: (e) => self.startRec(SOLO, e),
      soloShuffle: () => !(s.share && s.share.saving) && self.shuffleHouse(), soloLastWord: () => !(s.share && s.share.saving) && self.lastWord(), soloLastLabel: full ? "New last word" : "Get the last word",
      soloLines: lines.flatMap((line, i) => (line.who === "me" ? [{ text: line.text, set: (e) => self.setWords(i, e.target.value.slice(0, TYPED_MAX)) }] : [])), soloFix: () => !(s.share && s.share.saving) && self.fixWords(), soloFixed: () => self.backToClip(),
      openSolo: () => self.openSolo()
    };
  }
};
