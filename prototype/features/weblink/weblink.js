import { PEOPLE, ITEMS, SAY, isGuest } from "../../shared/data.js";
import { copy } from "../friends/friends.js";
import { newCode } from "../../shared/link-code.js";
import { CLIP, preloadClip } from "../../shared/clip-canvas.js";
import { drawRoastCard } from "../../shared/roast-card.js";
import { plural } from "../../shared/context.js";

const NAME_MAX = 20, TYPED_MIN = 3, TYPED_MAX = 80, POP_WAIT_MS = 500, SHORTEST_MS = 1800, REST_MS = 500;
const FIRST_ROAST_MS = 5000, NEXT_ROAST_MS = 1800;
const visitorId = (n) => "guest-" + n;
const visitor = (n, name) => ({ name: name || PEOPLE.guest.name, hat: ITEMS.hats[n % ITEMS.hats.length][3] });
const addressOf = (link) => "menyou.app/roast/" + (link ? link.code : "");
const FACES = { real: "real face okayed ✓", doodle: "a doodle until they okay their face", out: "said no · left out" };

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
      const link = this.state.links[post.id];
      copy("https://" + addressOf(link));
      this.setState({ links: { ...this.state.links, [post.id]: { ...link, sent: true } } });
      if (how) this.toast(how);
      this.askForFaces(post, post.reviews.filter((r) => r.who !== "me").map((r) => r.who));
      if (!link.sent) this.roastsArrive(post.id, SAY.linkRoasts, FIRST_ROAST_MS);
    },
    async sendStory(post) {
      const picture = await new Promise((done) => this._roastCard.toBlob(done, "image/png"));
      this.sendLink(post);
      await this.handOver(new File([picture], "menyou-roast-my-plate.png", { type: "image/png" }), { done: "Picture saved, link copied · add it with the link sticker" });
    },
    closeLink(postId) {
      clearTimeout(this._roastT);
      this.setState({ links: { ...this.state.links, [postId]: null }, sheet: null });
      this.toast("Link turned off · the next one gets a new code");
    },
    mountRoastCard(canvas) {
      cancelAnimationFrame(this._roastFrame);
      this._roastCard = canvas;
      if (!canvas) return;
      const frame = () => {
        if (this._roastView) drawRoastCard(canvas, this._roastView);
        this._roastFrame = requestAnimationFrame(frame);
      };
      frame();
    },
    roastsArrive(postId, [next, ...rest], wait) {
      clearTimeout(this._roastT);
      if (!next) return;
      this._roastT = setTimeout(() => {
        if (!this.state.links[postId]) return;
        this.addRoast(postId, this.newVisitor(next.name), next.text);
        this.toast(next.name + " roasted your plate");
        this.roastsArrive(postId, rest, NEXT_ROAST_MS);
      }, wait);
    },
    newVisitor(name) {
      const { guests } = this.state, n = Object.keys(guests).length + 1;
      this.setState({ guests: { ...guests, [visitorId(n)]: visitor(n, name) } });
      return visitorId(n);
    },
    addRoast(postId, who, text) {
      this.setState({ roasts: this.state.roasts.concat([{ post: postId, review: { who, kind: "typed", text, dur: "" } }]) });
    },
    roastOf(postId, who) {
      const waiting = this.state.roasts.find((r) => r.post === postId && r.review.who === who);
      return waiting ? waiting.review : this.state.posts.find((p) => p.id === postId).reviews.find((r) => r.who === who);
    },
    openWebPage(postId) {
      const who = (this.state.weblink && this.state.weblink.who) || this.newVisitor();
      this.makeLink(postId);
      this.go({ s: "web", id: postId });
      this.setState({ weblink: { who, step: this.roastOf(postId, who) ? "done" : "roast", name: "", text: "" } });
    },
    nextVisitor() {
      this.stopPlay();
      this.setState({ weblink: { who: this.newVisitor(), step: "roast", name: "", text: "" } });
    },
    setWeblink(patch) { this.setState({ weblink: { ...this.state.weblink, ...patch } }); },
    postWebRoast() {
      const { who, name, text } = this.state.weblink, postId = this.top().id, said = text.trim();
      if (said.length < TYPED_MIN) return this.toast("Roast it a little more · at least 3 letters");
      this.setState({ guests: { ...this.state.guests, [who]: { ...this.state.guests[who], name: name.trim() || PEOPLE.guest.name } } });
      this.addRoast(postId, who, said);
      this.setWeblink({ step: "done" });
      clearTimeout(this._next);
      this._next = setTimeout(() => { if (this.top().s === "web") this.playRoast(postId, who); }, POP_WAIT_MS);
    },
    playRoast(postId, who) {
      const r = this.roastOf(postId, who);
      if (!r) return;
      this.stopPlay();
      this.setState({ play: { post: postId, review: who, who, text: r.text } });
      const ms = this.say(r.text, who, r.kind);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    playOnWeb(post, line) {
      this.stopPlay();
      this.setState({ play: { post: post.id, webRoast: line.who, who: line.who, text: line.text } });
      const ms = this.clipSay(post, line.who, line);
      this._next = setTimeout(() => this.stopPlay(), Math.max(SHORTEST_MS, ms + REST_MS));
    },
    openRoasts(postId) {
      this.go({ s: "dish", id: postId });
      this.playRoast(postId, this.state.roasts.find((r) => r.post === postId).review.who);
    },
    okayRoast({ post, review }) {
      this.setState({
        roasts: this.state.roasts.filter((r) => r.review !== review), drop: { post, who: review.who },
        posts: this.state.posts.map((p) => (p.id === post ? { ...p, reviews: p.reviews.concat([review]) } : p))
      });
      this.playRoast(post, review.who);
      this.toast(PEOPLE[review.who].name + "'s on the plate · friends can hear it now");
    },
    turnDownRoast({ review }) {
      this.stopPlay();
      this.setState({ roasts: this.state.roasts.filter((r) => r.review !== review) });
      this.toast("Gone · they aren't told");
    },
    removeGuest(postId, who) {
      this.stopPlay();
      this.setState({ drop: null, posts: this.state.posts.map((p) => (p.id === postId ? { ...p, reviews: p.reviews.filter((r) => r.who !== who) } : p)) });
      this.toast("Roast removed");
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const linked = s.sheet === "link" ? s.posts.find((p) => p.id === s.sheetPost) : null, link = linked && s.links[linked.id];
    const shown = t.s === "web" ? s.posts.find((p) => p.id === t.id) : null, w = s.weblink || {};
    const open = shown ? shown.reviews.filter((r) => self.clipFace(shown, r.who) !== "out") : [], page = shown ? decorate({ ...shown, reviews: open, outside: true }) : null;
    const waiting = t.s === "dish" ? s.roasts.filter((r) => r.post === t.id) : [];
    const bitten = !!shown && shown.bites.includes(w.who), step = shown ? w.step : "", approved = !!shown && shown.reviews.some((r) => r.who === w.who), typing = !!(w.text || "").trim();
    self._roastView = linked ? { look: decorate(linked), head: headOf("me"), dish: linked.dish } : null;
    if (self._roastView) preloadClip(self._roastView.look, [self._roastView.head]);
    return {
      hasRoasts: waiting.length > 0, roastsTitle: plural(waiting.length, "roast") + " from your link",
      roastsWaiting: waiting.map((r) => {
        const who = r.review.who, on = !!play && play.review === who;
        return { head: headOf(who), name: PEOPLE[who].name, text: r.review.text, label: on ? "■ Stop" : "▶", hear: () => (on ? self.stopPlay() : self.playRoast(r.post, who)), okay: () => self.okayRoast(r), no: () => self.turnDownRoast(r) };
      }),

      sheetLink: !!linked, linkAddress: linked ? addressOf(link) : "", linkOn: !!link && link.sent, linkCard: (self._roastRef ||= (el) => self.mountRoastCard(el)), linkCardW: CLIP.w, linkCardH: CLIP.h,
      linkPeople: linked ? linked.reviews.filter((r) => !isGuest(r.who)).map((r) => ({ head: self.clipHead(linked, r.who), name: r.who, status: FACES[self.clipFace(linked, r.who)] })) : [],
      linkHasPeople: !!linked && linked.reviews.some((r) => !isGuest(r.who)),
      linkStory: () => self.sendStory(linked), linkText: () => self.sendLink(linked, "Demo · Messages opens with your link"), linkCopy: () => self.sendLink(linked, "Link copied"), linkOff: () => self.closeLink(linked.id),
      linkPeek: () => self.openWebPage(linked.id), openLink: () => self.openLink(t.id),

      scrWeb: !!shown, webAddress: shown ? addressOf(s.links[shown.id]) : "", web: page || {}, webCook: PEOPLE.me.name,
      webHeads: page ? page.reviews.map((r, i) => {
        const { who, kind, text, recording } = open[i], on = !!play && play.webRoast === who;
        return { head: self.clipHead(shown, who), name: self.clipName(shown, who), text, dur: r.dur, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", tap: () => (on ? self.stopPlay() : self.playOnWeb(shown, { who, kind, text, recording })) };
      }) : [],
      webRoast: step === "roast", webTalk: step === "app", webDone: step === "done", webTitle: step === "done" ? "" : "Roast " + PEOPLE.me.name + "'s plate",
      webChomp: () => self.chomp(shown.id, w.who), webChompText: bitten ? "Bitten" : "Chomp", webChompCss: bitten ? "color:#9A9A9A;border-color:#E4E4E4" : "",
      webStarters: typing ? [] : SAY.webStarters.map((line) => ({ line, use: () => self.setWeblink({ text: line }) })),
      webTyping: typing, webText: w.text || "", webTextMax: TYPED_MAX, onWebText: (e) => self.setWeblink({ text: e.target.value.slice(0, TYPED_MAX) }), webPost: () => self.postWebRoast(),
      webName: w.name || "", webNameMax: NAME_MAX, onWebName: (e) => self.setWeblink({ name: e.target.value.slice(0, NAME_MAX) }),
      webAloud: () => self.setWeblink({ step: "app" }), webBackToDish: () => self.setWeblink({ step: "roast" }),
      webDoneTitle: approved ? "You popped out of " + PEOPLE.me.name + "'s plate" : "Sent to " + PEOPLE.me.name,
      webDoneText: approved ? "Their friends can hear you now." : "It goes on the plate once " + PEOPLE.me.name + " okays it.",
      webReplay: () => (play ? self.stopPlay() : self.playRoast(shown.id, w.who)), webReplayLabel: play ? "Stop" : "Hear it again", webNext: () => self.nextVisitor(),
      webGet: () => self.toast("Demo · the App Store opens here"), webClose: () => self.back()
    };
  }
};
