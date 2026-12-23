import { PEOPLE, SAY } from "../../shared/data.js";
import { PHOTO, imageOf } from "../../shared/assets.js";
import { readPhoto } from "../../shared/food-photo.js";
import { startersFor } from "../../shared/starter-lines.js";

export const MY_CLIP = "clip-mine";
const NO_NAME = "mystery plate", TYPED_MIN = 3, TYPED_MAX = 80, NAME_MAX = 24, ANSWER_MS = 6000;
const START = { step: "pick", photo: null, food: null, name: "", text: "", typing: false, moreLines: 0, sent: [] };
const ANSWER = { text: "", typing: false, doodle: false };
const TITLES = { pick: "Start a clip", say: "Say something to it", last: "Get the last word", words: "Fix your words", send: "Who gets to answer?", wait: "Waiting for a comeback" };

const photoPost = (id, who, { photo, food, name }, review) => ({
  id, who, dish: name.trim() || NO_NAME, food, source: "cooked", cap: "", capKind: "typed", capDur: "", recipe: null, ingredients: [], checked: true, askedBy: [], verdict: null,
  view: "photo", photo: true, full: photo, img: photo, table: "plain", stickers: [], labels: [], ago: "now", mins: 0, days: 0, bites: [], reviews: [review]
});

export default {
  methods: {
    openStartClip() {
      const { starting } = this.state;
      this.go({ s: "start-clip" });
      this.setState({ starting: starting && starting.step === "wait" ? starting : { ...START } });
    },
    setStarting(patch) { this.setState({ starting: { ...this.state.starting, ...patch } }); },
    setClip(id, post) { this.setState({ clips: { ...this.state.clips, [id]: post } }); },
    async pickPhoto(e) {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      try { this.setStarting({ photo: await readPhoto(file), food: null, step: "say" }); } catch (err) { this.toast("Couldn't open that one · try another photo"); }
    },
    clipTalk(id) {
      const { starting, answering, clipsToFinish } = this.state;
      if (id === MY_CLIP) return { img: starting.photo, lines: SAY.me, who: "me", say: (line) => this.sayToFood(line) };
      const ask = answering && clipsToFinish.find((c) => c.id === id);
      return ask ? { img: imageOf(ask.photo), lines: SAY.comebackStarters, who: ask.from, say: (line) => this.finishClip(line) } : null;
    },
    sayToFood(line) {
      const { starting, clips } = this.state, mine = { who: "me", ...line };
      if (starting.step === "last") {
        const [review] = clips[MY_CLIP].reviews;
        this.setClip(MY_CLIP, { ...clips[MY_CLIP], reviews: [{ ...review, comebacks: [review.comebacks[0], mine] }] });
        return this.showClip();
      }
      this.setClip(MY_CLIP, photoPost(MY_CLIP, "me", starting, { ...mine, comebacks: [] }));
      this.setStarting({ text: "", typing: false, step: "send" });
    },
    sendClipTo(who) {
      this.setStarting({ step: "wait", sent: [...this.state.starting.sent, who] });
      clearTimeout(this._answerT);
      this._answerT = setTimeout(() => this.clipAnswered({ who, kind: "typed", text: SAY.comebacks[who], dur: "" }), ANSWER_MS);
    },
    textClip() {
      this.openMiniApp(this.state.clips[MY_CLIP], { onAnswer: (line) => this.clipAnswered(line) });
    },
    clipAnswered(line) {
      const { starting, clips } = this.state, post = clips[MY_CLIP], name = PEOPLE[line.who].name;
      if (!post || starting.step === "done") return;
      this.setState({
        clips: { ...clips, [MY_CLIP]: { ...post, reviews: [{ ...post.reviews[0], comebacks: [line] }] } }, clipOkays: { ...this.state.clipOkays, [MY_CLIP + "/" + line.who]: this.state.clipOkays[MY_CLIP + "/" + line.who] || "yes" },
        starting: { ...starting, step: "done" }, notifs: [{ k: "n" + Date.now(), kind: "clips", icon: "mic", who: line.who, text: name + " finished your clip", sub: "just now · " + post.dish, go: "clip:" + MY_CLIP }, ...this.state.notifs]
      });
      this.toast(name + " finished your clip");
      if (this.top().s === "start-clip") this.showClip();
    },
    showClip() {
      this.back();
      this.setStarting({ step: "done", text: "", typing: false });
      this.openShare(MY_CLIP, "me");
    },
    changeClip(step) {
      if (this.state.share && this.state.share.saving) return;
      this.back();
      this.setStarting({ step, text: "", typing: false });
      this.go({ s: "start-clip" });
    },
    setWords(i, text) {
      const post = this.state.clips[MY_CLIP], [review] = post.reviews;
      this.setClip(MY_CLIP, { ...post, reviews: [i ? { ...review, comebacks: review.comebacks.map((c, j) => (j === i - 1 ? { ...c, text } : c)) } : { ...review, text }] });
    },
    typedLine(text, say) {
      if (text.trim().length < TYPED_MIN) return this.toast("Type a little more · at least 3 letters");
      say({ kind: "typed", text: text.trim(), dur: "" });
    },
    leaveStartClip() {
      const { step } = this.state.starting;
      if (step === "say") return this.setStarting({ step: "pick" });
      if (step === "send") return this.setStarting({ step: this.state.starting.sent.length ? "wait" : "say" });
      if (step === "last" || step === "words") return this.showClip();
      this.back();
    },
    openFinishClip(id) {
      const ask = this.state.clipsToFinish.find((c) => c.id === id);
      this.go({ s: "finish-clip", id });
      this.setState({ answering: { ...ANSWER } });
      this._next = setTimeout(() => this.hearClipAsk(ask), 500);
    },
    hearClipAsk(ask) {
      this.stopPlay();
      this.setState({ play: { clipAsk: true, who: ask.from, text: ask.line } });
      this._next = setTimeout(() => this.stopPlay(), this.say(ask.line, ask.from) + 500);
    },
    setAnswering(patch) { this.setState({ answering: { ...this.state.answering, ...patch } }); },
    finishClip(line) {
      const { id } = this.top(), { clipsToFinish, clipOkays, clips, answering } = this.state, ask = clipsToFinish.find((c) => c.id === id);
      const post = photoPost(id, ask.from, { photo: imageOf(ask.photo), food: ask.food, name: ask.dish }, { who: ask.from, kind: "typed", text: ask.line, dur: "", comebacks: [{ who: "me", ...line }] });
      this.setState({ clips: { ...clips, [id]: post }, clipOkays: { ...clipOkays, [id + "/" + ask.from]: "yes", [id + "/me"]: answering.doodle ? "doodle" : "yes" }, clipsToFinish: clipsToFinish.filter((c) => c.id !== id), answering: null });
      this.back();
      this.openShare(id, ask.from);
      this.toast("Sent back to " + ask.from + " · you both have the clip");
    }
  },

  vals({ s, self, t, play, headOf }) {
    const c = s.starting || START, { step } = c, post = s.clips[MY_CLIP], [mine] = post ? post.reviews : [], theirs = mine && mine.comebacks[0], id = t.id;
    const food = { id: MY_CLIP + c.name.length, food: c.food }, friends = s.friends.filter((who) => !s.blocked[who] && PEOPLE[who].inClips !== false);
    const ask = t.s === "finish-clip" ? s.clipsToFinish.find((x) => x.id === id) : null, a = s.answering || ANSWER, talking = !!(play && play.clipAsk);
    const onClip = t.s === "share" ? t.id : null;
    return {
      scrStart: t.s === "start-clip", startTitle: TITLES[step] || "", startBack: () => self.leaveStartClip(), openStartClip: () => self.openStartClip(),
      startPick: step === "pick", startSay: step === "say", startLast: step === "last", startWords: step === "words", startSend: step === "send", startWait: step === "wait",
      startTalk: step === "say" || step === "last", startScene: step !== "pick" && step !== "send",
      startFile: (e) => self.pickPhoto(e), startDemo: () => self.setStarting({ photo: PHOTO, food: "croffles", step: "say" }),
      startPhoto: c.photo, startHead: headOf("me"), startFriend: headOf(friends[0] || "jennah"), startDoodle: !!s.me.doodle && step === "say", startFace: () => self.openFace(),
      startName: c.name, startNameMax: NAME_MAX, onStartName: (e) => self.setStarting({ name: e.target.value.slice(0, NAME_MAX) }),
      startIdeas: startersFor(food, c.moreLines).map(({ label, text }) => ({ label, text, pick: () => self.setStarting({ typing: true, text }) })), startMore: () => self.setStarting({ moreLines: c.moreLines + 1 }),
      startTyping: c.typing, startHolding: !c.typing, startText: c.text, startMax: TYPED_MAX, onStartText: (e) => self.setStarting({ text: e.target.value.slice(0, TYPED_MAX) }),
      startAa: () => self.setStarting({ typing: !c.typing }), startPost: () => self.typedLine(c.text, (line) => self.sayToFood(line)), startHold: (e) => self.startRec(MY_CLIP, e), startSayLabel: step === "last" ? "Say it" : "Next",
      startSaid: mine ? mine.text : "", startTheirHead: headOf(theirs ? theirs.who : c.sent[c.sent.length - 1] || "jennah"), startTheirSaid: theirs ? theirs.text : "",
      startFriends: friends.filter((who) => !c.sent.includes(who)).map((who) => ({ head: headOf(who), name: PEOPLE[who].name, rest: PEOPLE[who].rest, send: () => self.sendClipTo(who) })), startHasFriends: friends.length > 0, startText1: () => self.textClip(), startTextCls: friends.length ? "btn ghost" : "btn",
      startWaitLine: "Sent to " + c.sent.join(" and ") + ".", startSomeoneElse: () => self.setStarting({ step: "send" }), startLeave: () => self.root("feed"),
      startLines: step === "words" ? [mine, ...mine.comebacks].flatMap((line, i) => (line.who === "me" ? [{ text: line.text, set: (e) => self.setWords(i, e.target.value.slice(0, TYPED_MAX)) }] : [])) : [], startFixed: () => self.showClip(),
      clipIsMine: onClip === MY_CLIP, clipLastWord: () => self.changeClip("last"), clipLastLabel: mine && mine.comebacks.length > 1 ? "New last word" : "Get the last word", clipFix: () => self.changeClip("words"),

      scrFinish: !!ask, finishWho: ask ? ask.from : "", finishDish: ask ? ask.dish : "", finishPhoto: ask ? imageOf(ask.photo) : "", finishLine: ask ? ask.line : "",
      finishHead: ask ? headOf(ask.from, talking) : null, finishMe: headOf(a.doodle ? "guest" : "me"), finishHear: () => (talking ? self.stopPlay() : self.hearClipAsk(ask)),
      finishDoodleText: a.doodle ? "You're a doodle in this one" : "Your real face is in this one", finishFlip: () => self.setAnswering({ doodle: !a.doodle }), finishFlipText: a.doodle ? "Use my face" : "Be a doodle",
      finishIdeas: SAY.comebackStarters.map((text) => ({ text, pick: () => self.setAnswering({ typing: true, text }) })),
      finishTyping: a.typing, finishHolding: !a.typing, finishText: a.text, onFinishText: (e) => self.setAnswering({ text: e.target.value.slice(0, TYPED_MAX) }), finishAa: () => self.setAnswering({ typing: !a.typing }),
      finishHold: (e) => self.startRec(id, e), finishSend: () => self.typedLine(a.text, (line) => self.finishClip(line))
    };
  }
};
