import { onTap, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { showPage, dropPage } from "../core/pages.js";
import { world, changed, newId, friendsDo } from "../world/world.js";
import { PHONE } from "../feed/room.js";
import { finder, CORNERS, shutter, plain } from "./viewfinder.js";
import { samplePhoto, dishShot, ownPhoto, pickFile } from "./shot.js";
import { tear, list, sentence, short, again, hang } from "../world/orders.js";
import { scoreOf, finish, friendFinishes } from "../world/score.js";
import { friendsAnswer } from "../world/company.js";
import { showGranted } from "../wishes/granted.js";
import { SetTable } from "./set-table.js";
import { TellStory } from "./tell-story.js";

const PLACE_AT = { x: (338 - 195) / 300, y: (474 - 338) / 300, turn: 9 };
let telling = null;
export const tickCamera = () => telling?.tick();

function snapping(job = null) {
  const wanted = job && (job.isWish ? job.dish : world.dish(job.dish));
  const page = showPage("snapping", { white: true });
  page.innerHTML = `<div class="topline">${plain("close", "off", "Back")}<b>${job?.isWish ? "Snap your wish" : wanted ? "Order up" : "Snap your dish"}</b><span></span></div>${finder("dish", CORNERS)}<p>Center the dish · we cut it out for you</p>${shutter()}<button type="button" class="mockonly" data-tap="own">Mockup only: use a photo of yours</button>`;
  if (wanted) page.querySelector(".finder img").src = wanted.photo;
  onTap(page, {
    off: () => dropPage(page),
    snap: () => cutting(page, job, wanted ? () => dishShot(wanted) : samplePhoto, page.querySelector(".finder img").src),
    own: () => pickFile((file) => cutting(page, job, () => ownPhoto(file), URL.createObjectURL(file)))
  });
}

function started(job) {
  if (!job) return { name: "", things: [], ticket: null, link: null, crew: [] };
  if (!job.isWish) return { name: again(world.dish(job.dish)), things: [], ticket: job, link: null, crew: [] };
  return { name: job.dish ? short(job.dish) : "", things: job.place ? [{ kind: "place", name: job.place, ...PLACE_AT }] : [], ticket: null, link: job.key, crew: [...(job.wish?.plan?.who || [])] };
}

async function cutting(page, job, take, seen) {
  let isGone = false;
  page.innerHTML = `<div class="topline">${plain("back", "again", "Back")}</div><div class="finder dish"><img src="${seen}" alt=""><i class="scan"></i></div><h2>cutting it out</h2>`;
  onTap(page, { again: () => { isGone = true; dropPage(page); snapping(job); } });
  try {
    const [shot] = await Promise.all([take(), wait(1500)]);
    if (isGone) return;
    dropPage(page);
    table({ shot, plate: shot.cut ? "porcelain" : "photo", fare: "food", story: null, job, ...started(job) });
  } catch {
    dropPage(page);
    snapping(job);
    app.toast("That photo didn't open. Try another");
  }
}

function table(serving) {
  const set = new SetTable(serving, {
    back: () => snapping(serving.job),
    now: () => post(serving, [set.el]),
    next: () => { document.activeElement?.blur(); telling = new TellStory(serving, { back: () => { telling = null; }, post: () => post(serving, [set.el, telling.el]) }); }
  });
}

async function post(serving, pages) {
  if (app.posting) return;
  app.posting = true;
  await wait(700);
  const { shot, story, ticket, link, crew } = serving, isPhoto = serving.plate === "photo" || !shot.cut, id = `mine${newId()}`;
  const dish = {
    id, who: "me", name: serving.name.trim(), photo: isPhoto ? shot.photo : shot.cut, food: isPhoto ? null : shot.food, isCut: !isPhoto, isDrink: serving.fare === "drink", homemade: serving.things.some((t) => t.name === "homemade"), plate: isPhoto ? "photo" : serving.plate, stickers: [], at: Date.now(), bites: [], passes: [], sizes: {}, ateAt: {}, reviews: [], times: {},
    story: story && { id: `story:${id}`, who: "me", at: Date.now(), eaten: 0, iAte: false, voice: null, ...story }, things: serving.things, company: crew.map((who) => ({ who, yes: false }))
  };
  if (ticket) { dish.madeFor = [...ticket.who]; dish.homemade = true; if (!dish.things.some((t) => t.kind === "place")) hang(dish); }
  world.dishes.unshift(dish);
  if (ticket) tear(ticket);
  const granted = link && finish(link);
  if (granted) Object.assign(dish, { wishFrom: granted.from, wishDone: true });
  friendsAnswer(dish, (who) => app.toast(`${world.name(who)} was there${dish.wishDone ? ` · you're at ${scoreOf("me")}` : ""}`));
  telling = null;
  app.go("feed");
  changed({ feed: true });
  app.feed.jumpTo(id);
  pages.forEach(dropPage);
  app.posting = false;
  if (granted) showGranted(granted, dish, () => app.feed.jumpTo(id));
  else app.toast(ticket ? `Order up! ${sentence(list(ticket.who))} ${ticket.who.length > 1 ? "know" : "knows"} it's ready` : "On the menu! Stickers are under •••");
  if (ticket) friendFinishes(dish, ticket.who[0], () => app.toast(`${world.name(ticket.who[0])} posted your ${short(dish).toLowerCase()} · +1 for you both`));
  friendsDo.afterPost(dish);
  app.tookPart();
}

app.openCamera = (job) => { app.hush(); snapping(job); };
export { PHONE };
