import { open } from "./stage.js";
import * as shooLine from "./shoo-line.js";
import * as lastBite from "./last-bite.js";
import * as foodThief from "./food-thief.js";
import * as caughtYou from "./caught-you.js";
import * as foughtOver from "./fought-over.js";

open("why-swat", { "shoo-line": shooLine, "last-bite": lastBite, "food-thief": foodThief, "caught-you": caughtYou, "fought-over": foughtOver });
