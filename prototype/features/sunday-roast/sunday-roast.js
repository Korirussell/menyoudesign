import { PEOPLE, isGuest } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { heatOf } from "../../shared/heat.js";
import { plural } from "../../shared/context.js";

const WEEK_DAYS = 7, MIN_DISHES = 3, MAX_LINES = 3;
const placeOf = (group) => "sunday-" + group.id;
const most = (list, score) => [...list].sort((a, b) => score(b) - score(a))[0];

export default {
  methods: {
    sundayDishes(group) {
      const { posts, blocked, hidden } = this.state, people = ["me", ...group.members];
      return posts.filter((p) => p.days < WEEK_DAYS && people.includes(p.who) && (!p.group || p.group === group.id) && !blocked[p.who] && !hidden[p.id] && this.clipFace(placeOf(group), p.who) !== "out");
    },
    sundayGroups() { return this.state.groups.filter((g) => g.members.length && this.sundayDishes(g).length >= MIN_DISHES); },
    openSundayRoast(id) { this.openShow({ show: "sunday", group: id }); },
    sundayShow(id, decorate) {
      const group = this.state.groups.find((g) => g.id === id), place = placeOf(group), dishes = this.sundayDishes(group), people = ["me", ...group.members];
      const name = (who) => (who === "me" ? "yours truly" : this.clipName(place, who)), kitchen = (p) => (p.who === "me" ? PEOPLE.me.rest : this.clipName(place, p.who) + "'s plate");
      const said = dishes.flatMap((post) => post.reviews.map((r) => ({ post, r }))).filter(({ r }) => people.includes(r.who) && !isGuest(r.who) && this.clipFace(place, r.who) !== "out");
      const roast = most(said.filter(({ r }) => r.who !== "me"), ({ r }) => heatOf(r));
      const rest = dishes.filter((p) => !roast || p !== roast.post), loved = most(rest, (p) => p.bites.length), crime = most(rest.filter((p) => p !== loved && p.days > 0), (p) => -p.bites.length);
      const counts = people.map((who) => [who, said.filter(({ r }) => r.who === who).length]), [loud, times] = most(counts, ([, n]) => n);
      const battle = roast ? [{ who: roast.r.who, text: roast.r.text, kind: roast.r.kind }, ...roast.r.comebacks].filter((x) => this.clipFace(place, x.who) !== "out").slice(0, MAX_LINES) : [];
      const dish = (p, award) => ({ picture: "dish", award, look: decorate(p), sign: [p.dish, kitchen(p)] });
      return {
        place, people: group.members, file: "sunday-roast", text: group.name + ": the Sunday Roast",
        scenes: () => [
          { who: "me", picture: "roast", text: group.name + ". the results are in.", blob: ART.blob_peach, sign: [group.name, plural(dishes.length, "dish", "dishes") + " this week"] },
          loved && { who: "me", shows: ["me", loved.who], ...dish(loved, "most chomped"), text: loved.dish + ". " + plural(loved.bites.length, "chomp") + ". not a crumb left." },
          ...battle.map((x) => ({ who: x.who, shows: [x.who, roast.post.who], kind: x.kind, text: x.text, ...dish(roast.post, "roast of the week") })),
          crime && { who: "me", shows: ["me", crime.who], ...dish(crime, "crime of the week"), text: crime.dish + ". " + (crime.bites.length ? "only " + plural(crime.bites.length, "chomp") : "zero chomps") + ". it knows what it did." },
          times > 1 && { who: "me", shows: ["me", loud], shown: loud, picture: "winner", award: "loudest chef", blob: ART.blob_mango, text: name(loud) + ". " + times + " reviews. we heard you.", sign: [name(loud), plural(times, "review") + " this week"] },
          { who: "me", picture: "end", text: "new week. new crimes. go cook.", big: "the sunday roast" }
        ].filter(Boolean)
      };
    }
  },

  vals({ s, self, t, headOf }) {
    const looking = s.sheet === "group" && s.groups.find((g) => g.id === s.groupId), ready = s.newHere ? [] : self.sundayGroups();
    return {
      sundayNews: s.sunday && s.notifOn.sunday ? ready.map((g) => ({ text: "The Sunday Roast is in", sub: g.name + " · today at noon", head: headOf("me"), open: () => self.openSundayRoast(g.id) })) : [],
      sundayRows: s.sunday && t.s === "feed" ? ready.map((g) => ({ name: g.name, sub: plural(self.sundayDishes(g).length, "dish", "dishes") + " this week", open: () => self.openSundayRoast(g.id) })) : [],
      groupHasRoast: !!looking && ready.includes(looking), openGroupRoast: () => self.openSundayRoast(looking.id), groupRoastSub: s.sunday ? "this week's awards are in" : "last week's awards"
    };
  }
};
