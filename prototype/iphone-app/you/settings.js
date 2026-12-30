import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, title, showSheet, closeSheet } from "../core/sheets.js";
import { world, changed, onChange } from "../world/world.js";
import { askLocation, forgetLocation, knowsWhere } from "../wishes/location.js";
import { OWN_SOUNDS } from "../voice/syllables.js";
import { slider, slides, kept, keepsSounds, soundTaps, hasSounds, hearChef, teach } from "./sounds.js";

export const row = (name, value, tap) => `<button type="button" class="plainrow" data-tap="${tap}"><b>${name}</b><span>${esc(value)}</span></button>`;

app.openSettings = () => {
  const page = showPage("visit cloth settings");
  page.style.setProperty("--cloth", world.cloth("me"));
  page.innerHTML = `${topBar("Settings")}<div class="scroll"></div>`;
  const draw = () => {
    const box = page.querySelector(".scroll"), at = box.scrollTop, { me } = world.people, hidden = [...world.hidden].filter((k) => k.startsWith("chef:")).map((k) => k.slice(5));
    box.innerHTML = `${row("Friends", `${world.friends.length}`, "friends")}${row("Snap your face again", "", "face")}${row("Username", `@${me.username}`, "username")}${row("Notifications", world.pushOn ? "On" : "Off", "push")}${row("Location", knowsWhere() ? "While using the app" : "Off", "where")}${row("Widget on your home screen", "Show me how", "widget")}${row("Chef key", "MOCK-UPKE-Y234", "key")}<p class="keynote">Save your chef key somewhere. It gets you back in if you lose the app. Anyone who has it can post as you.</p>
      <div class="part">${title("Your chef's voice", 28)}<p>${hasSounds() ? "Your own sounds. They say everything you type." : "Voice notes play in your real voice. Anything you type is read out in the house gibberish, tuned just for you."}</p>${row("Hear your chef", "", "hello")}<div class="panelbox">${slider(true)}</div>${hasSounds() ? kept() : ""}${OWN_SOUNDS ? row(hasSounds() ? "Record ba, ki and mo again" : "Record your own sounds", "", "teach") : ""}${hasSounds() ? row("Delete your sounds", "", "forget") : ""}</div>
      ${hidden.length ? `<div class="part">${title("Hidden people", 28)}<p>You don't see their dishes, reviews or replies. They aren't told.</p>${hidden.map((who) => `<div class="hiddenone">${chefHead(who, 30)}<b>${esc(world.face(who).name)}</b><button type="button" data-tap="unhide" data-who="${who}"><u>Bring back</u></button></div>`).join("")}</div>` : ""}
      <div class="last">${row("Leave and delete everything", "", "leave")}</div><p class="keynote">Something broken, or something not okay? Write to Kori.<br><u>Your contact email shows here</u><br><u>Privacy and your data</u></p>`;
    box.scrollTop = at;
  };
  const stop = onChange(draw), away = () => { stop(); dropPage(page); };
  keepsSounds(page, draw);
  slides(page, hearChef);
  onTap(page, {
    ...soundTaps(draw),
    back: away,
    friends: () => { away(); app.go("friends"); }, face: () => app.changeFace(), username: () => app.changeUsername(), teach: () => teach({ done: draw }),
    push: () => { world.pushOn = !world.pushOn; draw(); app.toast(world.pushOn ? "Notifications are on" : "Notifications are off"); },
    where: () => (knowsWhere() ? forgetLocation() : askLocation(() => {})),
    widget: () => app.offerWidget(),
    key: () => app.toast("Chef key copied"),
    unhide: ({ who }) => { world.hidden.delete(`chef:${who}`); changed({ feed: true }); app.toast(`${world.face(who).name} is back`); },
    leave: () => showSheet("fitted", `${title("Leave the test?")}<p class="soft">This deletes your face, dishes, reviews and history right away. It can't be undone.</p><div class="stack push"><button type="button" class="pill main" data-tap="yes">Delete everything</button><button type="button" class="pill clear" data-tap="close">Stay</button></div>`, { name: "Leave the test?", taps: { yes: () => { closeSheet(); away(); app.signUp(); } } })
  });
  draw();
};
