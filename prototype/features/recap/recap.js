import { PEOPLE, SOURCES, isGuest } from "../../shared/data.js";
import { LATER } from "../../shared/flags.js";
import { ART } from "../../shared/assets.js";
import { LAST_MONTH } from "../../shared/cook-day.js";
import { foodCounts } from "../../shared/food.js";
import { bookTile } from "../menu-book/menu-book.js";

const MIN_DISHES = 3, NEXT_MS = 1500, FIRST_MS = 450, GRID = 12, FAN = 5, LIST = 9;
const COUNT_NAMES = { cooked: ["cooked", "cooked"], takeout: ["takeout", "takeouts"], dining: ["dining hall", "dining halls"], dorm: ["dorm hack", "dorm hacks"] };
const month = LAST_MONTH.name.toLowerCase();
const top = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1])[0];

function monthOf(posts, blocked) {
  const dishes = posts.filter((p) => p.who === "me" && p.days <= LAST_MONTH.from && p.days >= LAST_MONTH.to).sort((a, b) => b.mins - a.mins);
  const reviews = dishes.flatMap((p) => p.reviews).filter((r) => !blocked[r.who] && PEOPLE[r.who] && !isGuest(r.who)), talkers = {};
  for (const r of reviews) talkers[r.who] = (talkers[r.who] || 0) + 1;
  const love = (p) => p.reviews.length + p.bites.length;
  return { dishes, food: foodCounts(dishes)[0], talker: top(talkers), reviews, best: [...dishes].sort((a, b) => love(b) - love(a)).find((p) => love(p) > 0) };
}

function pagesOf({ dishes, food, talker, best }) {
  const kinds = SOURCES.map(({ id }) => [id, dishes.filter((p) => p.source === id).length]).filter(([, n]) => n).map(([id, n]) => n + " " + COUNT_NAMES[id][n === 1 ? 0 : 1]).join(", ");
  return [
    { id: "open", text: "okay chef, let's talk about " + month },
    { id: "count", text: "you put " + dishes.length + " dishes on the menu!", kinds },
    food && food[1] > 1 && { id: "food", text: food[0] + ", " + food[1] + " times. we get it." },
    talker && { id: "talker", text: PEOPLE[talker[0]].name + " had the most to say" },
    best && { id: "best", text: "everybody wanted this one. make it again?" },
    { id: "menu", text: "that was " + month + ". what's next?" }
  ].filter(Boolean);
}

export default {
  methods: {
    openRecap() {
      this.go({ s: "recap" });
      this.showRecap(0);
    },
    showRecap(page) {
      const pages = pagesOf(monthOf(this.state.posts, this.state.blocked));
      if (page < 0) page = 0;
      if (page >= pages.length) return this.back();
      this.stopPlay();
      this.setState({ recap: page });
      this._next = setTimeout(() => {
        this.setState({ play: { greet: "recap", who: "me", text: pages[page].text } });
        const ms = this.say(pages[page].text, "me");
        this._next = setTimeout(() => {
          this.stopPlay();
          if (page < pages.length - 1) this._next = setTimeout(() => this.showRecap(page + 1), NEXT_MS);
        }, ms + 300);
      }, FIRST_MS);
    }
  },

  vals({ s, self, t, play, decorate, headOf }) {
    const m = monthOf(s.posts, s.blocked), ready = !s.newHere && m.dishes.length >= MIN_DISHES, on = t.s === "recap";
    const base = { recapReady: LATER && ready && t.s === "you", recapMonth: LAST_MONTH.name, recapSub: m.dishes.length + " dishes, summed up in a minute", openRecap: () => self.openRecap(), scrRecap: on };
    if (!on) return base;
    const pages = pagesOf(m), at = s.recap || 0, page = pages[at], is = (id) => page.id === id, talker = m.talker && m.talker[0];
    return {
      ...base, rpText: page.text, rpHead: headOf("me", !!(play && play.greet === "recap")), rpBlob: ART.blob_mango, rpRest: PEOPLE.me.rest,
      rpBars: pages.map((_, i) => ({ bg: i <= at ? "#1A1A1A" : "#E4E4E4" })),
      rpNext: () => self.showRecap(at + 1), rpPrev: () => self.showRecap(at - 1),
      rpOpen: is("open"), rpCount: is("count"), rpFood: is("food"), rpTalker: is("talker"), rpBest: is("best"), rpMenu: is("menu"), rpTalking: !is("menu"),
      rpN: m.dishes.length, rpKinds: page.kinds || "", rpTiles: m.dishes.slice(0, GRID).map((p) => bookTile(self, p)),
      rpFoodLine: m.food ? m.food[0] + " × " + m.food[1] : "",
      rpFan: m.food ? m.dishes.filter((p) => p.food === m.food[0]).slice(0, FAN).map((p, i, all) => ({ img: p.img, css: `position:absolute;left:${177 - 65 + (i - (all.length - 1) / 2) * 56}px;top:${40 + (i % 2) * 46}px;width:130px;transform:rotate(${(i - (all.length - 1) / 2) * 7}deg)` })) : [],
      rpTalkerHead: talker ? headOf(talker) : null, rpTalkerLine: talker ? PEOPLE[talker].name + " · " + m.talker[1] + (m.talker[1] === 1 ? " review" : " reviews") : "",
      rpQuote: talker ? m.reviews.filter((r) => r.who === talker).sort((a, b) => b.text.length - a.text.length)[0].text : "",
      rpBestCard: m.best ? decorate(m.best) : {}, rpMore: m.dishes.length > LIST ? "and " + (m.dishes.length - LIST) + " more" : "",
      rpList: m.dishes.slice(0, LIST).map((p) => ({ dish: p.dish, tag: SOURCES.find((x) => x.id === p.source).name.toLowerCase() }))
    };
  }
};
