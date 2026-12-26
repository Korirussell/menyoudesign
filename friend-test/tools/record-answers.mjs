import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { API, query, zoneAt } from "./checking.mjs";

const SHELF = new URL("../answers/", import.meta.url), CHANGES = ["username", "befriend", "letGo", "block", "unblock", "findable", "useCode", "makeGroup", "invite", "answerInvite", "leaveGroup", "post", "garnish", "bite", "review", "comeback", "unpost", "unreview", "untape", "uncomeback", "report", "hide", "unhide", "face", "sounds", "squeak", "eat", "pushOn", "pushOff"];
const uuid = () => crypto.randomUUID().toUpperCase();
const file = (name, type) => new File([new Uint8Array([1, 2, 3])], name, { type });
const faces = () => ({ closed: file("closed", "image/png"), open: file("open", "image/png") });
const sounds = () => ({ ba: file("ba", "audio/mp4"), ki: file("ki", "audio/mp4"), mo: file("mo", "audio/mp4") });
const plate = () => ({ photo: file("photo", "image/png") });
const problems = [];

async function send(what, body, files = {}) {
  const form = new FormData();
  form.set("ask", JSON.stringify({ do: what, ...body }));
  for (const [name, one] of Object.entries(files)) form.set(name, one, name);
  const res = await fetch(API, { method: "POST", body: form });
  return { at: `${new Date().toISOString().slice(0, 19)}Z`, status: res.status, answer: await res.json() };
}

async function quietly(who, what, body = {}, files) {
  const { status, answer } = await send(what, { ...body, key: who.key }, files);
  assert.equal(status, 200, `${what}: ${JSON.stringify(answer)}`);
  return answer;
}

let count = 0;
async function person(name, hat = "classic") {
  const username = `made_${name.toLowerCase()}_${(count += 1)}`, { answer } = await send("signUp", { name, username, hat, timeZone: zoneAt(13), agreed: true, joinId: uuid() }, faces());
  assert.ok(answer.key, JSON.stringify(answer));
  return { key: answer.key, name, username, id: (await send("feed", { key: answer.key })).answer.me };
}
const people = (...names) => Promise.all(names.map((name) => person(name)));
async function tie(one, ...others) {
  for (const other of others) {
    await quietly(one, "befriend", { who: other.id });
    await quietly(other, "befriend", { who: one.id });
  }
}
async function table(maker, name, others) {
  for (const other of others) if (!(await quietly(maker, "feed")).friends.includes(other.id)) await tie(maker, other);
  const { id } = await quietly(maker, "makeGroup", { name, who: others.map((o) => o.id), makeId: uuid() });
  for (const other of others) await quietly(other, "answerInvite", { group: id, yes: true });
  return id;
}
const dish = async (cook, name, more = {}) => (await quietly(cook, "post", { name, source: "cooked", plate: "porcelain", serving: "food", postId: uuid(), setting: [], ...more }, plate())).id;

