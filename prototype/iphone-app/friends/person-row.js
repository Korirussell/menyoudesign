import { esc } from "../core/dom.js";
import { app } from "../core/app.js";
import { icon } from "../core/icons.js";
import { chefHead } from "../core/chef-head.js";
import { choose } from "../core/sheets.js";
import { world, changed, friendsDo } from "../world/world.js";

const ANSWERS = 4;
export const handle = (who) => `@${world.face(who).username}`;
export const pill = (words, tap, who, { hot = false, label = words } = {}) => `<button type="button" class="tab-pill${hot ? " hot" : ""}" data-tap="${tap}" data-who="${who}" aria-label="${esc(label)}">${words}</button>`;

export function personRow(who, buttons, words) {
  const face = world.face(who), about = words ?? handle(who) + (world.standing(who) !== "friends" && face.common ? `\n${face.common} in common` : "");
  return `<div class="person${app.pointedAt === who ? " pointed" : ""}" data-person="${who}"><button type="button" class="whom" data-tap="profile" data-who="${who}" aria-label="See ${esc(face.name)}'s kitchen">${chefHead(who, 48)}<p><b>${esc(face.name)}</b><span>${esc(about)}</span></p></button>${buttons}</div>`;
}
export const standing = (who) => ({
  friends: '<b class="already">Friends</b>',
  asked: pill("Asked", "letgo", who, { label: `Take back asking ${world.face(who).name}` }),
  asks: pill("Say yes", "befriend", who, { hot: true, label: `Say yes to ${world.face(who).name}` }),
  none: pill("Add", "befriend", who, { label: `Add ${world.face(who).name}` })
})[world.standing(who)];
export const menu = (who) => `<button type="button" class="dotted" data-tap="menu" data-who="${who}" aria-label="Remove or block ${esc(world.face(who).name)}">${icon("more")}</button>`;

export function ask(who) {
  world.asked.unshift(who);
  friendsDo.say(ANSWERS, () => { if (world.standing(who) === "asked") world.meet(who); });
}

export const friendTaps = {
  profile: ({ who }) => app.openProfile(who),
  befriend: ({ who }) => {
    const { name } = world.face(who);
    if (world.standing(who) === "asks") { world.meet(who); changed({ feed: true, asks: true }); return app.toast(`You and ${name} are friends`); }
    ask(who);
    changed({ asks: true });
    app.toast(`Asked · ${name} has to say yes`);
  },
  letgo: ({ who }) => {
    const { name } = world.face(who), was = world.standing(who);
    world.part(who);
    changed({ feed: true, asks: true });
    app.toast(was === "friends" ? `${name} isn't your friend anymore · nobody is told` : was === "asked" ? "Took it back" : `Said no · ${name} isn't told`);
  },
  unblock: ({ who }) => { world.blocked = world.blocked.filter((id) => id !== who); changed({ asks: true }); app.toast(`${world.face(who).name} can find you again`); },
  menu: ({ who }) => {
    const { name } = world.face(who), isFriend = world.standing(who) === "friends";
    choose(`${name} isn't told`, [
      ...(isFriend ? [{ name: `Remove ${name}`, bad: true, tap: () => friendTaps.letgo({ who }) }] : []),
      { name: `Block ${name}`, bad: true, tap: () => { world.part(who); world.blocked.push(who); changed({ feed: true, asks: true }); app.toast(`${name} is blocked · nobody is told`); } },
      ...(isFriend ? [{ name: `Report ${name}`, bad: true, tap: () => app.toast(`Reported · you can hide ${name} too`) }] : [])
    ]);
  }
};
