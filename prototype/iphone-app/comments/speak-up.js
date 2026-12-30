import { icon } from "../core/icons.js";

export const speakUp = (words) => `<div class="speakup"><button type="button" class="speak" data-tap="speak">${icon("mic", 22)}${words}</button><button type="button" class="type" data-tap="type" aria-label="Type it instead">Type</button></div>`;
