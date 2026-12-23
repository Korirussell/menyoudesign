import { PEOPLE } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { THIS_YEAR } from "../../shared/cook-day.js";
import { foodCounts } from "../../shared/food.js";
import { heatOf } from "../../shared/heat.js";
import { plural } from "../../shared/context.js";

const MIN_DISHES = 5, BEST = 3, TILES = 8, FAN = 5, PLACE = "year-" + THIS_YEAR.name;

function bestOf(dishes, looks) {
  const all = dishes.flatMap((p) => p.reviews.map((r) => ({ post: p, r }))).filter(({ r }) => r.who !== "me" && r.who !== "guest" && looks(r.who) !== "out").sort((a, b) => heatOf(b.r) - heatOf(a.r));
  const picked = [];
  for (const x of all) if (picked.length < BEST && !picked.some((y) => y.post === x.post) && picked.filter((y) => y.r.who === x.r.who).length < 2) picked.push(x);
  return picked;
}

export default {
  methods: {
    yearDishes() { return this.state.posts.filter((p) => p.who === "me" && p.days <= THIS_YEAR.days).sort((a, b) => b.mins - a.mins); },
    yearScenes(decorate) {
      const dishes = this.yearDishes(), reviews = dishes.flatMap((p) => p.reviews).length, [[food, times]] = foodCounts(dishes);
      const best = bestOf(dishes, (who) => this.clipFace(PLACE, who)), bitten = dishes.filter((p) => p.bites.length > 1 && !best.some((x) => x.post === p)).sort((a, b) => b.bites.length - a.bites.length)[0];
      const owner = PEOPLE.me.rest, sign = [owner, "my " + THIS_YEAR.name];
      return [
        { who: "me", picture: "title", text: "okay. my " + THIS_YEAR.name + " in food. be nice.", year: THIS_YEAR.name, blob: ART.blob_mango, sign },
        { who: "me", picture: "count", text: dishes.length + " dishes. " + (reviews ? plural(reviews, "review") + ". still cooking." : "not one review. cowards."), n: dishes.length, unit: "dishes", images: dishes.slice(-TILES).map((p) => p.img), sign },
        times > 2 && { who: "me", picture: "food", text: food + ". " + times + " times. somebody check on me.", line: food + " × " + times, images: dishes.filter((p) => p.food === food).slice(-FAN).map((p) => p.img), sign },
        ...best.map(({ post, r }) => ({ who: r.who, picture: "dish", text: r.text, look: decorate(post), sign: [post.dish, this.clipName(PLACE, r.who) + " said it"] })),
        bitten && { who: "me", picture: "dish", text: "but this one? everybody chomped it.", look: decorate(bitten), sign: [bitten.dish, plural(bitten.bites.length, "chomp")] },
        { who: "me", picture: "end", text: "same time next year. bring napkins." }
      ].filter(Boolean);
    },
    yearShow(_, decorate) {
      return {
        place: PLACE, file: THIS_YEAR.name, text: "my " + THIS_YEAR.name + " in food", scenes: () => this.yearScenes(decorate),
        people: [...new Set(this.yearDishes().flatMap((p) => p.reviews.map((r) => r.who)))].filter((who) => this.state.friends.includes(who))
      };
    },
    openYear() { this.openShow({ show: "year" }); }
  },

  vals({ s, self, t }) {
    return { yearReady: t.s === "you" && !s.newHere && self.yearDishes().length >= MIN_DISHES, yearName: THIS_YEAR.name, openYear: () => self.openYear() };
  }
};
