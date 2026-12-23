export const sizeOf = (group) => group.members.length + 1;
export const neededIn = (group) => Math.floor(sizeOf(group) / 2) + 1;
export const keptThisWeek = (group) => group.in.length >= neededIn(group);

export function withIn(group, who) {
  if (!group.members.length || group.in.includes(who)) return group;
  const next = { ...group, in: group.in.concat([who]) };
  return keptThisWeek(next) && !keptThisWeek(group) ? { ...next, weeks: group.weeks + 1 } : next;
}

export function weekLine(group, daysLeft) {
  const inLine = group.in.length + " of " + sizeOf(group) + " in this week";
  if (keptThisWeek(group)) return inLine + " · kept ✓";
  const left = neededIn(group) - group.in.length;
  return inLine + " · " + left + " more keeps it · " + daysLeft + (daysLeft === 1 ? " day" : " days") + " left";
}
