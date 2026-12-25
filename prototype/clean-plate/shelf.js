import { make } from "../conversation/dom.js";
import { clink, thud } from "../conversation/sounds.js";

const PER_ROW = 3, SPACES = 9, GOLD = "#F5C445";

function kept({ cloth, eaters, name, gold }, more = "") {
  const at = (i, n) => { const a = (i / eaters) * Math.PI * 2 + eaters * 0.7 + n * 0.15; return `cx="${(50 + Math.cos(a) * 47).toFixed(1)}" cy="${(50 + Math.sin(a) * 47).toFixed(1)}"`; };
  const bites = (more) => Array.from({ length: eaters }, (_, i) => [-1, 0, 1].map((n) => `<circle ${at(i, n)} r="${(n ? 4.4 : 5.4) + more}"/>`).join("")).join("");
  const id = `bites-${name.replace(/\W/g, "")}`;
  const el = make(`<figure class="kept ${more}"><svg viewBox="0 0 100 100" aria-hidden="true"><mask id="${id}"><rect width="100" height="100" fill="#FFF"/><g fill="#000">${bites(0)}</g></mask><clipPath id="${id}-rim"><circle cx="50" cy="50" r="48"/></clipPath><g mask="url(#${id})"><circle cx="50" cy="50" r="47" fill="${gold ? GOLD : cloth}" stroke="#1A1A1A" stroke-width="2"/><circle cx="50" cy="50" r="33" fill="#FFF" stroke="#1A1A1A" stroke-width="1.2"/><g clip-path="url(#${id}-rim)" fill="#1A1A1A">${bites(1.8)}</g></g><g fill="none" stroke="#1A1A1A" stroke-width="1.4" opacity=".25"><path d="M30 58A22 22 0 0 1 36 34" stroke-linecap="round"/></g></svg><figcaption></figcaption></figure>`);
  el.querySelector("figcaption").textContent = name;
  return el;
}

export async function shelf(app, dish, { pause }) {
  const { shelf: had, tries, of, sum } = app.version.kept, name = app.set.name, el = make(`<section class="shelf"><h3>clean plates</h3><p></p><div class="rows"></div></section>`), rows = el.querySelector(".rows"), said = el.querySelector("p");
  el.style.setProperty("--cloth", dish.host.cloth);
  said.textContent = `${had.length} from ${tries - 1} ${of} with ${name}`;
  for (let i = 0; i < SPACES; i++) {
    if (i % PER_ROW === 0) rows.append(make(`<div class="plank"></div>`));
    const old = had[i];
    rows.lastChild.append(old ? kept({ ...old, cloth: app.people[old.who].cloth }) : make(`<i class="space"></i>`));
  }
  app.over(el);
  await pause(800);
  const gap = rows.querySelector(".space");
  gap.replaceWith(kept({ cloth: dish.host.cloth, eaters: app.set.people, name: dish.data.name.split(",")[0], gold: dish.data.gold }, "new"));
  await pause(380);
  clink();
  thud();
  navigator.vibrate?.(25);
  said.textContent = `${had.length + 1} from ${tries} ${of} with ${name}. ${sum}`;
  await pause(2400);
}
