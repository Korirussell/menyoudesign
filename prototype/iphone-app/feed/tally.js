import { world } from "../world/world.js";

export function took(seconds) {
  const whole = Math.max(1, Math.floor(seconds)), minutes = Math.floor(whole / 60);
  return minutes ? { number: minutes, unit: minutes === 1 ? "minute" : "minutes" } : { number: whole, unit: whole === 1 ? "second" : "seconds" };
}
export const spoken = (seconds) => { const { number, unit } = took(seconds); return `${number} ${unit}`; };
const listed = (names) => (names.length < 2 ? names.join("") : names.length === 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`);

export function tally(dish) {
  const heats = world.heats(dish), many = world.groups.length > 1, n = dish.bites.length, bite = dish.isDrink ? "sip" : "chomp";
  if (heats.length) return heats.slice(0, 3).map((h) => {
    const told = world.heard.has(`clean ${dish.id} ${h.group}`), score = !h.clean || !told ? `${h.ate} of ${h.size}` : (many ? "" : dish.isDrink ? "finished in " : "eaten in ") + spoken(h.cleanIn);
    return many ? `${h.name}: ${score}` : score;
  });
  const known = dish.bites.filter((who) => who === "me" || world.friends.includes(who)).map((who) => (who === "me" ? "you" : world.name(who))), others = 2;
  if (dish.who !== "me") return [`${listed([...known, `${others} of ${world.name(dish.who)}'s friends`])}${dish.isDrink ? " sipped" : " ate"}`];
  return [n ? String(n) : `no ${bite}s yet`];
}

export const clock = (dish) => {
  if (Date.now() - dish.at < 60000) return "just now";
  return new Date(dish.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};
export function ago(at) {
  const minutes = Math.floor((Date.now() - at) / 60000);
  return minutes < 1 ? "now" : minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${Math.floor(minutes / 60)} hr` : minutes < 2880 ? "yesterday" : `${Math.floor(minutes / 1440)} days ago`;
}
export const said = (line) => line.words || "said something out loud";
export const latest = (dish, most = 2) => {
  const lines = [...world.lines(dish)].sort((a, b) => a.at - b.at).slice(-most);
  return lines.length ? lines : dish.story ? [dish.story] : [];
};
export function newest(dish) {
  const lines = world.lines(dish);
  return lines.length ? lines.reduce((a, b) => (b.at >= a.at ? b : a)) : dish.story;
}
