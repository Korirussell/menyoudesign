import { PEOPLE } from "../../shared/data.js";
import { ageFrom, birthdayFields, EMPTY_BIRTHDAY, MIN_AGE } from "../../shared/birthday.js";

const NAME_MAX = 20, TYPED_MIN = 3, TYPED_MAX = 80, POP_WAIT_MS = 500;
const addressOf = (dish) => "menyou.app/d/" + dish.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const STATUS = { waiting: "asked · waiting for a yes", no: "said no · stays in the app", never: "keeps out of links and videos" };

export default {
  methods: {
    openLink(postId) {
      this.stopPlay();
      this.setState({ sheet: "link", sheetPost: postId });
    },
    sendLink(post, how) {
      try { navigator.clipboard && navigator.clipboard.writeText(addressOf(post.dish)); } catch (e) {}
      this.setState({ links: { ...this.state.links, [post.id]: true } });
      this.toast(how);
    },
    closeLink(postId) {
      this.setState({ links: { ...this.state.links, [postId]: false }, sheet: null });
      this.toast("Link turned off · nobody can open it now");
    },
    openWebPage(postId) {
      const done = this.state.posts.find((p) => p.id === postId).reviews.some((r) => r.who === "guest");
      this.go({ s: "web", id: postId });
      this.setState({ weblink: { step: done ? "done" : "listen", name: "", birthday: EMPTY_BIRTHDAY, typing: false, text: "" } });
    },
    setWeblink(patch) { this.setState({ weblink: { ...this.state.weblink, ...patch } }); },
    checkGuest() {
      const { name, birthday } = this.state.weblink, age = ageFrom(birthday);
      if (!name.trim()) return this.toast("Add your name first");
      if (age === null) return this.toast("Check that date");
      this.setWeblink({ birthday: EMPTY_BIRTHDAY, step: age < MIN_AGE ? "young" : "review" });
      if (age >= MIN_AGE) this.setState({ guest: { name: name.trim() } });
    },
    postTypedGuest() {
      const text = this.state.weblink.text.trim();
      if (text.length < TYPED_MIN) return this.toast("Type a little more · at least 3 letters");
      this.postGuestReview(this.top().id, { kind: "typed", text, dur: "" });
    },
    postGuestReview(postId, review) {
      const post = this.state.posts.find((p) => p.id === postId), name = this.state.guest.name;
      this.setState({
        posts: this.state.posts.map((p) => (p.id === postId ? { ...p, reviews: p.reviews.filter((r) => r.who !== "guest").concat([{ who: "guest", ...review }]) } : p)),
        notifs: [{ k: "n" + Date.now(), kind: "review", icon: "mic", who: "guest", text: name + " reviewed your " + post.dish, sub: "just now · from your link", go: "dish:" + postId }, ...this.state.notifs],
        drop: { post: postId, who: "guest" }
      });
      this.setWeblink({ step: "done" });
      clearTimeout(this._next);
      this._next = setTimeout(() => { if (this.top().s === "web") this.playReview(postId, "guest", false); }, POP_WAIT_MS);
    },
    removeGuest(postId) {
      this.stopPlay();
      this.setState({ posts: this.state.posts.map((p) => (p.id === postId ? { ...p, reviews: p.reviews.filter((r) => r.who !== "guest") } : p)), drop: null });
      this.toast("Review removed");
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const linked = s.sheet === "link" ? s.posts.find((p) => p.id === s.sheetPost) : null;
    const shown = t.s === "web" ? s.posts.find((p) => p.id === t.id) : null, w = s.weblink || {};
    const canLeave = (post, r) => r.who === "guest" || ["free", "yes"].includes(self.clipAnswer(post, r));
    const open = shown ? shown.reviews.filter((r) => canLeave(shown, r)) : [], kept = shown ? shown.reviews.length - open.length : 0;
    const page = shown ? decorate({ ...shown, reviews: open }) : null;
    return {
      sheetLink: !!linked, linkAddress: linked ? addressOf(linked.dish) : "", linkImg: linked ? linked.img : "", linkDish: linked ? linked.dish : "", linkOn: !!(linked && s.links[linked.id]),
      linkPeople: linked ? linked.reviews.filter((r) => r.who !== "guest").map((r) => {
        const answer = self.clipAnswer(linked, r), unasked = answer === "unasked";
        return { head: headOf(r.who), name: r.who, status: STATUS[answer] || (unasked ? "not on the page yet" : "on the page ✓"), ask: () => self.askForClip(linked.id, r.who), unasked };
      }) : [],
      linkHasPeople: !!linked && linked.reviews.some((r) => r.who !== "guest"),
      linkText: () => self.sendLink(linked, "Demo · Messages opens with your link"), linkCopy: () => self.sendLink(linked, "Link copied"), linkOff: () => self.closeLink(linked.id),
      linkPeek: () => self.openWebPage(linked.id), openLink: () => self.openLink(t.id),

      scrWeb: !!shown, webAddress: shown ? addressOf(shown.dish) : "", web: page || {}, webCook: PEOPLE.me.name,
      webHeads: page ? page.reviews.filter((r, i) => open[i].who !== "guest") : [], webHasHeads: open.some((r) => r.who !== "guest"),
      webMore: kept > 0, webMoreLine: kept + (kept === 1 ? " more friend" : " more friends") + " talking in the app",
      webListen: w.step === "listen", webWho: w.step === "who", webYoung: w.step === "young", webReview: w.step === "review", webDone: w.step === "done", webDish: w.step !== "who" && w.step !== "young",
      webStart: () => self.setWeblink({ step: s.guest ? "review" : "who" }), webBackToDish: () => self.setWeblink({ step: "listen" }),
      webName: w.name || "", webNameMax: NAME_MAX, onWebName: (e) => self.setWeblink({ name: e.target.value.slice(0, NAME_MAX) }),
      webBirthday: birthdayFields(w.birthday || EMPTY_BIRTHDAY, (birthday) => self.setWeblink({ birthday })), webCheck: () => self.checkGuest(),
      webHold: (e) => self.startRec(shown.id, e, "guest"), webTyping: !!w.typing, webTalking: !w.typing,
      webAa: () => self.setWeblink({ typing: !w.typing }), webText: w.text || "", webTextMax: TYPED_MAX, onWebText: (e) => self.setWeblink({ text: e.target.value.slice(0, TYPED_MAX) }), webPost: () => self.postTypedGuest(),
      webReplay: () => (play ? self.stopPlay() : self.playReview(shown.id, "guest", false)), webReplayLabel: play ? "Stop" : "Hear it again",
      webGet: () => self.toast("Demo · the App Store opens here"), webClose: () => self.back()
    };
  }
};
