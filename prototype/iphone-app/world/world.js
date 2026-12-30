import { hash, any, pick, wait } from "../core/dom.js";
import { HATS, PLAIN } from "../core/hats.js";
import { recorded } from "../voice/speaker.js";
import { tune, USUAL } from "../voice/gibberish.js";
import { learn } from "../voice/gibberish.js";
import { FIRST, OWN_SOUNDS, syllable } from "../voice/syllables.js";
import { PEOPLE, FIRST_FRIENDS } from "./people.js";
import { DISHES, LATER, SAYINGS, TICKETS, WISHES, TALLIES } from "./dishes.js";
import { PLACES } from "./places.js";

const SPOTS = { receipt: [47, 470, -8], place: [338, 474, 9], photo: [58, 212, -9] };
export const FEWEST = 3, BITES = 5;
let made = 0;
export const newId = () => `made${++made}`;

const listeners = new Set();
export const onChange = (tell) => { listeners.add(tell); return () => listeners.delete(tell); };
export const changed = (what = {}) => { for (const tell of [...listeners]) tell(what); };

const eatenAtFirst = (mark) => hash("ate" + mark) % 5;

const comment = (who, words, mark, { voice, at }) => ({ id: mark, who, words, at, eaten: eatenAtFirst(mark), iAte: false, voice: voice ? recorded(words, who, 1.9) : null });

function serve(dish, at) {
  const talk = (dish.talk || []).map(([first, ...rest], i) => ({
    ...comment(first[0], first[1], `review:${dish.id}:${first[0]}`, { voice: first[2] === "voice", at: at + (9 + i * 7) * 60000 }),
    comebacks: rest.map(([who, words], k) => comment(who, words, `comeback:${dish.id}-${i}-${k}`, { at: at + (11 + i * 7 + k * 2) * 60000 }))
  }));
  return {
    id: dish.id, who: dish.who, name: dish.name, photo: `assets/food/${dish.photo}.webp`, food: dish.photo, isCut: true, isDrink: !!dish.drink, course: dish.course, homemade: !!dish.homemade, plate: "porcelain", stickers: [], at, bites: [...dish.bites], passes: [...(dish.passes || [])], sizes: {}, ateAt: {}, reviews: talk, cleanIn: dish.cleanIn || null,
    story: dish.says ? { ...comment(dish.who, dish.says, `story:${dish.id}`, { at }) } : null,
    things: (dish.things || []).map((thing) => { const [x, y, turn] = SPOTS[thing.kind]; return { ...thing, x: (x - 195) / 300, y: (y - 338) / 300, turn }; })
  };
}

