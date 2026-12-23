import { PEOPLE, isGuest } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { headFor } from "../../shared/context.js";

const HOUSE_VOICE = "guest", ALWAYS_REAL = ["founders"], DOODLE_HAT = "#E9E7E2", ANSWER_MS = 5000;
const STATES = { real: "your real face", doodle: "a doodle for now", out: "left out" };
const placeId = (place) => (typeof place === "string" ? place : place.id);
const doodle = (open) => (open ? ART.chef_open : ART.chef_closed);

export default {
  methods: {
    clipFace(place, who) {
      if (ALWAYS_REAL.includes(who) || isGuest(who)) return "real";
      if (this.state.blocked[who] || PEOPLE[who].inClips === false) return "out";
      const okay = who === "me" ? this.state.clipOkays[placeId(place) + "/me"] || "yes" : this.state.clipOkays[placeId(place) + "/" + who];
      return okay === "yes" ? "real" : okay === "no" ? "out" : "doodle";
    },
    clipHead(place, who, talking) {
      const head = headFor(this, who, talking);
      if (this.clipFace(place, who) !== "doodle") return head;
      return { ...head, who: null, face: doodle(talking && this.state.v.open), openFace: doodle(true), hat: DOODLE_HAT };
    },
    clipName(place, who) {
      return this.clipFace(place, who) === "doodle" ? "a friend" : PEOPLE[who].name;
    },
    clipSay(place, who, { text, kind, recording }) {
      return this.clipFace(place, who) === "doodle" ? this.say(text, HOUSE_VOICE, "typed") : this.say(text, who, kind, recording);
    },
    askForFaces(place, whos) {
      const id = placeId(place), asked = [...new Set(whos)].filter((who) => this.clipFace(place, who) === "doodle" && !this.state.clipOkays[id + "/" + who]);
      if (!asked.length) return;
      this.setState({ clipOkays: { ...this.state.clipOkays, ...Object.fromEntries(asked.map((who) => [id + "/" + who, "asked"])) } });
      clearTimeout(this._okayT);
      this._okayT = setTimeout(() => this.friendOkays(id, asked[0]), ANSWER_MS);
    },
    friendOkays(id, who) {
      const post = this.state.posts.find((p) => p.id === id);
      this.setState({
        clipOkays: { ...this.state.clipOkays, [id + "/" + who]: "yes" },
        notifs: [{ k: "n" + Date.now(), kind: "clips", icon: "mic", who, text: who + " okayed their real face", sub: post ? post.dish + " · share the clip again with it" : "share your clip again with it", go: post ? "dish:" + id : "you:me" }, ...this.state.notifs]
      });
      this.toast(who + " okayed their real face");
    },
    openClipOkay(id) {
      this.stopPlay();
      this.setState({ sheet: "clip-okay", clipOkay: id });
    },
    hearClipOfMe(line) {
      this.stopPlay();
      this.setState({ play: { clipOkay: true, who: "me", text: line } });
      const ms = this.say(line, HOUSE_VOICE, "typed");
      this._next = setTimeout(() => this.stopPlay(), ms + 500);
    },
    answerClip(face) {
      const { clipsOfMe, clipOkay: id } = this.state, clip = clipsOfMe.find((c) => c.id === id);
      this.stopPlay();
      this.setState({ sheet: null, clipsOfMe: clipsOfMe.map((c) => (c.id === id ? { ...c, face, seen: true } : c)) });
      this.toast(face === "real" ? clip.from + " can use your real face in this one" : face === "out" ? "You're left out of this one from now on" : "You're staying a doodle");
    }
  },

  vals({ s, self, headOf, play, V }) {
    const clip = s.clipsOfMe.find((c) => c.id === s.clipOkay), post = clip && s.posts.find((p) => p.id === clip.post), mine = post && post.reviews.find((r) => r.who === "me");
    const line = mine ? mine.text : "", talking = !!(play && play.clipOkay);
    return {
      sheetClipOkay: s.sheet === "clip-okay" && !!clip, okayTitle: clip ? clip.from + " shared a clip with you in it" : "", okayDish: post ? post.dish : "", okayLine: line,
      okayDoodle: { ...headOf("me", talking), who: null, face: doodle(talking && V.open), openFace: doodle(true), hat: DOODLE_HAT }, okayReal: headOf("me"),
      okayHear: () => (talking ? self.stopPlay() : self.hearClipOfMe(line)), okayHearLabel: talking ? "■ Stop" : "▶ Hear it",
      okayYes: () => self.answerClip("real"), okayNo: () => self.answerClip("out"), okayStay: () => self.answerClip("doodle"),

      sheetClips: s.sheet === "clips", openClips: () => self.setState({ sheet: "clips" }), clipsState: s.clipsOn ? "a doodle until you say yes" : "never",
      clipsOnBg: s.clipsOn ? "#1A1A1A" : "#DADADA", clipsOnKx: s.clipsOn ? 20 : 2, clipsFlip: () => self.setState({ clipsOn: !s.clipsOn }),
      clipsOfMe: s.clipsOn ? s.clipsOfMe.map((c) => ({ head: headOf(c.from), title: s.posts.find((p) => p.id === c.post).dish, sub: "shared by " + c.from + " · " + STATES[c.face], open: () => self.openClipOkay(c.id) })) : [],
      clipsHas: s.clipsOn && s.clipsOfMe.length > 0
    };
  }
};
