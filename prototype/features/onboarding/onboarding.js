import { PEOPLE, ITEMS } from "../../shared/data.js";
import { ART, PANCAKES, faceImg } from "../../shared/assets.js";
import { newcomerState } from "../../shared/state.js";
import { ageFrom, birthdayCheck, birthdayFields, EMPTY_BIRTHDAY, MIN_AGE } from "../../shared/birthday.js";
import { ageBlocks, blockAge, clearAgeBlocks } from "../../shared/age-block.js";
import { startSelfie, stopSelfie, nextSnap, selfieView, shotLine } from "../../shared/selfie.js";
import { CLIP, drawClip, preloadClip } from "../../shared/clip-canvas.js";
import { groupLink, copy, JOIN_DEMO } from "../friends/friends.js";
import { SOUNDS, startMic, stopMic, playSound, forgetSounds, gibberishVoice } from "../../shared/gibberish.js";

const MAX_HOLD_MS = 1500;
const SAMPLE = "hi! welcome to my kitchen, you have to try the croffle";
const REST_MAX = 24, FREE_HATS = 6;
const HELLO_TAIL_MS = 700, HELLO_MS = 3000, JOIN_MS = 5000;
const HELLO = { who: "jennah", text: "ok who hurt these pancakes?? 10/10!" }, HELLO_WAIT_MS = 600, HELLO_REST_MS = 900;
const SOUNDS_WAIT_MS = 1600, ASK_SOUNDS_ON = ["feed", "dish"];
const myFace = (open) => faceImg("kori", open);
const WIDGET_STEPS = ["Hold an empty spot on your home screen", "Tap Edit, then Add Widget", "Search MenYou and start with the small one"];
const firstName = () => PEOPLE.me.name[0].toUpperCase() + PEOPLE.me.name.slice(1);
const nameIdeas = () => ["Kitchen", "Diner", "Midnight Snacks", "Table"].map((x) => firstName() + "'s " + x);
const welcomeLine = (rest) => "welcome to " + rest.toLowerCase() + "! pull up a chair.";

