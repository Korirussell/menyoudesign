import { PEOPLE } from "../../shared/data.js";
import { plural } from "../../shared/context.js";

const BITE_NOTE_MINS = 30;

const bitesToday = (posts, blocked) => posts.filter((p) => p.who === "me" && p.days === 0).map((p) => ({ ...p, bites: p.bites.filter((b) => !blocked[b]) })).filter((p) => p.bites.length);

export default {
  methods: {
    askForNotifs() {
      if (this.state.notifPermission !== "unasked") return;
      this.setState({ sheet: "notifs", notifPermission: "later" });
    },
    answerIos(on) {
      this.setState({ iosPrompt: false, notifPermission: on ? "on" : "off" });
      if (on) this.toast("You'll hear when a friend takes the mic");
    }
  },

  vals({ s, self, headOf }) {
    const reviewed = s.posts.map((p) => ({ post: p, by: s.linkReviews.filter((r) => r.post === p.id).map((r) => r.review.who) })).filter((x) => x.by.length);
    const { starting } = s;
    const waiting = [
      ...reviewed.map(({ post, by }) => ({ text: PEOPLE[by[0]].name + (by.length > 1 ? " and " + (by.length - 1) + " more" : "") + " reviewed your " + post.dish, sub: "from your link · okay them before friends see", head: headOf(by[0]), label: "Look", tap: () => self.openLinkReviews(post.id), open: () => self.openLinkReviews(post.id) })),
      ...s.clipsToFinish.filter((c) => !s.blocked[c.from]).map((c) => ({ text: c.from + " started a clip", sub: "it needs your comeback", head: headOf(c.from), label: "Answer", tap: () => self.openFinishClip(c.id), open: () => self.openFinishClip(c.id) })),
      ...s.friendRequests.map((r) => ({ text: r.who + " wants to be friends", sub: PEOPLE[r.who].rest, head: headOf(r.who), label: "Accept", tap: () => self.acceptFriend(r.who), open: () => self.setState({ sheet: "friends", search: "" }) })),
      ...s.groupWaiting.map((r) => ({ text: r.who + " wants to join " + s.groups.find((g) => g.id === r.group).name, sub: "from the group link", head: headOf(r.who), label: "Let in", tap: () => self.okayGroup(r.who), open: () => self.setState({ sheet: "friends", search: "" }) })),
      ...s.clipsOfMe.filter((c) => !c.seen && s.clipsOn).map((c) => ({ text: c.from + " shared a clip with you in it", sub: "you're a doodle until you okay your face", head: headOf(c.from), label: "Look", tap: () => self.openClipOkay(c.id), open: () => self.openClipOkay(c.id) })),
      ...(s.me.doodle ? [{ text: "Your chef is still a doodle", sub: "snap your face when nobody's looking", head: headOf("me"), label: "Snap it", tap: () => self.openFace(), open: () => self.openFace() }] : [])
    ];
    const earlier = [
      ...(self.mealGroups().length ? [{ text: "Struggle meal night · what have you got?", sub: "6 pm · until 4 am", head: headOf("me"), open: () => self.root("feed") }] : []),
      ...(starting && starting.step === "wait" ? [{ text: "Your clip is waiting for " + starting.sent.join(" or "), sub: "we'll tell you when they answer", head: headOf(starting.sent[0]), open: () => self.openStartClip() }] : []),
      ...bitesToday(s.posts, s.blocked).map((p) => ({
        text: plural(p.bites.length, "friend") + " chomped your " + p.dish, sub: p.mins < BITE_NOTE_MINS ? "live on your widget · one quiet note " + BITE_NOTE_MINS + " min after you posted" : p.ago,
        head: headOf(p.bites[p.bites.length - 1]), open: () => self.go({ s: "dish", id: p.id })
      })),
      ...s.notifs.map((n) => ({ text: n.text, sub: n.sub, head: headOf(n.who), open: () => self.openGo(n.go) }))
    ];
    return {
      waitingOnYou: waiting, hasWaiting: waiting.length > 0, bellDot: s.notifs.length > 0 || waiting.length > 0,
      noNotifs: !earlier.length && !waiting.length, hasEarlier: earlier.length > 0 && waiting.length > 0,
      openNotifs: () => self.go({ s: "notifs" }),
      notifs: earlier,

      sheetNotifs: s.sheet === "notifs", notifAskHead: headOf(s.friends[0] || "me"), notifAskWho: s.friends[0] || "a friend",
      notifYes: () => self.setState({ sheet: null, iosPrompt: true }),
      iosPrompt: s.iosPrompt, iosAllow: () => self.answerIos(true), iosDeny: () => self.answerIos(false),
      turnOnNotifs: () => {
        if (s.notifPermission !== "off") return self.setState({ iosPrompt: true });
        self.setState({ notifPermission: "on" });
        self.toast("Demo · iPhone Settings opens here, and you turn them on there");
      }
    };
  }
};
