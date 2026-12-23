export const CROWD_FROM = 3;

const SEATS = {
  plate: [[56, 24, -24], [240, 20, 22], [36, 226, -16], [262, 224, 16]],
  square: [[88, 8, -10], [206, 6, 8], [36, 226, -16], [262, 224, 16]],
  sticker: [[72, 56, -22], [226, 56, 22], [56, 178, -40], [246, 176, 40]],
  photo: [[40, 246, -6], [150, 250, 4], [252, 246, 8], [98, 252, -4]]
};

export function crowdView(reviewers, talker, playing, view, headOf) {
  const crowd = reviewers.length < CROWD_FROM ? [] : reviewers.slice(0, 4);
  return {
    crowdBehind: crowd.length > 0 && view !== "photo", crowdFront: crowd.length > 0 && view === "photo",
    crowd: crowd.map((who, i) => {
      const [x, y, lean] = SEATS[view][i];
      return {
        head: headOf(who), cls: "jostle" + (playing ? " rowdy" : ""), beat: `animation-delay:${-i * 0.7}s`,
        css: `left:${x}px;top:${y}px;transform:rotate(${lean}deg) scale(${who === talker ? 0 : 1})`
      };
    })
  };
}
