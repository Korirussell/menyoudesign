import { PEOPLE, ITEMS, SAY, isGuest } from "../../shared/data.js";
import { copy } from "../friends/friends.js";
import { newCode } from "../../shared/link-code.js";
import { CLIP, preloadClip } from "../../shared/clip-canvas.js";
import { drawPlateCard } from "../../shared/plate-card.js";
import { ageGate, AGE_START } from "../../shared/age-gate.js";
import { ageBlocks, clearAgeBlocks } from "../../shared/age-block.js";
import { outsideView } from "../../shared/outside-view.js";
import { whyBlocked } from "../../shared/word-check.js";
import { plural } from "../../shared/context.js";

const NAME_MAX = 20, TYPED_MIN = 3, TYPED_MAX = 80, POP_WAIT_MS = 500, SHORTEST_MS = 1800, REST_MS = 500;
const FIRST_REVIEW_MS = 5000, NEXT_REVIEW_MS = 1800;
const visitorId = (n) => "guest-" + n;
const visitor = (n, name) => ({ name: name || PEOPLE.guest.name, hat: ITEMS.hats[n % ITEMS.hats.length][3] });
const newLink = () => ({ code: newCode(), sent: false, held: 0, used: {} });
const addressOf = (link) => "menyou.app/r/" + (link ? link.code : "");
const FACES = { real: "real face okayed ✓", doodle: "a doodle until they okay their face", out: "said no · left out" };
const START = { step: "look", name: "", text: "", why: null, aged: false, ...AGE_START };

