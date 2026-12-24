const MOODS = ["hype", "roast", "say"];

export default function starterFor(foods, dish) {
  const name = dish.name.toLowerCase(), food = Object.keys(foods).find((f) => f !== "any" && name.includes(f.endsWith("s") ? f.slice(0, -1) : f));
  return MOODS.map((mood) => (food && foods[food][mood]?.[0]) || foods.any[mood][0]);
}
