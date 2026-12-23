import { Component } from "./runtime/component.js";
import { definePart } from "./runtime/template.js";
import { chefHead } from "./shared/chef-head.js";
import { sourceTag } from "./shared/source-tag.js";
import { startState } from "./shared/state.js";
import { context } from "./shared/context.js";

import shell from "./features/shell/shell.js";
import feed from "./features/feed/feed.js";
import dish from "./features/dish/dish.js";
import review from "./features/review/review.js";
import camera from "./features/camera/camera.js";
import restaurant from "./features/restaurant/restaurant.js";
import levels from "./features/levels/levels.js";
import notifications from "./features/notifications/notifications.js";
import friends from "./features/friends/friends.js";
import moderation from "./features/moderation/moderation.js";
import settings from "./features/settings/settings.js";
import voice from "./features/voice/voice.js";
import widgets from "./features/widgets/widgets.js";
import chomp from "./features/chomp/chomp.js";
import comeback from "./features/comeback/comeback.js";
import clipOkay from "./features/clip-okay/clip-okay.js";
import share from "./features/share/share.js";
import startClip from "./features/start-clip/start-clip.js";
import menuBook from "./features/menu-book/menu-book.js";
import recap from "./features/recap/recap.js";
import year from "./features/year/year.js";
import show from "./features/show/show.js";
import sundayRoast from "./features/sunday-roast/sunday-roast.js";
import spots from "./features/spots/spots.js";
import weblink from "./features/weblink/weblink.js";
import miniApp from "./features/mini-app/mini-app.js";
import mealNight from "./features/meal-night/meal-night.js";
import onboarding from "./features/onboarding/onboarding.js";

const FEATURES = [shell, feed, dish, review, camera, restaurant, levels, notifications, friends, moderation, settings, voice, widgets, chomp, comeback, clipOkay, share, startClip, menuBook, recap, year, show, sundayRoast, spots, weblink, miniApp, mealNight, onboarding];

const LAYERS = [
  "shell/status", "feed/feed", "restaurant/restaurant", "dish/dish", "menu-book/menu-book", "menu-book/recipe-card", "recap/recap", "show/show", "spots/spots", "levels/level", "notifications/notifications",
  "settings/settings", "moderation/blocked", "voice/voice", "onboarding/welcome", "onboarding/birthday", "onboarding/too-young", "onboarding/name", "onboarding/face", "onboarding/teach-voice", "onboarding/open", "onboarding/invite", "widgets/widgets", "friends/code", "weblink/web-page", "mini-app/mini-app", "start-clip/start-clip", "start-clip/finish-clip", "mini-app/open-card", "share/share", "camera/camera", "shell/tabs",
  "shell/scrim", "friends/friends-sheet", "friends/group-sheet", "friends/add-friends-sheet", "friends/find-sheet", "moderation/more-sheet", "moderation/report-sheet",
  "settings/delete-sheet", "clip-okay/clip-okay", "clip-okay/always-sheet", "clip-okay/clips-sheet", "onboarding/sounds-sheet", "widgets/add-widget", "notifications/ask-sheet", "weblink/link-sheet", "weblink/no-thanks-sheet", "menu-book/tell-sheet", "menu-book/shopping-sheet", "review/type-sheet", "comeback/comeback-sheet", "review/recording", "review/undo-bar", "levels/level-up", "settings/deleted", "notifications/ios-prompt", "meal-night/buzz", "shell/toast"
];

const PARTS = [
  ["chef-head", "shared/chef-head", chefHead],
  ["source-tag", "shared/source-tag", sourceTag],
  ["selfie-view", "shared/selfie-view", ({ of }) => ({ c: of })],
  ["birthday-check", "shared/birthday-check", ({ of }) => ({ c: of })],
  ["birthday-fields", "shared/birthday-fields", ({ of }) => ({ fields: of })],
  ["age-gate", "shared/age-gate", ({ of }) => ({ c: of })],
  ["meal-table", "features/meal-night/table", ({ of }) => ({ m: of })],
  ["dish-card", "shared/dish-card", ({ of }) => ({ c: of.playing || of.chomping || of.munching ? { ...of, labels: [] } : of })],
  ["chomp-muncher", "features/chomp/muncher", ({ of, caught }) => ({ m: of, caught })],
  ["post-card", "features/feed/post-card", ({ of }) => ({ p: of })],
  ["recipe-ask", "features/menu-book/recipe-ask", ({ of }) => ({ p: of })],
  ["ingredient-chips", "shared/ingredient-chips", ({ of }) => ({ chips: of })],
  ["review-bar", "features/review/review-bar", ({ of }) => ({ p: of })]
];

class App extends Component {
  renderVals() {
    const c = context(this);
    return Object.assign({}, ...FEATURES.map((f) => f.vals(c)));
  }
}
for (const f of FEATURES) Object.assign(App.prototype, f.methods);

await Promise.all(PARTS.map(async ([tag, file, vals]) => definePart(tag, await fetch(`${file}.html`).then((r) => r.text()), vals)));
const html = await Promise.all(LAYERS.map((l) => fetch(`features/${l}.html`).then((r) => r.text())));
const app = new App(document.getElementById("phone"), `<div class="app">${html.join("\n")}</div>`);
app.state = startState();
app.paint();
window.menyou = app;
