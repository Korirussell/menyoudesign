import { open } from "../why-swat/stage.js";
import { cook } from "./cook.js";
import { friend } from "./friend.js";
import { group } from "./sunday.js";

const sides = { cook, friend, group };
open("fast-plate", { fast: sides, slow: sides });
