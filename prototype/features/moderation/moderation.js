import { PEOPLE } from "../../shared/data.js";

const REASONS = ["Harassment", "Hate", "Sexual content", "Spam", "Something else"];

export default {
  vals({ s, self, t }) {
    const blocked = Object.keys(s.blocked).filter((b) => s.blocked[b]);
    return {
      sheetMore: s.sheet === "more", sheetReport: s.sheet === "report",
      sheetName: s.sheetWho && PEOPLE[s.sheetWho] ? PEOPLE[s.sheetWho].name : "",
      report: () => self.setState({ sheet: "report" }),
      block: () => {
        self.setState({ blocked: { ...s.blocked, [s.sheetWho]: true }, sheet: null });
        self.toast("Blocked " + s.sheetWho + " · they won't see you either");
        if (t.s !== "feed") self.root("feed");
      },
      reasons: REASONS.map((r) => ({
        r,
        pick: () => {
          self.setState({ hidden: { ...s.hidden, [s.sheetPost]: true }, sheet: null });
          self.toast("Thanks. We'll review it within 24 hours.");
          if (t.s === "dish") self.back();
        }
      })),
      blockedList: blocked.map((b) => ({
        name: b, face: PEOPLE[b].c, hat: PEOPLE[b].hat,
        unblock: () => {
          const o = { ...s.blocked };
          delete o[b];
          self.setState({ blocked: o });
          self.toast("Unblocked " + b);
        }
      })),
      noBlocked: blocked.length === 0
    };
  }
};
