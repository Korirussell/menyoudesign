import { make } from "../conversation/dom.js";
import { screen, row, button, head, line, headOf, listed, nameOf } from "./people.js";
import { codeScreen, linkScreen } from "./adding.js";
import { groupScreen, newGroup } from "./groups.js";

export function adding(app, who) {
  const { state } = app, name = app.people[who].name;
  if (state.friends.includes(who)) return button("Friends", () => {}, "pill set");
  if (state.asked.includes(who)) return button("Asked", () => {}, "pill set");
  if (state.asking.includes(who)) return button("Say yes", () => app.befriend(who, `You and ${name} are friends`), "pill hot", `Say yes to ${name}`);
  return button("Add", () => app.ask(who), "pill", `Add ${name}`);
}

const handle = (app, who) => "@" + app.words.handles[who];
const shared = (app, who) => {
  const both = app.state.friends.includes(who) ? 0 : Math.min(app.words.knows[who], app.state.friends.length);
  return handle(app, who) + (both ? ` · ${both} ${both === 1 ? "friend" : "friends"} in common` : "");
};

function found(app, text) {
  const want = text.trim().toLowerCase().replace(/^@/, "");
  return Object.keys(app.words.knows).filter((who) => app.words.handles[who].startsWith(want) || app.people[who].name.toLowerCase().startsWith(want));
}

function groupCard(app, group) {
  const el = make(`<button type="button" class="group-card"><b></b><small></small><span class="heads"></span></button>`);
  el.querySelector("b").textContent = group.name;
  el.querySelector("small").textContent = group.waiting?.length ? `waiting for ${group.waiting.length}` : group.best < 3600 ? `fastest plate ${group.best} sec` : "no clean plate yet";
  el.querySelector(".heads").append(...group.members.filter((who) => who !== "you").slice(0, 5).map((who) => headOf(app, who)));
  el.onclick = () => app.open(groupScreen(app, group.id));
  return el;
}

function invited(app, invite) {
  const el = make(`<div class="invite"><p></p><div class="heads"></div><small></small><div class="two"></div></div>`), strangers = invite.members.filter((who) => !app.state.friends.includes(who));
  el.querySelector("p").textContent = `${nameOf(app, invite.from)} wants you in ${invite.name}`;
  el.querySelector(".heads").append(...invite.members.map((who) => headOf(app, who)));
  el.querySelector("small").textContent = strangers.length ? `Saying yes also makes you friends with ${listed(strangers.map((who) => nameOf(app, who)))}.` : "You're already friends with everybody in it.";
  const drop = () => { app.state.invites = app.state.invites.filter((one) => one !== invite); };
  el.querySelector(".two").append(
    button("I'm in", () => {
      drop();
      app.state.groups.push({ id: invite.id, name: invite.name, members: [...invite.members, "you"], best: invite.best, bestDish: invite.bestDish });
      strangers.forEach((who) => app.befriend(who));
      app.toast(`You're in ${invite.name}`);
      app.refresh();
    }, "pill hot"),
    button("No thanks", () => { drop(); app.refresh(); }, "pill"));
  return el;
}

export function friendsScreen(app) {
  const el = screen(app, { title: "friends", cloth: "#AFCFE8", back: () => app.close() }), body = el.querySelector(".body");
  const search = make(`<label class="paper"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="text" placeholder="Name or username" aria-label="Search for a friend" autocomplete="off" autocapitalize="none" spellcheck="false"></label>`);
  const list = make(`<div class="list"></div>`), input = search.querySelector("input");

  function draw() {
    const { state } = app;
    list.replaceChildren();
    if (input.value.trim()) {
      const people = found(app, input.value);
      list.append(...people.map((who) => row(app, who, shared(app, who), adding(app, who))));
      if (!people.length) list.append(line("Nobody by that name. Ask them for their username, or send them your link."));
      return;
    }
    const ways = make(`<div class="two ways"></div>`);
    ways.append(button("Scan a code", () => app.open(codeScreen(app)), "way"), button("Send my link", () => app.open(linkScreen(app)), "way"));
    list.append(ways);
    if (state.asking.length) list.append(head("Wants to be friends"), ...state.asking.map((who) => row(app, who, shared(app, who), button("No", () => { state.asking = state.asking.filter((one) => one !== who); app.refresh(); }, "pill", `Say no to ${nameOf(app, who)}`), adding(app, who))));
    if (state.asked.length) list.append(head("Waiting for a yes"), ...state.asked.map((who) => row(app, who, handle(app, who), adding(app, who))));
    list.append(...state.invites.map((invite) => invited(app, invite)));
    if (state.friends.length) {
      const groups = make(`<div class="groups"></div>`);
      groups.append(...state.groups.map((group) => groupCard(app, group)), button(state.groups.length ? "New group" : "Put friends in a group", () => app.open(newGroup(app)), "group-card fresh"));
      list.append(head("Your groups"), groups);
    }
    if (state.maybe.length) list.append(head("You might know"), ...state.maybe.map((who) => row(app, who, shared(app, who), adding(app, who))));
    if (state.friends.length) list.append(head(`${state.friends.length} ${state.friends.length === 1 ? "friend" : "friends"}`), ...state.friends.map((who) => row(app, who, handle(app, who))));
    else if (!state.asked.length) list.append(line("Try typing “noor”, “dee” or “sam”. You both have to say yes."));
  }

  input.oninput = draw;
  body.append(search, list);
  el.redraw = draw;
  draw();
  return el;
}
