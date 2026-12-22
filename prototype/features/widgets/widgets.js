export default {
  vals({ s, self, feed, decorate, headOf, LEVELS }) {
    const widgetPost = feed.find((p) => !p.mine);
    const dropPost = s.drop ? decorate(s.posts.find((p) => p.id === s.drop.post)) : null;
    const review = dropPost && dropPost.reviews.find((r) => r.name === s.drop.who);
    return {
      wPost: widgetPost || null, hasWPost: !!widgetPost,
      wDrop: !!dropPost, wNoDrop: !dropPost,
      dropWho: s.drop ? s.drop.who : "", dropHead: s.drop ? headOf(s.drop.who) : null,
      dropText: review ? review.text : "", dropXp: LEVELS,
      openWPost: () => widgetPost && self.go({ s: "dish", id: widgetPost.id }),
      openDrop: () => { if (s.drop) { self.go({ s: "dish", id: s.drop.post }); self.playReview(s.drop.post, s.drop.who, false); } }
    };
  }
};
