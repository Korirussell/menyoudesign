import { make } from "../conversation/dom.js";
import { shutter } from "../conversation/sounds.js";
import { screen, button, headOf, line } from "./people.js";
import { friendsScreen } from "./friends.js";

const LINKED = "mika", SCANNED = "tre";

export function codeScreen(app) {
  const el = screen(app, { title: "my code", cloth: "#F4D888", back: () => app.open(friendsScreen(app)), look: "coded" }), body = el.querySelector(".body");
  const slip = make(`<div class="code-slip"><img src="assets/art/chef_code.svg" alt="Your QR code"><span></span><b>@${app.words.handles.you}</b></div>`);
  slip.querySelector("span").append(headOf(app, "you"));
  const scan = button("Scan a friend's code", () => {
    shutter();
    const already = app.state.friends.includes(SCANNED), name = app.people[SCANNED].name;
    body.replaceChildren(make(`<div class="found"></div>`), line(already ? `You and ${name} are already friends.` : `You're friends now. ${name} held up the code, so there's nothing to wait for.`));
    if (!already) app.befriend(SCANNED);
    body.querySelector(".found").append(headOf(app, SCANNED));
    el.querySelector("h3").textContent = `it's ${name.toLowerCase()}`;
    body.append(button("Done", () => app.open(friendsScreen(app)), "go"));
  }, "go");
  body.append(slip, line("A friend scans this and you're friends right away. It changes every 10 minutes."), scan);
  return el;
}

export function linkScreen(app) {
  const el = screen(app, { title: "my link", cloth: "#F0B4CB", back: () => app.open(friendsScreen(app)) }), body = el.querySelector(".body");
  const text = make(`<div class="bubbled"><p>add me on MenYou so you can eat my food</p><p class="card"><span></span><b>Kori wants to be friends</b><small>@${app.words.handles.you}</small></p></div>`);
  text.querySelector("span").append(headOf(app, "you"));
  const send = button("Send it", () => {
    send.disabled = true;
    app.toast("Sent. Mika's phone is next");
    app.later(1300, () => app.view === el && app.open(theirPhone(app)));
  }, "go");
  body.append(text, line("Send one link to anybody, or drop it in the group chat. You okay each person who taps it, because links get passed around."), send);
  return el;
}

function theirPhone(app) {
  const name = app.people[LINKED].name, el = screen(app, { title: "kori wants to be friends", cloth: "#EFE3CF", back: () => app.open(friendsScreen(app)), look: "theirs" }), body = el.querySelector(".body");
  const face = make(`<div class="found"></div>`);
  face.append(headOf(app, "you"));
  body.append(make(`<p class="whose">${name}'s phone</p>`), face, line("New here? Make your chef first, then you're back on this screen. The link remembers who sent it."), button("Add Kori", () => {
    if (!app.state.friends.includes(LINKED) && !app.state.asking.includes(LINKED)) app.state.asking.unshift(LINKED);
    app.open(friendsScreen(app));
    app.toast(`${name} tapped your link`);
    app.refresh();
  }, "go"));
  return el;
}
