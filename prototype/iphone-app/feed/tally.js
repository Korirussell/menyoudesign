import { world } from "../world/world.js";

export function took(seconds) {
  const whole = Math.max(1, Math.floor(seconds)), minutes = Math.floor(whole / 60);
  return minutes ? { number: minutes, unit: minutes === 1 ? "minute" : "minutes" } : { number: whole, unit: whole === 1 ? "second" : "seconds" };
}
export const spoken = (seconds) => { const { number, unit } = took(seconds); return `${number} ${unit}`; };

export function tally(dish) {
  const race = world.race(dish), bite = dish.isDrink ? "sip" : "bite";
  if (!race) return "";
  if (!race.clean) return `${race.left} ${bite}${race.left === 1 ? "" : "s"} left`;
  return world.heard.has(`clean ${dish.id}`) ? `${dish.isDrink ? "finished" : "eaten"} in ${spoken(race.cleanIn)}` : "";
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
export const latest = (dish, most = 2) => [...world.lines(dish)].sort((a, b) => a.at - b.at).slice(-most);
export function newest(dish) {
  const lines = world.lines(dish);
  return lines.length ? lines.reduce((a, b) => (b.at >= a.at ? b : a)) : dish.story;
}
