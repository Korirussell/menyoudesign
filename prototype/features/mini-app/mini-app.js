import { PEOPLE, SAY } from "../../shared/data.js";
import { ART, faceImg } from "../../shared/assets.js";
import { ageGate, AGE_START } from "../../shared/age-gate.js";
import { ageBlocks } from "../../shared/age-block.js";
import { outsideView } from "../../shared/outside-view.js";
import { whyBlocked } from "../../shared/word-check.js";
import { startSelfie, stopSelfie, nextSnap, selfieView, shotLine } from "../../shared/selfie.js";
import { startMic, micLevel, takeRecording } from "../../shared/gibberish.js";
import { talk, stopFlap, followMic } from "../../runtime/talk.js";

const CAMERA = "mini-selfie", NAME_MAX = 20, TYPED_MIN = 3, TYPED_MAX = 80, MIN_MS = 1000, MAX_MS = 20000, STEP_MS = 100, SHORTEST_MS = 1800, REST_MS = 500;
const START = { step: "card", aged: false, faced: false, selfie: null, name: "", text: "", why: null, typing: false, hold: null, take: null, inClips: false, ...AGE_START };
const TITLES = { plate: "", age: "", face: "Now your face", say: "Say it to the plate", check: "Good to go?", done: "" };
const standIn = (open) => faceImg("jennah", open);
const clock = (ms) => "0:" + String(Math.max(1, Math.round(ms / 1000))).padStart(2, "0");

