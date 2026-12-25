import { open } from "../why-swat/stage.js";
import * as race from "./race.js";
import * as golden from "./golden.js";
import * as passTheBox from "./pass-the-box.js";
import * as potluck from "./potluck.js";

open("clean-plate", { golden, race, "pass-the-box": passTheBox, potluck });
