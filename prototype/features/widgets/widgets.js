import { PEOPLE } from "../../shared/data.js";

export default {
  vals({ s, self, feed, decorate, yourTurnWith }) {
    const widgetPost = feed.find((p) => !p.mine);
    const dropPost = s.drop ? decorate(s.posts.find((p) => p.id === s.drop.post)) : null;
    const turnF = yourTurnWith[0];
    return {
      wPost: widgetPost || null, hasWPost: !!widgetPost,
      wDrop: !!dropPost, wNoDrop: !dropPost,
      dropWho: s.drop ? s.drop.who : "", dropFace: s.drop ? PEOPLE[s.drop.who].c : "", dropHat: s.drop ? PEOPLE[s.drop.who].hat : "#FFF",
      dropText: dropPost && dropPost.reviews.length ? dropPost.reviews[dropPost.reviews.length - 1].text : "",
      turnShow: !!turnF, turnNone: !turnF,
      turnFace: turnF ? PEOPLE[turnF].c : "", turnHat: turnF ? PEOPLE[turnF].hat : "#FFF",
      turnDays: turnF ? s.streaks[turnF].days + " days with " + turnF : "",
      openWPost: () => widgetPost && self.go({ s: "dish", id: widgetPost.id }),
      openDrop: () => { if (s.drop) { self.go({ s: "dish", id: s.drop.post }); self.playReview(s.drop.post, 0, false); } },
      openTurn: () => turnF && self.go({ s: "rest", who: turnF })
    };
  }
};
