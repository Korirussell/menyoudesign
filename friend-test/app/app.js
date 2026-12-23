import { Component } from "./kitchen/component.js";
import { definePart } from "./kitchen/template.js";
import { chefHead } from "./kitchen/chef-head.js";
import join from "./features/join/join.js";
import feed from "./features/feed/feed.js";
import past from "./features/past/past.js";
import post from "./features/post/post.js";
import review from "./features/review/review.js";
import settings from "./features/settings/settings.js";
import talking from "./shared/talking.js";
import { context } from "./shared/context.js";

const FEATURES = [talking, join, feed, past, post, review, settings];
const LAYERS = ["join/install", "join/code", "join/agree", "join/name", "join/face", "feed/feed", "past/past", "post/post", "settings/settings", "review/type-sheet", "review/recording", "settings/push-sheet", "settings/leave-sheet"];

class App extends Component {
  renderVals() {
    const c = context(this);
    return Object.assign({}, ...FEATURES.map((f) => f.vals(c)));
  }
}
for (const f of FEATURES) Object.assign(App.prototype, f.methods);

const html = (path) => fetch(path + ".html").then((r) => r.text());
definePart("chef-head", await html("kitchen/chef-head"), chefHead);
definePart("dish-card", await html("features/feed/dish-card"), (props, scope) => ({ d: scope.d }));
const layers = await Promise.all(LAYERS.map((l) => html("features/" + l)));
const TOAST = `<sc-if value="{{ toastText }}"><div class="toast" role="status"><span>{{ toastText }}</span></div></sc-if>`;
const app = new App(document.getElementById("phone"), `<div class="app">${layers.join("\n")}</div>${TOAST}`);
app.state = { screen: "", busy: false, feed: null, past: null, v: { on: false, open: false }, play: null, rec: null, chomp: null, sheet: null, toast: "", unsent: null, fx: null, code: "", key: "", name: "", hat: "classic", agreed: false, selfie: null, draft: null, typed: "", pushOn: false };
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
document.addEventListener("contextmenu", (e) => { if (e.target.closest(".hold")) e.preventDefault(); });
await app.openDoor();
