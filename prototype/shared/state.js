import { startPosts, welcomePost, seedState, newcomerSeed } from "./data.js";
import { ageBlocks } from "./age-block.js";

export function startState() {
  return {
    route: [{ s: "feed" }], tab: "feed",
    ...seedState(),
    posts: startPosts(), seen: {}, blocked: {}, hidden: {},
    sheet: null, sheetPost: null, sheetWho: null, search: "", requested: {},
    play: null, v: { on: false, open: false }, fx: null, rec: null, chomp: null, comeback: null, share: null, videoAsks: "ask",
    cam: null, capRec: null, book: null, tell: null, notAsked: {}, adding: null, fixing: null, recap: null, toast: null, levelUp: null, levelTab: "closet", cat: "hats",
    emptyDemo: false, deleted: false, notifOn: { reviews: true, requests: true, clips: true, dishes: true, streaks: true, bites: true },
    drop: null, sayIdx: 0, typed: "", teach: null, selfie: null, onb: null, newHere: false, iosPrompt: false, birthday: null, links: {}, ageBlock: ageBlocks(), hello: "done", bite: null, guest: null, guestWaiting: null, widgetShown: null, widgetSize: "small", weblink: null, scan: null, findText: ""
  };
}

export function newcomerState() {
  return { ...startState(), ...newcomerSeed(), route: [{ s: "onb-welcome" }], posts: [welcomePost()], sayIdx: 1, newHere: true };
}
