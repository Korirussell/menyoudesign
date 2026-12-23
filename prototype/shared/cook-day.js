export const DAY_ENDS_AT = 4;
const DEMO_NOW = { hour: 21, minute: 41 };
const DAY = 1440;

export const LAST_MONTH = { name: "November", from: 51, to: 22 };

export const THIS_YEAR = { name: "2026", days: 356 };

export function daysAgo(minutesAgo) {
  const sinceDayBegan = ((DEMO_NOW.hour - DAY_ENDS_AT + 24) % 24) * 60 + DEMO_NOW.minute;
  return Math.max(0, Math.ceil((minutesAgo - sinceDayBegan) / DAY));
}
