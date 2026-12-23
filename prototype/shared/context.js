import { PEOPLE, ITEMS, XP, lvlOf, xpFor, isGuest } from "./data.js";
import { dishView } from "./dish-view.js";
import { crowdView } from "./crowd.js";
import { chompView } from "../features/chomp/chomp-view.js";
import { crumbPile } from "../features/chomp/munch-view.js";
import { startersFor } from "./starter-lines.js";
import { stickerImg } from "./assets.js";
import { LEVELS } from "./flags.js";
import { wantsRecipe } from "./recipe.js";
import { ateOut, hasCard, sourceView, cardName, recipeQuestion, askFriend, verdictName } from "./food.js";
import { weekLine, groupsWith, keptThisWeek } from "./group.js";

export const plural = (n, word, many = word + "s") => n + " " + (n === 1 ? word : many);

const BUBBLE_LINE = 42, LINES_OVER_HEAD = 3, HEAD_TOP = 112;
const headTopUnder = (text) => HEAD_TOP + 17 * Math.max(0, Math.ceil(text.length / BUBBLE_LINE) - LINES_OVER_HEAD);

const hatOfMe = (s) => ITEMS.hats.find((h) => h[0] === s.hat)[3];

export function headFor(self, who, talking) {
  const s = self.state, V = s.v, P = PEOPLE[who];
  return {
    who, face: talking && V.open ? P.o : P.c, openFace: P.o, hat: who === "me" ? hatOfMe(s) : P.hat, lvl: who === "me" ? lvlOf(s.xp) : P.lvl,
    ...(talking ? { open: V.open, loud: V.loud, side: V.side, shout: V.shout, hop: V.hop, fx: s.fx } : {})
  };
}

