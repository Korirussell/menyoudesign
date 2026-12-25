import { open } from "../why-swat/stage.js";
import * as chompBack from "./chomp-back.js";
import * as foodFight from "./food-fight.js";
import * as leftovers from "./leftovers.js";
import * as shakeDown from "./shake-down.js";
import * as dinnerBell from "./dinner-bell.js";
import * as chainReaction from "./chain-reaction.js";
import * as stuffThem from "./stuff.js";
import * as facePlant from "./face-plant.js";
import * as airplane from "./airplane.js";
import * as backSlap from "./back-slap.js";

open("eat-more", { "chomp-back": chompBack, "food-fight": foodFight, leftovers, "shake-down": shakeDown, "dinner-bell": dinnerBell, "chain-reaction": chainReaction, "stuff-them": stuffThem, "face-plant": facePlant, airplane, "back-slap": backSlap });
