import { wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { world } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { ahem } from "../voice/effects.js";

async function askWhy(dish) {
  if (world.lines(dish).some((l) => l.who === "me")) return;
  app.mouthFull = dish.id;
  app.redraw(dish.id);
  await wait(3200);
  if (app.mouthFull !== dish.id) return;
  app.mouthFull = null;
  app.redraw(dish.id);
}

app.pass = (dish) => {
  if (dish.bites.includes("me")) return app.toast(`You already ${dish.isDrink ? "drank" : "ate"} it`);
  world.pass(dish, "me");
  if (!dish.passes.includes("me")) return;
  effect(ahem("me"));
  askWhy(dish);
};

app.chomp = async (dish, wanted = "chomp") => {
  const drink = dish.isDrink, bite = drink ? "sip" : "chomp";
  if (app.chomping) return;
  if (dish.who === "me") return app.toast(drink ? "That's your own drink. Go drink it!" : "That's your own food. Go eat it!");
  if (dish.bites.includes("me")) return app.toast(`One ${bite} each · leave some for the others`);
  const size = wanted === "devour" && !world.devourLeft ? "chomp" : wanted;
  if (size !== wanted) app.toast("You used today's Devour");
  app.hush();
  app.chomping = dish.id;
  world.eat(dish, "me", size);
  navigator.vibrate?.(size === "devour" ? 40 : 18);
  await wait(1300);
  app.chomping = null;
  app.tookPart();
  askWhy(dish);
};
