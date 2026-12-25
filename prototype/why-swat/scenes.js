import { make } from "../conversation/dom.js";
import { headMarkup } from "../conversation/head.js";
import { clink, thud, pop, shine } from "../conversation/sounds.js";
import { mask } from "./art.js";

const TALL = 21;

export async function stack(app, dish, { pause }, { fought = false } = {}) {
  const cloths = Object.values(app.people).map((p) => p.cloth), had = app.set.stack, old = new Set([2, 5]);
  const side = (i, cloth, rare) => `<i class="${rare ? "rare" : ""}" style="--rim:${cloth};--shift:${Math.round(Math.sin(i * 2.7) * 7)}px;bottom:${i * TALL}px;z-index:${40 - i}"></i>`;
  const el = make(`<section class="pile"><h3>your stack</h3><p></p><b class="sum">${had}</b><div class="plates">${Array.from({ length: had }, (_, i) => side(i, cloths[(i * 3 + 1) % cloths.length], fought && old.has(i))).join("")}</div></section>`);
  el.style.setProperty("--cloth", dish.host.cloth);
  el.querySelector("p").textContent = fought ? "Plates with a spatula were fought over. Everyone who ate gets one" : `Clean plates with ${app.set.name}. Everyone who ate gets one`;
  app.over(el);
  await pause(600);
  const top = make(side(had, dish.host.cloth, fought));
  top.classList.add("new");
  const plates = el.querySelector(".plates");
  plates.append(top);
  await pause(330);
  clink();
  thud();
  plates.classList.add("wobble");
  const sum = el.querySelector(".sum");
  sum.textContent = had + 1;
  sum.classList.add("up");
  await pause(1500);
}

export async function sunday(app, votes, { pause }) {
  const order = Object.entries(votes).sort((a, b) => b[1] - a[1]).slice(0, 3), [[thief]] = order, name = (who) => (who === app.me.id ? "you" : app.people[who].name);
  const el = make(`<section class="sunday"><h3>food thief of the week</h3><div class="suspects"></div><p></p></section>`), row = el.querySelector(".suspects");
  el.style.setProperty("--cloth", app.people[thief].cloth);
  for (const [who, count] of order) {
    const one = make(`<div class="suspect"><span class="head still">${headMarkup(app.people[who])}</span><b></b><small></small></div>`);
    one.querySelector("b").textContent = name(who);
    one.querySelector("small").textContent = `${count} ${count === 1 ? "shoo" : "shoos"}`;
    one.dataset.who = who;
    row.append(one);
  }
  app.over(el);
  const ones = [...row.children].reverse();
  for (const one of ones) { await pause(520); one.classList.add("in"); pop(); }
  await pause(700);
  const winner = row.querySelector(`[data-who=${thief}]`);
  winner.querySelector(".head").append(mask());
  winner.classList.add("thief");
  row.classList.add("told");
  shine();
  el.querySelector("p").textContent = thief === app.me.id ? "It's you. Certified food thief." : `${name(thief)}. Certified food thief.`;
  await pause(1300);
  return thief;
}

export function ending(app, note) {
  const { version, side } = app, next = app.nextStop(), el = make(`<section class="card bye"><h3></h3><p></p><button type="button" class="big"></button><button type="button" class="again">Play it again</button></section>`);
  el.querySelector("h3").textContent = version.name.toLowerCase();
  el.querySelector("p").textContent = note;
  el.querySelector(".big").textContent = next.label;
  el.querySelector(".big").onclick = next.go;
  el.querySelector(".again").onclick = () => app.play(side);
  app.over(el);
}
