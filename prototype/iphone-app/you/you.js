import { make, esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { title, showSheet, closeSheet } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { PHONE } from "../feed/room.js";
import { world, changed } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { poke } from "../voice/gibberish.js";
import { OWN_SOUNDS } from "../voice/syllables.js";
import { slider, slides, kept, keepsSounds, soundTaps, hasSounds, hearChef, teach } from "./sounds.js";

const STATS = [["Your fastest plate", "Pesto and way too much cheese", "11", "sec"], ["Your usual plate", "The middle one of your last 30 days", "42", "min"], ["First bites", "You got there before anyone", "4", ""], ["Devours you got", "You gave out 5", "3", ""]];
const row = (name, value, tap) => `<button type="button" class="plainrow" data-tap="${tap}"><b>${name}</b><span>${esc(value)}</span></button>`;

export class You {
  constructor() {
    this.el = make(`<section class="screen tab cloth" hidden><div class="scroll" style="padding-top:${PHONE.top + 24}px"></div></section>`);
    const redraw = () => this.draw();
    keepsSounds(this.el, redraw);
    slides(this.el, hearChef);
    onTap(this.el, {
      ...soundTaps(redraw),
      poke: (_, head) => { effect(poke("me")); head.animate([{ transform: "none" }, { transform: "translateY(-12%)" }, { transform: "none" }], 160); },
      friends: () => app.go("friends"), face: () => app.changeFace(), username: () => app.changeUsername(), teach: () => teach({ done: redraw }),
      push: () => { world.pushOn = !world.pushOn; redraw(); app.toast(world.pushOn ? "Notifications are on" : "Notifications are off"); },
      widget: () => app.offerWidget(), week: ({ id }) => app.openTheWeek(id),
      key: () => app.toast("Chef key copied"),
      back: ({ who }) => { world.hidden.delete(`chef:${who}`); changed({ feed: true }); app.toast(`${world.face(who).name} is back`); },
      leave: () => showSheet("fitted", `${title("Leave the test?")}<p class="soft">This deletes your face, dishes, reviews and history right away. It can't be undone.</p><div class="stack push"><button type="button" class="pill main" data-tap="yes">Delete everything</button><button type="button" class="pill clear" data-tap="close">Stay</button></div>`, { name: "Leave the test?", taps: { yes: () => { closeSheet(); app.signUp(); } } })
    });
  }

  draw() {
    const me = world.people.me, box = this.el.querySelector(".scroll"), at = box.scrollTop, hidden = [...world.hidden].filter((k) => k.startsWith("chef:")).map((k) => k.slice(5));
    this.el.style.setProperty("--cloth", world.cloth("me"));
    box.innerHTML = `<div class="myplate"><div class="stage">${plateSvg("porcelain")}</div><button type="button" data-tap="poke" aria-label="Poke your chef">${chefHead("me", 132, { talks: "mychef" })}</button></div>${giantName(me.name, 354)}<p class="handle">@${esc(me.username)}</p>
      <div class="stack"><button type="button" class="pill main" data-tap="friends">Friends and groups</button><button type="button" class="pill clear" data-tap="face">Snap your face again</button></div>
      <div class="part">${title("Your chef's voice", 28)}<p>${hasSounds() ? "Your own sounds. They say everything you type." : "Voice notes play in your real voice. Anything you type is read out in the house gibberish, tuned just for you."}</p>${row("Hear your chef", "", "hello")}<div class="panelbox">${slider(true)}</div>${hasSounds() ? kept() : ""}${OWN_SOUNDS ? row(hasSounds() ? "Record ba, ki and mo again" : "Record your own sounds", "", "teach") : ""}${hasSounds() ? row("Delete your sounds", "", "forget") : ""}</div>
      <div class="part stats">${giantName("your stats", 354)}<p><b>Only you see this</b></p>${world.isNew ? '<p class="say near">Nothing to count yet. Post something and see how fast it goes.</p>' : `${STATS.map(([name, more, number, unit]) => `<div class="stat"><p><b>${name}</b><span>${more}</span></p><strong class="giant">${number}<small>${unit}</small></strong></div>`).join("")}<p class="advice">Your evening posts get eaten twice as fast as your morning ones.</p>`}</div>
      ${world.isSunday ? world.groups.slice(0, 2).map((g) => `<button type="button" class="plainrow" data-tap="week" data-id="${g.id}"><b>${esc(g.name)}'s week</b><span>Watch</span></button>`).join("") : ""}
      ${row("Username", `@${me.username}`, "username")}${row("Notifications", world.pushOn ? "On" : "Off", "push")}${row("Widget on your home screen", "Show me how", "widget")}${row("Chef key", "MOCK-UPKE-Y234", "key")}<p class="keynote">Save your chef key somewhere. It gets you back in if you lose the app. Anyone who has it can post as you.</p>
      ${hidden.length ? `<div class="part">${title("Hidden people", 28)}<p>You don't see their dishes, reviews or replies. They aren't told.</p>${hidden.map((who) => `<div class="hiddenone">${chefHead(who, 30)}<b>${esc(world.face(who).name)}</b><button type="button" data-tap="back" data-who="${who}"><u>Bring back</u></button></div>`).join("")}</div>` : ""}
      <div class="last">${row("Leave and delete everything", "", "leave")}</div><p class="keynote">Something broken, or something not okay? Write to Kori.<br><u>Your contact email shows here</u><br><u>Privacy and your data</u></p>`;
    box.scrollTop = at;
  }
}
