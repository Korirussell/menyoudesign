import { MIDDLE } from "../conversation/food.js";
import * as sound from "../conversation/sounds.js";
import { spoon } from "./art.js";
import { cookDish, deesDish, onward, noted, watching, sent, busily, nameOf } from "./shared.js";

const NEAR = 140, REACH = 58;

function fork(dish) {
  const el = spoon(dish.data.photo), rest = { x: MIDDLE.x, y: MIDDLE.y }, now = { ...rest };
  dish.stage.append(el);
  const others = () => Object.entries(dish.heads).filter(([who]) => dish.ate.includes(who));
  const far = ({ home }) => Math.hypot(home.x - now.x, home.y + 14 - now.y);
  const move = (x, y) => {
    Object.assign(now, { x, y });
    el.style.transform = `translate(${x - 30}px,${y - 36}px) rotate(${(x - MIDDLE.x) / 9}deg)`;
    for (const [, head] of others()) {
      const pull = Math.max(0, 1 - far(head) / NEAR);
      head.mouth(pull > 0.12 ? pull : 0);
      head.go({ x: head.home.x + (x - head.home.x) * pull * 0.2, y: head.home.y + (y - head.home.y) * pull * 0.2, s: 1 + pull * 0.5, r: head.home.r * (1 - pull) });
      head.layer(pull > 0.12 ? 12 : head.homeLayer);
    }
  };
  const nearest = () => others().sort((a, b) => far(a[1]) - far(b[1]))[0];
  move(rest.x, rest.y);
  return { el, now, rest, move, nearest: () => { const [who, head] = nearest(); return { who, far: far(head) }; } };
}

async function glide(tool, to, { pause }) {
  const from = { ...tool.now };
  for (let i = 1; i <= 14; i++) { const t = i / 14, e = t * t * (3 - 2 * t); tool.move(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e - Math.sin(t * Math.PI) * 30); await pause(24); }
}

async function swallow(dish, tool, who, { pause }) {
  const head = dish.heads[who];
  tool.el.classList.add("empty");
  head.mouth(0);
  head.kick({ s: 7 });
  sound.bite();
  navigator.vibrate?.(18);
  dish.crumbs.burst(head.now, 12, 1);
  dish.shout("nyoom", head.now);
  await pause(620);
  tool.move(tool.rest.x, tool.rest.y);
  tool.el.classList.remove("empty");
  sound.pop();
  head.layer(14);
  head.go({ s: 1.5 });
  await dish.heave(who, pause);
}

async function teased(dish, who, turn) {
  dish.stage.querySelector(".spoon")?.remove();
  const tool = fork(dish), { home } = dish.heads[who];
  await turn.pause(300);
  await glide(tool, { x: home.x, y: home.y + 20 }, turn);
  sound.whoosh();
  await glide(tool, { x: MIDDLE.x, y: 60 }, turn);
  dish.shout("hey!", dish.heads[who].now);
  await turn.pause(350);
  await glide(tool, { x: home.x, y: home.y + 14 }, turn);
  await swallow(dish, tool, who, turn);
  tool.el.remove();
}

export async function cook(app, turn) {
  const { until, aside } = turn, eaters = [...app.set.munching, ...app.set.mine.filter((w) => !app.set.munching.includes(w)).slice(0, 1)];
  const dish = cookDish(app, { munching: [], sitting: eaters }), tool = fork(dish), k = () => dish.stage.getBoundingClientRect().width / dish.stage.offsetWidth;
  app.tip("Fly the spoon to somebody. Try teasing them");
  await until(new Promise((first) => {
    let held = false, close = null;
    const at = (e) => { const r = dish.stage.getBoundingClientRect(); return [(e.clientX - r.left) / k(), (e.clientY - r.top) / k() - 26]; };
    const fed = (who) => aside(busily(dish, async () => {
      app.tip("");
      await swallow(dish, tool, who, turn);
      app.tip(`${nameOf(app, who)} ate it. Anybody else?`);
      sent(app, who, `${app.words.cookName} did the airplane with you`, "Tap to open wide");
      first(who);
    }));
    dish.stage.classList.add("throwing");
    dish.stage.addEventListener("pointerdown", (e) => { if (dish.busy || e.target.closest(".head")) return; held = true; dish.stage.setPointerCapture(e.pointerId); tool.move(...at(e)); });
    dish.stage.addEventListener("pointermove", (e) => {
      if (!held) return;
      tool.move(...at(e));
      const { who, far } = tool.nearest();
      if (far < REACH * 1.3) close = who;
      else if (close && far > NEAR) { dish.shout("hey!", dish.heads[close].now); sound.pop(); close = null; }
    });
    dish.stage.addEventListener("pointerup", () => {
      if (!held) return;
      held = false;
      const { who, far } = tool.nearest();
      far < REACH ? fed(who) : tool.move(tool.rest.x, tool.rest.y);
    });
    dish.onHead = (who) => {
      if (dish.busy || !dish.ate.includes(who)) return;
      aside(busily(dish, () => glide(tool, { x: dish.heads[who].home.x, y: dish.heads[who].home.y + 14 }, turn)).then(() => fed(who)));
    };
  }));
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const dish = deesDish(app), { name } = dish.host;
  await noted(app, turn, dish, `${name} did the airplane with you`, "Tap to open wide");
  await teased(dish, "you", turn);
  dish.busy = false;
  app.toast("Here comes the airplane");
  await turn.pause(1500);
  await onward(app, turn, "See what the group sees", "group");
}

export const group = (app, turn) => watching(app, turn, { line: "Dee fed Ben like a baby", hint: "Tap Ben to watch", show: (dish) => teased(dish, "ben", turn) });
