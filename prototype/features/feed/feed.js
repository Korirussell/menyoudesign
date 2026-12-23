import { FEED_PAGE } from "../../shared/state.js";
import { longestStreak } from "../../shared/group.js";
import { munchView } from "../chomp/munch-view.js";

const NEAR_END = 900;

export default {
  vals({ s, self, visible, feed, friendsShown, newOf, headOf }) {
    const asking = feed.find((p) => p.asking), cards = feed.map((p) => ({ ...p, ...(p.asking && p !== asking ? { asking: false } : {}), ...(p.chomping ? {} : munchView(s.munch[p.id], p.biters, p.biteAt, self.munchFace(headOf))) }));
    const today = cards.filter((p) => p.days === 0), leftovers = cards.filter((p) => p.days > 0), more = visible.length > feed.length;
    return {
      today, leftovers, noneToday: today.length === 0, hasLeftovers: leftovers.length > 0, feedEnd: !more,
      feedRef: (self._feedRef ||= (el) => self.watchFeed(el)),
      feedScroll: (e) => { const el = e.currentTarget; self.watchMunch(); if (more && el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_END) self.setState({ feedShown: s.feedShown + FEED_PAGE }); },
      hasFeed: feed.length > 0 && !s.emptyDemo,
      emptyFeed: feed.length === 0 || s.emptyDemo,
      pillFaces: friendsShown.slice(0, 3).map((f) => headOf(f)),
      groupWeeksN: longestStreak(s.groups),
      feedAlone: friendsShown.length === 0, feedDone: friendsShown.length > 0, pillFlame: s.groups.some((g) => g.members.length > 0), feedJoining: s.joining === "waiting", feedStart: friendsShown.length === 0 && !s.joining, noDishYet: !s.posts.some((p) => p.who === "me"), dishSent: s.posts.some((p) => p.who === "me"), pillNew: friendsShown.length === 0,
      newCount: friendsShown.filter(newOf).length
    };
  }
};
