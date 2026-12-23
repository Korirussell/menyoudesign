const KEEPS_IT = 2;

export const keptThisWeek = (group) => group.in.length >= KEEPS_IT;
export const groupsWith = (groups, who) => groups.filter((g) => who === "me" || g.members.includes(who));
export const longestStreak = (groups) => Math.max(0, ...groups.filter((g) => g.members.length).map((g) => g.weeks));

export function withIn(group, who) {
  if (!group.members.length || group.in.includes(who)) return group;
  const next = { ...group, in: group.in.concat([who]) };
  return keptThisWeek(next) && !keptThisWeek(group) ? { ...next, weeks: group.weeks + 1 } : next;
}

export function weekLine(group, daysLeft) {
  if (keptThisWeek(group)) return "kept this week ✓";
  const left = " · " + daysLeft + (daysLeft === 1 ? " day" : " days") + " left";
  if (!group.in.length) return "any 2 of you keep it" + left;
  return (group.in[0] === "me" ? "you're" : group.in[0] + "'s") + " in · one more keeps it" + left;
}
