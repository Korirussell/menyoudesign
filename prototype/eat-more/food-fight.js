import { cookDish, deesDish, aimed, onward, noted, watching, sent, nameOf } from "./shared.js";

async function back(dish, by, turn) {
  const { pause } = turn, cook = dish.duck();
  await pause(420);
  await dish.splatter(dish.data.who, pause, { ...dish.heads[by].now });
  dish.wipe(by);
  await pause(900);
  dish.sendHost();
  await pause(400);
  return cook;
}

export async function cook(app, turn) {
  const { until, pause } = turn, dish = cookDish(app), hit = [];
  await until(aimed(app, dish, turn, {
    hint: "Flick some croffle at somebody",
    does: async (who) => {
      await dish.splatter(who, pause);
      hit.push(who);
      app.tip("It stays on their hat until they throw one back");
      sent(app, who, `${app.words.cookName} hit you with banana croffle`, "It's on your hat until you throw one back");
    }
  }));
  await until(app.next(`${nameOf(app, hit[0])} throws one back`));
  app.tip("");
  dish.onHead = null;
  dish.busy = true;
  await back(dish, hit[0], turn);
  app.toast(`You and ${nameOf(app, hit[0])} are even. For now`);
  await pause(1500);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const { until, pause } = turn, dish = deesDish(app), { name } = dish.host;
  await noted(app, turn, dish, `${name} hit you with strawberry cake`, "It's on your hat until you throw one back");
  await dish.splatter("you", pause);
  await pause(300);
  const head = dish.duck();
  app.tip(`Tap ${name} to throw one back. Or wear it`);
  dish.onHead = null;
  await until(new Promise((yes) => { head.el.onclick = yes; dish.throwing((who) => { if (who === dish.data.who) yes(); }); }));
  app.tip("");
  await dish.splatter(dish.data.who, pause, { ...dish.heads.you.now });
  dish.wipe("you");
  await pause(900);
  dish.sendHost();
  app.toast(`Now ${name} has to wear it`);
  await pause(1600);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => watching(app, turn, {
  line: "Ben owes Dee one",
  hint: "Tap Ben to watch the fight",
  show: async (dish) => { await dish.splatter("ben", turn.pause); await turn.pause(350); await back(dish, "ben", turn); }
});
