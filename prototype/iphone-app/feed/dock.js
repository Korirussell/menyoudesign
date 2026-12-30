import { make, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { world } from "../world/world.js";

export function dock(feed) {
  const el = make('<nav class="dock"><button type="button" data-tap="home"></button><button type="button" class="shoot" data-tap="camera" aria-label="Post a dish"></button><button type="button" data-tap="you" aria-label="You"></button></nav>');
  el.querySelector(".shoot").innerHTML = icon("camera", 27);
  onTap(el, {
    home: () => { app.hush(); if (app.tab !== "feed") app.go("feed"); else if (app.isWhole) feed.whole.close(); else if (world.feed.length) feed.whole.open(); },
    camera: () => app.openCamera(),
    you: () => { app.hush(); app.go("you"); }
  });
  el.draw = () => {
    const home = el.firstElementChild, you = el.lastElementChild, isFeed = app.tab === "feed";
    home.innerHTML = icon(isFeed && !app.isWhole ? "menu" : "feed", 24);
    home.setAttribute("aria-label", !isFeed ? "Feed" : app.isWhole ? "Back to one dish" : "See today's menu");
    home.classList.toggle("on", isFeed && app.isWhole);
    you.innerHTML = chefHead("me", 36) + (world.unseen ? `<b class="new">${world.unseen}</b>` : "");
    you.setAttribute("aria-label", world.unseen ? `Your kitchen, ${world.unseen} new` : "Your kitchen");
    you.classList.toggle("on", app.tab === "you");
  };
  return el;
}
