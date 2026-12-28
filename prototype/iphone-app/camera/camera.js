import { onTap, wait } from "../core/dom.js";
import { app } from "../core/app.js";
import { showPage, dropPage } from "../core/pages.js";
import { world, changed, newId, friendsDo } from "../world/world.js";
import { PHONE } from "../feed/room.js";
import { finder, CORNERS, shutter, plain } from "./viewfinder.js";
import { samplePhoto, ownPhoto, pickFile } from "./shot.js";
import { SetTable } from "./set-table.js";
import { TellStory } from "./tell-story.js";

let telling = null;
export const tickCamera = () => telling?.tick();

function snapping() {
  const page = showPage("snapping", { white: true });
  page.innerHTML = `<div class="topline">${plain("close", "off", "Back")}<b>Snap your dish</b><span></span></div>${finder("dish", CORNERS)}<p>Center the dish · we cut it out for you</p>${shutter()}<button type="button" class="mockonly" data-tap="own">Mockup only: use a photo of yours</button>`;
  onTap(page, {
    off: () => dropPage(page),
    snap: () => cutting(page, samplePhoto, page.querySelector(".finder img").src),
    own: () => pickFile((file) => cutting(page, () => ownPhoto(file), URL.createObjectURL(file)))
  });
}

async function cutting(page, take, seen) {
  let isGone = false;
  page.innerHTML = `<div class="topline">${plain("back", "again", "Back")}</div><div class="finder dish"><img src="${seen}" alt=""><i class="scan"></i></div><h2>cutting it out</h2>`;
  onTap(page, { again: () => { isGone = true; dropPage(page); snapping(); } });
  try {
    const [shot] = await Promise.all([take(), wait(1500)]);
    if (isGone) return;
    dropPage(page);
    table({ shot, plate: shot.cut ? "porcelain" : "photo", name: "", fare: "food", things: [], story: null });
  } catch {
    dropPage(page);
    snapping();
    app.toast("That photo didn't open. Try another");
  }
}

function table(serving) {
  const set = new SetTable(serving, {
    back: snapping,
    next: () => { document.activeElement?.blur(); telling = new TellStory(serving, { back: () => { telling = null; }, post: () => post(serving, [set.el, telling.el]) }); }
  });
}

async function post(serving, pages) {
  if (app.posting) return;
  app.posting = true;
  await wait(700);
  const { shot, story } = serving, isPhoto = serving.plate === "photo" || !shot.cut, id = `mine${newId()}`;
  const dish = {
    id, who: "me", name: serving.name.trim(), photo: isPhoto ? shot.photo : shot.cut, food: isPhoto ? null : shot.food, isCut: !isPhoto, isDrink: serving.fare === "drink", homemade: serving.things.some((t) => t.name === "homemade"), plate: isPhoto ? "photo" : serving.plate, stickers: [], at: Date.now(), bites: [], sizes: {}, ateAt: {}, reviews: [], times: {},
    story: story && { id: `story:${id}`, who: "me", at: Date.now(), eaten: 0, iAte: false, voice: null, ...story }, things: serving.things
  };
  world.dishes.unshift(dish);
  telling = null;
  app.go("feed");
  changed({ feed: true });
  app.feed.jumpTo(id);
  pages.forEach(dropPage);
  app.posting = false;
  app.toast("On the menu! Stickers are under •••");
  friendsDo.afterPost(dish);
  app.tookPart();
}

app.openCamera = () => { app.hush(); snapping(); };
export { PHONE };