export function context(self) {
  const s = self.state, t = self.top(), V = s.v, play = s.play;
  Object.assign(PEOPLE.me, s.me);
  for (const id of Object.keys(s.guests)) PEOPLE[id] = { ...PEOPLE.guest, id, ...s.guests[id] };
  const lvl = lvlOf(s.xp), need = xpFor(lvl + 1), have = xpFor(lvl);
  const hatFill = hatOfMe(s);
  const faceOf = (who, talking) => (talking && V.open ? PEOPLE[who].o : PEOPLE[who].c);
  const hatOf = (who) => (who === "me" ? hatFill : PEOPLE[who].hat);
  const lvlFor = (who) => (who === "me" ? lvl : PEOPLE[who].lvl);
  const visible = s.posts.filter((p) => !s.blocked[p.who] && !s.hidden[p.id]);
  const friendsShown = s.friends.filter((f) => !s.blocked[f]);
  const newOf = (who) => visible.some((p) => p.who === who && p.days === 0 && !s.seen[p.id]);

  const headOf = (who, talking) => headFor(self, who, talking);

  const decorate = (p) => {
    const P = PEOPLE[p.who], shown = p.outside ? (who, talking) => self.clipHead(p.id, who, talking) : headOf, playing = !!(play && play.post === p.id && !play.clip), mine = p.who === "me";
    const reviews = p.reviews.filter((r) => !s.blocked[r.who]), bites = p.bites.filter((b) => !s.blocked[b]);
    const reviewed = reviews.some((r) => r.who === "me"), bitten = bites.includes("me");
    const capPlaying = playing && !!play.cap, talker = playing ? play.who : null, said = playing ? play.text : "";
    const view = dishView({ ...p, bites }), first = reviews.find((r) => r.who !== "me"), askers = p.askedBy.filter((who) => !s.blocked[who]);
    const open = mine ? null : groupsWith(s.groups, p.who).find((g) => !keptThisWeek(g) && !g.in.includes("me"));
    return {
      id: p.id, source: sourceView(p.source), cardName: cardName(p.source), openRecipe: () => self.openRecipe(p.id), carded: hasCard(p.source), untold: mine && !hasCard(p.source), onlyFor: p.group ? " · " + (s.groups.find((g) => g.id === p.group) || { name: "a group" }).name : "",
      recipeLine: !p.recipe ? cardName(p.source) : ateOut(p.source) ? "Where " + P.name + " got it" + (p.verdict ? " · " + verdictName(p.verdict, p.source).toLowerCase() : "") : "How " + P.name + " made it",
      canAsk: !mine && !p.recipe && !askers.includes("me"), asked: !mine && !p.recipe && askers.includes("me"), askText: askFriend(p.source), ask: () => self.askRecipe(p.id),
      asking: hasCard(p.source) && wantsRecipe({ ...p, reviews, askedBy: askers }) && (s.notAsked[p.id] === undefined || askers.length > s.notAsked[p.id]), askHead: askers.length ? headOf(askers[0]) : first && headOf(first.who), askWhat: recipeQuestion(p.source),
      askWhy: askers.length ? PEOPLE[askers[0]].name + (askers.length > 1 ? " and " + (askers.length - 1) + " more want" : " wants") + " to know" : reviews.length === 1 && first ? PEOPLE[first.who].name + "'s review is in" : plural(reviews.length, "review") + " in",
      tell: () => self.openTell(p.id), dontTell: () => self.setState({ notAsked: { ...self.state.notAsked, [p.id]: askers.length } }),
      name: mine ? "you" : P.name, rest: P.rest, ago: p.ago, dish: p.dish, cap: p.cap, img: p.img, days: p.days,
      tileW: p.hasPlate ? 78 : 74, rot: p.hasPlate ? (p.rot ?? -6) : 0, ...view,
      ...crowdView(reviews.map((r) => r.who), talker, playing, view.view, (who) => shown(who)),
      ...chompView(s.chomp && s.chomp.post === p.id ? s.chomp : null, view.biteAt, (who, open) => ({ ...headOf(who), open, face: open ? PEOPLE[who].o : PEOPLE[who].c, loud: open ? 1 : 0 })),
      hasCap: !!p.cap, capVoice: p.capKind === "voice", capTyped: p.capKind !== "voice", capDur: p.capKind === "voice" ? p.capDur : "",
      capOn: capPlaying, playCap: () => (capPlaying ? self.stopPlay() : self.playCaption(p.id)),
      head: headOf(p.who), lvl: lvlFor(p.who), nrev: reviews.length,
      revLabel: [bites.length || !reviews.length ? plural(bites.length, "chomp") : "", reviews.length ? plural(reviews.length, "review") : ""].filter(Boolean).join(" · "),
      biters: bites, chompCount: bites.length, crumbPile: crumbPile(bites.length), hasPile: bites.length > 0, hasChomps: bites.length > 0, chompers: bites.slice(0, 6).map((b) => ({ head: headOf(b), name: b === "me" ? "you" : PEOPLE[b].name })),
      hasRev: reviews.length > 0, noRev: reviews.length === 0,
      stack: [...new Set([...bites, ...reviews.map((r) => r.who)])].slice(0, 4).map((who) => headOf(who)),
      labels: (p.labels || []).map(labelView),
      streak: !!open, streakLine: open ? "🔥 " + open.name + " · " + weekLine(open, s.weekLeft) : "",
      playing, popHead: talker ? shown(talker, true) : null, popText: said, popTop: headTopUnder(said),
      demo: !!p.demo, head2: p.demo ? headOf("adil") : null, canReview: !mine, mine, reviewed, holdText: reviewed ? "Hold to redo" : "Hold to review",
      chompText: bitten ? "Chomped" : "Chomp", chompCls: "btn chompbtn" + (bitten ? " done" : ""), chomp: () => self.chomp(p.id),
      waiting: mine && reviews.length === 0 && bites.length === 0, waitText: s.friends.length ? "Your dish is on friends' home screens · waiting for the first chomp" : "On your menu · invite friends so they can take a chomp",
      starting: !mine && !reviewed && !p.demo, starters: startersFor(p).map(({ text }) => ({ text, pick: () => self.openType(p.id, text) })),
      tapDish: () => self.tapDish(p.id, mine),
      open: () => { self.go({ s: "dish", id: p.id }); self.setState({ seen: { ...self.state.seen, [p.id]: true } }); },
      openRest: () => (mine ? self.root("you") : self.go({ s: "rest", who: p.who })),
      playAll: () => (playing ? self.stopPlay() : self.playReview(p.id, reviews[0].who, true)),
      playLabel: playing && !capPlaying ? "Stop" : "Play all",
      hold: (e) => self.startRec(p.id, e),
      type: () => self.openType(p.id),
      more: () => self.setState({ sheet: "more", sheetPost: p.id, sheetWho: p.who }),
      reviews: reviews.map((r, i) => {
        const talking = playing && play.review === r.who, on = talking && play.comeback === undefined, thread = self.comebacksOf(p, r);
        const canComeBack = !p.demo && !!self.toAnswer(p, r), canShare = self.canShare(p, r), lastMine = thread.length > 0 && thread[thread.length - 1].who === "me";
        return {
          name: r.who === "me" ? "you" : PEOPLE[r.who].name, lvl: lvlFor(r.who), text: r.text, dur: (on ? "■ " : "▶ ") + (r.kind === "typed" ? "typed" : r.dur),
          head: headOf(r.who), bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#1A1A1A", last: i === reviews.length - 1 ? "none" : "1px solid #E6E6E6",
          tap: () => (on ? self.stopPlay() : self.playReview(p.id, r.who, false)),
          comebacks: thread.map((c, n) => {
            const now = talking && play.comeback === n;
            return {
              name: c.who === "me" ? "you" : PEOPLE[c.who].name, head: headOf(c.who), text: c.text, dur: (now ? "■ " : "▶ ") + (c.dur || "typed"), bg: now ? "#1A1A1A" : "#FFF", fg: now ? "#FFF" : "#1A1A1A",
              tap: () => { if (now) return self.stopPlay(); self.stopPlay(); self.playComeback(p.id, r.who, n, false); }
            };
          }),
          canComeBack, comebackLabel: lastMine ? "Change comeback" : "Comeback", openComeback: () => self.openComeback(p.id, r.who),
          canShare, share: () => self.openShare(p.id, r.who),
          reacted: !!r.reaction, reactionImg: r.reaction ? stickerImg(r.reaction) : "",
          canRemove: mine && isGuest(r.who), remove: () => self.removeGuest(p.id, r.who),
          extras: canComeBack || canShare
        };
      }),
      xpLine: "+" + XP.reviewReceived + " xp", xpSub: "to " + P.name + " · +" + XP.reviewGiven + " to you"
    };
  };

  const feed = [...visible].sort((a, b) => a.mins - b.mins).slice(0, s.feedShown).map(decorate);

  return { s, self, t, V, play, lvl, need, have, hatFill, faceOf, hatOf, lvlFor, headOf, visible, friendsShown, newOf, decorate, feed, LEVELS };
}

export function labelView(l) {
  return {
    t: l.t, sub: l.sub, hasSub: !!l.sub, px: l.px, py: l.py, lx: l.lx, ly: l.ly, tx: l.tx, ty: l.ty,
    al: l.side === "r" ? "right" : "left", w: l.side === "r" ? 70 : 64
  };
}
