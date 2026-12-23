import { LATER } from "../../shared/flags.js";
import { startState } from "../../shared/state.js";
import { clearAgeBlocks } from "../../shared/age-block.js";

const ROWS = [["voice", "Your chef's voice", (s) => (s.voice.sounds ? "your gibberish" : "house voice")], ["widgets", "Widgets on your home screen", () => "preview"], ["blocked", "Blocked people", (s) => String(Object.values(s.blocked).filter(Boolean).length)]];
const TOGGLES = [["reviews", "Reviews and comebacks"], ["requests", "People asking to be friends or join a group"], ["clips", "Clips with you in them"], ...(LATER ? [["asks", "Friends asking how you made it"]] : []), ["dishes", "New dishes · 2 a day at most"], ["sunday", "The Sunday Roast · noon on Sunday"], ["streaks", "Gentle streak nudges"], ["meals", "Struggle meal night · once, at 6 pm"], ["bites", "Chomps, 30 minutes after you post · silent"]];

export default {
  vals({ s, self }) {
    return {
      openSettings: () => self.go({ s: "settings" }),
      sRows: ROWS.map(([screen, label, val]) => ({ label, val: val(s), open: () => self.go({ s: screen }) })),
      toggles: TOGGLES.map(([id, label]) => {
        const on = s.notifOn[id];
        return { label, bg: on ? "#1A1A1A" : "#DADADA", kx: on ? 20 : 2, flip: () => self.setState({ notifOn: { ...s.notifOn, [id]: !on } }) };
      }),
      notifsOn: s.notifPermission === "on", notifsOff: s.notifPermission !== "on",
      emptyBg: s.emptyDemo ? "#1A1A1A" : "#DADADA", emptyKx: s.emptyDemo ? 20 : 2,
      flipEmpty: () => self.setState({ emptyDemo: !s.emptyDemo }),
      sundayBg: s.sunday ? "#1A1A1A" : "#DADADA", sundayKx: s.sunday ? 20 : 2,
      badCutBg: s.badCut ? "#1A1A1A" : "#DADADA", badCutKx: s.badCut ? 20 : 2, flipBadCut: () => self.setState({ badCut: !s.badCut }),
      rename: () => self.go({ s: "onb-name" }), myRest: s.me.rest, faceState: s.me.doodle ? "a doodle for now" : "live camera only", retakeFace: () => self.openFace(), startNew: () => self.startNewcomer(), startJoining: () => self.startNewcomer(true),
      resetDemo: () => { clearAgeBlocks(); self.reset(); self.toast("Demo reset"); },
      sheetDelete: s.sheet === "delete",
      askDelete: () => self.setState({ sheet: "delete" }),
      doDelete: () => { self.stopAll(); self.setState({ deleted: true, sheet: null }); },
      startOver: () => self.setState(startState()),
      rules: () => self.toast("Be kind. No hate, harassment or sexual content. Zero tolerance."),
      privacy: () => self.toast("Your face and voice are never sold or used for training.")
    };
  }
};
