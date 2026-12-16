export default {
  vals({ s, t, decorate }) {
    const cur = t.s === "dish" ? s.posts.find((p) => p.id === t.id) : null;
    const dish = cur ? decorate(cur) : null;
    return {
      scrDish: t.s === "dish" && !!dish,
      d: dish || {},
      dishMine: dish ? dish.mine : false,
      dishOther: dish ? !dish.mine : false
    };
  }
};
