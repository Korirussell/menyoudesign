import { lock, sent, nameOf, onward, ending } from "../eat-more/shared.js";
import * as sound from "../conversation/sounds.js";
import { Supper } from "./supper.js";
import { Shares } from "./shares.js";
import { choose, swats, won } from "./table.js";

class Potluck extends Supper {
  cooked = new Set();

  dishUp(seats) { return new Shares(this.data.photo, this.app.shapes[this.data.photo], seats, this.ate); }

  count() {
    super.count();
    if (!this.ate.length) this.el.querySelector(".count").textContent = `${this.cooked?.size || 0} of ${this.friends.length} cooked`;
  }

  warmth(hours) {
    super.warmth(hours);
    this.steam.heat = 0;
    this.el.querySelector(".by b").textContent = this.app.set.name;
    this.el.querySelector(".by i").textContent = "this week";
    if (hours < this.app.hotFor) this.line(this.el.querySelector(".from").textContent.replace("to clean it", "this week"));
  }

  async brings(who, pause, photo = this.app.words.potluck[who]) {
    const head = this.wake(who), piece = this.food.pieces[who];
    this.cooked.add(who);
    head.go({ x: head.home.x + (piece.x - head.home.x) * 0.4, y: head.home.y + (piece.y - head.home.y) * 0.4, s: 1.3 });
    await pause(260);
    this.food.add(who, photo);
    this.food.kick(2);
    sound.thud();
    this.crumbs.burst(piece, 10, 0.8);
    this.count();
    await pause(500);
    head.go(head.home);
    await pause(260);
  }

  async digIn(pause) {
    this.shout("dig in", { x: 195, y: 280 });
    await Promise.all(this.friends.map((who, i) => pause(i * 190).then(() => this.chomp(who, pause))));
    await pause(500);
  }
}

function week(app, missing, after) {
  const { friends } = app.set.potluck, dish = new Potluck(app, { ...app.words.dishes.potluck, bitten: true, after: 0, chomps: [] }, friends);
  dish.el.classList.add("potluck");
  for (const who of friends) if (!missing.includes(who)) { dish.seat(who); dish.cooked.add(who); dish.food.add(who, app.words.potluck[who], true); }
  dish.awaiting(missing);
  dish.warmth(after);
  dish.busy = true;
  app.show(dish);
  return dish;
}

async function covers(app, dish, turn, from, who) {
  const { pause } = turn, { left, top } = dish.ghosts[who].style;
  dish.heads[from].kick({ s: 5 });
  await dish.toss({ x: parseFloat(left) + 32, y: parseFloat(top) + 32 }, pause, dish.food.pieces[from]);
  await dish.brings(who, pause, app.words.potluck[from]);
}

async function eat(app, dish, turn) {
  app.tip("Everybody cooked. Tap the plate");
  await turn.until(new Promise((yes) => { dish.stage.onclick = yes; dish.stage.classList.add("full"); }));
  dish.stage.onclick = null;
  dish.stage.classList.remove("full");
  app.tip("");
  await dish.digIn(turn.pause);
  await dish.coughUp(turn.pause);
  await turn.pause(600);
  await dish.backToIt(turn.pause);
  await swats(app, dish, turn);
  await won(app, dish, turn);
}

export async function cook(app, turn) {
  const { until, pause } = turn, { late } = app.set.potluck, dish = week(app, ["you", ...late], 9);
  await until(app.next("Add your croffle"));
  await dish.brings("you", pause);
  const lucky = await choose(app, dish, turn, late, "Two haven't cooked. Share yours with one"), other = late.find((who) => who !== lucky);
  await covers(app, dish, turn, "you", lucky);
  sent(app, lucky, `${app.words.cookName} covered for you`, "Half a croffle is in your spot");
  await until(app.next("Sunday night"));
  await app.pass(dish, 23, turn);
  await dish.brings(other, pause);
  await eat(app, dish, turn);
  await onward(app, turn, "Now be the friend", "friend");
}

export async function friend(app, turn) {
  const dish = week(app, ["you"], 22), from = "dee";
  await lock(app, turn, { hour: dish.data.posted + 22, title: `${nameOf(app, from)} covered for you`, body: "The plate's full. Come eat" });
  await turn.pause(500);
  await covers(app, dish, turn, from, "you");
  await eat(app, dish, turn);
  await onward(app, turn, "See it go cold", "group");
}

export async function group(app, turn) {
  const { late: [gap] } = app.set.potluck, dish = week(app, [gap], 18);
  await turn.pause(900);
  await app.pass(dish, 23.8, turn);
  await dish.holdBreath(turn.pause, gap);
  await dish.goCold(turn.pause);
  ending(app, app.version.last);
}
