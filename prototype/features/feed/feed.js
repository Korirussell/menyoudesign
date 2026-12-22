import { PEOPLE } from "../../shared/data.js";

export default {
  vals({ s, feed, friendsShown, yourTurnWith, newOf }) {
    return {
      feed,
      hasFeed: feed.length > 0 && !s.emptyDemo,
      emptyFeed: feed.length === 0 || s.emptyDemo,
      pillFaces: friendsShown.slice(0, 3).map((f) => ({ face: PEOPLE[f].c, hat: PEOPLE[f].hat })),
      yourTurn: yourTurnWith.length,
      feedAlone: friendsShown.length === 0, feedDone: friendsShown.length > 0, pillFlame: friendsShown.length > 0, noDishYet: !s.posts.some((p) => p.who === "me"), pillNew: friendsShown.length === 0, bellDot: s.notifs.length > 0,
      newCount: friendsShown.filter(newOf).length
    };
  }
};
