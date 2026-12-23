import { ask, keepLinks, fileUrl, saveKey } from "../../shared/api.js";
import { loadRecording, wakeSound } from "../../shared/recorder.js";
import { ago } from "../../shared/ago.js";
import { photoBite, biteMask, biteInk } from "../../kitchen/bites.js";
import { chompView } from "../../kitchen/chomp-view.js";
import { crunch } from "../../kitchen/gibberish.js";
import { SOURCES } from "../post/post.js";

const REFRESH_MS = 30000, VISIT_GAP_MS = 5 * 60000, AFTER_MS = 500;
const BEATS = [["lunge", 40], ["bite", 330], ["chew-open", 520], ["chew", 640], ["chew-open", 760], ["chew", 880], ["out", 1050], [null, 1400]];
const cardSize = () => { const w = Math.min(document.documentElement.clientWidth, 480) - 32; return { w, h: Math.round(w * 0.86) }; };

export function dishCard({ s, self, headOf, memberOf, me }) {
  const f = s.feed, { w, h } = cardSize();
  return (d) => {
    const playing = !!(s.play && s.play.dish === d.id), mine = d.who === me, bites = d.bites.map((_, i) => photoBite(i, w, h));
    const source = SOURCES.find((x) => x[0] === d.source), bitten = d.bites.includes(me), reviewed = d.reviews.some((r) => r.who === me);
    return {
      id: "dish-" + d.id, name: mine ? "You" : memberOf(d.who).name, head: headOf(d.who), ago: ago(d.at), called: d.name, source: source[1], sourceCls: d.source === "cooked" ? "made" : "made plain",
      size: `height:${h}px`, photo: fileUrl(d.photo), mask: biteMask(bites), bitten: bites.length > 0, ink: biteInk({}, bites, w, h, null),
      ...chompView(s.chomp && s.chomp.dish === d.id ? s.chomp : null, (slot) => photoBite(slot, w, h), (who, open) => ({ ...headOf(who), open, loud: open ? 1 : 0 })),
      playing, talker: playing ? headOf(s.play.who, true) : {}, said: playing ? s.play.words : "", hasWords: playing && !!s.play.words,
      heads: d.reviews.map((r) => ({ head: headOf(r.who), name: r.who === me ? "you" : memberOf(r.who).name, play: () => (playing && s.play.who === r.who ? self.hush() : self.playReview(d.id, r.who)) })),
      hasReviews: d.reviews.length > 0, several: d.reviews.length > 1, playAll: () => (playing ? self.hush() : self.playAll(d)), playLabel: playing ? "Stop" : "▶ Play all",
      tally: [d.bites.length && d.bites.length + (d.bites.length === 1 ? " bite" : " bites"), d.reviews.length && d.reviews.length + (d.reviews.length === 1 ? " review" : " reviews")].filter(Boolean).join(" · ") || (!mine ? "Be the first to review" : d.daysAgo > 3 ? "No reviews on this one" : f.members.length > 1 ? "On your friends' feeds" : "Saved for when your friends join"),
      mine, theirs: !mine, chomp: () => self.chomp(d), chompLabel: bitten ? "Bitten" : "Chomp", hold: (e) => self.holdToReview(d, e), holdLabel: reviewed ? "Hold to redo" : "Hold to review", type: () => self.openType(d),
      more: () => self.moreAbout(d), moreLabel: mine ? "Delete this dish" : "Report this dish"
    };
  };
}

