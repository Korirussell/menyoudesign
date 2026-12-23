export function outsideView(self, post, decorate) {
  const { play } = self.state, shown = post.reviews.filter((r) => self.clipFace(post, r.who) !== "out"), page = decorate({ ...post, reviews: shown, outside: true });
  return {
    page,
    rows: page.reviews.map((r, i) => {
      const line = shown[i], on = !!play && play.outsideReview === line.who;
      return { head: self.clipHead(post, line.who), name: self.clipName(post, line.who), text: line.text, dur: r.dur, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", tap: () => (on ? self.stopPlay() : self.playOutside(post, line)) };
    })
  };
}
