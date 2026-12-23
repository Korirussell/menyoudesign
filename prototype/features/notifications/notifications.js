import { PEOPLE } from "../../shared/data.js";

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
    const asks = s.clipAsks.filter((a) => a.to === "me" && a.answer === "waiting" && !s.blocked[a.from]);
    const guest = s.guestWaiting, hear = () => self.hearGuest(guest.post);
    const waiting = [
      ...(guest ? [{ text: PEOPLE.guest.name + " reviewed your dish", sub: s.posts.find((p) => p.id === guest.post).dish + " · okay it before friends hear it", head: headOf("guest"), label: "Listen", tap: hear, open: hear }] : []),
      ...s.friendRequests.map((r) => ({ text: r.who + " wants to be friends", sub: PEOPLE[r.who].rest, head: headOf(r.who), label: "Accept", tap: () => self.acceptFriend(r.who), open: () => self.setState({ sheet: "friends", search: "" }) })),
      ...asks.map((a) => ({ text: a.from + " wants to share a clip of you", sub: "your review of " + s.posts.find((p) => p.id === a.post).dish, head: headOf(a.from), label: "Watch", tap: () => self.openClipAsk(a), open: () => self.openClipAsk(a) }))
    ];
    return {
      waitingOnYou: waiting, hasWaiting: waiting.length > 0, bellDot: s.notifs.length > 0 || waiting.length > 0,
      noNotifs: s.notifs.length === 0 && !waiting.length, hasEarlier: s.notifs.length > 0 && waiting.length > 0,
      openNotifs: () => self.go({ s: "notifs" }),
      notifs: s.notifs.map((n) => ({ text: n.text, sub: n.sub, head: headOf(n.who), open: () => self.openGo(n.go) })),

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
