import { PEOPLE, CONTACTS, INVITED, startPosts, groupSeed, emptyGroup } from "../../shared/data.js";
import { newCode } from "../../shared/link-code.js";
import { withIn, weekLine, groupsWith } from "../../shared/group.js";
import { plural } from "../../shared/context.js";
import { ART } from "../../shared/assets.js";
import { startSelfie, stopSelfie } from "../../shared/selfie.js";

export const JOIN_DEMO = "jennah";
export const groupLink = (group) => "menyou.app/g/" + group.code;
export const copy = (text) => { try { navigator.clipboard && navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} };
const LET_IN_AGAIN_MS = 2000, NAME_MAX = 18, ROW_HEADS = 4;
const SCAN_DEMO = "tre", SCAN_MS = 2600;
const HIDDEN_FROM_SEARCH = ["me", "founders", "guest"];
const mutualLine = (who, friends) => {
  const both = PEOPLE[who].mutuals.filter((m) => friends.includes(m));
  return both.length ? "friends with " + both.join(" and ") : PEOPLE[who].handle;
};

export default {
  methods: {
    keepStreaks(group) { return this.countIn("me", group); },
    friendKeeps(who) { return this.countIn(who); },
    countIn(who, only) {
      const before = this.state.groups, touched = groupsWith(before, who).filter((g) => typeof only !== "string" || g.id === only), groups = before.map((g) => (touched.includes(g) ? withIn(g, who) : g));
      this.setState({ groups });
      return groups.filter((g, i) => g.weeks > before[i].weeks).length;
    },
    patchGroup(id, change) { this.setState({ groups: this.state.groups.map((g) => (g.id === id ? { ...g, ...change(g) } : g)) }); },
    openGroup(id) { this.setState({ sheet: "group", groupId: id }); },
    newGroup() {
      const s = this.state, made = { ...emptyGroup("new group"), in: s.groups.some((g) => g.in.includes("me")) ? ["me"] : [] };
      this.setState({ groups: s.groups.concat([made]) });
      this.openGroup(made.id);
    },
    leaveGroup(id) {
      const { name } = this.state.groups.find((g) => g.id === id);
      this.setState({ groups: this.state.groups.filter((g) => g.id !== id), groupWaiting: this.state.groupWaiting.filter((r) => r.group !== id), sheet: "friends" });
      this.toast("You left " + name + " · you're still friends");
    },
    befriend(who) {
      const s = this.state;
      if (s.friends.includes(who)) return;
      this.setState({
        friends: s.friends.concat([who]), friendRequests: s.friendRequests.filter((r) => r.who !== who), requested: { ...s.requested, [who]: false }
      });
      const [first, another] = this.state.groups;
      if (!first || another || first.members.length) return;
      this.patchGroup(first.id, () => ({ members: [who] }));
      if (this.offerWidget) this.offerWidget();
    },
    addToGroup(who, id) {
      const active = this.state.groups.some((g) => g.in.includes(who));
      this.patchGroup(id, (g) => {
        const grown = { ...g, members: g.members.filter((m) => m !== who).concat([who]) };
        return active ? withIn(grown, who) : grown;
      });
      this.setState({ groupWaiting: this.state.groupWaiting.filter((r) => r.who !== who) });
      this.toast(who + "'s in " + this.state.groups.find((g) => g.id === id).name);
    },
    okayGroup(who) {
      const { group } = this.state.groupWaiting.find((r) => r.who === who);
      this.befriend(who);
      this.addToGroup(who, group);
    },
    turnAway(who) {
      this.setState({ groupWaiting: this.state.groupWaiting.filter((r) => r.who !== who) });
      this.toast("Not let in · " + who + " isn't told");
    },
    textGroupLink(group) {
      copy(groupLink(group));
      this.toast("Demo · Messages opens with the " + group.name + " link");
    },
    renewGroupLink(id) {
      this.patchGroup(id, () => ({ code: newCode() }));
      this.toast("New link made · the old one stopped working");
    },
    letIn() {
      if (this.top().s !== "feed") return (this._joinT = setTimeout(() => this.letIn(), LET_IN_AGAIN_MS));
      const theirs = startPosts().filter((p) => p.who !== "me").map((p) => ({ ...p, reviews: p.reviews.filter((r) => r.who !== "me"), bites: p.bites.filter((b) => b !== "me") }));
      this.setState({ ...groupSeed(), joining: null, posts: [...this.state.posts, ...theirs] });
      this.toast(JOIN_DEMO + " let you in · you're all friends now");
      if (this.offerWidget) this.offerWidget();
    },
    acceptFriend(who) {
      this.befriend(who);
      this.toast(who + "'s in · their dishes land in your feed");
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
    }
  },

  vals({ s, self, t, visible, friendsShown, newOf, headOf }) {
    const scan = t.s === "code" ? s.scan : null, found = scan && scan.found, typed = s.findText.trim().toLowerCase().replace(/^@/, "");
    const hit = typed && Object.keys(PEOPLE).find((p) => !HIDDEN_FROM_SEARCH.includes(p) && !s.blocked[p] && PEOPLE[p].handle === "@" + typed);
    const isFriend = hit && s.friends.includes(hit), asked = hit && s.requested[hit], wants = hit && s.friendRequests.some((r) => r.who === hit);
    const q = (s.search || "").toLowerCase(), group = s.groups.find((g) => g.id === s.groupId), [main] = s.groups;
    const outside = group ? friendsShown.filter((f) => !group.members.includes(f)) : [];
    const friends = friendsShown
      .filter((f) => !q || f.includes(q) || PEOPLE[f].rest.toLowerCase().includes(q))
      .map((f) => {
        const latest = visible.filter((p) => p.who === f && p.days === 0).sort((a, b) => a.mins - b.mins)[0];
        const fresh = newOf(f);
        return {
          name: f, rest: PEOPLE[f].rest, when: latest ? (fresh ? "new · " : "") + latest.ago : "no dishes today", isNew: fresh,
          head: headOf(f),
          groups: groupsWith(s.groups, f).map((g) => g.name).join(" · "),
          sort: fresh ? 0 : 1,
          open: () => self.go({ s: "rest", who: f })
        };
      })
      .sort((a, b) => a.sort - b.sort);

    return {
      friendsNone: s.friends.length === 0, friendsInvited: s.friends.length > 0 && !q,
      invited: INVITED.filter((p) => !s.friends.includes(p.id)).map((p) => ({ name: p.name, sub: p.status, ini: p.name[0].toUpperCase() })),
      groupsShown: !q && friendsShown.length > 0, newGroup: () => self.newGroup(),
      groupRows: s.groups.map((g) => ({
        name: g.name, address: groupLink(g), flame: g.members.length > 0, weeks: "🔥 " + g.weeks, line: g.members.length ? weekLine(g, s.weekLeft) : "just you so far · one friend starts it",
        heads: ["me", ...g.members].slice(0, ROW_HEADS).map((who) => headOf(who)), open: () => self.openGroup(g.id), text: () => self.textGroupLink(g)
      })),
      sheetGroup: s.sheet === "group" && !!group, groupName: group ? group.name : "", groupNameMax: NAME_MAX, onGroupName: (e) => self.patchGroup(group.id, () => ({ name: e.target.value.slice(0, NAME_MAX) })),
      groupWeeks: group && group.members.length ? "🔥 " + plural(group.weeks, "week") : "", groupLine: !group ? "" : group.members.length ? weekLine(group, s.weekLeft) : "Add one friend and the streak starts",
      groupHeads: group ? ["me", ...group.members].map((who) => ({ head: headOf(who), name: who === "me" ? "you" : who, tick: group.in.includes(who), op: group.in.includes(who) ? 1 : 0.4 })) : [],
      groupAdds: outside.map((f) => ({ name: f, head: headOf(f), add: () => self.addToGroup(f, group.id) })), groupCanAdd: outside.length > 0,
      groupAddress: group ? groupLink(group) : "", groupText: () => self.textGroupLink(group), groupRenew: () => self.renewGroupLink(group.id), groupLeave: () => self.leaveGroup(group.id), groupBack: () => self.setState({ sheet: "friends" }),
      groupLink: main ? groupLink(main) : "", textGroup: () => (main ? self.textGroupLink(main) : self.newGroup()),
      joining: s.joining === "waiting", joinVia: JOIN_DEMO,
      hasGroupWaiting: s.groupWaiting.length > 0 && !q,
      groupWaiting: s.groupWaiting.map((r) => ({
        name: r.who, head: headOf(r.who), sub: s.groups.find((g) => g.id === r.group).name + " · " + mutualLine(r.who, s.friends), okay: () => self.okayGroup(r.who), no: () => self.turnAway(r.who)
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
      search: s.search, onSearch: (e) => self.setState({ search: e.target.value }),
      copyLink: () => {
        if (!main) return self.newGroup();
        copy(groupLink(main));
        self.toast("The " + main.name + " link is copied");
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
