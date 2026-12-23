import { FEED_PAGE } from "../../shared/state.js";

const NEAR_END = 900;

export default {
  vals({ s, self, visible, feed, friendsShown, yourTurnWith, newOf, headOf }) {
    const asking = feed.find((p) => p.asking), cards = feed.map((p) => (p.asking && p !== asking ? { ...p, asking: false } : p));
    const today = cards.filter((p) => p.days === 0), leftovers = cards.filter((p) => p.days > 0), more = visible.length > feed.length;
    return {
      today, leftovers, noneToday: today.length === 0, hasLeftovers: leftovers.length > 0, feedEnd: !more,
      feedScroll: (e) => { const el = e.currentTarget; if (more && el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_END) self.setState({ feedShown: s.feedShown + FEED_PAGE }); },
      hasFeed: feed.length > 0 && !s.emptyDemo,
      emptyFeed: feed.length === 0 || s.emptyDemo,
      pillFaces: friendsShown.slice(0, 3).map((f) => headOf(f)),
      yourTurn: yourTurnWith.length,
      feedAlone: friendsShown.length === 0, feedDone: friendsShown.length > 0, pillFlame: friendsShown.length > 0, noDishYet: !s.posts.some((p) => p.who === "me"), pillNew: friendsShown.length === 0,
      newCount: friendsShown.filter(newOf).length
    };
  }
};
