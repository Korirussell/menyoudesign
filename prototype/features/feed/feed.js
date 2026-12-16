import { PEOPLE } from "../../shared/data.js";

export default {
  vals({ s, feed, friendsShown, yourTurnWith, newOf }) {
    return {
      feed,
      hasFeed: feed.length > 0 && !s.emptyDemo,
      emptyFeed: feed.length === 0 || s.emptyDemo,
      pillFaces: friendsShown.slice(0, 3).map((f) => ({ face: PEOPLE[f].c, hat: PEOPLE[f].hat })),
      yourTurn: yourTurnWith.length,
      newCount: friendsShown.filter(newOf).length
    };
  }
};
