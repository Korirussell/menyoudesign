import { PEOPLE, lvlOf } from "../../shared/data.js";
import { ART } from "../../shared/assets.js";
import { startState } from "../../shared/state.js";
import { LEVELS } from "../../shared/flags.js";
import { reactionsIn, REACTION_MS } from "../../shared/reactions.js";
import { speakGibberish, stopGibberish, gibberishVoice, playRecording, pokeSound } from "../../shared/gibberish.js";
import { talk, flapTo, flapLoudness, stopFlap } from "../../runtime/talk.js";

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
    voiceOf(who) { return gibberishVoice(who, who === "me" ? this.state.voice : PEOPLE[who].voice); },
    say(text, who, kind, recording) {
      stopGibberish();
      try { speechSynthesis.cancel(); } catch (e) {}
      const ms = this.speak(text, who, kind, recording);
      this.reactTo(text, ms);
      return ms;
    },
    speak(text, who, kind, recording) {
      if (recording) {
        flapLoudness(this, "v", recording.levels, recording.stepMs);
        return playRecording(recording.buffer);
      }
      if (kind === "voice") {
        const v = who === "me" ? this.state.voice : PEOPLE[who].voice;
        try {
          const u = new SpeechSynthesisUtterance(text);
          u.pitch = Math.max(0.1, Math.min(2, 0.35 + (v.pitch - 1) * 0.22));
          u.rate = Math.max(0.6, Math.min(1.6, 0.7 + (v.speed - 1) * 0.12));
          speechSynthesis.speak(u);
        } catch (e) {}
        talk(this, "v");
        return 3300;
      }
      const { ms, beats } = speakGibberish(text, this.voiceOf(who));
      flapTo(this, "v", beats, ms);
      return ms;
    },
    reactTo(text, ms) {
      this.stopReacting();
      this._fx = reactionsIn(text).flatMap(({ id, at }) => [
        setTimeout(() => this.setState({ fx: id }), at * ms),
        setTimeout(() => this.setState({ fx: this.state.fx === id ? null : this.state.fx }), at * ms + REACTION_MS)
      ]);
    },
    stopReacting() {
      (this._fx || []).forEach(clearTimeout);
      this._fx = [];
      if (this.state.fx) this.setState({ fx: null });
    },
    pokeHead(e, who) {
      e.stopPropagation();
      e.preventDefault();
      const head = e.currentTarget, img = head.querySelector("img"), shut = img.src;
      head.animate([{ transform: "scale(1)" }, { transform: "scale(1.22,.72)" }, { transform: "scale(.86,1.16)" }, { transform: "scale(1.06,.95)" }, { transform: "scale(1)" }], { duration: 460, easing: "ease-out" });
      if (!this.state.play) {
        img.src = PEOPLE[who].o;
        setTimeout(() => { img.src = shut; }, 190);
      }
      pokeSound(this.voiceOf(who));
    },
    stopAll() {
      for (const k of ["_ftv", "_ctv", "_next", "_toastT", "_camT", "_dropT", "_biteT", "_scanT", "_chompT", "_munchT", "_tapT", "_soundsT", "_joinT", "_comebackT", "_okayT", "_undoT", "_answerT", "_linkT", "_mealT"]) clearTimeout(this[k]);
      clearInterval(this._recT); clearInterval(this._holdT);
      try { speechSynthesis.cancel(); } catch (e) {}
      stopGibberish(); stopFlap(this, "v"); this.stopReacting();
      this.releaseRecPointer();
    },
    gainXp(n, why) {
      if (!LEVELS) return this.toast(why[0].toUpperCase() + why.slice(1));
      const before = lvlOf(this.state.xp), xp = this.state.xp + n, after = lvlOf(xp);
      this.setState({ xp, levelUp: after > before ? after : this.state.levelUp });
      this.toast("+" + n + " xp · " + why);
    },
    openGo(go) {
      const [kind, id] = go.split(":");
      if (kind === "rest") this.go({ s: "rest", who: id });
      else if (kind === "group") this.openGroup(id);
      else if (kind === "recipe") this.openRecipe(id);
      else if (kind === "clip") this.openShare(id, this.state.clips[id].who);
      else if (kind === "you") this.root("you");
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
      levelsOn: LEVELS, pokeHead: (e, who) => self.pokeHead(e, who),
      flameImg: ART.flame,
      toastShow: !!s.toast, toastText: s.toast ? s.toast.text : ""
    };
  }
};
