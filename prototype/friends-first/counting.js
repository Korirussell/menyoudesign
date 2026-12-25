const BITES = 5, FEWEST = 3;

const mates = (app, group, cook) => group.members.filter((who) => who !== cook && !group.waiting?.includes(who) && (cook !== "you" || app.state.friends.includes(who)));

export function races(app, dish) {
  if (app.rule === "five") return [{ name: "", need: BITES, ate: dish.ate.slice(0, BITES), left: Math.max(0, BITES - dish.ate.length), who: null }];
  return dish.tables.map(({ id, who }) => ({ group: app.state.groups.find((g) => g.id === id), seats: who })).filter(({ group }) => group).map(({ group, seats }) => {
    const who = seats.filter((one) => group.members.includes(one)), ate = who.filter((one) => dish.ate.includes(one));
    return { id: group.id, name: group.name, need: who.length, ate, left: who.length - ate.length, who, small: who.length < FEWEST };
  });
}

export const isClean = (race) => race.left === 0 && !race.small;

export function tablesFor(app, cook, picked) {
  const shared = app.state.groups.filter((g) => g.members.includes(cook) && !g.waiting?.includes(cook) && !g.waiting?.includes("you"));
  return shared.filter((g) => app.rule !== "pick" || g.id === picked).map((g) => ({ id: g.id, who: mates(app, g, cook) }));
}

export function counted(app, dish) {
  const known = dish.ate.filter((who) => who === "you" || app.state.friends.includes(who)), others = dish.ate.length - known.length;
  const lines = races(app, dish).map((race) => {
    if (app.rule === "five") return race.left ? `${race.left} ${race.left === 1 ? "bite" : "bites"} left` : "all gone";
    if (race.small) return `${race.name} needs 4 people to race`;
    return race.left ? `${race.name}: ${race.ate.length} of ${race.need} ate` : `${race.name}: clean plate`;
  });
  if (lines.length) return lines;
  if (!dish.ate.length) return ["nobody's eaten yet"];
  const names = known.map((who) => (who === "you" ? "you" : app.people[who].name));
  if (!others) return [`${names.join(" and ")} ate`];
  return [`${names.length ? names.join(", ") + " and " : ""}${others} of ${app.people[dish.who].name}'s friends ate`];
}
