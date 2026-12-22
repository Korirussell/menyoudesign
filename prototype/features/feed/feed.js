export default {
  vals({ s, feed, friendsShown, yourTurnWith, newOf, headOf }) {
    const today = feed.filter((p) => p.days === 0), leftovers = feed.filter((p) => p.days > 0);
    return {
      today, leftovers, noneToday: today.length === 0, hasLeftovers: leftovers.length > 0,
      hasFeed: feed.length > 0 && !s.emptyDemo,
      emptyFeed: feed.length === 0 || s.emptyDemo,
      pillFaces: friendsShown.slice(0, 3).map((f) => headOf(f)),
      yourTurn: yourTurnWith.length,
      feedAlone: friendsShown.length === 0, feedDone: friendsShown.length > 0, pillFlame: friendsShown.length > 0, noDishYet: !s.posts.some((p) => p.who === "me"), pillNew: friendsShown.length === 0, bellDot: s.notifs.length > 0,
      newCount: friendsShown.filter(newOf).length
    };
  }
};
