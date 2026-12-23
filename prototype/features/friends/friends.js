import { PEOPLE, CONTACTS, INVITED, startPosts, groupSeed } from "../../shared/data.js";
import { newCode } from "../../shared/link-code.js";
import { withIn, keptThisWeek, weekLine, sizeOf } from "../../shared/group.js";
import { plural } from "../../shared/context.js";
import { ART } from "../../shared/assets.js";
import { startSelfie, stopSelfie } from "../../shared/selfie.js";

export const JOIN_DEMO = "jennah";
export const groupLink = (group) => "menyou.app/g/" + group.code;
export const copy = (text) => { try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} };
const LET_IN_AGAIN_MS = 2000;
const SCAN_DEMO = "tre", SCAN_MS = 2600;
const HIDDEN_FROM_SEARCH = ["me", "founders", "guest"];
const mutualLine = (who, friends) => {
  const both = PEOPLE[who].mutuals.filter((m) => friends.includes(m));
  return both.length ? "friends with " + both.join(" and ") : PEOPLE[who].handle;
};

export default {
  methods: {
    keepStreaks() { return this.countIn("me"); },
    friendKeeps(who) { return this.countIn(who); },
    countIn(who) {
      const before = this.state.group, group = withIn(before, who);
      this.setState({ group });
      return group.weeks - before.weeks;
    },
    befriend(who) {
      const s = this.state;
      if (s.friends.includes(who)) return;
      this.setState({
        friends: s.friends.concat([who]), friendRequests: s.friendRequests.filter((r) => r.who !== who), requested: { ...s.requested, [who]: false },
        clipYes: { ...s.clipYes, got: { ...s.clipYes.got, [who]: PEOPLE[who].inClips } }
      });
    },
    addToGroup(who) {
      const { group, groupWaiting } = this.state;
      this.setState({ group: { ...group, members: group.members.concat([who]) }, groupWaiting: groupWaiting.filter((r) => r.who !== who) });
      this.toast(who + "'s in the group");
    },
    okayGroup(who) {
      this.befriend(who);
      this.addToGroup(who);
      this.askAboutClips(who);
    },
    turnAway(who) {
      this.setState({ groupWaiting: this.state.groupWaiting.filter((r) => r.who !== who) });
      this.toast("Not let in · " + who + " isn't told");
    },
    textGroupLink() {
      copy(groupLink(this.state.group));
      this.toast("Demo · Messages opens with your group link");
    },
    renewGroupLink() {
      this.setState({ group: { ...this.state.group, code: newCode() } });
      this.toast("New link made · the old one stopped working");
    },
    letIn() {
      if (this.top().s !== "feed") return (this._joinT = setTimeout(() => this.letIn(), LET_IN_AGAIN_MS));
      const theirs = startPosts().filter((p) => p.who !== "me").map((p) => ({ ...p, reviews: p.reviews.filter((r) => r.who !== "me"), bites: p.bites.filter((b) => b !== "me") }));
      this.setState({ ...groupSeed(), joining: null, posts: [...this.state.posts, ...theirs] });
      this.toast(JOIN_DEMO + " let you in · you're all friends now");
      this.askAboutClips(null);
    },
    acceptFriend(who) {
      this.befriend(who);
      this.toast(who + "'s in · their dishes land in your feed");
      this.askAboutClips(who);
    },
    ignoreFriend(who) {
      this.setState({ friendRequests: this.state.friendRequests.filter((r) => r.who !== who) });
      this.toast("Request removed · " + who + " isn't told");
    },
    toggleRequest(who) {
      const on = !this.state.requested[who];
      this.setState({ requested: { ...this.state.requested, [who]: on } });
      this.toast(on ? "Request sent to " + who : "Request taken back");
    },
    openCode(tab) {
      this.go({ s: "code" });
      this.setState({ scan: { tab, found: null } });
      if (tab === "scan") this.startScan();
    },
    startScan() {
      clearTimeout(this._scanT);
      this.setState({ scan: { tab: "scan", found: null } });
      const scanning = () => this.top().s === "code" && this.state.scan.tab === "scan" && !this.state.scan.found;
      startSelfie("scanner", scanning, "environment");
      this._scanT = setTimeout(() => {
        if (!scanning()) return;
        stopSelfie();
        this.setState({ scan: { tab: "scan", found: SCAN_DEMO } });
      }, SCAN_MS);
    },
    showCode() {
      clearTimeout(this._scanT);
      stopSelfie();
      this.setState({ scan: { tab: "mine", found: null } });
    },
    leaveCode() {
      clearTimeout(this._scanT);
      stopSelfie();
      this.back();
    },
    addScanned() {
      const who = this.state.scan.found, already = this.state.friends.includes(who);
      this.befriend(who);
      this.leaveCode();
      this.toast(already ? "You and " + who + " are already friends" : who + "'s in · you're on each other's feeds now");
      if (!already) this.askAboutClips(who);
    }
  },

  vals({ s, self, t, visible, friendsShown, newOf, headOf }) {
    const scan = t.s === "code" ? s.scan : null, found = scan && scan.found, typed = s.findText.trim().toLowerCase().replace(/^@/, "");
    const hit = typed && Object.keys(PEOPLE).find((p) => !HIDDEN_FROM_SEARCH.includes(p) && !s.blocked[p] && PEOPLE[p].handle === "@" + typed);
    const isFriend = hit && s.friends.includes(hit), asked = hit && s.requested[hit], wants = hit && s.friendRequests.some((r) => r.who === hit);
    const q = (s.search || "").toLowerCase();
    const friends = friendsShown
      .filter((f) => !q || f.includes(q) || PEOPLE[f].rest.toLowerCase().includes(q))
      .map((f) => {
        const latest = visible.filter((p) => p.who === f && p.days === 0).sort((a, b) => a.mins - b.mins)[0];
        const fresh = newOf(f), grouped = s.group.members.includes(f), isIn = s.group.in.includes(f);
        return {
          name: f, rest: PEOPLE[f].rest, when: latest ? (fresh ? "new · " : "") + latest.ago : "no dishes today", isNew: fresh,
          head: headOf(f),
          week: !grouped ? "" : isIn ? "in this week ✓" : "not in this week yet", outside: !grouped, invite: () => self.addToGroup(f),
          sort: fresh ? 0 : 1,
          open: () => self.go({ s: "rest", who: f })
        };
      })
      .sort((a, b) => a.sort - b.sort);

    return {
      friendsNone: s.friends.length === 0, friendsInvited: s.friends.length > 0 && !q,
      invited: INVITED.filter((p) => !s.friends.includes(p.id)).map((p) => ({ name: p.name, sub: p.status, ini: p.name[0].toUpperCase() })),
      groupOn: s.group.members.length > 0, groupOff: !s.group.members.length, groupSize: sizeOf(s.group) + " of you", groupWeeks: plural(s.group.weeks, "week"), groupLine: weekLine(s.group, s.weekLeft), groupKept: keptThisWeek(s.group),
      groupHeads: ["me", ...s.group.members].map((who) => ({ head: headOf(who), name: who === "me" ? "you" : who, tick: s.group.in.includes(who), op: s.group.in.includes(who) ? 1 : 0.4 })),
      groupLink: groupLink(s.group), textGroup: () => self.textGroupLink(), renewGroup: () => self.renewGroupLink(),
      joining: s.joining === "waiting", joinVia: JOIN_DEMO,
      hasGroupWaiting: s.groupWaiting.length > 0 && !q,
      groupWaiting: s.groupWaiting.map((r) => ({
        name: r.who, head: headOf(r.who), sub: "from your group link · " + mutualLine(r.who, s.friends), okay: () => self.okayGroup(r.who), no: () => self.turnAway(r.who)
      })),
      hasRequests: s.friendRequests.length > 0 && !q,
      friendRequests: s.friendRequests.map((r) => ({
        name: r.who, head: headOf(r.who), sub: PEOPLE[r.who].rest + " · " + mutualLine(r.who, s.friends),
        accept: () => self.acceptFriend(r.who), ignore: () => self.ignoreFriend(r.who)
      })),

      scrCode: !!scan, codeMine: !!scan && scan.tab === "mine", codeScan: !!scan && scan.tab === "scan", codeLooking: !!scan && scan.tab === "scan" && !found, codeFound: !!found,
      codeArt: ART.chef_code, codeHead: headOf("me"), codeRest: PEOPLE.me.rest, codeHandle: PEOPLE.me.handle,
      codeTabs: [["mine", "My code", () => self.showCode()], ["scan", "Scan", () => self.startScan()]].map(([id, label, pick]) => {
        const on = !!scan && scan.tab === id;
        return { label, pick, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A" };
      }),
      foundHead: found ? headOf(found) : null, foundName: found || "", foundRest: found ? PEOPLE[found].rest : "",
      foundAdd: () => self.addScanned(), scanAgain: () => self.startScan(), leaveCode: () => self.leaveCode(),
      openMyCode: () => self.openCode("mine"), openScan: () => self.openCode("scan"),

      sheetFind: s.sheet === "find", openFind: () => self.setState({ sheet: "find", findText: "" }), backToAdd: () => self.setState({ sheet: "add" }),
      findText: s.findText, onFind: (e) => self.setState({ findText: e.target.value }),
      findIdle: !typed, findMiss: !!typed && !hit, findHit: !!hit,
      hitHead: hit ? headOf(hit) : null, hitName: hit || "", hitRest: hit ? PEOPLE[hit].rest : "", hitMutual: hit ? mutualLine(hit, s.friends) : "",
      hitLabel: isFriend ? "Open" : wants ? "Accept" : asked ? "Requested" : "Add",
      hitBg: asked || isFriend ? "#FFF" : "#1A1A1A", hitFg: isFriend ? "#1A1A1A" : asked ? "#8A8A8A" : "#FFF",
      hitTap: () => (isFriend ? self.go({ s: "rest", who: hit }) : wants ? self.acceptFriend(hit) : self.toggleRequest(hit)),

      sheetFriends: s.sheet === "friends", sheetAdd: s.sheet === "add",
      openFriends: () => self.setState({ sheet: "friends", search: "" }),
      openAdd: () => self.setState({ sheet: "add" }),
      friends, friendCount: friends.length === 1 ? "1 friend" : friends.length + " friends",
      freezeCount: s.freezes + " streak freeze ready",
      search: s.search, onSearch: (e) => self.setState({ search: e.target.value }),
      copyLink: () => {
        copy(groupLink(s.group));
        self.toast("Group link copied");
      },
      contacts: CONTACTS.filter((c) => !s.friends.includes(c.id)).map((c) => {
        const r = !!s.requested[c.id];
        return {
          name: c.name, ini: c.name[0], sub: c.sub, label: r ? "Requested" : "Add", bg: r ? "#FFF" : "#1A1A1A", fg: r ? "#8A8A8A" : "#FFF",
          add: () => self.toggleRequest(c.id)
        };
      })
    };
  }
};
