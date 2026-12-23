import { startState } from "../../shared/state.js";
import { clearAgeBlocks } from "../../shared/age-block.js";

const ROWS = [["voice", "Your chef's voice", (s) => (s.voice.sounds ? "your gibberish" : "house gibberish")], ["widgets", "Widgets on your home screen", () => "preview"], ["blocked", "Blocked people", (s) => String(Object.values(s.blocked).filter(Boolean).length)]];
const TOGGLES = [["reviews", "Reviews and comebacks"], ["requests", "Friend requests"], ["clips", "Friends asking to share a clip of you"], ["dishes", "Friends' new dishes · 2 a day at most"], ["streaks", "Gentle streak nudges"], ["bites", "Daily bite count · silent"]];

export default {
  vals({ s, self }) {
    return {
      openSettings: () => self.go({ s: "settings" }),
      sRows: ROWS.map(([screen, label, val]) => ({ label, val: val(s), open: () => self.go({ s: screen }) })),
      toggles: TOGGLES.map(([id, label]) => {
        const on = s.notifOn[id];
        return { label, bg: on ? "#1A1A1A" : "#DADADA", kx: on ? 20 : 2, flip: () => self.setState({ notifOn: { ...s.notifOn, [id]: !on } }) };
      }),
      videoBg: s.videoAsks === "ask" ? "#1A1A1A" : "#DADADA", videoKx: s.videoAsks === "ask" ? 20 : 2, flipVideos: () => (s.videoAsks === "ask" ? self.refuseClips() : self.setState({ videoAsks: "ask" })), videosOn: s.videoAsks === "ask",
      notifsOn: s.notifPermission === "on", notifsOff: s.notifPermission !== "on",
      emptyBg: s.emptyDemo ? "#1A1A1A" : "#DADADA", emptyKx: s.emptyDemo ? 20 : 2,
      flipEmpty: () => self.setState({ emptyDemo: !s.emptyDemo }),
      rename: () => self.go({ s: "onb-name" }), myRest: s.me.rest, faceState: s.me.doodle ? "a doodle for now" : "live camera only", retakeFace: () => self.openFace(), startNew: () => self.startNewcomer(),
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
