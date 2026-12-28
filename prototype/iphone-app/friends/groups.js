import { esc, onTap } from "../core/dom.js";
import { app } from "../core/app.js";
import { chefHead } from "../core/chef-head.js";
import { plateSvg } from "../core/plates.js";
import { showPage, dropPage } from "../core/pages.js";
import { topBar, choose } from "../core/sheets.js";
import { giantName } from "../feed/giant-name.js";
import { took } from "../feed/tally.js";
import { world, changed, newId, friendsDo, onChange, MOST_IN_GROUP } from "../world/world.js";
import { effect } from "../voice/speaker.js";
import { pop } from "../voice/effects.js";
import { personRow, pill } from "./person-row.js";

const RACES = 4, ANSWERS = 4, list = (names) => new Intl.ListFormat("en").format(names);

const roundTable = (guests) => `<div class="round-table"><div class="stage">${plateSvg("porcelain")}</div>${guests.map(({ who, waits }, i) => { const turn = (i / guests.length) * 2 * Math.PI - Math.PI / 2; return `<span style="transform:translate(${(Math.cos(turn) * 116 - 31).toFixed(1)}px,${(Math.sin(turn) * 116 - 25).toFixed(1)}px)" class="${waits ? "waits" : ""}">${chefHead(who, 62)}</span>`; }).join("")}</div>`;

const saysYes = (group, who) => friendsDo.say(ANSWERS, () => { if (!group.waiting.includes(who)) return; group.waiting = group.waiting.filter((id) => id !== who); group.members.push(who); changed({ feed: true, asks: true }); });

export function showGroup(id) {
  const page = showPage("visit cloth"), group = world.groups.find((g) => g.id === id);
  page.style.setProperty("--cloth", "#F0B09A");
  const draw = () => {
    if (!world.groups.includes(group)) return;
    const { members, waiting, name } = group, gold = world.gold(id), away = world.friends.filter((who) => !members.includes(who) && !waiting.includes(who)), missing = RACES - members.length, at = page.querySelector(".scroll")?.scrollTop || 0;
    const news = (waiting.length ? `Waiting for ${list(waiting.map((who) => world.face(who).name))} to say yes. ` : "") + (missing > 0 ? `A clean plate race needs ${RACES} people, so ${missing} more to go.` : "When everybody here eats a plate, it's a clean plate.");
    const time = gold && took(gold.seconds);
    page.innerHTML = `${topBar("")}<div class="scroll">${giantName(name, 354)}${roundTable([...members.map((who) => ({ who })), ...waiting.map((who) => ({ who, waits: true }))])}<p class="say near">${esc(news)}</p><div class="fastest"><p><b>Fastest plate this week</b>${gold ? `<span>${esc(gold.dish.name)}, ${gold.dish.who === "me" ? "yours" : `by ${esc(world.face(gold.dish.who).name)}`}</span>` : ""}</p>${gold ? `<strong class="giant">${time.number}<small>${time.unit.slice(0, 3)}</small></strong>` : '<strong class="giant none">none yet</strong>'}</div>${away.length ? `<h3>Add a friend</h3>${members.length + waiting.length >= MOST_IN_GROUP ? `<p class="small">This table's full. ${MOST_IN_GROUP} people is the most.</p>` : away.map((who) => personRow(who, pill("Invite", "invite", who, { label: `Invite ${world.face(who).name}` }), "has to say yes")).join("")}` : ""}<button type="button" class="link dark wide" data-tap="leave"><u>Leave group</u></button></div>`;
    page.querySelector(".scroll").scrollTop = at;
  };
  const stop = onChange(draw);
  onTap(page, {
    back: () => { stop(); dropPage(page); },
    invite: ({ who }) => { group.waiting.push(who); saysYes(group, who); changed({ asks: true }); app.toast(`${world.face(who).name} got an invite`); },
    leave: () => choose(`Leave ${group.name}? You stay friends with everybody.`, [{ name: "Leave", bad: true, tap: () => { world.groups = world.groups.filter((g) => g !== group); stop(); dropPage(page); changed({ feed: true, asks: true }); app.toast(`You left ${group.name} · you're still friends with everybody`); } }])
  });
  draw();
}

export function newGroup() {
  const page = showPage("visit cloth"), picked = [];
  page.style.setProperty("--cloth", "#C5D5A8");
  page.innerHTML = `${topBar("New group")}<div class="scroll"><label class="paperslip" style="--turn:-1deg"><i class="tape"></i><input type="text" autocomplete="off" maxlength="24" placeholder="Name it" aria-label="Group name"></label><div class="seats"></div></div><div class="below"><button type="button" class="pill main" data-tap="make"></button></div>`;
  const input = page.querySelector("input"), draw = () => {
    const title = input.value.trim(), missing = RACES - 1 - picked.length, go = page.querySelector(".pill");
    page.querySelector(".seats").innerHTML = `${roundTable(["me", ...picked].map((who) => ({ who })))}<div class="four">${world.friends.map((who) => `<button type="button" data-tap="pick" data-who="${who}" aria-pressed="${picked.includes(who)}">${chefHead(who, 52)}<b>${esc(world.face(who).name)}</b></button>`).join("")}</div><p class="say near">${missing > 0 ? `A clean plate race needs ${RACES} people, so ${missing} more to race.` : "Each of them gets one invite. No code."}</p>`;
    go.textContent = !picked.length ? "Tap your friends" : !title ? "Name it first" : `Invite ${picked.length > 2 ? `${picked.length} friends` : list(picked.map((who) => world.face(who).name))}`;
    go.disabled = !picked.length || !title;
  };
  input.addEventListener("input", draw);
  onTap(page, {
    back: () => dropPage(page),
    pick: ({ who }) => { if (picked.includes(who)) picked.splice(picked.indexOf(who), 1); else if (picked.length < MOST_IN_GROUP - 1) { picked.push(who); effect(pop()); } else app.toast(`${MOST_IN_GROUP} people is the most, with you`); draw(); },
    make: () => { const group = { id: newId(), name: input.value.trim(), members: ["me"], waiting: [...picked] }; world.groups.push(group); picked.forEach((who) => saysYes(group, who)); dropPage(page); changed({ feed: true, asks: true }); showGroup(group.id); }
  });
  draw();
}