export const world = {
  people: {}, friends: [], asks: [], asked: [], blocked: [], hidden: new Set(), dishes: [], unserved: [], later: [],
  devourLeft: true, findable: true, sounds: {}, squeak: USUAL, photosTaken: 0, pushOn: false, heard: new Set(), beaten: null, tookPart: false,
  tickets: [], wishes: [], wanters: {}, tally: {}, unseen: 0, location: "off",

  face: (who) => world.people[who] || PEOPLE[who] || PEOPLE.zoe,
  name: (who) => (who === "me" ? "you" : world.face(who).name),
  get seated() { return ["me", ...world.friends]; },
  chair: (who) => Math.max(0, world.seated.indexOf(who)),
  dish: (id) => world.dishes.find((d) => d.id === id),
  isShown: (who) => !world.hidden.has(`chef:${who}`),
  menuOf: (who) => world.feed.filter((d) => d.who === who),
  get feed() { return world.dishes.filter((d) => world.isShown(d.who) && !world.hidden.has(`dish:${d.id}`) && (d.who === "me" || world.friends.includes(d.who))); },

  cloth(who) {
    const { hat } = world.face(who), same = world.seated.filter((id) => world.face(id).hat === hat), cloths = HATS[hat]?.cloths;
    return cloths ? cloths[Math.max(0, same.indexOf(who)) % cloths.length] : PLAIN;
  },

  race(dish) {
    if (dish.company?.length) return null;
    if (dish.table) { const ate = dish.table.filter((who) => dish.bites.includes(who)).length; return { table: dish.table, left: dish.table.length - ate, clean: ate === dish.table.length, cleanIn: null }; }
    const guests = world.seated.filter((who) => who !== dish.who), table = [...new Set([...dish.bites, ...guests])].slice(0, BITES), left = table.filter((who) => !dish.bites.includes(who)).length;
    if (guests.length < FEWEST) return null;
    if (!left) dish.cleanIn ||= Math.max(1, Math.floor((Math.max(...table.map((who) => dish.ateAt[who] || dish.at)) - (dish.calledAt || dish.at)) / 1000));
    return { table, left, clean: !left, cleanIn: left ? null : dish.cleanIn };
  },
  sharers: (dish) => world.race(dish)?.table || [],
  isClean: (dish) => !!world.race(dish)?.clean,
  eaters: (dish) => dish.bites.filter(world.isShown),
  passers: (dish) => dish.passes.filter(world.isShown),
  get gold() { return world.feed.filter(world.isClean).map((dish) => ({ dish, seconds: dish.cleanIn })).sort((a, b) => a.seconds - b.seconds)[0] || null; },
  lines: (dish) => dish.reviews.flatMap((r) => [r, ...r.comebacks]),

  eat(dish, who, size = "chomp") {
    if (dish.bites.includes(who)) return;
    const old = world.gold;
    dish.passes = dish.passes.filter((id) => id !== who);
    dish.bites.push(who);
    dish.sizes[who] = size;
    dish.ateAt[who] = Date.now();
    if (who === "me" && size === "devour") world.devourLeft = false;
    if (old && world.gold.dish !== old.dish) world.beaten = old.seconds;
    changed({ dish: dish.id });
  },

  pass(dish, who) {
    if (dish.bites.includes(who)) return;
    dish.passes = dish.passes.includes(who) ? dish.passes.filter((id) => id !== who) : [...dish.passes, who];
    changed({ dish: dish.id });
  },

  review(dish, line) {
    dish.reviews = dish.reviews.filter((r) => r.who !== line.who);
    dish.reviews.push({ id: `review:${dish.id}:${line.who}:${newId()}`, at: Date.now(), eaten: 0, iAte: false, comebacks: [], voice: null, ...line });
    changed({ dish: dish.id });
  },
  comeback(dish, to, line) {
    const review = dish.reviews.find((r) => r.who === to);
    if (!review) return;
    if (review.comebacks.at(-1)?.who === line.who) review.comebacks.pop();
    review.comebacks.push({ id: `comeback:${newId()}`, at: Date.now(), eaten: 0, iAte: false, voice: null, ...line });
    changed({ dish: dish.id });
  },

  meet(who) {
    for (const list of ["asks", "asked"]) world[list] = world[list].filter((id) => id !== who);
    if (!world.friends.includes(who)) world.friends.push(who);
    world.people[who] ||= { ...PEOPLE[who] };
    changed();
  },
  part(who) {
    for (const list of ["friends", "asks", "asked"]) world[list] = world[list].filter((id) => id !== who);
    changed();
  },
  standing: (who) => (world.friends.includes(who) ? "friends" : world.asks.includes(who) ? "asks" : world.asked.includes(who) ? "asked" : "none")
};

const after = (seconds, act) => world.later.push(setTimeout(act, seconds * 1000));
const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);
const eatersBesides = (cook) => shuffled(world.friends.filter((who) => who !== cook && world.isShown(who))).slice(0, 6);
const aloud = (who, words) => (Math.random() < 0.7 ? recorded(words, who, 1.9) : null);
const isThere = (dish) => world.dishes.includes(dish);

