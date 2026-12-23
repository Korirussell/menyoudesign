import { PEOPLE } from "../../shared/data.js";

const WEEK = [["mon", "M"], ["tue", "T"], ["wed", "W"], ["thu", "T"], ["fri", "F"], ["sat", "S"], ["sun", "S"]], ALWAYS_ON = "sun", DEMO_DAY = "wed";
const SINCE_SIX_MINS = 90, BUZZ_MS = 7000, GROUPS_SHOWN = 2;
const listed = (names) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0]);
const groupNames = (names) => (names.length > GROUPS_SHOWN ? names.length + " groups" : names.join(" and "));
export const mealDaysLine = (days) => (days.length === 7 ? "Every day" : days.length === 1 ? "Sundays" : days.length + " days a week") + " at 6 pm";

export default {
  methods: {
    mealGroups() {
      const today = this.state.sunday ? "sun" : DEMO_DAY;
      return this.state.groups.filter((g) => g.members.length && g.mealDays.includes(today));
    },
    makeSunday(sunday) {
      clearTimeout(this._mealT);
      this.setState({ sunday, mealBuzz: false });
      if (sunday && this.mealGroups().length && this.state.notifOn.meals && this.state.notifPermission === "on") this.buzzForMeal();
    },
    buzzForMeal() {
      this.setState({ mealBuzz: true });
      this._mealT = setTimeout(() => this.setState({ mealBuzz: false }), BUZZ_MS);
    },
    toggleMealDay(groupId, day) {
      if (day === ALWAYS_ON) return this.toast("Sunday's always on · mute the buzz in settings");
      this.patchGroup(groupId, (g) => ({ mealDays: WEEK.map(([id]) => id).filter((id) => (id === day) !== g.mealDays.includes(id)) }));
    }
  },

  vals({ s, self, visible, decorate, headOf }) {
    const groups = self.mealGroups(), ids = groups.map((g) => g.id), people = [...new Set(["me", ...groups.flatMap((g) => g.members)])].filter((who) => !s.blocked[who]);
    const dishOf = (who) => visible.filter((p) => p.who === who && p.days === 0 && p.mins <= SINCE_SIX_MINS && (!p.group || ids.includes(p.group))).sort((a, b) => a.mins - b.mins)[0];
    const seats = people.map((who) => ({ who, post: dishOf(who) })), here = seats.filter((x) => x.post), meIn = !!seats[0].post, early = here.find((x) => x.who !== "me");
    const group = s.groups.find((g) => g.id === s.groupId), eaters = here.map((x) => (x.who === "me" ? "you" : PEOPLE[x.who].name));
    const line = here.length === seats.length ? "Everybody's at the table" : here.length ? listed(eaters) + (here.length > 1 || meIn ? " are" : " is") + " eating · " + (seats.length - here.length) + " to go" : "Nobody's eating yet · go first";
    return {
      mealOn: groups.length > 0, mealTable: {
        by: groupNames(groups.map((g) => g.name)), line, canSnap: !meIn, snap: () => self.openCam(),
        seats: seats.map(({ who, post }) => ({ name: who === "me" ? "you" : PEOPLE[who].name, head: headOf(who), here: !!post, gone: !post, op: post ? 1 : 0.35, img: post ? post.img : "", tap: () => (post ? decorate(post).open() : who === "me" ? self.openCam() : self.toast("Saving " + PEOPLE[who].name + " a seat")) }))
      },
      flipSunday: () => self.makeSunday(!s.sunday),
      mealBuzz: s.mealBuzz, mealBuzzLine: early ? PEOPLE[early.who].name + "'s already eating. What have you got?" : "Whatever you're eating counts. What have you got?", mealBuzzTap: () => { self.setState({ mealBuzz: false }); self.openCam(); },
      groupMealLine: group ? mealDaysLine(group.mealDays) : "",
      groupMealDays: group ? WEEK.map(([id, letter]) => {
        const on = group.mealDays.includes(id);
        return { letter, id, bg: on ? "#1A1A1A" : "#FFF", fg: on ? "#FFF" : "#8A8A8A", bd: on ? "#1A1A1A" : "#DADADA", flip: () => self.toggleMealDay(group.id, id) };
      }) : []
    };
  }
};
