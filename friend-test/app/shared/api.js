import { KITCHEN } from "../config.js";

const STORAGE = new URL(KITCHEN).origin;
const KEY = "menyou-chef-key", LINK_LIFE_MS = 50 * 60 * 1000;
const WORDS = {
  unknown_group: "That code doesn't match a group", group_full: "That group is full", unknown_chef: "That chef key doesn't match anyone",
  unknown_dish: "That dish is gone", three_a_day: "3 dishes a day max · the day ends at 4 am", cooking_only: "Your group is home cooking only",
  too_short: "Type a little more · at least 3 letters", bad_file: "That didn't save right. Try again"
};

export const savedKey = () => localStorage.getItem(KEY);
export const saveKey = (key) => (key ? localStorage.setItem(KEY, key) : localStorage.removeItem(KEY));
export const tidyCode = (text) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");

export class Refused extends Error {}

export async function ask(what, body = {}, files = {}, key = savedKey()) {
  const form = new FormData();
  form.set("ask", JSON.stringify({ key, ...body, do: what }));
  for (const [name, blob] of Object.entries(files)) form.set(name, blob, name);
  let res, answer;
  try {
    res = await fetch(KITCHEN, { method: "POST", body: form });
    answer = await res.json();
  } catch (e) { throw new Error("No connection. Try again"); }
  if (res.ok) return answer;
  if (WORDS[answer.error]) throw Object.assign(new Refused(WORDS[answer.error]), { reason: answer.error });
  throw new Error("The kitchen's down. Try again in a minute");
}

const shelves = { feed: {}, past: {} };

export function keepLinks(shelf, fresh) {
  const now = Date.now(), links = shelves[shelf];
  for (const [path, url] of Object.entries(fresh)) if (!links[path] || now - links[path].at > LINK_LIFE_MS) links[path] = { url: STORAGE + url, at: now };
  for (const path of Object.keys(links)) if (!fresh[path]) delete links[path];
  forgetOldFiles(Object.values(shelves).flatMap(Object.keys));
}

export const fileUrl = (path) => (shelves.feed[path] || shelves.past[path] || { url: "" }).url;

async function forgetOldFiles(paths) {
  if (!("caches" in window)) return;
  const box = await caches.open("kitchen-files");
  for (const req of await box.keys()) if (!paths.some((p) => req.url.endsWith("/" + p))) box.delete(req);
}

export async function forgetEverything() {
  localStorage.clear();
  if ("caches" in window) await caches.delete("kitchen-files");
}
