export default {
  vals({ s, self, headOf }) {
    return {
      noNotifs: s.notifs.length === 0,
      openNotifs: () => self.go({ s: "notifs" }),
      notifs: s.notifs.map((n) => ({ text: n.text, sub: n.sub, head: headOf(n.who), open: () => self.openGo(n.go) }))
    };
  }
};
