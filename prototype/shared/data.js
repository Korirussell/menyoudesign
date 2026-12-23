import { ART, faceImg, photoImg } from "./assets.js";
import { LATER } from "./flags.js";
import { newCode } from "./link-code.js";
import { daysAgo } from "./cook-day.js";

const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const [people, levels, posts, menuBook, sources, welcome, seed, stickers, slots, suggestions, lines, contacts, starters, cutouts, blockedWords] = await Promise.all(
  ["people", "levels", "posts", "menu-book", "food-sources", "welcome-post", "seed", "stickers", "label-slots", "label-suggestions", "demo-lines", "contacts", "starter-lines", "food-cutouts", "blocked-words"].map(load)
);

export const PEOPLE = Object.fromEntries(
  people.people.map((p) => [p.id, {
    id: p.id, name: p.name, handle: p.handle, rest: p.restaurant, aw: p.awning, kit: p.kitchen,
    c: p.face === "drawn" ? ART.chef_closed : faceImg(p.face, false), o: p.face === "drawn" ? ART.chef_open : faceImg(p.face, true),
    lvl: p.level, hat: p.hat, inClips: p.inClips, mutuals: p.mutualFriends || [], voice: { pitch: p.voice.pitch, speed: p.voice.speed }
  }])
);
export const isGuest = (who) => who.startsWith("guest");
export const FRIENDS = people.friends;
export const INVITED = people.invited;
export const CONTACTS = contacts;
export const BLOCKED_WORDS = blockedWords;
export const CUTOUTS = Object.fromEntries(cutouts.map((c) => [c.id, c]));

export const TITLES = levels.titles.map((t) => [t.from, t.title]);
export const XP = levels.xp;
export const ITEMS = Object.fromEntries(
  Object.entries(levels.items).map(([cat, list]) => [cat, list.map((it) => [it.id, it.name, it.level, it.color])])
);
export const FREE_HATS = levels.items.hats.filter((h) => h.free).map((h) => h.id);
export const STREAK = levels.streak;
export const UNLOCK = {};
for (const [cat, list] of Object.entries(ITEMS))
  for (const it of list) (UNLOCK[it[2]] ||= []).push(it[1] + (cat === "hats" ? " hat" : cat === "tables" ? " table" : ""));

export const lvlOf = (xp) => { let l = 1; while (25 * (l + 1) * l <= xp) l++; return l; };
export const xpFor = (l) => 25 * l * (l - 1);
export const titleOf = (l) => TITLES.reduce((t, x) => (l >= x[0] ? x[1] : t), TITLES[0][1]);

export const SLOTS = slots.map((s) => ({ tx: s.textX, ty: s.textY, lx: s.lineX, ly: s.lineY, side: s.side === "left" ? "l" : "r" }));
export const lab = (i, t, sub, px, py) => ({ t, sub, px, py, ...SLOTS[i] });
export const SUGGEST = suggestions.map((g) => [g.text, g.sub, g.pointX, g.pointY]);
export const SAY = { me: lines.myReviews, typed: lines.myTypedReview, caption: lines.myVoiceCaption, auto: lines.autoReview, autoBite: lines.autoBite, comeback: lines.myComeback, comebacks: lines.friendComebacks, recipes: lines.myVoiceRecipes, answer: lines.recipeAnswer, guess: lines.photoGuess, linkReviews: lines.linkReviews, webStarters: lines.webReviewStarters, mini: lines.miniAppReview, comebackStarters: lines.comebackStarters };
export const STARTERS = starters;
export const STICKER_PACKS = stickers;
export const SOURCES = sources;

export const toParts = (list) => list.map((x) => ({ t: x.text, sub: x.sub || "", amount: x.amount || "" }));

const parked = (p) => {
  if (LATER) return p;
  const out = sources.some((x) => x.id === p.source && x.eatenOut);
  return { ...p, source: out ? p.source : null, recipe: out ? p.recipe : null, ingredients: [], recipeAskedBy: [], labels: [], stickers: [], caption: p.author === "founders" ? p.caption : { ...p.caption, text: "" } };
};

