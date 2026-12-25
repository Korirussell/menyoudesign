import { gag } from "./gag.js";

export const { cook, friend, group } = gag({
  hint: "Flick some croffle into somebody's face",
  does: (dish, who, { pause }) => dish.stuff(who, pause),
  next: (name, dish, who) => [`${name} couldn't take it. Who's next?`, "Again", "One more"][dish.stuffed[who]],
  told: (cook) => [`${cook} stuffed your face with croffle`, "Tap to watch"],
  theirNote: (cook) => [`${cook} stuffed your face with cake`, "Tap to watch"],
  line: "Dee stuffed Ben's face"
});
