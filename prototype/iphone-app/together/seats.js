import { chefHead } from "../core/chef-head.js";
import { icon } from "../core/icons.js";
import { world } from "../world/world.js";

export const seats = ({ who, came }, size) => `<span class="seats">${who.map((id) => `<span class="${came.includes(id) ? "in" : ""}" aria-label="${world.name(id)}, ${came.includes(id) ? "in" : "hasn't answered"}">${chefHead(id, size)}${came.includes(id) ? `<i class="ticked">${icon("check", 12)}</i>` : ""}</span>`).join("")}</span>`;
