import { PEOPLE } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { ageBlocks, blockAge, clearAgeBlocks } from "../../shared/age-block.js";
import { startSelfie, stopSelfie, nextSnap, selfieView, shotLine } from "../../shared/selfie.js";
import { copy } from "../friends/friends.js";
import { newCode } from "../../shared/link-code.js";
import { ageFrom, birthdayCheck, birthdayFields, EMPTY_BIRTHDAY, MIN_AGE } from "../../shared/birthday.js";

const NAME_MAX = 20, TYPED_MIN = 3, TYPED_MAX = 80, POP_WAIT_MS = 500, SHORTEST_MS = 1800, REST_MS = 500;
const DOODLE_NAME = PEOPLE.guest.name;
const drawnFace = (open) => (open ? ART.chef_open : ART.chef_closed);
const addressOf = (link) => "menyou.app/d/" + (link ? link.code : "");

export default {
  methods: {
    makeLink(postId) {
      if (!this.state.links[postId]) this.setState({ links: { ...this.state.links, [postId]: { code: newCode(), sent: false } } });
    },
    openLink(postId) {
      this.stopPlay();
      this.makeLink(postId);
      this.setState({ sheet: "link", sheetPost: postId });
    },
    sendLink(post, how) {
      copy(addressOf(this.state.links[post.id]));
      this.setState({ links: { ...this.state.links, [post.id]: { ...this.state.links[post.id], sent: true } } });
      this.toast(how);
    },
    closeLink(postId) {
      this.setState({ links: { ...this.state.links, [postId]: null }, sheet: null });
      this.toast("Link turned off · the next one gets a new code");
    },
    openWebPage(postId) {
      const done = !!this.guestReviewOf(postId);
      this.makeLink(postId);
      this.go({ s: "web", id: postId });
      this.setState({ weblink: { step: done ? "done" : "listen", name: "", birthday: EMPTY_BIRTHDAY, typing: false, text: "", selfie: { step: "ready" } } });
    },
    guestReviewOf(postId) {
      const { guestWaiting, posts } = this.state;
      return guestWaiting && guestWaiting.post === postId ? guestWaiting.review : posts.find((p) => p.id === postId).reviews.find((r) => r.who === "guest");
    },
    leaveWebPage() {
      stopSelfie();
      this.back();
    },
    setWeblink(patch) { this.setState({ weblink: { ...this.state.weblink, ...patch } }); },
    askGuestAge() {
      const { name, birthday } = this.state.weblink;
      if (!name.trim()) return this.toast("Add your name first");
      if (ageFrom(birthday) === null) return this.toast("Check that date");
      this.setWeblink({ step: "check" });
    },
    checkGuest() {
      const { name, birthday } = this.state.weblink, age = ageFrom(birthday);
      if (age === null) return this.toast("Check that date");
      if (age < MIN_AGE) {
        blockAge("web");
        this.setState({ ageBlock: ageBlocks() });
        return this.setWeblink({ name: "", birthday: EMPTY_BIRTHDAY, step: "young" });
      }
      this.setState({ guest: { name: name.trim() } });
      this.setWeblink({ birthday: EMPTY_BIRTHDAY });
      this.startGuestFace();
    },
    unblockWebAge() {
      clearAgeBlocks();
      this.setState({ ageBlock: ageBlocks() });
      this.setWeblink({ step: "listen" });
    },
    startGuestFace() {
      this.setWeblink({ step: "face", selfie: { step: "ready" } });
      startSelfie("guestcam", () => this.top().s === "web" && this.state.weblink.step === "face");
    },
    snapGuest() { this.setWeblink({ selfie: nextSnap(this.state.weblink.selfie, "guestcam", drawnFace) }); },
    drawGuest() {
      stopSelfie();
      this.setWeblink({ selfie: { step: "got", c: drawnFace(false), o: drawnFace(true) } });
    },
    keepGuestFace() {
      const { c, o } = this.state.weblink.selfie;
      this.setState({ guest: { ...this.state.guest, c, o, real: true } });
      this.setWeblink({ step: "review" });
    },
    postTypedGuest() {
      const text = this.state.weblink.text.trim();
      if (text.length < TYPED_MIN) return this.toast("Type a little more · at least 3 letters");
      this.setState({ guest: { c: drawnFace(false), o: drawnFace(true), ...this.state.guest, name: this.state.weblink.name.trim() || DOODLE_NAME } });
      this.postGuestReview(this.top().id, { kind: "typed", text, dur: "" });
    },
    postGuestReview(postId, review) {
      this.setState({ guestWaiting: { post: postId, review: { who: "guest", ...review } } });
      this.setWeblink({ step: "done" });
      clearTimeout(this._next);
      this._next = setTimeout(() => { if (this.top().s === "web") this.playGuest(postId); }, POP_WAIT_MS);
    },
    playGuest(postId) {
      const r = this.guestReviewOf(postId);
      if (!r) return;
      this.stopPlay();
      this.setState({ play: { post: postId, review: "guest", who: "guest", text: r.text } });
      const ms = this.say(r.text, "guest", r.kind, r.recording);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    hearGuest(postId) {
      this.go({ s: "dish", id: postId });
      this.playGuest(postId);
    },
    okayGuest() {
      const { post, review } = this.state.guestWaiting;
      this.setState({
        guestWaiting: null, drop: { post, who: "guest" },
        posts: this.state.posts.map((p) => (p.id === post ? { ...p, reviews: p.reviews.filter((r) => r.who !== "guest").concat([review]) } : p))
      });
      this.playGuest(post);
      this.toast(this.state.guest.name + "'s on the plate · friends can hear it now");
    },
    removeGuest(postId) {
      this.stopPlay();
      const { guestWaiting, posts } = this.state;
      this.setState({
        guestWaiting: guestWaiting && guestWaiting.post === postId ? null : guestWaiting, drop: null,
        posts: posts.map((p) => (p.id === postId ? { ...p, reviews: p.reviews.filter((r) => r.who !== "guest") } : p))
      });
      this.toast("Review removed");
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const linked = s.sheet === "link" ? s.posts.find((p) => p.id === s.sheetPost) : null;
    const shown = t.s === "web" ? s.posts.find((p) => p.id === t.id) : null, w = s.weblink || {};
    const canLeave = (post, r) => r.who === "guest" || self.clipFace(post, r.who) !== "out";
    const open = shown ? shown.reviews.filter((r) => canLeave(shown, r)) : [], kept = shown ? shown.reviews.length - open.length : 0;
    const page = shown ? decorate({ ...shown, reviews: open }) : null;
    const waiting = t.s === "dish" && s.guestWaiting && s.guestWaiting.post === t.id ? s.guestWaiting : null, hearing = !!(play && play.who === "guest");
    const selfie = w.selfie || { step: "ready" }, step = shown ? w.step : "", approved = !!shown && shown.reviews.some((r) => r.who === "guest");
    return {
      guestAsks: !!waiting, guestHead: waiting ? headOf("guest") : null, guestName: waiting ? PEOPLE.guest.name : "", guestText: waiting ? waiting.review.text : "",
      guestHear: () => (hearing ? self.stopPlay() : self.playGuest(waiting.post)), guestHearLabel: hearing ? "■ Stop" : "▶ " + (waiting && waiting.review.dur ? waiting.review.dur : "typed"),
      guestOkay: () => self.okayGuest(), guestRemove: () => self.removeGuest(waiting.post),

      sheetLink: !!linked, linkAddress: linked ? addressOf(s.links[linked.id]) : "", linkImg: linked ? linked.img : "", linkDish: linked ? linked.dish : "", linkOn: !!(linked && s.links[linked.id] && s.links[linked.id].sent),
      linkPeople: linked ? linked.reviews.filter((r) => r.who !== "guest").map((r) => ({ head: headOf(r.who), name: r.who, status: self.clipFace(linked, r.who) !== "out" ? "on the page ✓" : "said no to clips · left out" })) : [],
      linkHasPeople: !!linked && linked.reviews.some((r) => r.who !== "guest"),
      linkText: () => self.sendLink(linked, "Demo · Messages opens with your link"), linkCopy: () => self.sendLink(linked, "Link copied"), linkOff: () => self.closeLink(linked.id),
      linkPeek: () => self.openWebPage(linked.id), openLink: () => self.openLink(t.id),

      scrWeb: !!shown, webAddress: shown ? addressOf(s.links[shown.id]) : "", web: page || {}, webCook: PEOPLE.me.name,
      webHeads: page ? page.reviews.filter((r, i) => open[i].who !== "guest") : [], webHasHeads: open.some((r) => r.who !== "guest"),
      webMore: kept > 0, webMoreLine: kept + (kept === 1 ? " more friend" : " more friends") + " talking in the app",
      webListen: step === "listen", webWho: step === "who", webCheck: step === "check", webFace: step === "face", webYoung: step === "young", webReview: step === "review", webDone: step === "done", webDish: ["listen", "review", "done"].includes(step),
      webMayTalk: !s.ageBlock.web, webBar: step === "listen" && !w.typing, webType: step === "listen" && !!w.typing,
      webChomp: () => self.chomp(shown.id, "guest"), webChompText: shown && shown.bites.includes("guest") ? "Bitten" : "Chomp", webChompCss: shown && shown.bites.includes("guest") ? "color:#9A9A9A;border-color:#E4E4E4" : "", webBlocked: s.ageBlock.web, webUnblock: () => self.unblockWebAge(),
      webCam: selfieView("guestcam", selfie, drawnFace), webShot: shotLine(selfie), webSnapping: selfie.step !== "got", webSnapped: selfie.step === "got", webMine: selfie.c ? { ...headOf("guest"), face: selfie.c, openFace: selfie.o } : null,
      webSnap: () => self.snapGuest(), webDrawn: () => self.drawGuest(), webFaceAgain: () => self.startGuestFace(), webFaceKeep: () => self.keepGuestFace(),
      webDoneTitle: approved ? "You popped out of " + PEOPLE.me.name + "'s plate" : "Sent to " + PEOPLE.me.name,
      webDoneText: approved ? "Their friends can hear you now. Get the app to hear what " + PEOPLE.me.name + " says back." : "Friends hear it once " + PEOPLE.me.name + " okays it. Get the app to ask to join their group and hear what they say back.",
      webStart: () => self.setWeblink({ step: s.guest && s.guest.real ? "review" : "who" }), webBackToDish: () => self.setWeblink({ step: "listen" }),
      webName: w.name || "", webNameMax: NAME_MAX, onWebName: (e) => self.setWeblink({ name: e.target.value.slice(0, NAME_MAX) }),
      webBirthday: birthdayFields(w.birthday || EMPTY_BIRTHDAY, (birthday) => self.setWeblink({ birthday })), webAge: birthdayCheck(w.birthday || EMPTY_BIRTHDAY), webNext: () => self.askGuestAge(), webSure: () => self.checkGuest(), webFix: () => self.setWeblink({ step: "who" }),
      webHold: (e) => self.startRec(shown.id, e, "guest"),
      webAa: () => self.setWeblink({ typing: !w.typing }), webText: w.text || "", webTextMax: TYPED_MAX, onWebText: (e) => self.setWeblink({ text: e.target.value.slice(0, TYPED_MAX) }), webPost: () => self.postTypedGuest(),
      webReplay: () => (play ? self.stopPlay() : self.playGuest(shown.id)), webReplayLabel: play ? "Stop" : "Hear it again",
      webGet: () => self.toast("Demo · the App Store opens here"), webClose: () => self.leaveWebPage()
    };
  }
};
