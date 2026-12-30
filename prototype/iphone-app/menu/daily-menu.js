import { make, still, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { world } from "../world/world.js";
import { menuCard, trim } from "./menu-card.js";

const FADES = 240;
const today = () => new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

export class DailyMenu {
  constructor(feed) {
    this.feed = feed;
    this.el = make('<section class="whole cloth" aria-label="Today\'s menu" hidden></section>');
    onTap(this.el, { pick: ({ dish }) => this.close(dish) });
  }
  open() {
    if (!world.feed.length) return;
    app.hush();
    app.isWhole = true;
    this.el.style.setProperty("--cloth", world.cloth(world.dish(app.dishInFront)?.who || "me"));
    this.el.innerHTML = menuCard({ title: "MenYou", under: today(), dishes: world.feed, names: true });
    this.el.hidden = false;
    this.el.scrollTop = 0;
    trim(this.el);
    app.redraw();
  }
  close(dish = app.dishInFront) {
    if (this.leaving || this.el.hidden) return;
    this.leaving = true;
    this.feed.jumpTo(dish);
    this.el.classList.add("leaving");
    setTimeout(() => {
      this.leaving = false;
      this.el.hidden = true;
      this.el.classList.remove("leaving");
      this.el.replaceChildren();
      app.isWhole = false;
      app.redraw();
    }, still() ? 0 : FADES);
  }
}
