export const MIN_AGE = 16;
const PARTS = [["month", 2, "MM"], ["day", 2, "DD"], ["year", 4, "YYYY"]];
const EARLIEST = 1900;

export function ageFrom({ month, day, year }) {
  const born = new Date(Number(year), Number(month) - 1, Number(day)), today = new Date();
  const real = year.length === 4 && Number(year) >= EARLIEST && born.getMonth() === Number(month) - 1 && born.getDate() === Number(day) && born <= today;
  if (!real) return null;
  const hadIt = today.getMonth() > born.getMonth() || (today.getMonth() === born.getMonth() && today.getDate() >= born.getDate());
  return today.getFullYear() - born.getFullYear() - (hadIt ? 0 : 1);
}

export function birthdayCheck(birthday) {
  const age = ageFrom(birthday), { month, day, year } = birthday;
  if (age === null) return { age: "", date: "" };
  return { age, date: new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) };
}

export const EMPTY_BIRTHDAY = { month: "", day: "", year: "" };

export const birthdayFields = (value, change) => PARTS.map(([id, size, hint]) => ({
  id, hint, size, value: value[id], width: size === 4 ? 116 : 84,
  type: (e) => {
    const typed = e.target.value.replace(/\D/g, "").slice(0, size), next = e.target.nextElementSibling;
    e.target.value = typed;
    change({ ...value, [id]: typed });
    if (typed.length === size && next) next.focus();
  }
}));
