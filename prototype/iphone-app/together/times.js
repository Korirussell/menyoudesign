const HALF = 30, USUAL = 18 * 60 + 30, LAST = 21 * 60, CHOICES = 4;
const clock = (minutes) => `${Math.floor(minutes / 60) % 12 || 12}:${String(minutes % 60).padStart(2, "0")}`;

export function times(day) {
  const now = new Date(), soonest = Math.ceil((now.getHours() * 60 + now.getMinutes()) / HALF) * HALF + HALF, from = day === "Tonight" ? Math.max(USUAL, soonest) : USUAL;
  return Array.from({ length: CHOICES }, (_, i) => from + i * HALF).filter((minutes) => minutes <= LAST).map(clock);
}
const later = (ahead) => new Date(Date.now() + ahead * 86400000).toLocaleDateString("en-US", { weekday: "long" });
export const days = () => [...(times("Tonight").length ? ["Tonight"] : []), "Tomorrow", later(2), later(3)];
export const soonest = () => days()[0];
