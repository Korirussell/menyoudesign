const MAX = 8;
const focus = (el) => el && el.focus();

export function ingredientChips(self, list, save) {
  const val = self.state.adding, close = () => self.setState({ adding: null });
  const add = () => {
    const t = (self.state.adding || "").trim();
    if (self.state.adding === null) return;
    close();
    if (t && !list.some((x) => x.t.toLowerCase() === t.toLowerCase())) save(list.concat([{ t, sub: "", amount: "" }]));
  };
  return {
    items: list.map((x, i) => ({ t: x.t, remove: () => save(list.filter((_, j) => j !== i)) })),
    typing: val !== null, idle: val === null && list.length < MAX, val: val || "", focus,
    start: () => self.setState({ adding: "" }), input: (e) => self.setState({ adding: e.target.value }),
    key: (e) => { if (e.key === "Enter") add(); if (e.key === "Escape") close(); }, add
  };
}
