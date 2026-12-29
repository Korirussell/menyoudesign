import { plateSvg, coasterSvg } from "../core/plates.js";
import { outline } from "./bites.js";

export const underDish = (dish) => (dish.isDrink && dish.isCut ? coasterSvg(outline(dish).box) : plateSvg(dish.isCut ? dish.plate : "photo"));
