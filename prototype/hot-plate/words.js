const FOOD = { eat: "chomp", ate: "chomped", eats: "chomps", bite: "bite", clean: "clean plate", stays: "hot", gone: "goes cold", went: "Went cold" };
const DRINK = { eat: "sip", ate: "sipped", eats: "sips", bite: "sip", clean: "all gone", stays: "cold", gone: "goes warm", went: "Went warm" };

export const wordsFor = (dish) => (dish.drink ? DRINK : FOOD);

export function clockAt(hour) {
  const whole = Math.floor(hour * 60 + 0.5), h = Math.floor(whole / 60) % 24, m = whole % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function span(hours) {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} minutes`;
  const n = Math.floor(hours + 0.02);
  return n === 1 ? "an hour" : `${n} hours`;
}

export const lower = (name) => name[0].toLowerCase() + name.slice(1);
