import { PEOPLE, ITEMS } from "../../shared/data.js";
import { ART, DISH, faceImg } from "../../shared/assets.js";
import { newcomerState } from "../../shared/state.js";
import { startSelfie, stopSelfie, snapSelfie } from "../../shared/selfie.js";
import { SOUNDS, startMic, stopMic, playSound, forgetSounds, gibberishVoice } from "../../shared/gibberish.js";

const MAX_HOLD_MS = 1500;
const SAMPLE = "hi! welcome to my kitchen, you have to try the croffle";
const REST_MAX = 24, FREE_HATS = 6;
const CLOSED_MS = 900, OPEN_MS = 1500;
const CUES = { ready: "look right here", closed: "mouth closed", open: "now say ahh!" };
const WIDGET_STEPS = ["Hold an empty spot on your home screen", "Tap Edit, then Add Widget", "Search MenYou and pick the big one"];
const firstName = () => PEOPLE.me.name[0].toUpperCase() + PEOPLE.me.name.slice(1);
const nameIdeas = () => ["Kitchen", "Diner", "Midnight Snacks", "Table"].map((x) => firstName() + "'s " + x);
const welcomeLine = (rest) => "welcome to " + rest.toLowerCase() + "! pull up a chair.";

export default {
  methods: {
    startNewcomer() {
      this.stopAll();
      forgetSounds("me");
      this.setState(newcomerState());
    },
    signIn() {
      this.setState({ onb: { startedAt: Date.now(), tookS: 0, contacts: false } });
      this.go({ s: "onb-name" });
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
      if (this.state.selfie.step !== "ready") return;
      const shots = {};
      this.setState({ selfie: { step: "closed" } });
      clearTimeout(this._faceT);
      this._faceT = setTimeout(() => {
        shots.c = snapSelfie("selfie") || faceImg("kori", false);
        this.setState({ selfie: { step: "open" } });
        this._faceT = setTimeout(() => {
          shots.o = snapSelfie("selfie") || faceImg("kori", true);
          stopSelfie();
          this.setState({ selfie: { step: "got", ...shots } });
        }, OPEN_MS);
      }, CLOSED_MS);
    },
    leaveFace() {
      clearTimeout(this._faceT);
      stopSelfie();
      this.back();
    },
    keepFace() {
      const { c, o } = this.state.selfie;
      this.setState({ me: { ...this.state.me, c, o } });
      if (this.state.onb) return this.openTeach();
      this.back();
      this.toast("New face, same chef");
    },
    openTeach() {
      this.go({ s: "teach" });
      this.setState({ teach: { got: SOUNDS.map(() => false), hold: null } });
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
      this.setState({ teach: { got, hold: null } });
      playSound("me", i, gibberishVoice("me", this.state.voice).f0);
    },
    finishTeach() {
      const all = this.state.teach.got.every(Boolean);
      this.stopPlay();
      if (!all) forgetSounds("me");
      this.setState({ voice: { ...this.state.voice, sounds: all ? SOUNDS.length : 0 } });
      if (this.state.onb) return this.openShop();
      this.back();
      this.toast(all ? "Your chef talks like you now" : "Using the house gibberish · record anytime in settings");
    },
    openShop() {
      const tookS = Math.round((Date.now() - this.state.onb.startedAt) / 1000);
      this.go({ s: "onb-open" });
      this.setState({ onb: { ...this.state.onb, tookS } });
      this._next = setTimeout(() => this.sayWelcome(), 600);
    },
    sayWelcome() {
      const text = welcomeLine(this.state.me.rest);
      this.stopPlay();
      this.setState({ play: { greet: "onb", who: "me", text } });
      const ms = this.say(text, "me");
      this._next = setTimeout(() => this.setState({ play: null }), ms + 1200);
    },
    finishOnboarding() {
      this.root("feed");
      this.setState({ onb: null, teach: null, selfie: null });
    }
  },

  vals({ s, self, t: at, V, play, hatFill }) {
    const t = s.teach || { got: SOUNDS.map(() => false), hold: null };
    const n = t.got.filter(Boolean).length, hearing = !!(play && play.greet === "teach");
    const selfie = s.selfie || { step: "ready" }, first = !!s.onb, talking = !!(play && play.greet === "onb");
    const me = s.me, demo = s.posts.find((p) => p.demo);
    return {
      onbWelcome: at.s === "onb-welcome", onbName: at.s === "onb-name", onbOpen: at.s === "onb-open",
      onbInvite: at.s === "onb-invite", onbWidget: at.s === "onb-widget", onbFace: at.s === "face",
      onbBack: () => (at.s === "face" ? self.leaveFace() : at.s === "onb-name" ? self.leaveName() : self.back()),
      onbBlob: ART.blob_mango, onbDish: demo ? demo.img : DISH.pancakes, onbDishName: demo ? demo.dish : "", onbAwning: ART["aw_" + PEOPLE.me.aw], onbWindow: ART.win,
      onbHeads: [["jennah", 34, 60, -10], ["adil", 206, 104, 8], ["mahdy", 82, 178, 4]].map(([who, x, y, rot]) => ({
        face: faceImg(who, who === "jennah"), hat: PEOPLE[who].hat, css: `position:absolute;left:${x}px;top:${y}px;transform:rotate(${rot}deg)`
      })),
      onbSignIn: () => self.signIn(),
      onbRest: me.rest, onbRestMax: REST_MAX, onbSign: me.rest.trim() || "Your restaurant",
      onbType: (e) => self.setState({ me: { ...me, rest: e.target.value.slice(0, REST_MAX) } }),
      onbIdeas: nameIdeas().map((idea) => {
        const on = me.rest === idea;
        return { t: idea, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", pick: () => self.setState({ me: { ...me, rest: idea } }) };
      }),
      onbNamed: () => self.keepName(), onbNamedLabel: first ? "Next: your face" : "Save", onbNameCount: first ? "1 of 3" : "",

      faceTitle: selfie.step === "got" ? "That's your chef" : "Snap your face", faceCount: first ? "2 of 3" : "",
      faceLive: ["ready", "closed", "open"].includes(selfie.step), faceOff: selfie.step === "off", faceGot: selfie.step === "got",
      faceStandIn: faceImg("kori", selfie.step === "open"), faceCue: CUES[selfie.step] || "",
      faceDash: selfie.step === "ready" ? "7 7" : "none", faceFlash: selfie.step === "open", faceShutterOp: selfie.step === "ready" ? 1 : 0.3,
      facePlain: ART.chef_closed, faceMine: selfie.c || PEOPLE.me.c,
      faceSnap: () => self.snapFace(),
      faceNoCam: () => { clearTimeout(self._faceT); stopSelfie(); self.setState({ selfie: { step: "off" } }); },
      faceSettings: () => { self.startFace(); self.toast("Demo · iPhone Settings opens here, then the camera comes back"); },
      faceDrawn: () => { self.setState({ selfie: { step: "got", c: ART.chef_closed, o: ART.chef_open } }); },
      faceAgain: () => self.startFace(),
      faceKeep: () => self.keepFace(), faceKeepLabel: first ? "Next: teach it to talk" : "Keep this face",
      faceHats: ITEMS.hats.slice(0, FREE_HATS).map((h) => ({ name: h[1], color: h[3], bd: s.hat === h[0] ? "#1A1A1A" : "#EBEBEB", pick: () => self.setState({ hat: h[0] }) })),

      onbTalking: talking, onbLine: talking ? play.text : "", onbTalkFace: talking && V.open ? PEOPLE.me.o : PEOPLE.me.c, onbTalkScale: talking && V.on ? 1.12 : 1,
      onbTalkSub: s.onb && s.onb.tookS && s.onb.tookS <= 60 ? "Open in " + s.onb.tookS + " seconds. This is how you'll pop out of your friends' plates." : "This is how you'll pop out of your friends' plates.",
      onbReplay: () => (talking ? self.stopPlay() : self.sayWelcome()), onbReplayLabel: talking ? "Stop" : "▶ Say it again",
      onbToInvite: () => self.go({ s: "onb-invite" }), onbToWidget: () => self.go({ s: "onb-widget" }), onbFinish: () => self.finishOnboarding(),
      onbAskContacts: !!s.onb && !s.onb.contacts, onbHasContacts: !!s.onb && s.onb.contacts,
      onbFindContacts: () => self.setState({ onb: { ...s.onb, contacts: true } }),
      onbInviteLabel: Object.keys(s.requested).length ? "Next" : "Later",
      onbWidgetSteps: WIDGET_STEPS.map((step, i) => ({ n: i + 1, t: step })),

      scrTeach: at.s === "teach",
      teachBack: () => self.back(),
      teachCount: first ? "3 of 3" : n + " of 8",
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
      teachDoneLabel: n === 8 ? (first ? "Done · let it talk" : "Done") : "Skip · use the house gibberish",
      teachDone: () => self.finishTeach()
    };
  }
};
