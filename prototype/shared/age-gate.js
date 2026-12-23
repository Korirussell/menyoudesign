import { ageFrom, birthdayCheck, birthdayFields, EMPTY_BIRTHDAY, MIN_AGE } from "./birthday.js";
import { blockAge } from "./age-block.js";

export const AGE_START = { birthday: EMPTY_BIRTHDAY, sure: false };

export function ageGate({ birthday, sure }, { change, toast, passed, tooYoung }) {
  const real = ageFrom(birthday) !== null;
  return {
    asking: !sure, checking: sure, title: sure ? "Did we get that right?" : "When's your birthday?", check: birthdayCheck(birthday),
    fields: birthdayFields(birthday, (next) => change({ birthday: next })),
    next: () => (real ? change({ sure: true }) : toast("Check that date")), fix: () => change({ sure: false }),
    yes: () => {
      const oldEnough = ageFrom(birthday) >= MIN_AGE;
      change(AGE_START);
      if (oldEnough) return passed();
      blockAge("link");
      tooYoung();
    }
  };
}
