import { faceImg, imageOf } from "./assets.js";

const load = (name) => fetch(`data/${name}.json`).then((r) => r.json());
const [people, levels, posts, seed, voices, slots, suggestions, lines, contacts, nameWords] = await Promise.all(
  ["people", "levels", "posts", "seed", "voices", "label-slots", "label-suggestions", "demo-lines", "contacts", "restaurant-name-words"].map(load)
);

const byWord = (a, b) => a.localeCompare(b, "en", { sensitivity: "base" });
export const NAME_WORDS = { first: nameWords.first.slice().sort(byWord), second: nameWords.second.slice().sort(byWord) };
export const restaurantName = (name, words) => name[0].toUpperCase() + name.slice(1) + "'s " + words.first + " " + words.second;

export const PEOPLE = Object.fromEntries(
  people.people.map((p) => [p.id, {
    id: p.id, name: p.name, handle: p.handle, rest: restaurantName(p.name, p.restaurant), restWords: p.restaurant, aw: p.awning, kit: p.kitchen,
    c: faceImg(p.face, false), o: faceImg(p.face, true),
    lvl: p.level, hat: p.hat, pitch: p.voice.pitch, rate: p.voice.rate, book: p.menuBook
  }])
);
export const FRIENDS = people.friends;
export const INVITED = people.invited;
export const CONTACTS = contacts;

export const TITLES = levels.titles.map((t) => [t.from, t.title]);
export const XP = levels.xp;
export const ITEMS = Object.fromEntries(
  Object.entries(levels.items).map(([cat, list]) => [cat, list.map((it) => [it.id, it.name, it.level, it.color])])
);
export const UNLOCK = {};
for (const [cat, list] of Object.entries(ITEMS))
  for (const it of list) (UNLOCK[it[2]] ||= []).push(it[1] + (cat === "hats" ? " hat" : cat === "tables" ? " table" : ""));

export const lvlOf = (xp) => { let l = 1; while (25 * (l + 1) * l <= xp) l++; return l; };
export const xpFor = (l) => 25 * l * (l - 1);
export const titleOf = (l) => TITLES.reduce((t, x) => (l >= x[0] ? x[1] : t), TITLES[0][1]);

export const SLOTS = slots.map((s) => ({ tx: s.textX, ty: s.textY, lx: s.lineX, ly: s.lineY, side: s.side === "left" ? "l" : "r" }));
export const lab = (i, t, sub, px, py) => ({ t, sub, px, py, ...SLOTS[i] });
export const SUGGEST = suggestions.map((g) => [g.text, g.sub, g.pointX, g.pointY]);
export const SAY = { me: lines.myReviews, auto: lines.autoReview };
export const VOICES = voices.map((v) => [v.id, v.name, v.tag, v.pitch, v.speed, v.quality, v.tone, v.intonation]);

export function startPosts() {
  return posts.map((p) => ({
    id: p.id, who: p.author, dish: p.dish, cap: p.caption, photo: p.isPhoto, img: imageOf(p.image), blob: p.blob,
    plating: p.plating, ago: p.ago, mins: p.minutesAgo,
    labels: p.labels.map((l) => lab(l.slot, l.text, l.sub, l.pointX, l.pointY)),
    reviews: p.reviews.map((r) => ({ who: r.author, text: r.transcript, dur: r.duration }))
  }));
}

export function seedState() {
  return {
    xp: seed.xp, hat: seed.hat, table: seed.table, banner: seed.banner,
    streaks: Object.fromEntries(Object.entries(seed.streaks).map(([k, v]) => [k, { days: v.days, st: v.turn }])),
    notifs: seed.notifications.map((n) => ({ k: n.id, icon: n.icon, who: n.from, text: n.text, sub: n.sub, go: n.opens })),
    voice: { ...seed.voice }
  };
}
