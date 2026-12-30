import { make, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { isFrench } from "../core/look.js";
import { world } from "../world/world.js";

export function dock(feed) {
  const el = make('<nav class="dock"><button type="button" data-tap="home"></button><button type="button" class="shoot" data-tap="camera" aria-label="Post a dish"></button><button type="button" data-tap="you" aria-label="You"></button></nav>');
  el.querySelector(".shoot").innerHTML = icon("camera", 27);
  if (isFrench) el.querySelector(".shoot").before(make(`<span class="sayit"><button type="button" class="speak" data-tap="speak">${icon("mic", 20)}Say something</button><button type="button" class="type" data-tap="type" aria-label="Type it instead">Aa</button></span>`));
  const front = () => world.dish(app.dishInFront);
  onTap(el, {
    speak: () => app.openComments(front(), { speaks: true }),
    type: () => app.openComments(front(), { writes: true }),
    home: () => { app.hush(); if (app.tab !== "feed") app.go("feed"); else if (app.isWhole) feed.whole.close(); else if (world.feed.length) feed.whole.open(); },
    camera: () => app.openCamera(),
    you: () => { app.hush(); app.go("you"); }
  });
  el.draw = () => {
    const home = el.firstElementChild, you = el.lastElementChild, isFeed = app.tab === "feed";
    home.innerHTML = icon(isFeed && !app.isWhole ? "table" : "feed", 24);
    home.setAttribute("aria-label", !isFeed ? "Feed" : app.isWhole ? "Back to one dish" : "See the whole table");
    home.classList.toggle("on", isFeed && app.isWhole);
    if (isFrench) { const cannot = !isFeed || app.isWhole || !front() || front().who === "me"; el.querySelector(".sayit").hidden = cannot; el.classList.toggle("posts", cannot); el.querySelector(".shoot").innerHTML = icon("camera", 24) + (cannot ? "Post a dish" : ""); }
    you.innerHTML = chefHead("me", 36);
    you.classList.toggle("on", app.tab === "you");
  };
  return el;
}