export default {
  methods: {
    async enterKitchen() {
      try { await this.refresh(); } catch (e) {
        if (e.reason === "unknown_chef") { saveKey(null); return this.openDoor(); }
        this.toast(e.message);
      }
      this.setState({ screen: "feed" });
      this.noteVisit();
      if (this._watching) return;
      this._watching = setInterval(() => { if (!document.hidden) this.refreshQuietly(); }, REFRESH_MS);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) { this._leftAt = Date.now(); return this.hush(); }
        this.refreshQuietly();
        if (Date.now() - this._leftAt > VISIT_GAP_MS) this.noteVisit();
      });
      addEventListener("resize", () => this.setState({}));
      if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => this.openFromPush(e.data.dish));
      const dish = new URLSearchParams(location.search).get("dish");
      if (dish) this.openFromPush(dish);
    },
    async refresh() {
      const feed = await ask("feed");
      keepLinks("feed", feed.links);
      this.setState({ feed, hat: this.state.screen === "face" ? this.state.hat : feed.members.find((m) => m.id === feed.me).hat, pushOn: feed.pushOn });
    },
    refreshQuietly() { return this.refresh().catch(() => {}); },
    note(kind, dish, detail) { ask("note", { kind, dish, detail }).catch(() => {}); },
    noteVisit() { this.note("opened"); },
    async openFromPush(dish) {
      this.note("tapped_push", dish);
      await this.refreshQuietly();
      if (this.state.feed) this.setState({ screen: "feed" });
      setTimeout(() => { const card = document.getElementById("dish-" + dish); if (card) card.scrollIntoView({ behavior: "smooth" }); }, 100);
    },
    async playReview(dishId, who, all) {
      wakeSound();
      this.hush();
      const { feed, past } = this.state, dish = [...feed.dishes, ...(past ? past.dishes : [])].find((d) => d.id === dishId), r = dish && dish.reviews.find((x) => x.who === who);
      if (!r) return;
      const turn = (this._turn = Symbol());
      this.setState({ play: { dish: dishId, who, words: r.words || "" } });
      if (!all) this.note("played", dishId, r.kind);
      let ms;
      try {
        const buffer = r.kind === "voice" ? await loadRecording(fileUrl(r.recording), r.recording) : null;
        if (this._turn !== turn || !this.state.play) return;
        ms = buffer ? this.sayRecording(buffer, r.levels || []) : this.sayWords(r.words, who);
      } catch (e) { this.hush(); return this.toast("Couldn't play that one. Try again"); }
      this._next = setTimeout(() => {
        const next = dish.reviews[dish.reviews.indexOf(r) + 1];
        if (all && next) this.playReview(dishId, next.who, true);
        else this.hush();
      }, Math.max(1500, ms + AFTER_MS));
    },
    playAll(dish) {
      this.note("played", dish.id, "all");
      this.playReview(dish.id, dish.reviews[0].who, true);
    },
    chomp(dish) {
      const me = this.state.feed.me;
      if (this.state.chomp) return;
      if (dish.bites.includes(me)) return this.toast("One bite each · leave some for the others");
      wakeSound();
      this.hush();
      this.setState({ chomp: { dish: dish.id, who: me, slot: dish.bites.length, phase: "in" } });
      for (const [phase, at] of BEATS) setTimeout(() => {
        if (phase === "bite") { crunch(); this.showBite(dish.id, me); }
        this.setState({ chomp: phase && { ...this.state.chomp, phase } });
      }, at);
      ask("bite", { dish: dish.id }).catch((e) => { this.toast(e.message); this.refreshQuietly(); });
    },
    showBite(dishId, who) {
      const feed = this.state.feed;
      this.setState({ feed: { ...feed, dishes: feed.dishes.map((d) => (d.id === dishId && !d.bites.includes(who) ? { ...d, bites: d.bites.concat([who]) } : d)) } });
    },
    async moreAbout(dish) {
      const mine = dish.who === this.state.feed.me;
      if (!confirm(mine ? "Delete this dish and its reviews?" : "Report this dish? It's hidden for you, and Kori will see it.")) return;
      await this.busyWith(async () => {
        await (mine ? ask("unpost", { dish: dish.id }) : ask("note", { kind: "reported", dish: dish.id }));
        this.forgetPastDish(dish.id);
        await this.refresh();
        this.toast(mine ? "Dish deleted" : "Reported and hidden");
      });
    }
  },
  vals(ctx) {
    const { s, self } = ctx, f = s.feed, card = dishCard(ctx);
    const dishes = f ? f.dishes : [], today = dishes.filter((d) => d.daysAgo <= 0), leftovers = dishes.filter((d) => d.daysAgo > 0);
    return {
      onFeed: s.screen === "feed", noFeed: s.screen === "feed" && !f, hasFeed: s.screen === "feed" && !!f, tryAgain: () => self.busyWith(() => self.refresh()),
      groupName: f ? f.group : "", cookingOnly: !!f && f.cookingOnly,
      today: today.map(card), leftovers: leftovers.map(card), noneToday: today.length === 0, hasLeftovers: leftovers.length > 0,
      alone: !!f && f.members.length === 1, inviteFriends: () => self.shareInvite(),
      toSettings: () => { self.hush(); self.setState({ screen: "settings" }); },
      unsent: !!s.unsent, resend: () => self.resend()
    };
  }
};
