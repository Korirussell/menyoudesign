import { startPosts, welcomePost, seedState, newcomerSeed } from "./data.js";
import { ageBlocks } from "./age-block.js";

export const FEED_PAGE = 12;

export function startState() {
  return {
    route: [{ s: "feed" }], tab: "feed",
    ...seedState(),
    posts: startPosts(), seen: {}, blocked: {}, hidden: {},
    sheet: null, sheetPost: null, sheetWho: null, search: "", requested: {},
    play: null, v: { on: false, open: false }, fx: null, rec: null, chomp: null, munch: {}, comeback: null, share: null, starting: null, answering: null, clips: {}, undo: null,
    cam: null, capRec: null, book: null, tell: null, notAsked: {}, adding: null, fixing: null, writing: null, shopping: {}, feedShown: FEED_PAGE, spots: null, spotKind: null, showSaving: false, badCut: false, recap: null, toast: null, levelUp: null, levelTab: "closet", cat: "hats",
    emptyDemo: false, sunday: false, deleted: false, notifOn: { reviews: true, requests: true, clips: true, dishes: true, streaks: true, bites: true, asks: true, meals: true, sunday: true },
    drop: null, sayIdx: 0, typed: "", moreLines: 0, teach: null, selfie: null, onb: null, newHere: false, joining: null, groupId: null, clipsOn: true, clipOkay: null, alwaysOkay: {}, mealBuzz: false, iosPrompt: false, birthday: null, birthdaySure: false, links: {}, ageBlock: ageBlocks(), hello: "done", bite: null, guests: {}, linkReviews: [], turnDown: null, reportedGuests: {}, mini: null, widgetShown: null, widgetSize: "small", weblink: null, scan: null, findText: ""
  };
}

export function newcomerState() {
  return { ...startState(), ...newcomerSeed(), route: [{ s: "onb-welcome" }], posts: [welcomePost()], sayIdx: 1, newHere: true };
}
