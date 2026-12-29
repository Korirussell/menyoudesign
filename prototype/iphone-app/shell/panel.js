import { onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { lean } from "../feed/tilt.js";
import { world, setTable, put, changed, friendsDo } from "../world/world.js";
import { MINE } from "../world/dishes.js";
import { setMuted } from "../voice/speaker.js";

const JUMPS = { feed: "The feed", comments: "Comments", camera: "Post a dish", friends: "Friends", you: "You", signup: "Sign-up", sunday: "Sunday recap", last: "Take the last bite", race: "Friends race your plate", serve: "A friend posts", empty: "No friends yet", home: "Home screen", over: "Start over" };
const CREDITS = `<details><summary>Food photo credits</summary>Photos from Flickr under <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, cropped and cut out: <a href="https://www.flickr.com/photos/garysoup/7179711730">Gary Stevens</a>, <a href="https://www.flickr.com/photos/dave_see/6283573098">dave.see</a>, <a href="https://www.flickr.com/photos/65186679@N07/8726601112">elizaraxi</a>, <a href="https://www.flickr.com/photos/jesseyvette/6926583321">yvetteSoler</a>, <a href="https://www.flickr.com/photos/kanegen/2904191003">kanegen</a>, <a href="https://www.flickr.com/photos/tomatoesandfriends/7206585280">tomatoes and friends</a>, <a href="https://www.flickr.com/photos/karenandbrademerson/12291746623">Karen and Brad Emerson</a>, <a href="https://www.flickr.com/photos/30638216@N07/9561849653">antiel_eldar</a>, <a href="https://www.flickr.com/photos/kaiseidler/17222170935">Kai &#x27;Oswald&#x27; Seidler</a>, <a href="https://www.flickr.com/photos/craightonmiller/8407623248">Craighton Miller</a>, <a href="https://www.flickr.com/photos/brownpau/4971161282">brownpau</a>, <a href="https://www.flickr.com/photos/maxkiesler/7817862428">Max Kiesler</a>, <a href="https://www.flickr.com/photos/bexwalton/17832733372">Bex Walton</a>. The croffle is our own.</details>`;
const DIFFERENT = [
  "The menu styling is only in this mockup. The iPhone app hasn't changed.",
  "Newer than the app: the meal order, drinks on a coaster, the double tap hint, comments on the dish, and voice notes first. Recording your own gibberish sounds is hidden for now.",
  "No camera or mic here. The camera shows a sample dish and selfie, and anything you record plays back as a stand-in voice with stand-in words.",
  "Your friends, their faces and what they say back are made up. Nothing you do is saved or sent.",
  "There's no buzz in your hand, and the tilt slider stands in for tilting your phone.",
  "The widget and QR scan are acted out, and no real notifications go out.",
  "Voices and sounds are rebuilt from the app's code, so they're close but not identical."
];

export function panel() {
  const el = document.getElementById("panel");
  el.innerHTML = `<button type="button" class="off" data-tap="off" aria-label="Back to the app">✕</button><h1>MenYou, styled like a menu</h1><p>Your app as it is now, same cloth, with every dish laid out as a page of a menu. Swipe up for the next one. Everything in the phone works.</p>
    <h2>Jump to</h2><div class="jumps">${Object.entries(JUMPS).map(([id, name]) => `<button type="button" data-tap="jump" data-id="${id}">${name}</button>`).join("")}</div>
    <h2>Settings</h2><div class="jumps"><button type="button" data-tap="dark" aria-pressed="false">Lights off</button><button type="button" data-tap="letters" aria-pressed="true">Menu lettering</button><button type="button" data-tap="sound" aria-pressed="false">Mute</button></div>
    <label class="leaning">Tilt the phone<input type="range" min="-30" max="30" value="0"></label>
    <h2>What isn't the same as the real app</h2><ul>${DIFFERENT.map((d) => `<li>${d}</li>`).join("")}</ul>${CREDITS}`;
  const tilt = el.querySelector("input"), off = () => { el.classList.remove("open"); el.inert = innerWidth <= 820; };
  tilt.addEventListener("input", () => lean(+tilt.value));
  tilt.addEventListener("dblclick", () => { tilt.value = 0; lean(0); });
  const front = (id) => { app.go("feed"); app.feed.jumpTo(id); app.redraw(); };
  const jumps = {
    feed: () => app.go("feed"),
    comments: () => { app.go("feed"); const dish = world.feed.find((d) => d.reviews.length); if (dish) { front(dish.id); app.openComments(dish); } },
    camera: () => app.openCamera(), friends: () => app.go("friends"), you: () => app.go("you"), signup: () => app.signUp(),
    sunday: () => { if (world.isNew || !world.groups.length) setTable(); world.isSunday = true; app.go("feed"); app.openTheWeek(); },
    last: () => { setTable(); const dish = world.dish("f2"); front(dish.id); app.toast("You're the last one at 3am Kitchen. Tap the heart"); },
    race: () => { if (world.isNew) setTable(); const dish = put(MINE); changed({ feed: true }); front(dish.id); friendsDo.race(dish, { from: 5, gaps: [1.2, 2.4] }); },
    serve: () => { if (world.isNew) setTable(); const dish = friendsDo.serveNext(); if (dish) front(dish.id); else app.toast("That's everyone's food for now. Tap Start over"); },
    empty: () => { setTable({ isNew: true }); app.go("feed"); },
    home: () => app.goHome(),
    over: () => { setTable(); app.go("feed"); const first = world.feed[0]; front(first.id); }
  };
  onTap(el, {
    off,
    jump: ({ id }) => { off(); if (id === "home") return jumps.home(); app.clear(); app.hush(); if (app.isWhole) app.feed.whole.close(); jumps[id](); },
    dark: () => app.setDark(!app.isDark),
    letters: (_, button) => { const on = button.getAttribute("aria-pressed") !== "true"; button.setAttribute("aria-pressed", on); app.clear(); app.setLetters(on); },
    sound: (_, button) => { const on = button.getAttribute("aria-pressed") !== "true"; button.setAttribute("aria-pressed", on); setMuted(on); }
  });
  app.onDark = (on) => el.querySelector("[data-tap=dark]").setAttribute("aria-pressed", on);
  document.getElementById("ways").addEventListener("click", () => { el.inert = false; el.classList.add("open"); });
  addEventListener("resize", () => { el.inert = innerWidth <= 820 && !el.classList.contains("open"); });
  off();
}
