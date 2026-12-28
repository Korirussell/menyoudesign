import { make, esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { giantName } from "../feed/giant-name.js";
import { spoken } from "../feed/tally.js";
import { PHONE } from "../feed/room.js";
import { world, changed } from "../world/world.js";
import { PEOPLE } from "../world/people.js";
import { personRow, standing, menu, pill, friendTaps } from "./person-row.js";
import { myCode, scanCode } from "./code.js";
import { newGroup, showGroup } from "./groups.js";

const GLASS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
const names = (list) => new Intl.ListFormat("en").format(list);

export class Friends {
  constructor() {
    this.words = "";
    this.el = make(`<section class="screen tab cloth" style="--cloth:#AFCFE8" hidden><div class="scroll" style="padding-top:${PHONE.top + 14}px">${giantName("friends", 354)}<label class="search">${GLASS}<input type="text" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Name or username" aria-label="Search for a friend"><button type="button" data-tap="clear" aria-label="Clear search" hidden>${icon("close", 18)}</button></label><div class="list"></div></div></section>`);
    this.input = this.el.querySelector("input");
    this.input.addEventListener("input", () => { this.words = this.input.value; this.draw(); });
    onTap(this.el, {
      ...friendTaps,
      clear: () => { this.words = this.input.value = ""; this.draw(); },
      scan: scanCode, code: myCode, newgroup: newGroup, group: ({ id }) => showGroup(id),
      join: ({ id }) => this.answer(id, true), nojoin: ({ id }) => this.answer(id, false),
      findable: () => { world.findable = !world.findable; this.draw(); app.toast(world.findable ? "People can find you in search" : "You're out of search · your code still works"); }
    });
  }

  answer(id, yes) {
    const invite = world.invites.find((i) => i.group === id);
    world.invites = world.invites.filter((i) => i !== invite);
    if (yes) { invite.people.forEach((who) => world.meet(who)); world.groups.push({ id, name: invite.name, members: [...invite.people, "me"], waiting: [] }); }
    changed({ feed: true, asks: true });
    app.toast(yes ? `You're in ${invite.name}` : `Said no to ${invite.name}`);
  }

  results(wanted) {
    if (wanted.length < 3) return '<p class="line">Type at least 3 letters.</p>';
    const found = Object.keys(PEOPLE).filter((who) => who !== "me" && !world.blocked.includes(who) && (PEOPLE[who].name.toLowerCase().startsWith(wanted) || PEOPLE[who].username.startsWith(wanted)));
    return found.map((who) => personRow(who, standing(who))).join("") || '<p class="line">Nobody by that name. Ask them for their username, or send them your code.</p>';
  }

  invite({ group, name, from, people }) {
    const strangers = people.filter((who) => world.standing(who) !== "friends").map((who) => world.face(who).name);
    return `<div class="card invite cloth" style="--cloth:#F0B09A"><h3 class="giant">${esc(`${world.face(from).name} wants you in ${name}`)}</h3><div class="heads">${people.map((who) => chefHead(who, 40)).join("")}</div><p>${strangers.length ? `Saying yes also makes you friends with ${esc(names(strangers))}.` : "You're already friends with everybody in it."}</p><div class="pair"><button type="button" class="tab-pill hot" data-tap="join" data-id="${group}">I'm in</button><button type="button" class="tab-pill" data-tap="nojoin" data-id="${group}">No thanks</button></div></div>`;
  }

  groups() {
    const news = (g) => { const gold = world.gold(g.id); return g.waiting.length ? `waiting for ${g.waiting.length}` : gold ? `fastest plate ${spoken(gold.seconds)}` : "no clean plate yet"; };
    return `<div class="cards">${world.groups.map((g) => `<button type="button" class="card cloth" style="--cloth:#F4D888" data-tap="group" data-id="${g.id}"><b class="giant">${esc(g.name)}</b><span>${news(g)}</span><span class="heads">${g.members.filter((m) => m !== "me").slice(0, 5).map((who) => chefHead(who, 32)).join("")}</span></button>`).join("")}${world.friends.length ? `<button type="button" class="card dashed" data-tap="newgroup">${world.groups.length ? "New group" : "Put friends in a group"}</button>` : ""}</div>`;
  }

  draw() {
    const wanted = this.words.replaceAll("@", "").trim().toLowerCase(), { friends, asks, asked, invites, blocked, findable } = world, heading = (words) => `<h3>${words}</h3>`;
    this.el.querySelector("[data-tap=clear]").hidden = !this.words;
    this.el.querySelector(".list").innerHTML = wanted ? this.results(wanted) : `<div class="pair"><button type="button" class="pill second" data-tap="scan">Scan a code</button><button type="button" class="pill second" data-tap="code">My code</button></div>
      ${asks.length ? heading("Wants to be friends") + asks.map((who) => personRow(who, pill("No", "letgo", who, { label: `Say no to ${world.face(who).name}` }) + standing(who) + menu(who))).join("") : ""}
      ${invites.map((i) => this.invite(i)).join("")}
      ${asked.length ? heading("Waiting for a yes") + asked.map((who) => personRow(who, standing(who))).join("") : ""}
      ${friends.length || world.groups.length ? heading("Your groups") + this.groups() : ""}
      ${friends.length ? heading(`${friends.length} ${friends.length === 1 ? "friend" : "friends"}`) + friends.map((who) => personRow(who, menu(who))).join("") : '<p class="line big">Add a friend and their food shows up in your feed. You both have to say yes.</p>'}
      ${blocked.length ? heading("Blocked") + blocked.map((who) => personRow(who, pill("Unblock", "unblock", who))).join("") : ""}
      <button type="button" class="switch" role="switch" aria-checked="${findable}" data-tap="findable"><span><b>Let people find me</b><i>Search shows your name and username, never your face.</i></span><u></u></button>`;
  }
}