const hideTokens = (answer) => JSON.parse(JSON.stringify(answer, (key, value) => key === "key" ? "TESTKEY00001" : typeof value === "string" ? value.replace(/token=[^&"]+/, "token=") : value));

function story(folder) {
  let step = 0;
  mkdirSync(new URL(`${folder}/`, SHELF), { recursive: true });
  const keep = async (who, what, body, files, wanted) => {
    const heard = await send(what, who ? { ...body, key: who.key } : body, files), got = heard.status === 200 ? "ok" : heard.answer.error;
    if (got !== wanted) problems.push(`${folder}: ${what} ${JSON.stringify(body)} gave ${got}, not ${wanted}`);
    writeFileSync(new URL(`${folder}/${String((step += 1)).padStart(2, "0")}-${what}.json`, SHELF), JSON.stringify({ ask: what, body, at: heard.at, status: heard.status, answer: hideTokens(heard.answer) }, null, 2) + "\n");
    return heard.answer;
  };
  const play = async (who, what, body = {}, files) => {
    const answer = await keep(who, what, body, files, "ok");
    if (who && CHANGES.includes(what)) for (const look of ["friends", "feed"]) await keep(who, look, {}, undefined, "ok");
    return answer;
  };
  return { play, refuse: (reason, who, what, body = {}, files) => keep(who, what, body, files, reason) };
}

const stories = {
  async "01-new-person"({ play, refuse }) {
    await refuse("unknown_code", null, "whoseCode", { code: "" });
    const joinId = uuid(), body = { name: "Ava", username: "made_ava_new", hat: "mango", timeZone: "America/Chicago", agreed: true, joinId };
    await play(null, "nameFree", { username: body.username, joinId });
    await play(null, "signUp", body, faces());
    await play(null, "signUp", body, faces());
    const ava = { key: query(`select chef_key from members where join_id = '${joinId}'`) };
    for (const what of ["feed", "friends", "stats", "week"]) await play(ava, what);
  },
  async "02-from-before-friends"({ play }) {
    const code = query("select add_group('Made Old Table', 'anything', practice => true)"), old = [];
    for (const name of ["Ann", "Bo", "Cy"]) old.push({ key: (await send("join", { code, name, hat: "tomato", agreed: true, joinId: uuid() }, faces())).answer.key });
    const id = await dish(old[1], "Old toast");
    query(`delete from races where dish_id = '${id}'; update dishes set called_at = null, plate = null, noted_at = null where id = '${id}'`);
    await play(old[0], "feed");
    await play(old[0], "past");
    await play(old[0], "nameFree", { username: "made_ann" });
    await play(old[0], "username", { username: "made_ann" });
  },
  async "03-full-friends-page"({ play }) {
    const [me, ben, asker, asked, blocked, stranger] = await people("Me", "Ben", "Asker", "Asked", "Blocked", "Stranger");
    await tie(me, ben);
    const id = await table(ben, "Made Soup Club", [stranger]);
    await quietly(ben, "invite", { group: id, who: [me.id] });
    await quietly(asker, "befriend", { who: me.id });
    await quietly(me, "befriend", { who: asked.id });
    await quietly(me, "block", { who: blocked.id });
    await play(me, "friends");
    await play(me, "feed");
    await play(me, "find", { words: "made" });
    await play(me, "find", { words: "nobodyhere" });
    await play(me, "find", { words: "be" });
  },
  async "04-friends-and-blocks"({ play }) {
    const [me, ben, asker] = await people("Me", "Ben", "Asker");
    await quietly(asker, "befriend", { who: me.id });
    await play(me, "befriend", { who: ben.id });
    await play(me, "befriend", { who: asker.id });
    await play(me, "letGo", { who: ben.id });
    await play(me, "letGo", { who: asker.id });
    await play(me, "block", { who: ben.id });
    await play(me, "unblock", { who: ben.id });
    await play(me, "findable", { on: false });
    await play(me, "findable", { on: true });
  },
  async "05-codes"({ play }) {
    const [me, ben, cal] = await people("Me", "Ben", "Cal"), { code: scan } = await quietly(ben, "scanCode"), { code: link } = await quietly(cal, "link");
    for (const [what, body] of [["scanCode", {}], ["link", {}], ["link", { fresh: true }]]) await play(me, what, body);
    await play(null, "whoseCode", { code: scan });
    await play(null, "whoseCode", { code: link });
    await play(me, "useCode", { code: scan });
    await play(me, "useCode", { code: `${link.slice(0, 4)}-${link.slice(4)}`.toLowerCase() });
  },
  async "06-groups"({ play }) {
    const [me, ben, cal, dee, eli] = await people("Me", "Ben", "Cal", "Dee", "Eli");
    await tie(me, ben, cal, dee, eli);
    const makeId = uuid(), { id: group } = await play(me, "makeGroup", { name: "Made Soup Club", who: [ben.id, cal.id, dee.id], makeId });
    await play(me, "makeGroup", { name: "Made Soup Club", who: [ben.id, cal.id, dee.id], makeId });
    await quietly(ben, "answerInvite", { group, yes: true });
    await play(me, "feed");
    await play(me, "invite", { group, who: [eli.id] });
    const theirs = [];
    for (const name of ["Made Toast Club", "Made Rice Club"]) theirs.push((await quietly(ben, "makeGroup", { name, who: [me.id], makeId: uuid() })).id);
    await play(me, "friends");
    await play(me, "answerInvite", { group: theirs[0], yes: true });
    await play(me, "answerInvite", { group: theirs[1], yes: false });
    await play(me, "leaveGroup", { group });
  },
  async "07-two-races"({ play }) {
    const [cook, me, ben, cal, dee, eli, faraway, unknown] = await people("Cook", "Me", "Ben", "Cal", "Dee", "Eli", "Faraway", "Unknown");
    await table(cook, "Made Maple Street", [me, ben, cal]);
    const two = await table(cook, "Made Climbing Crew", [me, dee, eli]);
    await tie(faraway, me, unknown);
    const id = await dish(cook, "Garlic ramen"), other = await dish(faraway, "Faraway curry");
    await quietly(unknown, "bite", { dish: other, size: "chomp" });
    await play(me, "feed");
    for (const who of [ben, cal, dee]) await quietly(who, "bite", { dish: id, size: "chomp" });
    await play(me, "feed");
    await play(me, "bite", { dish: id, size: "chomp" });
    await play(me, "week", { group: two });
    await play(me, "bite", { dish: other, size: "devour" });
    await play(me, "bite", { dish: other, size: "devour" });
  },
  async "08-long-feed"({ play }) {
    const [cook, me] = await people("Cook", "Me");
    await tie(cook, me);
    query(`insert into dishes (member_id, name, source, photo, plate, called_at, created_at) select '${cook.id}', 'Made dish ' || i, 'cooked', 'dishes/made-up.png', 'porcelain', now() - i * interval '1 minute', now() - i * interval '1 minute' from generate_series(1, 35) i`);
    const first = await play(me, "feed"), before = first.dishes.at(-1).at, next = await play(me, "feed", { before });
    await play(me, "feed", { have: first.version });
    await play(me, "feed", { before, have: next.version });
    const changed = next.dishes[2].id;
    await quietly(me, "bite", { dish: changed, size: "chomp" });
    await play(me, "feed", { have: first.version });
    await play(me, "feed", { before, have: next.version });
  },
  async "09-sunday-and-stats"({ play }) {
    const [me, ben, cal, dee] = await people("Me", "Ben", "Cal", "Dee"), full = await table(me, "Made Full Group", [ben, cal, dee]), empty = await table(me, "Made Empty Group", [ben]);
    const now = "now() - interval '2 hours'", zone = zoneAt(13), noon = (back) => `((food_day(now(), '${zone}') - ${back} + time '12:00') at time zone '${zone}')`, evening = (back) => `((food_day(now(), '${zone}') - ${back} + time '19:00') at time zone '${zone}')`;
    const time = (id, called, seconds) => query(`update dishes set called_at = ${called} where id = '${id}'; update races set cleaned_at = ${called} + interval '${seconds} seconds' where dish_id = '${id}' and group_code = '${full}'; update bites set created_at = ${called} + interval '${seconds} seconds' where dish_id = '${id}'`);
    for (let i = 0; i < 8; i++) time(await dish(me, "Last week's soup"), i < 4 ? noon(7) : evening(7), 400 + i * 10);
    for (const seconds of [9, 40]) {
      const id = await dish(me, "Fast soup");
      await quietly(ben, "bite", { dish: id, size: seconds === 9 ? "devour" : "chomp" });
      for (const who of [cal, dee]) await quietly(who, "bite", { dish: id, size: "chomp" });
      time(id, now, seconds);
    }
    await play(me, "feed");
    await play(me, "week", { group: full });
    await play(me, "week", { group: empty });
    await play(me, "stats");
  },
  async "10-talking-and-tables"({ play }) {
    const [me, ben] = await people("Me", "Ben"), taped = () => file("taped", "image/jpeg"), voice = (name) => ({ [name]: file(name, "audio/mp4") });
    await table(me, "Made Talkers", [ben]);
    await quietly(ben, "sounds", {}, { ...sounds(), ...voice("wee"), ...voice("boo") });
    await quietly(ben, "squeak", { squeak: 80 });
    const setting = [{ kind: "place", x: 0.41, y: 0.38, turn: 6, name: "Kizuna" }, { kind: "receipt", x: -0.44, y: 0.35, turn: -7, total: "$18.50", from: "Kizuna" }, { kind: "photo", x: -0.4, y: -0.4, turn: -5, caption: "we ordered two" }];
    const post = { name: "Garlic ramen", source: "takeout", plate: "porcelain", serving: "food", setting }, spoken = { storyKind: "voice", storyWords: "I waited 40 minutes", storyLevels: [0.12, 0.55, 0.8] };
    const { id } = await play(me, "post", { ...post, ...spoken, postId: uuid() }, { ...plate(), taped: taped(), ...voice("story") });
    const { storyWords, ...wordless } = spoken;
    await play(me, "post", { ...post, setting: [], ...wordless, postId: uuid() }, { ...plate(), ...voice("story") });
    await play(me, "post", { name: "Iced latte", source: "cooked", plate: "photo", serving: "drink", postId: uuid(), setting: [{ kind: "place", x: 0.4, y: 0.4, turn: 3, name: "homemade" }], storyKind: "typed", storyWords: "best thing I made" }, { photo: file("photo", "image/jpeg") });
    await play(me, "garnish", { dish: id, stickers: [{ id: "sparkle", x: 284, y: 30, turn: 12 }] });
    await quietly(ben, "review", { dish: id, kind: "voice", levels: [0.1, 0.62, 0.4], words: "so good" }, voice("recording"));
    await play(me, "comeback", { dish: id, review: ben.id, kind: "voice", levels: [0.3, 0.9], words: "you asked for it" }, voice("recording"));
    await quietly(ben, "comeback", { dish: id, review: ben.id, kind: "voice", levels: [0.5] }, voice("recording"));
    await play(me, "feed");
    await play(me, "past");
    for (const more of [{ words: "so good" }, {}]) await play(me, "review", { dish: await dish(ben, "Plain rice"), kind: "voice", levels: [0.1, 0.62, 0.4], ...more }, voice("recording"));
    await play(me, "review", { dish: await dish(ben, "Plain toast"), kind: "typed", words: "so good" });
  },
  async "11-refusals"({ refuse }) {
    const [me, ben, cal, ...many] = await people("Me", "Ben", "Cal", ..."ABCDEFG"), door = { name: "Ava", username: "made_free", hat: "mango", timeZone: "America/Chicago", agreed: true, joinId: uuid() };
    await tie(me, ben, ...many);
    await refuse("username_taken", null, "nameFree", { username: ben.username });
    await refuse("username_taken", null, "signUp", { ...door, username: ben.username }, faces());
    await refuse("username_taken", me, "username", { username: ben.username });
    await refuse("bad_username", me, "username", { username: "no" });
    await refuse("bad_words", me, "username", { username: "so_kys_ok" });
    await refuse("must_agree", null, "signUp", { ...door, agreed: false }, faces());
    const most = query("select most_joins_an_hour from settings");
    query("update settings set most_joins_an_hour = 0");
    await refuse("busy_kitchen", null, "signUp", door, faces());
    query(`update settings set most_joins_an_hour = ${most}`);
    await refuse("unknown_person", me, "befriend", { who: crypto.randomUUID() });
    await refuse("not_friends", me, "makeGroup", { name: "Made Nope", who: [cal.id], makeId: uuid() });
    await refuse("unknown_code", me, "useCode", { code: "ABCDEFGH" });
    await refuse("own_code", me, "useCode", { code: (await quietly(me, "link")).code });
    await refuse("empty_group", me, "makeGroup", { name: "Made Nope", who: [], makeId: uuid() });
    const { id } = await quietly(me, "makeGroup", { name: "Made Full", who: many.map((one) => one.id), makeId: uuid() });
    await refuse("group_full", me, "invite", { group: id, who: [ben.id] });
    query(`with made as (insert into groups (code, name, food_rule, by_code) select 'MADE' || i || '${me.username}', 'Made ' || i, 'anything', false from generate_series(1, 20) i returning code) insert into seats (group_code, member_id, joined_at) select code, '${me.id}', now() from made`);
    await refuse("too_many_groups", me, "makeGroup", { name: "Made Nope", who: [ben.id], makeId: uuid() });
    for (const [what, body] of [["invite", { who: [ben.id] }], ["answerInvite", { yes: true }], ["leaveGroup", {}], ["week", {}]]) await refuse("unknown_group", me, what, { group: "NOTAGROUP123", ...body });
    query(`insert into events (member_id, kind) select '${cal.id}', 'looked_up' from generate_series(1, 120)`);
    await refuse("slow_down", cal, "find", { words: "ben" });
    await refuse("unknown_chef", { key: "TYPEDKEY0001" }, "feed");
    await refuse("unknown_dish", me, "bite", { dish: crypto.randomUUID(), size: "chomp" });
    await refuse("first_three", me, "sounds", {}, { ba: sounds().ba });
    await refuse("bad_file", me, "sounds");
    await refuse("bad_sound", me, "sounds", { drop: ["zap"] });
    await refuse("bad_squeak", me, "squeak", { squeak: 101 });
    const told = await dish(me, "Told pie", { storyKind: "typed", storyWords: "made it myself" });
    await refuse("own_line", me, "eat", { about: "story", dish: told, on: true });
    await refuse("unknown_thing", ben, "eat", { about: "review", dish: told, who: ben.id, on: true });
    await refuse("bad_time", me, "feed", { before: "soon" });
  },
  async "12-the-rest"({ play }) {
    const [me, ben] = await people("Me", "Ben");
    await table(me, "Made Rest", [ben]);
    const shot = { kind: "photo", x: 0, y: 0, turn: 0, caption: "us" }, taped = async (cook, name) => (await quietly(cook, "post", { name, source: "cooked", plate: "foil", serving: "food", postId: uuid(), setting: [shot] }, { ...plate(), taped: file("taped", "image/jpeg") })).id;
    const mine = await taped(me, "My stew"), theirs = await taped(ben, "Ben's stew"), gone = await dish(ben, "Ben's soup");
    const talk = async (from, about, to, on) => {
      await quietly(from, "review", { dish: on, kind: "typed", words: "so good" });
      await quietly(to, "comeback", { dish: on, review: about, kind: "typed", words: "you asked for it" });
    };
    await talk(ben, ben.id, me, mine);
    await talk(me, me.id, ben, theirs);
    const { dishes } = await play(me, "feed"), threads = (id) => dishes.find((d) => d.id === id).reviews[0].comebacks[0].id;
    await play(me, "uncomeback", { comeback: threads(mine) });
    for (const [about, more] of [["review", { dish: mine, who: ben.id }], ["comeback", { dish: theirs, comeback: threads(theirs) }], ["photo", { dish: theirs }], ["dish", { dish: gone }], ["chef", { who: ben.id }]]) {
      await play(me, "report", { about, ...more });
      await play(me, "hide", { about, ...more });
    }
    await play(me, "unhide", { who: ben.id });
    await play(me, "untape", { dish: mine });
    await play(me, "unreview", { dish: theirs });
    await play(me, "pushOn", { endpoint: `apns:sandbox:${"ab".repeat(32)}`, keys: {} });
    await play(me, "pushOff");
    for (const body of [{ kind: "opened" }, { kind: "played", dish: mine, detail: "voice" }, { kind: "tapped_push", dish: mine }, { kind: "invited" }]) await play(me, "note", body);
    await play(me, "face", { hat: "tomato" }, faces());
    await play(me, "sounds", {}, sounds());
    await play(me, "sounds", {}, sounds());
    await play(me, "sounds", { none: true });
    await play(me, "unpost", { dish: mine });
    await play(me, "leave");
  }
};

stories["13-eating-comments-and-more-sounds"] = async ({ play }) => {
  const [me, ben, cal] = await people("Me", "Ben", "Cal");
  await table(ben, "Made Eaters", [me, cal]);
  const id = await dish(ben, "Ben's ramen", { storyKind: "typed", storyWords: "made it myself" });
  await quietly(cal, "review", { dish: id, kind: "typed", words: "so good" });
  await quietly(ben, "comeback", { dish: id, review: cal.id, kind: "typed", words: "you asked for it" });
  await quietly(cal, "eat", { about: "story", dish: id, on: true });
  await quietly(ben, "eat", { about: "review", dish: id, who: cal.id, on: true });
  const { dishes } = await play(me, "feed"), comeback = dishes[0].reviews[0].comebacks[0].id;
  for (const line of [{ about: "story", dish: id }, { about: "review", dish: id, who: cal.id }, { about: "comeback", dish: id, comeback }]) for (const on of [true, false]) await play(me, "eat", { ...line, on });
  const one = (name) => ({ [name]: file(name, "audio/mp4") });
  await play(me, "sounds", {}, sounds());
  for (const name of ["wee", "nom", "yah", "boo", "pip", "ki"]) await play(me, "sounds", {}, one(name));
  await play(me, "sounds", { drop: ["nom"] });
  await play(me, "squeak", { squeak: 72 });
  await play(me, "sounds", { none: true });
};

assert.ok(new URL(API).hostname === "127.0.0.1", "This only runs on a local copy.");
rmSync(SHELF, { recursive: true, force: true });
query("update settings set most_joins_an_hour = 100000, most_knocks_an_hour = 100000");
for (const [folder, tell] of Object.entries(stories)) {
  try { await tell(story(folder)); } catch (e) { problems.push(`${folder}: ${e.message}`); }
}
query("delete from reports; delete from members; delete from groups");
console.log(problems.length ? problems.join("\n") : "Every request got the answer it should.");
process.exit(problems.length ? 1 : 0);
