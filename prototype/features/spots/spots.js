import { PEOPLE } from "../../shared/data.js";
import { spotKey, agoText, ateOut } from "../../shared/food.js";
import { plural } from "../../shared/context.js";
import { bookTile } from "../menu-book/menu-book.js";

const SUGGESTED = 3;
const KINDS = [[null, "All"], ["takeout", "Takeout"], ["dining", "Dining halls"]];
const nameOf = (who) => (who === "me" ? "you" : PEOPLE[who].name);

export function rankSpots(posts, people) {
  const spots = {};
  for (const p of [...posts].sort((a, b) => a.mins - b.mins)) {
    if (!ateOut(p.source) || !p.recipe || !p.recipe.place || !people.includes(p.who)) continue;
    const spot = (spots[spotKey(p.recipe.place)] ||= { key: spotKey(p.recipe.place), place: p.recipe.place, source: p.source, orders: [], verdicts: {} });
    spot.orders.push(p);
    if (p.verdict && !spot.verdicts[p.who]) spot.verdicts[p.who] = p.verdict;
  }
  const say = (spot, verdict) => Object.keys(spot.verdicts).filter((who) => spot.verdicts[who] === verdict);
  return Object.values(spots)
    .map((spot) => ({ ...spot, again: say(spot, "again"), skip: say(spot, "skip") }))
    .map((spot) => ({ ...spot, score: spot.again.length - spot.skip.length }))
    .sort((a, b) => b.score - a.score || b.again.length - a.again.length || b.orders.length - a.orders.length || a.orders[0].mins - b.orders[0].mins);
}

const verdictLine = ({ again, skip }) => [again.length ? again.length + " would go again" : "", skip.length ? skip.length + (skip.length === 1 ? " says skip" : " say skip") : ""].filter(Boolean).join(" · ") || "nobody's said yet";

export default {
  methods: {
    groupsNow() {
      return this.state.groups.filter((g) => g.members.length);
    },
    spotsOf(group) {
      const { posts, blocked, hidden } = this.state;
      return rankSpots(posts.filter((p) => !blocked[p.who] && !hidden[p.id]), ["me", ...group.members]);
    },
    openSpots(id) {
      this.go({ s: "spots" });
      const groups = this.groupsNow();
      this.setState({ spotKind: null, spots: groups.some((g) => g.id === id) ? id : groups[0] && groups[0].id });
    },
    rankLine(post) {
      const key = spotKey(post.recipe.place);
      for (const group of this.groupsNow()) {
        const at = this.spotsOf(group).findIndex((spot) => spot.key === key);
        if (at >= 0) return "No. " + (at + 1) + " on the " + group.name + " list";
      }
      return "";
    },
    knownSpots(typed, source) {
      const places = new Map(this.groupsNow().flatMap((g) => this.spotsOf(g)).filter((spot) => spot.source === source).map((spot) => [spot.key, spot.place])), q = spotKey(typed);
      return [...places].filter(([key, place]) => place !== typed.trim() && key.includes(q)).slice(0, SUGGESTED).map(([, place]) => place);
    }
  },

  vals({ s, self, t, headOf }) {
    const groups = self.groupsNow(), on = t.s === "spots", home = t.s === "you", group = groups.find((g) => g.id === s.spots) || groups[0];
    const looking = s.sheet === "group" && s.groups.find((g) => g.id === s.groupId), theirs = looking && looking.members.length ? self.spotsOf(looking) : [];
    const ranked = group && (on || home) ? self.spotsOf(group) : [], spots = on && s.spotKind ? ranked.filter((x) => x.source === s.spotKind) : ranked, good = spots.filter((x) => x.score >= 0), bad = spots.filter((x) => x.score < 0);
    const row = (x, i) => {
      const quoted = x.orders.find((p) => p.cap), said = [...x.again, ...x.skip], pick = x.orders.find((p) => p.verdict === "again") || x.orders[0];
      return {
        ...bookTile(self, x.orders[0]), open: () => self.openRecipe(pick.id), n: i + 1, place: x.place, order: pick.recipe.text, line: verdictLine(x),
        heads: said.slice(0, 4).map((who) => ({ head: headOf(who), op: x.verdicts[who] === "skip" ? 0.35 : 1 })), quoted: !!quoted, quote: quoted ? quoted.cap : "", by: quoted ? nameOf(quoted.who) : "",
        kind: KINDS.find(([id]) => id === x.source)[1].replace("halls", "hall"), when: plural(x.orders.length, x.source === "dining" ? "visit" : "order") + " · last one " + agoText(x.orders[0].ago)
      };
    };
    return {
      scrSpots: on, groupHasSpots: theirs.length > 0, groupSpotsTop: theirs.length && theirs[0].score >= 0 ? theirs[0].place + " is winning" : "nowhere worth going twice yet", openGroupSpots: () => self.openSpots(looking.id), openSpots: () => self.openSpots(), spotsBy: groups.length > 1 ? "your groups" : "your group", spotsReady: home && spots.length > 0, spotsTop: good.length ? good[0].place + " is winning" : "nowhere worth going twice yet",
      spotGroups: groups.length > 1 ? groups.map((g) => ({ name: g.name, bg: g === group ? "#1A1A1A" : "#FFF", fg: g === group ? "#FFF" : "#1A1A1A", pick: () => self.setState({ spots: g.id }) })) : [],
      spotKinds: KINDS.map(([id, name]) => ({ name, fg: (s.spotKind || null) === id ? "#1A1A1A" : "#9A9A9A", line: (s.spotKind || null) === id ? "#1A1A1A" : "transparent", pick: () => self.setState({ spotKind: id }) })),
      spotCount: plural(spots.length, "spot"), spotRows: good.map(row), spotBad: bad.map((x, i) => row(x, good.length + i)), hasSpotBad: bad.length > 0, spotNone: spots.length === 0
    };
  }
};
