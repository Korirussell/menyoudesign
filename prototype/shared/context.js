import { PEOPLE, ITEMS, LEFTOVER_DAYS, XP, lvlOf, xpFor } from "./data.js";
import { dishView } from "./dish-view.js";
import { crowdView } from "./crowd.js";
import { chompView } from "./chomp-view.js";
import { stickerImg } from "./assets.js";
import { LEVELS } from "./flags.js";
import { lockedRecipe, wantsRecipe } from "./recipe.js";
import { sourceView, cardName, recipeQuestion } from "./food.js";

export const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

const BUBBLE_LINE = 42, LINES_OVER_HEAD = 3, HEAD_TOP = 112;
const headTopUnder = (text) => HEAD_TOP + 17 * Math.max(0, Math.ceil(text.length / BUBBLE_LINE) - LINES_OVER_HEAD);

export function context(self) {
  const s = self.state, t = self.top(), V = s.v, play = s.play;
  Object.assign(PEOPLE.me, s.me);
  if (s.guest) PEOPLE.guest.name = s.guest.name;
  const lvl = lvlOf(s.xp), need = xpFor(lvl + 1), have = xpFor(lvl);
  const hatFill = ITEMS.hats.find((h) => h[0] === s.hat)[3];
  const faceOf = (who, talking) => (talking && V.open ? PEOPLE[who].o : PEOPLE[who].c);
  const hatOf = (who) => (who === "me" ? hatFill : PEOPLE[who].hat);
  const lvlFor = (who) => (who === "me" ? lvl : PEOPLE[who].lvl);
  const visible = s.posts.filter((p) => !s.blocked[p.who] && !s.hidden[p.id]);
  const friendsShown = s.friends.filter((f) => !s.blocked[f]);
  const newOf = (who) => visible.some((p) => p.who === who && p.days === 0 && !s.seen[p.id]);

  const headOf = (who, talking) => ({
    who, face: talking && V.open ? PEOPLE[who].o : PEOPLE[who].c, openFace: PEOPLE[who].o, hat: hatOf(who), lvl: lvlFor(who),
    ...(talking ? { open: V.open, loud: V.loud, side: V.side, shout: V.shout, hop: V.hop, fx: s.fx } : {})
  });

  const decorate = (p) => {
    const P = PEOPLE[p.who], playing = !!(play && play.post === p.id && !play.clip), mine = p.who === "me";
    const reviews = p.reviews.filter((r) => !s.blocked[r.who]), bites = p.bites.filter((b) => !s.blocked[b]);
    const reviewed = reviews.some((r) => r.who === "me"), bitten = bites.includes("me"), k = s.streaks[p.who];
    const capPlaying = playing && !!play.cap, talker = playing ? play.who : null, said = playing ? play.text : "";
    const view = dishView({ ...p, bites }), locked = lockedRecipe(p), first = reviews.find((r) => r.who !== "me");
    return {
      id: p.id, source: sourceView(p.source), cardName: cardName(p.source), openRecipe: () => self.openRecipe(p.id), locked,
      recipeLine: locked ? "Review it and " + P.name + " tells you how" : !p.recipe ? cardName(p.source) : p.source === "takeout" ? "Where " + P.name + " got it" : "How " + P.name + " made it",
      asking: wantsRecipe({ ...p, reviews }) && !s.notAsked[p.id], askHead: first && headOf(first.who), askWhat: recipeQuestion(p.source),
      askWhy: reviews.length === 1 && first ? PEOPLE[first.who].name + "'s review is in" : plural(reviews.length, "review") + " in",
      tell: () => self.openTell(p.id), dontTell: () => self.setState({ notAsked: { ...self.state.notAsked, [p.id]: true } }),
      name: mine ? "you" : P.name, rest: P.rest, ago: p.ago, dish: p.dish, cap: p.cap, img: p.img, days: p.days,
      tileW: p.photo ? 78 : 92, imgW: p.photo ? 196 : 236, imgL: p.photo ? 81 : 61, rot: p.photo ? (p.rot ?? -6) : 0, ...view,
      ...crowdView(reviews.map((r) => r.who), talker, playing, view.view, (who) => headOf(who)),
      ...chompView(s.chomp && s.chomp.post === p.id ? s.chomp : null, view.biteAt, (who, open) => ({ ...headOf(who), open, face: open ? PEOPLE[who].o : PEOPLE[who].c, loud: open ? 1 : 0 })),
      hasCap: !!p.cap, capVoice: p.capKind === "voice", capTyped: p.capKind !== "voice", capDur: p.capKind === "voice" ? p.capDur : "",
      capOn: capPlaying, playCap: () => (capPlaying ? self.stopPlay() : self.playCaption(p.id)),
      head: headOf(p.who), lvl: lvlFor(p.who), nrev: reviews.length,
      revLabel: [reviews.length || !bites.length ? plural(reviews.length, "review") : "", bites.length ? plural(bites.length, "bite") : ""].filter(Boolean).join(" · "),
      hasRev: reviews.length > 0, noRev: reviews.length === 0,
      stack: reviews.slice(0, 4).map((r) => headOf(r.who)),
      labels: (p.labels || []).map(labelView),
      streak: !mine && !!k && k.st === "yours", streakN: k ? k.weeks : 0, streakLine: k ? P.name + " cooked this week · " + plural(s.weekLeft, "day") + " left to keep your " + plural(k.weeks, "week") : "",
      playing, popHead: talker ? headOf(talker, true) : null, popText: said, popTop: headTopUnder(said),
      demo: !!p.demo, head2: p.demo ? headOf("adil") : null, canReview: !mine, mine, reviewed, holdText: reviewed ? "Hold to redo" : "Hold to review",
      chompText: bitten ? "Bitten" : "Chomp", chompStyle: bitten ? "color:#9A9A9A;border-color:#E4E4E4" : "", chomp: () => self.chomp(p.id),
      waiting: mine && reviews.length === 0 && bites.length === 0, waitText: s.friends.length ? "Your dish is on friends' home screens · waiting for the first bite" : "On your menu · invite friends so they can take a bite",
      open: () => { self.go({ s: "dish", id: p.id }); self.setState({ seen: { ...self.state.seen, [p.id]: true } }); },
      openRest: () => (mine ? self.root("you") : self.go({ s: "rest", who: p.who })),
      playAll: () => (playing ? self.stopPlay() : self.playReview(p.id, reviews[0].who, true)),
      playLabel: playing && !capPlaying ? "Stop" : "Play all",
      hold: (e) => self.startRec(p.id, e),
      type: () => self.openType(p.id),
      more: () => self.setState({ sheet: "more", sheetPost: p.id, sheetWho: p.who }),
      reviews: reviews.map((r, i) => {
        const on = !!(playing && play.review === r.who && !play.thanks), thanking = !!(playing && play.review === r.who && play.thanks);
        const reply = r.reply || {}, canReply = mine && r.who !== "me", canShare = self.canShare(p, r);
        return {
          name: r.who === "me" ? "you" : PEOPLE[r.who].name, lvl: lvlFor(r.who), text: r.text, dur: (on ? "■ " : "▶ ") + (r.kind === "typed" ? "typed" : r.dur),
          head: headOf(r.who), bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", last: i === reviews.length - 1 ? "none" : "1px solid #E6E6E6",
          tap: () => (on ? self.stopPlay() : self.playReview(p.id, r.who, false)),
          canReply, replyLabel: r.reply ? "Edit reply" : "Reply", openReply: () => self.openReply(p.id, r.who),
          canShare, share: () => self.openShare(p.id, r.who),
          reacted: !!reply.reaction, reactionImg: reply.reaction ? stickerImg(reply.reaction) : "", cookHead: headOf(p.who),
          thanked: !!reply.thanks, thanksDur: (thanking ? "■ " : "▶ ") + (reply.thanks ? reply.thanks.dur : ""), thanksBg: thanking ? "#1A1A1A" : "#FFF", thanksFg: thanking ? "#FFF" : "#1A1A1A",
          tapThanks: () => (thanking ? self.stopPlay() : self.playThanks(p.id, r.who, false)),
          canRemove: mine && r.who === "guest", remove: () => self.removeGuest(p.id),
          extras: canReply || canShare || !!r.reply
        };
      }),
      xpLine: "+" + XP.reviewReceived + " xp", xpSub: "to " + P.name + " · +" + XP.reviewGiven + " to you"
    };
  };

  const feed = visible.filter((p) => p.days <= LEFTOVER_DAYS).sort((a, b) => a.mins - b.mins).map(decorate);
  const yourTurnWith = friendsShown.filter((f) => s.streaks[f] && s.streaks[f].st === "yours");

  return { s, self, t, V, play, lvl, need, have, hatFill, faceOf, hatOf, lvlFor, headOf, visible, friendsShown, newOf, decorate, feed, yourTurnWith, LEVELS };
}

export function labelView(l) {
  return {
    t: l.t, sub: l.sub, hasSub: !!l.sub, px: l.px, py: l.py, lx: l.lx, ly: l.ly, tx: l.tx, ty: l.ty,
    al: l.side === "r" ? "right" : "left", w: l.side === "r" ? 70 : 64
  };
}
