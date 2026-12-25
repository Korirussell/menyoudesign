import { make } from "../conversation/dom.js";
import { plate } from "../conversation/plates.js";
import { pop } from "../conversation/sounds.js";
import { screen, row, button, head, line, headOf, nameOf, listed } from "./people.js";
import { friendsScreen } from "./friends.js";

const RING = 118, ANSWER_MS = 1100, ENOUGH = 3, NAME_MAX = 20;

function seatAt(i, of) {
  const turn = (i / of) * Math.PI * 2 - Math.PI / 2;
  return `translate(${(Math.cos(turn) * RING).toFixed(1)}px, ${(Math.sin(turn) * RING).toFixed(1)}px)`;
}

function setTable(app, who, waiting = []) {
  const el = make(`<div class="round-table">${plate("porcelain")}</div>`), all = ["you", ...who.filter((one) => one !== "you")];
  el.append(...all.map((one, i) => {
    const face = headOf(app, one);
    face.style.transform = seatAt(i, all.length);
    face.classList.toggle("waiting", waiting.includes(one));
    return face;
  }));
  return el;
}

export function newGroup(app) {
  const el = screen(app, { title: "new group", cloth: "#C5D5A8", back: () => app.open(friendsScreen(app)) }), body = el.querySelector(".body"), picked = [];
  const name = make(`<label class="paper"><input type="text" placeholder="Name it" aria-label="Group name" maxlength="${NAME_MAX}" autocomplete="off"></label>`), input = name.querySelector("input");
  const middle = make(`<div class="middle"></div>`), tray = make(`<div class="tray"></div>`), hint = line(""), go = button("", () => {
    const group = { id: "g" + Date.now(), name: input.value.trim() || `${nameOf(app, picked[0])}'s table`, members: ["you", ...picked], waiting: [...picked], best: Infinity, bestDish: "" };
    app.state.groups.push(group);
    app.open(groupScreen(app, group.id));
    picked.forEach((who, i) => app.later(ANSWER_MS * (i + 1), () => {
      group.waiting = group.waiting.filter((one) => one !== who);
      pop();
      app.refresh();
    }));
  }, "go");
  function draw() {
    middle.replaceChildren(setTable(app, picked));
    tray.replaceChildren(...app.state.friends.map((who) => {
      const on = picked.includes(who), one = make(`<button type="button" aria-pressed="${on}"><small></small></button>`);
      one.prepend(headOf(app, who));
      one.querySelector("small").textContent = app.people[who].name;
      one.onclick = () => { on ? picked.splice(picked.indexOf(who), 1) : picked.push(who); pop(); draw(); };
      return one;
    }));
    go.disabled = !picked.length;
    go.textContent = picked.length ? `Invite ${listed(picked.map((who) => nameOf(app, who))).length > 22 ? picked.length + " friends" : listed(picked.map((who) => nameOf(app, who)))}` : "Tap your friends";
    hint.textContent = picked.length && picked.length < ENOUGH ? `Clean plates need 4 people, so ${ENOUGH - picked.length} more to race.` : "Each of them gets one invite. No code.";
  }
  body.append(name, middle, tray, hint, go);
  draw();
  return el;
}

export function groupScreen(app, id) {
  const group = app.state.groups.find((g) => g.id === id), el = screen(app, { title: group.name.toLowerCase(), cloth: "#F0B09A", back: () => app.open(friendsScreen(app)) }), body = el.querySelector(".body");
  function draw() {
    const { waiting = [] } = group, away = app.state.friends.filter((who) => !group.members.includes(who));
    body.replaceChildren(setTable(app, group.members, waiting));
    const best = make(`<dl class="best"><dt></dt><dd></dd></dl>`);
    best.querySelector("dt").textContent = group.best < 3600 ? `This week's fastest plate: ${group.bestDish}` : "Fastest plate this week";
    best.querySelector("dd").textContent = group.best < 3600 ? `${group.best} sec` : "none yet";
    body.append(waiting.length ? line(`Waiting for ${listed(waiting.map((who) => nameOf(app, who)))} to say yes.`) : line("Everybody's in. Races, the golden plate and Sunday awards stay in this group."), best);
    if (away.length) body.append(head("Add a friend"), ...away.map((who) => row(app, who, `${app.people[who].name} has to say yes`, button("Invite", () => {
      group.members.push(who);
      group.waiting = [...(group.waiting || []), who];
      draw();
      app.later(ANSWER_MS, () => { group.waiting = group.waiting.filter((one) => one !== who); pop(); app.refresh(); });
    }, "pill", `Invite ${app.people[who].name}`))));
    body.append(button("Leave group", () => {
      app.state.groups = app.state.groups.filter((g) => g !== group);
      app.open(friendsScreen(app));
      app.toast("You left. You're still friends with everybody");
      app.door();
    }, "leave"));
  }
  el.redraw = draw;
  draw();
  return el;
}