export default {
  methods: {
    openMiniApp(post, { onAnswer } = {}) {
      this.stopPlay();
      const fromWeb = this.top().s === "web", who = (!onAnswer && this.state.weblink && this.state.weblink.who) || this.newVisitor();
      if (!onAnswer) {
        this.makeLink(post.id);
        if (!this.state.weblink) this.setState({ weblink: { who, step: "look", name: "", text: "", why: null, aged: false, ...AGE_START } });
      }
      this._miniAnswer = onAnswer || null;
      this.setState({ sheet: null, mini: { ...START, post, who, inChat: !fromWeb, asked: !!onAnswer } });
    },
    setMini(patch) { this.setState({ mini: { ...this.state.mini, ...patch } }); },
    startMini() {
      const { post, who, asked } = this.state.mini;
      this.go({ s: "mini" });
      this.setMini({ step: !asked && this.state.links[post.id].used[who] ? "done" : "plate" });
    },
    leaveMini() {
      stopSelfie();
      if (this.top().s === "mini") this.back();
      this.setState({ mini: null });
    },
    miniBack() {
      const { step, faced } = this.state.mini;
      this.stopPlay();
      stopSelfie();
      if (step === "check") return this.setMini({ step: "say", take: null });
      if (step === "say" && faced) return this.setMini({ step: "plate" });
      if (step === "age" || step === "face" || step === "say") return this.setMini({ step: "plate" });
      this.leaveMini();
    },
    miniSpeak() {
      const { aged, faced } = this.state.mini;
      this.stopPlay();
      if (!aged) return this.setMini({ step: "age" });
      if (faced) return this.setMini({ step: "say" });
      this.setMini({ step: "face", selfie: { step: "ready" } });
      startSelfie(CAMERA, () => this.top().s === "mini" && this.state.mini.step === "face");
    },
    snapMini() {
      const selfie = nextSnap(this.state.mini.selfie, CAMERA, standIn);
      if (selfie.step !== "got") return this.setMini({ selfie });
      this.patchVisitor(this.state.mini.who, { c: selfie.c, o: selfie.o, real: true });
      this.setMini({ selfie, faced: true, step: "say" });
    },
    doodleMini() {
      stopSelfie();
      this.patchVisitor(this.state.mini.who, { c: ART.chef_closed, o: ART.chef_open, real: false });
      this.setMini({ faced: true, step: "say" });
    },
    async miniDown() {
      if (this.state.mini.hold) return;
      this.stopPlay();
      this.setMini({ hold: { ms: 0, levels: [], live: false } });
      talk(this, "v");
      this._miniUp = () => this.miniUp();
      addEventListener("pointerup", this._miniUp, { once: true });
      this._holdT = setInterval(() => this.miniTick(), STEP_MS);
      try { await startMic(); } catch (e) { return; }
      const { mini } = this.state;
      if (!mini || !mini.hold) return takeRecording();
      stopFlap(this, "v");
      this.setMini({ hold: { ...mini.hold, live: true } });
    },
    miniTick() {
      const hold = this.state.mini && this.state.mini.hold;
      if (!hold) return clearInterval(this._holdT);
      const level = hold.live ? micLevel() : 0, ms = hold.ms + STEP_MS;
      if (hold.live) followMic(this, "v", level);
      this.setMini({ hold: { ...hold, ms, levels: hold.live ? hold.levels.concat([level]) : hold.levels } });
      if (ms >= MAX_MS) this.miniUp();
    },
    async miniUp() {
      const hold = this.state.mini && this.state.mini.hold;
      clearInterval(this._holdT);
      removeEventListener("pointerup", this._miniUp);
      if (!hold) return;
      stopFlap(this, "v");
      this.setMini({ hold: null });
      this.setState({ v: { on: false, open: false } });
      const buffer = await takeRecording();
      if (hold.ms < MIN_MS) return this.toast("Hold it while you talk");
      if (this.state.mini) this.checkTake({ kind: "voice", text: SAY.mini, dur: clock(hold.ms), recording: buffer && hold.levels.length ? { buffer, levels: hold.levels, stepMs: STEP_MS } : null });
    },
    typeMini() {
      const text = this.state.mini.text.trim();
      if (text.length < TYPED_MIN) return this.toast("Say a little more · at least 3 letters");
      this.checkTake({ kind: "typed", text, dur: "" });
    },
    checkTake(take) {
      const why = whyBlocked(take.text);
      if (why) return this.setMini({ why });
      this.setMini({ take, why: null, step: "check" });
      this.playTake();
    },
    playTake() {
      const { post, who, take } = this.state.mini;
      this.stopPlay();
      this.setState({ play: { post: post.id, take: true, who, text: take.text } });
      const ms = this.say(take.text, who, take.kind, take.recording);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    sendTake() {
      const { post, who, take, name, inClips, asked } = this.state.mini;
      this.stopPlay();
      this.nameVisitor(who, name);
      if (asked || inClips) this.setState({ clipOkays: { ...this.state.clipOkays, [post.id + "/" + who]: "yes" } });
      if (asked) {
        const answer = this._miniAnswer;
        this.leaveMini();
        return answer({ who, ...take });
      }
      this.sendToCook(post.id, who, take);
      if (this.state.weblink) this.setWeblink({ step: "done" });
      this.setMini({ step: "done" });
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const m = s.mini && (s.mini.step === "card" || t.s === "mini") ? s.mini : null, step = m ? m.step : "";
    if (!m) return { scrMini: false, miniCard: false };
    const { post, who } = m, cook = PEOPLE[post.who].name, { page, rows } = outsideView(self, post, decorate), listed = s.posts.find((p) => p.id === post.id), bitten = !!listed && listed.bites.includes(who);
    const mine = !!(play && play.take), head = headOf(who, mine || !!m.hold), young = s.ageBlock.link, doodle = !s.guests[who].real, recording = !!m.hold;
    return {
      miniCard: step === "card", miniInChat: step === "card" && m.inChat, miniOpen: () => self.startMini(), miniClose: () => self.leaveMini(), miniToWeb: () => { self.leaveMini(); if (m.inChat) self.openWebPage(post.id); },
      miniPicture: { ...page, labels: [] }, miniHasWeb: !m.asked, miniLine: m.asked ? "Answer " + cook + " with your face" : "Review " + cook + "'s " + post.dish, miniChat: m.asked ? "ok say something back" : "review my plate",
      scrMini: step !== "card", miniBack: () => self.miniBack(), miniTitle: TITLES[step] || "", miniTitled: !!TITLES[step], miniHome: step === "plate" || step === "done",
      mini: mine ? { ...page, crowd: [], popHead: head } : page, miniRows: rows, miniCook: cook, miniDish: post.dish, miniHead: head,
      miniPlate: step === "plate", miniCanSay: step === "plate" && !young, miniYoung: step === "plate" && young, miniUnblock: () => self.unblockLink(),
      miniCanChomp: !!listed && !m.asked, miniChomp: () => self.chomp(post.id, who), miniChompText: bitten ? "Chomped" : "Chomp it", miniChompCss: bitten ? "background:#FFF;color:#9A9A9A;border:1.2px solid #E4E4E4" : "", miniSpeakCls: m.asked ? "btn" : "btn ghost", miniSpeak: () => self.miniSpeak(), miniSpeakLabel: m.asked ? "Answer with my face" : "Say something",
      miniAge: step === "age", miniAgeGate: ageGate(m, {
        change: (patch) => self.setMini(patch), toast: (text) => self.toast(text), passed: () => { self.setMini({ aged: true }); self.miniSpeak(); },
        tooYoung: () => { self.setMini({ step: "plate" }); self.setState({ ageBlock: ageBlocks() }); }
      }),
      miniFace: step === "face", miniFaceView: selfieView(CAMERA, m.selfie || {}, standIn), miniShot: shotLine(m.selfie || {}), miniSnap: () => self.snapMini(), miniDoodle: () => self.doodleMini(),
      miniSay: step === "say", miniTalking: step === "say" && !m.typing, miniTyping: step === "say" && m.typing, miniAa: () => self.setMini({ typing: !m.typing, why: null }), miniDown: () => self.miniDown(), miniHoldLabel: recording ? "Recording " + clock(m.hold.ms) + " · let go to hear it" : "Hold to talk",
      miniImg: post.img, miniStarters: SAY.webStarters.map((line) => ({ line, use: () => self.setMini({ typing: true, text: line, why: null }) })), miniText: m.text, miniTextMax: TYPED_MAX, onMiniText: (e) => self.setMini({ text: e.target.value.slice(0, TYPED_MAX), why: null }), miniType: () => self.typeMini(),
      miniBlocked: !!m.why, miniWhy: m.why || "",
      miniCheck: step === "check", miniName: m.name, miniNameMax: NAME_MAX, onMiniName: (e) => self.setMini({ name: e.target.value.slice(0, NAME_MAX) }), miniHear: () => (mine ? self.stopPlay() : self.playTake()), miniHearLabel: mine ? "■ Stop" : "▶ Hear it again",
      miniAskClips: step === "check" && !m.asked && !doodle, miniClipsBg: m.inClips ? "#1A1A1A" : "#DADADA", miniClipsKx: m.inClips ? 20 : 2, miniClipsFlip: () => self.setMini({ inClips: !m.inClips }), miniAskedNote: step === "check" && m.asked,
      miniSend: () => self.sendTake(), miniRedo: () => self.setMini({ step: "say", take: null }),
      miniDone: step === "done", miniDoneHead: headOf(who), miniKeep: doodle ? "Your hat comes with you, and you can snap your real face." : "Your face and your hat come with you.", miniGet: () => self.toast("Demo · the App Store opens here"), miniLeave: () => self.leaveMini()
    };
  }
};
