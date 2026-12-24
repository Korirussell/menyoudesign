import { Post } from "./post.js";
import { make } from "./dom.js";

const NEAR = 0.2, FAR = 0.33, SETTLED = 0.35, REST_MS = 110, ON_SCREEN = 1.1;

export class Feed {
  constructor(app, el) {
    this.app = app;
    this.el = el;
    this.posts = [];
  }

  fill(day) {
    this.posts.forEach((p) => p.stop());
    this.el.replaceChildren();
    this.posts = day.posts.map((data) => new Post(structuredClone(data), this.app));
    this.el.append(...this.posts.map((p) => p.el), make(`<p class="end">You're all caught up<br><small>go eat something</small></p>`));
    this.tone();
    this.el.scrollTop = 0;
    this.last = 0;
  }

  tone() { this.posts.forEach((p, i) => { p.el.dataset.tone = (i + (this.posts[0].data.id === "mine" ? 4 : 0)) % 5; }); }

  addMine(data) {
    this.posts.forEach((p) => p.leave());
    const post = new Post(data, this.app);
    this.posts.unshift(post);
    this.el.prepend(post.el);
    this.tone();
    this.el.scrollTop = 0;
    return post;
  }

  nearest() {
    const { scrollTop, clientHeight } = this.el;
    return this.posts.find((p) => p.el.offsetTop + p.el.offsetHeight > scrollTop + clientHeight / 2) || this.posts.at(-1);
  }

  jumpTo(post) { this.el.scrollTo({ top: post.el.offsetTop, behavior: "instant" }); }

  showing() { return this.posts.find((p) => p.phase !== "munch"); }

  tick(dt, now) {
    const { el, app } = this, top = el.scrollTop, tall = el.clientHeight, pace = Math.abs(top - this.last) / Math.max(dt * 1000, 1);
    this.last = top;
    this.restless = pace > SETTLED ? 0 : (this.restless || 0) + dt * 1000;
    for (const post of this.posts) {
      const middle = post.el.offsetTop + post.stage.offsetTop + post.stage.offsetHeight / 2, off = (middle - top) / tall - (app.look.middle || 0.46);
      if (Math.abs(off) < 0.5) app.phone.dataset.front = post.el.dataset.tone;
      if (Math.abs(off) > ON_SCREEN) continue;
      if (Math.abs(off) > FAR) post.leave();
      else if (Math.abs(off) < NEAR && this.restless > REST_MS && !app.busy) post.arrive();
      post.tick(dt, now);
    }
  }
}
