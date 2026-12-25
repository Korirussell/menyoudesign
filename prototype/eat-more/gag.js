import { cookDish, deesDish, aimed, onward, noted, watching, sent, nameOf } from "./shared.js";

export function gag({ setup = {}, hint, does, next, told, theirNote, line, again = "Tap your face to watch it again" }) {
  return {
    async cook(app, turn) {
      const dish = cookDish(app, typeof setup === "function" ? setup(app) : setup), done = new Set();
      await turn.until(aimed(app, dish, turn, {
        hint,
        does: async (who) => {
          const over = await does(dish, who, turn, app);
          app.tip(next(nameOf(app, who), dish, who));
          if (over === false) return over;
          if (!done.has(who)) sent(app, who, ...told(app.words.cookName, app, dish));
          done.add(who);
        }
      }));
      await onward(app, turn, "Now be the friend", "friend");
    },
    async friend(app, turn) {
      const dish = deesDish(app), play = async () => { while ((await does(dish, "you", turn, app)) === false) await turn.pause(150); };
      await noted(app, turn, dish, ...theirNote(dish.host.name, app));
      await play();
      dish.busy = false;
      dish.onHead = (who) => { if (!dish.busy && who === "you") { dish.busy = true; turn.aside(play().then(() => { dish.busy = false; })); } };
      app.toast(again);
      await turn.pause(1800);
      await onward(app, turn, "See what the group sees", "group");
    },
    group: (app, turn) => watching(app, turn, { line, hint: "Tap Ben to watch", show: async (dish) => { while ((await does(dish, "ben", turn, app)) === false) await turn.pause(150); } })
  };
}
