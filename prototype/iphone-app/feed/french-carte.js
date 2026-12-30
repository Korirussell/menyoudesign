import { esc } from "../core/dom.js";
import { heart } from "../core/heart.js";
import { world } from "../world/world.js";
import { course, COURSES } from "./course.js";
import { chez, origin } from "./french-page.js";

const today = () => new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

const entry = (dish) => { const eaten = dish.bites.includes("me"); return `<button type="button" class="entry" data-tap="pick" data-dish="${dish.id}"><img src="${dish.photo}" alt=""><span class="what"><b>${esc(dish.name)}</b><i>${esc([chez(dish.who), origin(dish)].filter(Boolean).join(". "))}</i></span><span class="count">${dish.bites.length}${heart({ cut: eaten ? "chomped" : "none", eaten }, 16)}</span></button>`; };

export const frenchCarte = () => `<header><b>MenYou</b><i>${today()}</i></header>${COURSES.map((name) => [name, world.feed.filter((d) => course(d) === name)]).filter(([, list]) => list.length).sort(([, a], [, b]) => b[0].at - a[0].at).map(([name, list]) => `<h2><span>${name}</span></h2>${list.map(entry).join("")}`).join("")}`;
