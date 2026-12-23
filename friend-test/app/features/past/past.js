import { ask, keepLinks, fileUrl } from "../../shared/api.js";
import { dishCard } from "../feed/feed.js";
import { SOURCES } from "../post/post.js";

const SEARCH_REST_MS = 1200;
const dayOf = (at) => new Date(at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
const sourceOf = (d) => SOURCES.find((x) => x[0] === d.source)[1];

export default {
  methods: {
    openPast() {
      this.hush();
      return this.busyWith(async () => {
        const { dishes, links } = await ask("past");
        keepLinks("past", links);
        this.setState({ screen: "past", past: { dishes, search: "", open: null } });
        scrollTo(0, 0);
        this.note("looked_back");
      });
    },
    searchPast(text) {
      this.setState({ past: { ...this.state.past, search: text } });
      clearTimeout(this._searchT);
      if (text.trim()) this._searchT = setTimeout(() => this.note("searched"), SEARCH_REST_MS);
    },
    openPastDish(id) {
      this._pastScroll = scrollY;
      this.setState({ past: { ...this.state.past, open: id } });
      scrollTo(0, 0);
      this.note("looked_back", id);
    },
    leavePast() {
      this.hush();
      if (!this.state.past.open) return this.setState({ screen: "feed" });
      this.setState({ past: { ...this.state.past, open: null } });
      requestAnimationFrame(() => scrollTo(0, this._pastScroll));
    },
    forgetPastDish(id) {
      const past = this.state.past;
      if (past) this.setState({ past: { ...past, open: null, dishes: past.dishes.filter((d) => d.id !== id) } });
    }
  },
  vals(ctx) {
    const { s, self, memberOf } = ctx, past = s.past || { dishes: [], search: "", open: null }, on = s.screen === "past";
    const words = past.search.toLowerCase().split(/\s+/).filter(Boolean);
    const about = (d) => [d.name, sourceOf(d), dayOf(d.at), ...d.reviews.flatMap((r) => [memberOf(r.who)?.name, r.words])].join(" ").toLowerCase();
    const rows = on ? past.dishes.filter((d) => words.every((w) => about(d).includes(w))) : [];
    return {
      onPast: on, openPast: () => self.openPast(), leavePast: () => self.leavePast(), pastList: !past.open,
      pastSearch: past.search, searchPast: (e) => self.searchPast(e.target.value),
      pastCount: past.dishes.length && !past.open ? past.dishes.length : "", pastAny: past.dishes.length > 0, pastNone: past.dishes.length === 0, pastNoMatch: past.dishes.length > 0 && rows.length === 0,
      pastRows: rows.map((d) => ({ called: d.name || sourceOf(d) + " dish", when: dayOf(d.at), photo: fileUrl(d.photo), tally: d.reviews.length ? d.reviews.length + (d.reviews.length === 1 ? " review" : " reviews") : "", open: () => self.openPastDish(d.id) })),
      pastOpened: on && past.open ? past.dishes.filter((d) => d.id === past.open).map(dishCard(ctx)) : []
    };
  }
};