export default {
  methods: {
    patchLink(postId, patch) { this.setState({ links: { ...this.state.links, [postId]: { ...this.state.links[postId], ...patch } } }); },
    makeLink(postId) {
      if (!this.state.links[postId]) this.patchLink(postId, newLink());
    },
    openLink(postId) {
      this.stopPlay();
      this.makeLink(postId);
      this.setState({ sheet: "link", sheetPost: postId });
    },
    sendLink(post, how) {
      const link = this.state.links[post.id];
      copy("https://" + addressOf(link));
      this.patchLink(post.id, { sent: true });
      if (how) this.toast(how);
      this.askForFaces(post, post.reviews.filter((r) => r.who !== "me").map((r) => r.who));
      if (!link.sent) this.linkReviewsArrive(post.id, SAY.linkReviews, FIRST_REVIEW_MS);
    },
    async sendStory(post) {
      const picture = await new Promise((done) => this._plateCard.toBlob(done, "image/png"));
      this.sendLink(post);
      await this.handOver(new File([picture], "menyou-review-my-plate.png", { type: "image/png" }), { done: "Picture saved, link copied · add it with the link sticker" });
    },
    closeLink(postId) {
      clearTimeout(this._linkT);
      this.setState({ links: { ...this.state.links, [postId]: null }, sheet: null });
      this.toast("Link turned off · the next one gets a new code");
    },
    mountPlateCard(canvas) {
      cancelAnimationFrame(this._plateFrame);
      this._plateCard = canvas;
      if (!canvas) return;
      const frame = () => {
        if (this._plateView) drawPlateCard(canvas, this._plateView);
        this._plateFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    linkReviewsArrive(postId, [next, ...rest], wait) {
      clearTimeout(this._linkT);
      if (!next) return;
      this._linkT = setTimeout(() => {
        if (!this.state.links[postId]) return;
        if (this.sendToCook(postId, this.newVisitor(next.name), { kind: "typed", text: next.text, dur: "" })) this.toast(next.name + " reviewed your plate");
        this.linkReviewsArrive(postId, rest, NEXT_REVIEW_MS);
      }, wait);
    },
    newVisitor(name) {
      const { guests } = this.state, n = Object.keys(guests).length + 1;
      this.setState({ guests: { ...guests, [visitorId(n)]: visitor(n, name) } });
      return visitorId(n);
    },
    patchVisitor(who, patch) { this.setState({ guests: { ...this.state.guests, [who]: { ...this.state.guests[who], ...patch } } }); },
    nameVisitor(who, name) { this.patchVisitor(who, { name: name.trim() || PEOPLE.guest.name }); },
    sendToCook(postId, who, review) {
      this.makeLink(postId);
      const { used, held } = this.state.links[postId];
      if (used[who]) return false;
      if (whyBlocked(review.text)) {
        this.patchLink(postId, { held: held + 1 });
        return false;
      }
      this.patchLink(postId, { used: { ...used, [who]: true } });
      if (this.state.reportedGuests[who]) return true;
      this.setState({ linkReviews: this.state.linkReviews.concat([{ post: postId, review: { who, ...review } }]) });
      return true;
    },
    linkReviewOf(postId, who) {
      const waiting = this.state.linkReviews.find((r) => r.post === postId && r.review.who === who);
      return waiting ? waiting.review : this.state.posts.find((p) => p.id === postId).reviews.find((r) => r.who === who);
    },
    openWebPage(postId) {
      this.makeLink(postId);
      const who = (this.state.weblink && this.state.weblink.who) || this.newVisitor();
      this.go({ s: "web", id: postId });
      this.setState({ weblink: { ...START, ...this.state.weblink, who, step: this.state.links[postId].used[who] ? "done" : "look", text: "", why: null } });
    },
    nextVisitor() {
      this.stopPlay();
      this.setState({ weblink: { ...START, who: this.newVisitor() } });
    },
    setWeblink(patch) { this.setState({ weblink: { ...this.state.weblink, ...patch } }); },
    postWebReview() {
      const { who, name, text, aged } = this.state.weblink, postId = this.top().id, said = text.trim();
      if (said.length < TYPED_MIN) return this.toast("Say a little more · at least 3 letters");
      const why = whyBlocked(said);
      if (why) return this.setWeblink({ why });
      if (!aged) return this.setWeblink({ step: "age" });
      this.nameVisitor(who, name);
      this.sendToCook(postId, who, { kind: "typed", text: said, dur: "" });
      this.setWeblink({ step: "done" });
      clearTimeout(this._next);
      this._next = setTimeout(() => { if (this.top().s === "web") this.playLinkReview(postId, who); }, POP_WAIT_MS);
    },
    playLinkReview(postId, who) {
      const r = this.linkReviewOf(postId, who);
      if (!r) return;
      this.stopPlay();
      this.setState({ play: { post: postId, review: who, who, text: r.text } });
      const ms = this.say(r.text, who, r.kind, r.recording);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    playOutside(post, line) {
      this.stopPlay();
      this.setState({ play: { post: post.id, outsideReview: line.who, who: line.who, text: line.text } });
      const ms = this.clipSay(post, line.who, line);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    openLinkReviews(postId) {
      this.go({ s: "dish", id: postId });
      this.playLinkReview(postId, this.state.linkReviews.find((r) => r.post === postId).review.who);
    },
    okayLinkReview({ post, review }) {
      this.setState({
        linkReviews: this.state.linkReviews.filter((r) => r.review !== review), drop: { post, who: review.who },
        posts: this.state.posts.map((p) => (p.id === post ? { ...p, reviews: p.reviews.concat([review]) } : p))
      });
      this.playLinkReview(post, review.who);
      this.toast(PEOPLE[review.who].name + "'s on the plate · friends can hear it now");
    },
    turnDownLinkReview(entry) {
      this.stopPlay();
      this.setState({ sheet: "no-thanks", turnDown: entry });
    },
    dropLinkReview(report) {
      const { review } = this.state.turnDown;
      this.setState({ linkReviews: this.state.linkReviews.filter((r) => r.review !== review), sheet: null, turnDown: null, reportedGuests: report ? { ...this.state.reportedGuests, [review.who]: true } : this.state.reportedGuests });
      this.toast(report ? "Reported · nothing else from that phone reaches you" : "Gone · they aren't told");
    },
    unblockLink() {
      clearAgeBlocks();
      this.setState({ ageBlock: ageBlocks() });
    },
    removeGuest(postId, who) {
      this.stopPlay();
      this.setState({ drop: null, posts: this.state.posts.map((p) => (p.id === postId ? { ...p, reviews: p.reviews.filter((r) => r.who !== who) } : p)) });
      this.toast("Review removed");
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const linked = s.sheet === "link" ? s.posts.find((p) => p.id === s.sheetPost) : null, link = linked && s.links[linked.id];
    const shown = t.s === "web" ? s.posts.find((p) => p.id === t.id) : null, w = s.weblink || START, { page, rows } = shown ? outsideView(self, shown, decorate) : {};
    const waiting = t.s === "dish" ? s.linkReviews.filter((r) => r.post === t.id) : [], held = (t.s === "dish" && s.links[t.id] && s.links[t.id].held) || 0;
    const bitten = !!shown && shown.bites.includes(w.who), step = shown ? w.step : "", approved = !!shown && shown.reviews.some((r) => r.who === w.who), typing = !!w.text.trim(), young = s.ageBlock.link;
    const no = s.sheet === "no-thanks" && s.turnDown ? s.turnDown.review : null;
    self._plateView = linked ? { look: decorate(linked), head: headOf("me"), dish: linked.dish } : null;
    if (self._plateView) preloadClip(self._plateView.look, [self._plateView.head]);
    return {
      hasLinkReviews: waiting.length > 0 || held > 0, linkReviewsTitle: waiting.length ? plural(waiting.length, "review") + " from your link" : "From your link",
      linkReviewsNote: waiting.length ? "Only you can see these until you okay them." : "", linkHeld: held > 0, linkHeldLine: "The word filter stopped " + held + " before you had to read " + (held === 1 ? "it." : "them."),
      linkReviewsWaiting: waiting.map((r) => {
        const who = r.review.who, on = !!play && play.review === who;
        return { head: headOf(who), name: PEOPLE[who].name, text: r.review.text, label: on ? "■ Stop" : "▶", hear: () => (on ? self.stopPlay() : self.playLinkReview(r.post, who)), okay: () => self.okayLinkReview(r), no: () => self.turnDownLinkReview(r) };
      }),
      sheetNoThanks: !!no, noHead: no ? headOf(no.who) : null, noText: no ? no.text : "", noName: no ? PEOPLE[no.who].name : "",
      noRemove: () => self.dropLinkReview(false), noReport: () => self.dropLinkReview(true), noLinkOff: () => { const { post } = s.turnDown; self.dropLinkReview(false); self.closeLink(post); },

      sheetLink: !!linked, linkAddress: linked ? addressOf(link) : "", linkOn: !!link && link.sent, linkCard: (self._plateRef ||= (el) => self.mountPlateCard(el)), linkCardW: CLIP.w, linkCardH: CLIP.h,
      linkPeople: linked ? linked.reviews.filter((r) => !isGuest(r.who)).map((r) => ({ head: self.clipHead(linked, r.who), name: r.who, status: self.alwaysLine(linked, r.who) || FACES[self.clipFace(linked, r.who)] })) : [],
      linkHasPeople: !!linked && linked.reviews.some((r) => !isGuest(r.who)),
      linkStory: () => self.sendStory(linked), linkText: () => self.sendLink(linked, "Demo · Messages opens with your link"), linkCopy: () => self.sendLink(linked, "Link copied"), linkOff: () => self.closeLink(linked.id),
      linkPeek: () => self.openMiniApp(linked), linkWeb: () => self.openWebPage(linked.id), openLink: () => self.openLink(t.id),

      scrWeb: !!shown, webAddress: shown ? addressOf(s.links[shown.id]) : "", web: page || {}, webHeads: rows || [], webCook: PEOPLE.me.name,
      webLook: step === "look", webCanSend: step === "look" && !young, webYoung: step === "look" && young, webDone: step === "done", webAge: step === "age", webTitle: step === "look" ? "Review " + PEOPLE.me.name + "'s plate" : "",
      webAgeGate: ageGate(w, {
        change: (patch) => self.setWeblink(patch), toast: (text) => self.toast(text), passed: () => { self.setWeblink({ aged: true }); self.postWebReview(); },
        tooYoung: () => { self.setWeblink({ step: "look", text: "" }); self.setState({ ageBlock: ageBlocks() }); }
      }),
      webChomp: () => self.chomp(shown.id, w.who), webChompText: bitten ? "Chomped" : "Chomp it", webChompCss: bitten ? "background:#FFF;color:#9A9A9A;border:1.2px solid #E4E4E4" : "",
      webStarters: typing ? [] : SAY.webStarters.map((line) => ({ line, use: () => self.setWeblink({ text: line, why: null }) })),
      webTyping: typing, webText: w.text, webTextMax: TYPED_MAX, onWebText: (e) => self.setWeblink({ text: e.target.value.slice(0, TYPED_MAX), why: null }), webPost: () => self.postWebReview(), webBlocked: !!w.why, webWhy: w.why || "", webFieldBorder: w.why ? "#D0453A" : "#1A1A1A",
      webName: w.name, webNameMax: NAME_MAX, onWebName: (e) => self.setWeblink({ name: e.target.value.slice(0, NAME_MAX) }),
      webFace: () => self.openMiniApp(shown), webReport: () => self.toast("Demo · this page is reported to us"),
      webDoneTitle: approved ? "You popped out of " + PEOPLE.me.name + "'s plate" : "Sent to " + PEOPLE.me.name,
      webDoneText: (approved ? "Their friends can hear you now." : "It goes on the plate once " + PEOPLE.me.name + " okays it.") + " One review per phone.",
      webReplay: () => (play ? self.stopPlay() : self.playLinkReview(shown.id, w.who)), webReplayLabel: play ? "Stop" : "Hear it again", webNext: () => self.nextVisitor(),
      webGet: () => self.toast("Demo · the App Store opens here"), webClose: () => self.back(), webUnblock: () => self.unblockLink()
    };
  }
};
