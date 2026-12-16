import { PEOPLE, lvlOf } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { startState } from "../../shared/state.js";

export default {
  methods: {
    top() { const r = this.state.route; return r[r.length - 1]; },
    go(o) { this.stopPlay(); this.setState({ route: this.state.route.concat([o]), sheet: null }); },
    back() { this.stopPlay(); const r = this.state.route; if (r.length > 1) this.setState({ route: r.slice(0, -1), sheet: null }); },
    root(tab) { this.stopPlay(); this.setState({ route: [{ s: tab }], tab, sheet: null }); },
    reset() { this.stopAll(); this.setState(startState()); },
    toast(text) {
      clearTimeout(this._toastT);
      this.setState({ toast: { text, k: Date.now() } });
      this._toastT = setTimeout(() => this.setState({ toast: null }), 2600);
    },
    say(text, who) {
      try {
        const p = PEOPLE[who] || PEOPLE.me, u = new SpeechSynthesisUtterance(text);
        if (who === "me") {
          const v = this.state.voice;
          u.pitch = Math.max(0.1, Math.min(2, 0.35 + (v.pitch - 1) * 0.22));
          u.rate = Math.max(0.6, Math.min(1.6, 0.7 + (v.speed - 1) * 0.12));
        } else { u.pitch = p.pitch; u.rate = p.rate; }
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch (e) {}
    },
    stopAll() {
      for (const k of ["_ftv", "_ctv", "_next", "_toastT", "_camT", "_dropT"]) clearTimeout(this[k]);
      clearInterval(this._recT);
      try { speechSynthesis.cancel(); } catch (e) {}
      this.releaseRecPointer();
    },
    gainXp(n, why) {
      const before = lvlOf(this.state.xp), xp = this.state.xp + n, after = lvlOf(xp);
      this.setState({ xp, levelUp: after > before ? after : this.state.levelUp });
      this.toast("+" + n + " xp · " + why);
    },
    openGo(go) {
      const [kind, id] = go.split(":");
      if (kind === "rest") this.go({ s: "rest", who: id });
      else this.go({ s: "dish", id });
    }
  },

  vals({ s, self, t }) {
    return {
      scrFeed: t.s === "feed", scrRest: t.s === "rest" || t.s === "you", scrLevel: t.s === "level", scrSettings: t.s === "settings",
      scrNotifs: t.s === "notifs", scrVoice: t.s === "voice", scrWidgets: t.s === "widgets", scrCam: t.s === "cam", scrBlocked: t.s === "blocked",
      showTabs: (t.s === "feed" || t.s === "you") && !s.deleted, deleted: s.deleted,
      tabFeedC: s.tab === "feed" ? "#1A1A1A" : "#B0B0B0", tabYouC: s.tab === "you" ? "#1A1A1A" : "#B0B0B0",
      goFeed: () => self.root("feed"), goYou: () => self.root("you"),
      back: () => self.back(),
      anySheet: !!s.sheet, closeSheet: () => self.setState({ sheet: null }),
      flameImg: ART.flame,
      toastShow: !!s.toast, toastText: s.toast ? s.toast.text : ""
    };
  }
};
