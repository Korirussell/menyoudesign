import { ask, savedKey, forgetEverything } from "../../shared/api.js";
import { canPush, turnOnPush, turnOffPush } from "../../shared/push.js";

const ASKED = "menyou-asked-push";
const spaced = (key) => (key || "").replace(/(.{4})(?=.)/g, "$1-");

export default {
  methods: {
    offerPush() {
      if (!canPush() || this.state.pushOn || localStorage.getItem(ASKED) || Notification.permission === "denied") return;
      localStorage.setItem(ASKED, "yes");
      this.setState({ sheet: "push" });
    },
    pushOn() {
      return this.busyWith(async () => {
        const on = await turnOnPush(this.state.feed.pushKey);
        this.setState({ sheet: null, pushOn: on });
        this.toast(on ? "Notifications are on" : "Notifications are off. Turn them on in iPhone Settings");
      });
    },
    pushOff() {
      return this.busyWith(async () => {
        await turnOffPush();
        this.setState({ pushOn: false });
        this.toast("Notifications are off");
      });
    },
    async shareInvite() {
      this.note("invited");
      const url = location.origin + location.pathname + "?g=" + this.state.feed.code;
      try {
        if (navigator.share) await navigator.share({ title: "MenYou", text: "Join our table on MenYou", url });
        else { await navigator.clipboard.writeText(url); this.toast("Link copied"); }
      } catch (e) {}
    },
    async copyKey() {
      try { await navigator.clipboard.writeText(savedKey()); this.toast("Chef key copied"); } catch (e) { this.toast("Write it down: " + spaced(savedKey())); }
    },
    leaveTest() {
      return this.busyWith(async () => {
        await ask("leave");
        if (this.state.pushOn) try { await (await (await navigator.serviceWorker.ready).pushManager.getSubscription()).unsubscribe(); } catch (e) {}
        await forgetEverything();
        location.reload();
      });
    }
  },
  vals({ s, self, memberOf, headOf, me }) {
    const mine = memberOf(me);
    return {
      onSettings: s.screen === "settings", toFeed: () => self.setState({ screen: "feed" }), mineName: mine ? mine.name : "", mineHead: headOf(me),
      pushWords: !canPush() ? "Open from your home screen" : s.pushOn ? "On" : "Off", flipPush: () => (!canPush() ? self.toast("Add MenYou to your home screen first") : s.pushOn ? self.pushOff() : self.pushOn()),
      myKey: spaced(savedKey()), copyKey: () => self.copyKey(), shareInvite: () => self.shareInvite(), newFace: () => self.openFace("settings"),
      onPushSheet: s.sheet === "push", pushOn: () => self.pushOn(), askLeave: () => self.setState({ sheet: "leave" }), onLeaveSheet: s.sheet === "leave", leaveTest: () => self.leaveTest()
    };
  }
};
