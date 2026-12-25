import { gag } from "./gag.js";

async function smack(dish, who, { pause }) {
  if (!dish.eating.has(who)) { await dish.chomp(who, pause); await pause(400); }
  await dish.slap(who, pause);
  if (dish.mine) return;
  await pause(900);
  dish.sit(who);
}

export const { cook, friend, group } = gag({
  hint: "Tap a friend to smack them on the back",
  does: smack,
  next: (name) => `${name} went back for a bigger bite`,
  told: (cook) => [`${cook} smacked you on the back`, "Tap to cough it up"],
  theirNote: (cook) => [`${cook} smacked you on the back`, "Tap to cough it up"],
  line: "Dee smacked Ben on the back"
});
