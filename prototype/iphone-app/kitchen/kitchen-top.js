import { chefHead } from "../core/chef-head.js";
import { icon } from "../core/icons.js";
import { giantName } from "../feed/giant-name.js";
import { world } from "../world/world.js";
import { scoreOf } from "../world/score.js";

const WIDE = 246;
export const kitchenTop = (who, under) => `<header class="kitchentop"><button type="button" data-tap="poke" aria-label="Poke ${world.face(who).name}">${chefHead(who, 92, { talks: who === "me" ? "mychef" : "" })}</button><div>${giantName(`${world.face(who).name}'s kitchen`, WIDE)}<p>${under}</p><button type="button" class="score" data-tap="score"><b>${scoreOf(who)}</b>MenYou score${icon("next", 17)}</button></div></header>`;
