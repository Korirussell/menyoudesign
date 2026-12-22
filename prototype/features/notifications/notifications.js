import { PEOPLE } from "../../shared/data.js";

export default {
  vals({ s, self }) {
    return {
      noNotifs: s.notifs.length === 0,
      openNotifs: () => self.go({ s: "notifs" }),
      notifs: s.notifs.map((n) => ({ text: n.text, sub: n.sub, face: PEOPLE[n.who].c, hat: PEOPLE[n.who].hat, open: () => self.openGo(n.go) }))
    };
  }
};