const toPost = (p) => ({
    id: p.id, who: p.author, dish: p.dish, food: p.food, source: p.source, group: p.group || null, cap: p.caption.text, capKind: p.caption.kind, capDur: p.caption.duration || "",
    recipe: p.recipe && { kind: p.recipe.kind, text: p.recipe.text, dur: p.recipe.duration || "", place: p.recipe.place || "", steps: p.recipe.steps || [] }, ingredients: toParts(p.ingredients), checked: p.ingredientsChecked, askedBy: p.recipeAskedBy, verdict: p.verdict || null,
    hasPlate: CUTOUTS[p.image]?.hasPlate, img: photoImg(p.image), full: p.originalPhoto ? photoImg(p.originalPhoto) : null, blob: p.blob,
    view: p.view, table: p.table, stickers: p.stickers.map((k) => ({ id: k.id, x: k.x, y: k.y, rot: k.rotation })), ago: p.ago, mins: p.minutesAgo, days: daysAgo(p.minutesAgo), bites: p.bites,
    labels: p.labels.map((l) => lab(l.slot, l.text, l.sub, l.pointX, l.pointY)),
    reviews: p.reviews.map((r) => ({ who: r.author, kind: r.kind, text: r.transcript, dur: r.duration || "", reaction: r.reaction || null, comebacks: (r.comebacks || []).map((c) => ({ who: c.author, kind: c.kind, text: c.transcript, dur: c.duration || "" })) }))
});
export const startPosts = () => [...posts, ...menuBook].map(parked).map(toPost);
export const welcomePost = () => ({ ...toPost(parked(welcome)), demo: true });

const ME = { rest: PEOPLE.me.rest, c: PEOPLE.me.c, o: PEOPLE.me.o };

const withCode = (group) => ({ ...group, code: newCode() });
export const emptyGroup = (name) => ({ id: newCode(), name, code: newCode(), members: [], in: [], weeks: 0, mealDays: ["sun"] });

export function newcomerSeed() {
  return {
    me: { ...ME, rest: "Kori's Kitchen" }, friends: [], friendRequests: [], saved: [], groups: [emptyGroup("my group")], groupWaiting: [], notifs: [], notifPermission: "unasked", soundsAsked: false, clipOkays: {}, friendsAlways: {}, clipsOfMe: [], clipsToFinish: [], widgetOffered: false, xp: 0, hat: FREE_HATS[Math.floor(Math.random() * FREE_HATS.length)],
    table: "plain", voice: { ...seed.voice, sounds: 0 }
  };
}

export function seedState() {
  return {
    me: { ...ME }, friends: [...FRIENDS], friendRequests: people.friendRequests.map((r) => ({ who: r.from, ago: r.ago })), saved: [...seed.savedDishes], notifPermission: "on", soundsAsked: true, clipOkays: { ...seed.clipOkays }, friendsAlways: seed.friendsAlwaysOkay, widgetOffered: true, clipsToFinish: seed.clipsToFinish.map((c) => ({ ...c })), clipsOfMe: seed.clipsOfMe.map((c) => ({ id: c.id, from: c.from, post: c.dish, face: c.face, seen: false })),
    xp: seed.xp, hat: seed.hat, table: seed.table, banner: seed.banner,
    groups: seed.groups.map(withCode), groupWaiting: seed.groupWaiting.map((r) => ({ who: r.from, group: r.group, ago: r.ago })),
    weekLeft: seed.streakWeekDaysLeft, freezes: seed.streakFreezes,
    notifs: seed.notifications.filter((n) => LATER || n.kind !== "ask").map((n) => ({ k: n.id, kind: n.kind, icon: n.icon, who: n.from, text: n.text, sub: n.sub, go: n.opens })),
    voice: { ...seed.voice, sounds: LATER ? seed.voice.sounds : 0 }
  };
}

export const groupSeed = () => ({ friendsAlways: seed.friendsAlwaysOkay, groups: [withCode(seed.groups[0])], friends: [...FRIENDS] });
