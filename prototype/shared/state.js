import { PEOPLE, startPosts, seedState } from "./data.js";

export function startState() {
  return {
    route: [{ s: "feed" }], tab: "feed",
    ...seedState(),
    posts: startPosts(), seen: {}, blocked: {}, hidden: {},
    sheet: null, sheetPost: null, sheetWho: null, search: "", requested: {},
    play: null, v: { on: false, open: false }, rec: null,
    cam: null, toast: null, levelUp: null, levelTab: "closet", cat: "hats",
    emptyDemo: false, deleted: false, notifOn: { reviews: true, streaks: true, dishes: true },
    drop: null, sayIdx: 0,
    restaurant: { ...PEOPLE.me.restWords }, nameDraft: null, nameSheet: null
  };
}
