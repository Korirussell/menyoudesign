import { PEOPLE, CONTACTS } from "../../shared/data.js";

const INVITE_LINK = "menyou.app/kori";

function streakText(k) {
  if (!k) return "";
  if (k.st === "yours") return "🔥 " + k.days + " · your turn · " + k.left + "h left";
  if (k.st === "theirs") return "🔥 " + k.days + " · their turn";
  if (k.st === "both") return "🔥 " + k.days + " · both ✓";
  return "Start a streak";
}

export default {
  vals({ s, self, visible, friendsShown, newOf, headOf }) {
    const q = (s.search || "").toLowerCase();
    const friends = friendsShown
      .filter((f) => !q || f.includes(q) || PEOPLE[f].rest.toLowerCase().includes(q))
      .map((f) => {
        const latest = visible.filter((p) => p.who === f && p.days === 0).sort((a, b) => a.mins - b.mins)[0];
        const k = s.streaks[f], yours = k && k.st === "yours", fresh = newOf(f);
        return {
          name: f, rest: PEOPLE[f].rest, when: latest ? (fresh ? "new · " : "") + latest.ago : "no dishes today", isNew: fresh,
          head: headOf(f),
          streak: streakText(k), strong: yours ? "#1A1A1A" : "#9A9A9A", sw: yours ? 500 : 400,
          sort: (fresh ? 0 : 2) + (yours ? 0 : 1),
          open: () => self.go({ s: "rest", who: f })
        };
      })
      .sort((a, b) => a.sort - b.sort);

    return {
      friendsNone: s.friends.length === 0, friendsInvited: s.friends.length > 0,
      sheetFriends: s.sheet === "friends", sheetAdd: s.sheet === "add",
      openFriends: () => self.setState({ sheet: "friends", search: "" }),
      openAdd: () => self.setState({ sheet: "add" }),
      friends, friendCount: friends.length === 1 ? "1 friend" : friends.length + " friends",
      freezeCount: s.freezes + " streak freeze ready",
      search: s.search, onSearch: (e) => self.setState({ search: e.target.value }),
      copyLink: () => {
        try { navigator.clipboard && navigator.clipboard.writeText(INVITE_LINK); } catch (e) {}
        self.toast("Invite link copied");
      },
      contacts: CONTACTS.map((c) => {
        const r = !!s.requested[c.id];
        return {
          name: c.name, ini: c.name[0], sub: c.sub, label: r ? "Requested" : "Add", bg: r ? "#FFF" : "#1A1A1A", fg: r ? "#8A8A8A" : "#FFF",
          add: () => { self.setState({ requested: { ...s.requested, [c.id]: true } }); self.toast("Request sent to " + c.name.split(" ")[0]); }
        };
      })
    };
  }
};