export default {
  methods: {
    startNewcomer(joining = false) {
      this.stopAll();
      forgetSounds("me");
      this.setState({ ...newcomerState(), joining: joining ? "yes" : null });
      if (this.state.ageBlock.signup) return this.setState({ route: [{ s: "too-young" }] });
      this.setState({ hello: "wait" });
      this._next = setTimeout(() => this.playHello(), HELLO_WAIT_MS);
    },
    playHello() {
      this.stopPlay();
      this.setState({ hello: "talk", play: { greet: "hello", ...HELLO } });
      const ms = this.say(HELLO.text, HELLO.who);
      this._next = setTimeout(() => this.endHello(), ms + HELLO_REST_MS);
    },
    endHello() {
      this.stopPlay();
      this.setState({ hello: "done" });
    },
    unblockAge() {
      clearAgeBlocks();
      this.startNewcomer();
    },
    getStarted() {
      if (this.state.onb) return this.go({ s: "onb-name" });
      this.setState({ birthday: EMPTY_BIRTHDAY, birthdaySure: false });
      this._startedAt = Date.now();
      this.go({ s: "onb-birthday" });
    },
    checkBirthday() {
      if (ageFrom(this.state.birthday) === null) return this.toast("Check that date");
      this.setState({ birthdaySure: true });
    },
    signIn() {
      const age = ageFrom(this.state.birthday);
      if (age === null) return this.toast("Check that date");
      this.setState({ birthday: EMPTY_BIRTHDAY, birthdaySure: false });
      if (age < MIN_AGE) {
        blockAge("signup");
        this.setState({ ageBlock: ageBlocks(), route: [{ s: "too-young" }] });
        return;
      }
      this.setState({ onb: { startedAt: this._startedAt || Date.now(), tookS: 0, contacts: false }, route: [{ s: "onb-welcome" }, { s: "onb-name" }] });
    },
    leaveName() {
      if (!this.state.me.rest.trim()) this.setState({ me: { ...this.state.me, rest: nameIdeas()[0] } });
      this.back();
    },
    keepName() {
      const rest = this.state.me.rest.trim();
      if (!rest) return this.toast("Give your restaurant a name");
      this.setState({ me: { ...this.state.me, rest } });
      if (this.state.onb) return this.openFace();
      this.back();
      this.toast("New sign's up");
    },
    openFace() {
      this.go({ s: "face" });
      this.startFace();
    },
    startFace() {
      this.setState({ selfie: { step: "ready" } });
      startSelfie("selfie", () => this.top().s === "face");
    },
    snapFace() {
      this.setState({ selfie: nextSnap(this.state.selfie, "selfie", myFace) });
    },
    leaveFace() {
      stopSelfie();
      this.back();
    },
    keepFace() {
      const { c, o, doodle } = this.state.selfie;
      this.setState({ me: { ...this.state.me, c, o, doodle: !!doodle } });
      if (this.state.onb) return this.openShop();
      this.back();
      this.toast(doodle ? "Doodle chef on" : "New face, same chef");
    },
    askForSounds() {
      clearTimeout(this._soundsT);
      this._soundsT = setTimeout(() => {
        const { voice, soundsAsked, sheet, rec } = this.state;
        if (voice.sounds || soundsAsked || sheet || rec || !ASK_SOUNDS_ON.includes(this.top().s)) return;
        this.setState({ sheet: "sounds", soundsAsked: true });
      }, SOUNDS_WAIT_MS);
    },
    openTeach(reviewOf = null) {
      this.go({ s: "teach" });
      this.setState({ soundsAsked: true, teach: { got: SOUNDS.map(() => false), hold: null, reviewOf } });
    },
    async teachDown(i) {
      const t = this.state.teach;
      if (!t || t.hold !== null) return;
      this.stopPlay();
      this.setState({ teach: { ...t, hold: i } });
      this._teachUp = () => this.teachUp();
      addEventListener("pointerup", this._teachUp, { once: true });
      clearTimeout(this._teachT);
      this._teachT = setTimeout(() => this.teachUp(), MAX_HOLD_MS);
      try { await startMic(); this._micLive = true; } catch (e) { this._micLive = false; }
    },
    async teachUp() {
      const t = this.state.teach;
      if (!t || t.hold === null) return;
      clearTimeout(this._teachT);
      removeEventListener("pointerup", this._teachUp);
      const i = t.hold, real = this._micLive && (await stopMic("me", i));
      if (!real && !this._warnedMic) { this._warnedMic = true; this.toast("No mic here · using a stand-in sound"); }
      const got = t.got.map((g, j) => g || j === i);
      this.setState({ teach: { ...t, got, hold: null } });
      playSound("me", i, gibberishVoice("me", this.state.voice).f0);
    },
    finishTeach() {
      const { got, reviewOf } = this.state.teach, all = got.every(Boolean);
      this.stopPlay();
      if (!all) forgetSounds("me");
      this.setState({ voice: { ...this.state.voice, sounds: all ? SOUNDS.length : 0 } });
      this.back();
      if (reviewOf) this.openType(reviewOf);
      this.toast(all ? "Your chef talks like you now" : "Using the house voice · record yours anytime in settings");
    },
    openShop() {
      const tookS = Math.round((Date.now() - this.state.onb.startedAt) / 1000);
      this.go({ s: "onb-open" });
      this.setState({ onb: { ...this.state.onb, tookS } });
      this._helloFile = null;
      this._next = setTimeout(() => this.recordHello(), 600);
    },
    sayWelcome() {
      const text = welcomeLine(this.state.me.rest);
      this.stopPlay();
      this.setState({ play: { greet: "onb", who: "me", text } });
      const ms = this.say(text, "me");
      this.setState({ play: { ...this.state.play, ms, startedAt: Date.now() } });
      return new Promise((done) => {
        this._next = setTimeout(() => { this.setState({ play: null }); done(); }, ms + HELLO_TAIL_MS);
      });
    },
    async recordHello() {
      const canvas = Object.assign(document.createElement("canvas"), { width: CLIP.w, height: CLIP.h });
      let on = true;
      const paint = () => {
        const v = this._helloView;
        if (v) drawClip(canvas, { ...v, elapsed: v.startedAt ? Date.now() - v.startedAt : null });
        if (on) requestAnimationFrame(paint);
      };
      paint();
      this._helloFile = this.recordClip(canvas, "chef", () => this.sayWelcome());
      await this._helloFile;
      on = false;
    },
    async sendHello() {
      if (this.state.onb.sending) return;
      this.setState({ onb: { ...this.state.onb, sending: true } });
      const file = await (this._helloFile || this.recordHello().then(() => this._helloFile)), link = groupLink(this.state.groups[0]);
      if (!this.state.onb) return;
      this.setState({ onb: { ...this.state.onb, sending: false, sent: true } });
      copy("https://" + link);
      if (!file) return this.toast("This browser can't make videos · your link is copied");
      await this.handOver(file, { text: "come eat with me on MenYou https://" + link, done: "Video saved, link copied · drop both in the chat" });
    },
    snapFirst() {
      this.finishOnboarding();
      this.openCam();
    },
    roastFirst() {
      this.finishOnboarding();
      this.openStartClip();
    },
    finishOnboarding() {
      this.root("feed");
      if (this.state.joining) {
        this.setState({ joining: "waiting" });
        this._joinT = setTimeout(() => this.letIn(), JOIN_MS);
      }
      this.setState({ onb: null, teach: null, selfie: null });
    }
  },

  vals({ s, self, t: at, V, play, hatFill, headOf, decorate }) {
    const t = s.teach || { got: SOUNDS.map(() => false), hold: null };
    const n = t.got.filter(Boolean).length, hearing = !!(play && play.greet === "teach");
    const selfie = s.selfie || { step: "ready" }, first = !!s.onb, talking = !!(play && play.greet === "onb");
    const helloing = !!(play && play.greet === "hello"), met = s.hello === "done", myHat = ITEMS.hats.find((h) => h[0] === s.hat);
    const me = s.me, demo = s.posts.find((p) => p.demo);
    self._helloView = at.s === "onb-open" && demo ? {
      look: decorate(demo), heads: [headOf("me", talking)], dish: me.rest, by: "come eat with me", text: welcomeLine(me.rest), ms: (talking && play.ms) || HELLO_MS, startedAt: talking ? play.startedAt : null
    } : null;
    if (self._helloView) preloadClip(self._helloView.look, self._helloView.heads);
    return {
      onbSend: () => self.sendHello(), onbSendLabel: s.onb && s.onb.sending ? "One second…" : s.onb && s.onb.sent ? "Send it again" : "Send it to the group chat", onbSendCls: s.onb && s.onb.sent ? "btn ghost" : "btn", onbNextCls: s.onb && s.onb.sent ? "btn" : "btn ghost",
      onbSnap: () => self.snapFirst(), onbRoast: () => self.roastFirst(), onbJoining: !!s.joining, onbJoinLine: JOIN_DEMO + " sent you a group link",
      onbWelcome: at.s === "onb-welcome", onbBirthday: at.s === "onb-birthday", onbTooYoung: at.s === "too-young", onbDrawnHead: { face: ART.chef_closed, openFace: ART.chef_open, hat: hatFill },
      ageAsking: !s.birthdaySure, ageChecking: s.birthdaySure, ageTitle: s.birthdaySure ? "Did we get that right?" : "When's your birthday?", ageCheck: birthdayCheck(s.birthday || EMPTY_BIRTHDAY),
      ageNext: () => self.checkBirthday(), ageFix: () => self.setState({ birthdaySure: false }), ageBack: () => (s.birthdaySure ? self.setState({ birthdaySure: false }) : self.back()),
      onbStart: () => self.getStarted(), birthdayFields: birthdayFields(s.birthday || EMPTY_BIRTHDAY, (birthday) => self.setState({ birthday })), onbName: at.s === "onb-name", onbOpen: at.s === "onb-open",
      onbInvite: at.s === "onb-invite", onbWidget: at.s === "onb-widget", onbFace: at.s === "face",
      onbBack: () => (at.s === "face" ? self.leaveFace() : at.s === "onb-name" ? self.leaveName() : self.back()),
      onbBlob: ART.blob_mango, onbDish: demo ? demo.img : PANCAKES, onbDishName: demo ? demo.dish : "", onbAwning: ART["aw_" + PEOPLE.me.aw], onbWindow: ART.win,
      helloHead: headOf(HELLO.who, helloing), helloIn: s.hello !== "wait", helloCss: met ? "transform:none" : "transform:translate(106px,58px) scale(1.7) rotate(10deg)",
      helloSays: helloing || met, helloLine: HELLO.text, helloDone: met, helloSkip: () => (met ? self.playHello() : self.endHello()),
      onbHeads: [["adil", 206, 104, 8], ["mahdy", 82, 178, 4]].map(([who, x, y, rot]) => ({
        head: headOf(who), css: `position:absolute;left:${x}px;top:${y}px;transform:rotate(${rot}deg)`
      })),
      onbSignIn: () => self.signIn(),
      onbRest: me.rest, onbRestMax: REST_MAX, onbSign: me.rest.trim() || "Your restaurant",
      onbType: (e) => self.setState({ me: { ...me, rest: e.target.value.slice(0, REST_MAX) } }),
      onbIdeas: nameIdeas().map((idea) => {
        const on = me.rest === idea;
        return { t: idea, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", pick: () => self.setState({ me: { ...me, rest: idea } }) };
      }),
      onbNamed: () => self.keepName(), onbNamedLabel: first ? "Next: your face" : "Save", onbNameCount: first ? "1 of 2" : "",

      faceTitle: selfie.step === "got" ? (selfie.doodle ? "Your chef for now" : "That's your chef") : "Now your face", faceCount: first ? "2 of 2" : "",
      faceLive: ["ready", "open"].includes(selfie.step), faceOff: selfie.step === "off", faceGot: selfie.step === "got",
      faceView: selfieView("selfie", selfie, myFace), faceShot: shotLine(selfie),
      facePlain: ART.chef_closed, faceMine: selfie.c || PEOPLE.me.c,
      faceSnap: () => self.snapFace(),
      faceNoCam: () => { stopSelfie(); self.setState({ selfie: { step: "off" } }); },
      faceSettings: () => { self.startFace(); self.toast("Demo · iPhone Settings opens here, then the camera comes back"); },
      faceDrawn: () => { stopSelfie(); self.setState({ selfie: { step: "got", c: ART.chef_closed, o: ART.chef_open, doodle: true } }); },
      faceAgain: () => self.startFace(),
      faceKeep: () => self.keepFace(), faceKeepLabel: selfie.doodle ? "Use the doodle for now" : "Keep it", faceAgainLabel: selfie.doodle ? "Snap my face instead" : "Retake", faceHello: selfie.doodle ? "hello, doodle" : "hello, chef",
      faceHatGiven: first, faceHatPick: !first, faceHatName: myHat[1],
      faceHats: ITEMS.hats.slice(0, FREE_HATS).map((h) => ({ name: h[1], color: h[3], bd: s.hat === h[0] ? "#1A1A1A" : "#EBEBEB", pick: () => self.setState({ hat: h[0] }) })),

      onbTalking: talking, onbLine: talking ? play.text : "", onbTalkFace: talking && V.open ? PEOPLE.me.o : PEOPLE.me.c, onbTalkScale: talking && V.on ? 1.12 : 1,
      onbTalkSub: s.onb && s.onb.tookS && s.onb.tookS <= 60 ? "Open in " + s.onb.tookS + " seconds. This is the house voice for now." : "This is the house voice for now.",
      onbReplay: () => (talking ? self.stopPlay() : self.sayWelcome()), onbReplayLabel: talking ? "Stop" : "▶ Say it again",
      onbToInvite: () => self.go({ s: "onb-invite" }), onbToWidget: () => self.go({ s: "onb-widget" }), onbFinish: () => self.finishOnboarding(),
      onbAskContacts: !!s.onb && !s.onb.contacts, onbHasContacts: !!s.onb && s.onb.contacts,
      onbFindContacts: () => self.setState({ onb: { ...s.onb, contacts: true } }),
      onbInviteLabel: Object.values(s.requested).some(Boolean) || s.friends.length ? "Next" : "Later",
      onbWidgetSteps: WIDGET_STEPS.map((step, i) => ({ n: i + 1, t: step })),

      sheetSounds: s.sheet === "sounds", soundsHead: headOf("me"), soundsYes: () => self.openTeach(),
      ageUnblock: () => self.unblockAge(), ageLeave: () => self.reset(),

      scrTeach: at.s === "teach",
      teachBack: () => self.back(),
      teachCount: n + " of " + SOUNDS.length, teachForReview: !!t.reviewOf, teachWhy: !t.reviewOf,
      teachTiles: SOUNDS.map((snd, i) => {
        const rec = t.hold === i, has = t.got[i];
        return {
          snd, down: () => self.teachDown(i),
          bg: rec ? "#1A1A1A" : "#FFF", fg: rec ? "#FFF" : has ? "#1A1A1A" : "#9A9A9A",
          bd: rec || has ? "1.6px solid #1A1A1A" : "1.2px dashed #D0D0D0", sub: rec ? "● listening" : has ? "✓ got it" : "hold"
        };
      }),
      teachFace: hearing && V.open ? PEOPLE.me.o : PEOPLE.me.c, teachHat: hatFill,
      teachScale: hearing && V.on ? 1.12 : 1,
      teachBubble: hearing ? play.text : t.hold !== null ? "say “" + SOUNDS[t.hold] + "”" : "teach me to talk!",
      teachHear: () => {
        if (hearing) return self.stopPlay();
        if (!n) return self.toast("Record a sound first");
        self.setState({ play: { greet: "teach", who: "me", text: SAMPLE } });
        const ms = self.say(SAMPLE, "me");
        clearTimeout(self._next);
        self._next = setTimeout(() => self.setState({ play: null }), ms + 400);
      },
      teachHearLabel: hearing ? "Stop" : "Hear my gibberish",
      teachDoneLabel: n === SOUNDS.length ? (t.reviewOf ? "Done · back to my roast" : "Done") : t.reviewOf ? "Not now · use the house voice" : "Skip · use the house voice",
      teachDone: () => self.finishTeach()
    };
  }
};