export const friendsDo = {
  race(dish, { from = 6, gaps = [1.4, 3.6], reviews = 2, eaters = eatersBesides(dish.who) } = {}) {
    const hungry = pick(eaters), said = shuffled(dish.isDrink ? SAYINGS.cheers : SAYINGS.praise);
    let when = from;
    const fussy = eaters.length > 4 ? eaters.at(-1) : null;
    eaters.forEach((who, i) => {
      after(when, () => isThere(dish) && (who === fussy ? world.pass(dish, who) : world.eat(dish, who, who === hungry ? "devour" : "chomp")));
      if (i < reviews) after(when + 2, () => isThere(dish) && !dish.reviews.some((r) => r.who === who) && world.review(dish, { who, words: said[i], voice: aloud(who, said[i]) }));
      when += any(...gaps);
    });
    if (dish.who === "me") world.racingUntil = Date.now() + (when + 5) * 1000;
  },
  afterPost(dish) {
    friendsDo.race(dish, { eaters: eatersBesides(dish.who).filter((who) => !dish.company?.some((c) => c.who === who)).slice(0, dish.company?.length ? 2 : 6) });
    if (!world.friends.includes("mika") && !world.asks.includes("mika")) after(40, () => { if (world.standing("mika") === "none") { world.asks.push("mika"); changed({ asks: true }); } });
    after(65, friendsDo.serveNext);
  },
  serveNext() {
    const next = world.unserved.shift();
    if (!next) return null;
    const dish = serve(next, Date.now());
    world.dishes.unshift(dish);
    friendsDo.race(dish, { from: 7, gaps: [7, 14], reviews: 1 });
    changed({ served: dish.id });
    return dish;
  },
  afterReview(dish) {
    friendsDo.nibble(dish, dish.reviews.find((r) => r.who === "me"));
    if (dish.who !== "me" && world.isShown(dish.who)) after(any(5, 8), () => isThere(dish) && world.comeback(dish, "me", { who: dish.who, words: pick(SAYINGS.thanks) }));
  },
  afterReply(dish, to) {
    const review = dish.reviews.find((r) => r.who === to);
    friendsDo.nibble(dish, review?.comebacks.findLast((c) => c.who === "me"));
    if (!review || review.comebacks.length >= 5) return;
    after(any(5, 8), () => isThere(dish) && world.comeback(dish, to, { who: to === "me" ? dish.who : to, words: pick(SAYINGS.replies) }));
  },
  nibble(dish, line) {
    if (!line) return;
    for (let i = 0; i < 2; i++) after(any(3, 14), () => { line.eaten++; changed({ dish: dish.id }); });
  },
  say: after
};

export function setTable({ isNew = false, me } = {}) {
  world.later.forEach(clearTimeout);
  Object.assign(world, { later: [], people: Object.fromEntries(["me", ...FIRST_FRIENDS].map((id) => [id, { ...PEOPLE[id] }])), hidden: new Set(), heard: new Set(), beaten: null, devourLeft: true, racingUntil: 0, asked: [], blocked: [], tookPart: false, isNew, pushOn: false, findable: true, sounds: isNew || !OWN_SOUNDS ? {} : Object.fromEntries(FIRST.map((name) => [name, syllable(name, "me")])) });
  learn("me", Object.values(world.sounds));
  if (me) Object.assign(world.people.me, me);
  world.friends = isNew ? [] : [...FIRST_FRIENDS];
  world.asks = isNew ? [] : ["jo"];
  let minutes = 34;
  world.dishes = isNew ? [] : DISHES.map((dish, i) => { const at = Date.now() - minutes * 60000; minutes += 47 + ((i * 13) % 40); return serve(dish, at); });
  world.unserved = [...LATER];
  world.tickets = isNew ? [] : TICKETS.map((t) => ({ id: newId(), isCooking: false, ...t, who: [...t.who] }));
  world.wishes = isNew ? [] : WISHES.map((w) => ({ id: newId(), plan: null, ...w }));
  world.wanters = Object.fromEntries(Object.entries(PLACES).map(([name, { wants }]) => [name, [...wants]]));
  world.unseen = isNew ? 0 : world.tickets.filter((t) => world.dish(t.dish).who === "me").length;
  world.location = "off";
  world.tally = isNew ? {} : structuredClone(TALLIES);
  tune("me", world.squeak);
  changed({ all: true });
}

export const put = (dish, at = Date.now()) => { const served = serve(dish, at); world.dishes = [served, ...world.dishes.filter((d) => d.id !== dish.id)]; return served; };
export { wait };
