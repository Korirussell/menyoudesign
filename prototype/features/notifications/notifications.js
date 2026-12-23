import { PEOPLE } from "../../shared/data.js";
import { plural } from "../../shared/context.js";

const BITES_AT = "8 pm";

function bitesToday(posts, blocked) {
  const bitten = posts.filter((p) => p.who === "me" && p.days === 0).map((p) => ({ ...p, bites: p.bites.filter((b) => !blocked[b]) })).filter((p) => p.bites.length);
  const biters = [...new Set(bitten.flatMap((p) => p.bites))];
  if (!biters.length) return null;
  return { who: biters[0], text: plural(biters.length, "friend") + " bit " + (bitten.length === 1 ? "your " + bitten[0].dish : bitten.length + " of your dishes"), post: bitten[0].id };
}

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
    const guest = s.guestWaiting, hear = () => self.hearGuest(guest.post);
    const waiting = [
      ...(guest ? [{ text: PEOPLE.guest.name + " reviewed your dish", sub: s.posts.find((p) => p.id === guest.post).dish + " · okay it before friends hear it", head: headOf("guest"), label: "Listen", tap: hear, open: hear }] : []),
      ...s.friendRequests.map((r) => ({ text: r.who + " wants to be friends", sub: PEOPLE[r.who].rest, head: headOf(r.who), label: "Accept", tap: () => self.acceptFriend(r.who), open: () => self.setState({ sheet: "friends", search: "" }) })),
      ...s.groupWaiting.map((r) => ({ text: r.who + " wants to join " + s.groups.find((g) => g.id === r.group).name, sub: "from the group link", head: headOf(r.who), label: "Let in", tap: () => self.okayGroup(r.who), open: () => self.setState({ sheet: "friends", search: "" }) })),
      ...s.clipsOfMe.filter((c) => !c.seen && s.clipsOn).map((c) => ({ text: c.from + " shared a clip with you in it", sub: "you're a doodle until you okay your face", head: headOf(c.from), label: "Look", tap: () => self.openClipOkay(c.id), open: () => self.openClipOkay(c.id) })),
      ...(s.me.doodle ? [{ text: "Your chef is still a doodle", sub: "snap your face when nobody's looking", head: headOf("me"), label: "Snap it", tap: () => self.openFace(), open: () => self.openFace() }] : [])
    ];
    const bites = bitesToday(s.posts, s.blocked);
    const earlier = [
      ...(bites ? [{ text: bites.text, sub: "so far today · one quiet note at " + BITES_AT, head: headOf(bites.who), open: () => self.go({ s: "dish", id: bites.post }) }] : []),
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
