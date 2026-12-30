import { chefHead } from "../core/chef-head.js";
import { icon } from "../core/icons.js";
import { world } from "../world/world.js";
import { list } from "../world/orders.js";

export const isIn = (who) => (who.length > 1 ? `${list(who)} are in` : `${list(who)}'s in`);
export function answers({ who, came }) {
  const open = who.filter((id) => !came.includes(id));
  return [came.length ? isIn(came) : "", open.length ? `${came.length ? "waiting" : "Waiting"} on ${list(open)}` : ""].filter(Boolean).join(", ");
}
export const seats = ({ who, came }, size) => `<span class="seats">${who.map((id) => `<span class="${came.includes(id) ? "in" : ""}" aria-label="${world.name(id)}, ${came.includes(id) ? "in" : "hasn't answered"}">${chefHead(id, size)}${came.includes(id) ? `<i class="ticked">${icon("check", 12)}</i>` : ""}</span>`).join("")}</span>`;
