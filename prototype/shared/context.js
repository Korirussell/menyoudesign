import { PEOPLE, ITEMS, lvlOf, xpFor } from "./data.js";
import { dishView } from "./dish-view.js";

export function context(self) {
  const s = self.state, t = self.top(), V = s.v, play = s.play;
  Object.assign(PEOPLE.me, s.me);
  const lvl = lvlOf(s.xp), need = xpFor(lvl + 1), have = xpFor(lvl);
  const hatFill = ITEMS.hats.find((h) => h[0] === s.hat)[3];
  const faceOf = (who, talking) => (talking && V.open ? PEOPLE[who].o : PEOPLE[who].c);
  const hatOf = (who) => (who === "me" ? hatFill : PEOPLE[who].hat);
  const lvlFor = (who) => (who === "me" ? lvl : PEOPLE[who].lvl);
  const visible = s.posts.filter((p) => !s.blocked[p.who] && !s.hidden[p.id]);
  const friendsShown = s.friends.filter((f) => !s.blocked[f]);
  const newOf = (who) => visible.some((p) => p.who === who && !s.seen[p.id]);
  const dotsOf = (n) => [0, 1, 2].map((i) => ({ on: i < n ? "#1A1A1A" : "transparent" }));

  const decorate = (p) => {
    const P = PEOPLE[p.who], playing = !!(play && play.post === p.id), mine = p.who === "me";
    const reviewed = p.reviews.some((r) => r.who === "me");
    const capPlaying = playing && !!play.cap, pr = capPlaying ? { who: p.who, text: p.cap } : playing ? p.reviews[play.idx] : null;
    return {
      id: p.id, name: mine ? "you" : P.name, rest: P.rest, ago: p.ago, dish: p.dish, cap: p.cap, img: p.img,
      tileW: p.photo ? 78 : 92, imgW: p.photo ? 196 : 236, imgL: p.photo ? 81 : 61, rot: p.photo ? (p.rot ?? -6) : 0, ...dishView(p),
      hasCap: !!p.cap, capVoice: p.capKind === "voice", capTyped: p.capKind !== "voice", capDur: p.capKind === "voice" ? p.capDur : "",
      capOn: capPlaying, playCap: () => (capPlaying ? self.stopPlay() : self.playCaption(p.id)),
      face: faceOf(p.who, false), hat: hatOf(p.who), lvl: lvlFor(p.who),
      dots: dotsOf(p.plating), nrev: p.reviews.length, revLabel: p.reviews.length === 1 ? "1 voice review" : p.reviews.length + " voice reviews",
      hasRev: p.reviews.length > 0, noRev: p.reviews.length === 0,
      stack: p.reviews.slice(0, 4).map((r) => ({ face: PEOPLE[r.who].c, hat: hatOf(r.who) })),
      labels: (p.labels || []).map(labelView),
      streak: !mine && s.streaks[p.who] && s.streaks[p.who].st === "yours", streakN: s.streaks[p.who] ? s.streaks[p.who].days : 0,
      playing, popFace: pr ? faceOf(pr.who, true) : "", popHat: pr ? hatOf(pr.who) : "#FFF", popText: pr ? (pr.text.length > 32 ? pr.text.slice(0, 30).trim() + "…" : pr.text) : "", popLvl: pr ? lvlFor(pr.who) : 1,
      demo: !!p.demo, face2: p.demo ? PEOPLE.adil.c : "", hat2: PEOPLE.adil.hat, canReview: !mine, mine, reviewed, holdText: reviewed ? "Hold to re-record" : "Hold to review",
      waiting: mine && p.reviews.length === 0, waitText: s.friends.length ? "Your dish is on friends' home screens · waiting for reviews" : "On your menu · invite friends so they can review it",
      open: () => { self.go({ s: "dish", id: p.id }); self.setState({ seen: { ...self.state.seen, [p.id]: true } }); },
      openRest: () => (mine ? self.root("you") : self.go({ s: "rest", who: p.who })),
      playAll: () => (playing ? self.stopPlay() : self.playReview(p.id, 0, true)),
      playLabel: playing && !capPlaying ? "Stop" : "Play all",
      hold: (e) => self.startRec(p.id, e),
      type: () => self.openType(p.id),
      more: () => self.setState({ sheet: "more", sheetPost: p.id, sheetWho: p.who }),
      reviews: p.reviews.map((r, i) => {
        const on = !!(play && play.post === p.id && play.idx === i);
        return {
          name: r.who === "me" ? "you" : r.who, lvl: lvlFor(r.who), text: r.text, dur: (on ? "■ " : "▶ ") + (r.kind === "typed" ? "typed" : r.dur),
          face: faceOf(r.who, false), hat: hatOf(r.who),
          bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", last: i === p.reviews.length - 1 ? "none" : "1px solid #E6E6E6",
          tap: () => (on ? self.stopPlay() : self.playReview(p.id, i, false))
        };
      }),
      xpLine: "+" + { 1: 10, 2: 15, 3: 20 }[p.plating] + " xp", xpSub: "to " + P.name + " · +5 to you"
    };
  };

  const feed = visible.slice().sort((a, b) => a.mins - b.mins).map(decorate);
  const yourTurnWith = friendsShown.filter((f) => s.streaks[f] && s.streaks[f].st === "yours");

  return { s, self, t, V, play, lvl, need, have, hatFill, faceOf, hatOf, lvlFor, visible, friendsShown, newOf, decorate, feed, yourTurnWith };
}

export function labelView(l) {
  return {
    t: l.t, sub: l.sub, hasSub: !!l.sub, px: l.px, py: l.py, lx: l.lx, ly: l.ly, tx: l.tx, ty: l.ty,
    al: l.side === "r" ? "right" : "left", w: l.side === "r" ? 70 : 64
  };
}
