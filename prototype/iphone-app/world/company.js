import { world, changed, friendsDo, put, newId } from "./world.js";
import { finish } from "./score.js";

const PLATES = { noor: "ramen_kimchi", ben: "dumplings_fried", dee: "pasta_butter", cam: "taco_salad", tre: "burger_fries", sam: "pancakes_banana" };
const CORNERS = [[52, 474, -6], [58, 212, 5], [336, 474, 8]], NEAR = 90;
const FIRST_YES = 5, APART = 5, SNAPS_AFTER = 3;

export const confirmed = (dish) => (dish.company || []).filter((c) => c.yes && (c.who === "me" || world.isShown(c.who))).map((c) => c.who);
export const waiting = (dish) => (dish.company || []).filter((c) => !c.yes).map((c) => c.who);

export function addPlate(dish, who, food = PLATES[who]) {
  const taken = dish.things.map((t) => [195 + t.x * 300, 338 + t.y * 300]), free = CORNERS.find(([x, y]) => taken.every(([a, b]) => Math.hypot(a - x, b - y) > NEAR));
  if (!free) return false;
  const [x, y, turn] = free;
  dish.things.push({ kind: "plate", who, src: `assets/food/${food}.webp`, x: (x - 195) / 300, y: (y - 338) / 300, turn });
  changed({ dish: dish.id });
  return true;
}

export function sayYes(dish, who) {
  const guest = dish.company.find((c) => c.who === who);
  if (!guest || guest.yes) return;
  const crew = [dish.who, ...confirmed(dish)];
  guest.yes = true;
  if (dish.wishDone) { for (const id of new Set([...crew, dish.wishFrom].filter(Boolean))) world.score[id] = (world.score[id] || 0) + 1; world.score[who] = (world.score[who] || 0) + crew.length + 1; }
  world.eat(dish, who);
  changed({ dish: dish.id, wants: true });
}
export function sayNo(dish, who) { dish.company = dish.company.filter((c) => c.who !== who); changed({ dish: dish.id }); }

export function friendsAnswer(dish, told) {
  waiting(dish).forEach((who, i) => friendsDo.say(FIRST_YES + i * APART, () => {
    if (!world.dishes.includes(dish) || !world.friends.includes(who)) return;
    sayYes(dish, who);
    told(who);
    if (!i) friendsDo.say(SNAPS_AFTER, () => world.dishes.includes(dish) && addPlate(dish, who));
  }));
}

export function friendTagsYou() {
  const dish = put({ id: newId(), who: "ben", name: "Truck tacos, windows down", photo: "tacos_paper", says: "Kori got the green salsa on the seat. I'm not mad. I'm a little mad", bites: [], talk: [], things: [{ kind: "place", name: "the truck on 5th" }] });
  dish.company = [{ who: "noor", yes: true }, { who: "me", yes: false }];
  dish.bites = ["noor"];
  changed({ served: dish.id });
  return dish;
}
export const finishOn = (dish, wish) => { const done = finish(wish.key, [dish.who, ...confirmed(dish).filter((who) => who !== "me")]); changed({ dish: dish.id }); return done; };
