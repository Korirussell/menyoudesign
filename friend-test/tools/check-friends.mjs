import assert from "node:assert/strict";
import { admin, ask, cook, HOST, idOf, join, picture, plateOf, query, refused, run, sound, stored, zoneAt } from "./checking.mjs";

let count = 0;
const handle = () => `pals_${Date.now().toString(36)}${(count += 1).toString(36)}`;
const signUp = (name, more = {}) => ask("signUp", { name, hat: "classic", agreed: true, username: handle(), timeZone: zoneAt(13), joinId: crypto.randomUUID(), ...more }, { closed: picture(), open: picture() });
const person = async (name, more) => {
  const { key, error } = await signUp(name, more);
  assert.ok(key, error);
  return { key, id: await idOf(key), name };
};
const people = (...names) => Promise.all(names.map((name) => person(name)));
const tie = async (one, other) => {
  await ask("befriend", { key: one.key, who: other.id });
  assert.equal((await ask("befriend", { key: other.key, who: one.id })).standing, "friends");
};
const ties = async (one, others) => { for (const other of others) await tie(one, other); };
const group = async (maker, others, name = "Pals table") => {
  await ties(maker, others);
  const { id, error } = await ask("makeGroup", { key: maker.key, name, who: others.map((o) => o.id), makeId: crypto.randomUUID() });
  assert.ok(id, error);
  for (const other of others) assert.ok((await ask("answerInvite", { key: other.key, group: id, yes: true })).ok);
  return id;
};
const listen = ({ id }) => query(`insert into push_subscriptions (endpoint, member_id, keys) values ('apns:sandbox:${id}', '${id}', '{}')`);
const told = ({ id }, kind) => Number(query(`select count(*) from events where member_id = '${id}' and kind = '${kind}'`));
const settled = () => new Promise((done) => setTimeout(done, 700));
const page = ({ key }) => ask("friends", { key });
const feed = ({ key }) => ask("feed", { key });
const raceOf = async (who, dish, id) => (await plateOf(who.key, dish)).races.find((r) => r.group === id);
const nowhere = async (viewer, secrets) => {
  const seen = JSON.stringify([await feed(viewer), await page(viewer), await ask("past", { key: viewer.key }), await ask("week", { key: viewer.key })]);
  for (const secret of secrets) assert.ok(!seen.includes(secret), `${viewer.name} can see ${secret}`);
};
const facesOf = ({ id }) => JSON.parse(query(`select json_build_array(face_closed, face_open) from members where id = '${id}'`));

const checks = {
  async "signing up needs no code, and one join ID is one person"() {
    const joinId = crypto.randomUUID(), username = handle(), [first, second] = await Promise.all([signUp("Ava", { joinId, username }), signUp("Ava", { joinId, username })]);
    assert.ok(first.key);
    assert.equal(first.key, second.key);
    const { username: mine, groups, dishes, members, friends } = await ask("feed", { key: first.key });
    assert.deepEqual([mine, groups, dishes, members.length, friends], [username, [], [], 1, []]);
    assert.equal((await signUp("Eve", { username: username.toUpperCase() })).error, "username_taken");
    for (const [bad, reason] of [["ab", "bad_username"], ["has space", "bad_username"], ["admin", "username_taken"], ["kys", "bad_words"], ["so_kys_ok", "bad_words"]]) assert.equal((await signUp("Eve", { username: bad })).error, reason, bad);
    assert.equal((await signUp("Eve", { joinId: null })).error, "bad_id");
    assert.equal((await signUp("Eve", { agreed: false })).error, "must_agree");
    assert.equal(query(`select time_zone from members where chef_key = '${(await signUp("Zed", { timeZone: "Mars/Base" })).key}'`), "America/Chicago");
    assert.throws(() => query("begin; update settings set most_joins_an_hour = 0; select room_for_one_more(); rollback"), /busy_kitchen/);
  },
  async "two people racing for one username get one winner"() {
    const username = handle(), both = await Promise.all([signUp("One", { username }), signUp("Two", { username })]);
    assert.deepEqual(both.map((b) => b.error || "in").sort(), ["in", "username_taken"]);
    const other = await person("Three");
    await refused("username_taken", "username", { key: other.key, username });
    assert.ok((await ask("username", { key: other.key, username: handle() })).ok);
  },
  async "a username can be checked before the pictures, and guessing runs out"() {
    const username = handle(), joinId = crypto.randomUUID();
    assert.ok((await ask("nameFree", { username })).ok);
    await signUp("Ava", { username, joinId });
    await refused("username_taken", "nameFree", { username: `@${username}` });
    assert.ok((await ask("nameFree", { username, joinId })).ok);
    for (const [bad, reason] of [["ab", "bad_username"], ["", "bad_username"], ["admin", "username_taken"], ["so_kys_ok", "bad_words"]]) await refused(reason, "nameFree", { username: bad });
    query(`insert into knocks (who) select encode(extensions.digest(timer_secret || 'guesser', 'sha256'), 'hex') from settings, generate_series(1, 100000)`);
    assert.throws(() => query("select knock('guesser')"), /slow_down/);
    query("update knocks set at = now() - interval '61 minutes' where who = (select encode(extensions.digest(timer_secret || 'guesser', 'sha256'), 'hex') from settings)");
    query("select knock('guesser')");
    assert.equal(query("select count(*) from knocks where who like '%guesser%' or who like '%127.0%'"), "0");
  },
  async "both sides say yes before anybody sees anything"() {
    const [ava, ben] = await people("Ava", "Ben"), dish = await cook(ava.key, { name: "Secret stew" }), [photo] = [query(`select photo from dishes where id = '${dish}'`)];
    listen(ben);
    assert.equal((await ask("befriend", { key: ava.key, who: ben.id })).standing, "asked");
    await nowhere(ben, ["Secret stew", photo, ...facesOf(ava)]);
    await nowhere(ava, facesOf(ben));
    await refused("unknown_dish", "bite", { key: ben.key, dish });
    const waiting = await page(ben);
    assert.deepEqual([waiting.asks.map((a) => [a.name, a.standing]), (await feed(ben)).asksWaiting, (await page(ava)).asked[0].name], [[["Ava", "asks"]], 1, "Ben"]);
    await settled();
    assert.equal(told(ben, "told_ask"), 1);
    assert.equal((await ask("befriend", { key: ben.key, who: ava.id })).standing, "friends");
    const now = await feed(ben);
    assert.deepEqual([now.dishes[0].name, now.asksWaiting, now.friends, (await page(ava)).asked], ["Secret stew", 0, [ava.id], []]);
    assert.equal((await fetch(HOST + now.links[facesOf(ava)[0]])).status, 200);
    assert.ok((await ask("bite", { key: ben.key, dish })).ok);
  },
  async "asking each other at the same moment makes friends"() {
    const [ava, ben] = await people("Ava", "Ben");
    const both = await Promise.all([ask("befriend", { key: ava.key, who: ben.id }), ask("befriend", { key: ben.key, who: ava.id })]);
    assert.ok(both.every((b) => b.ok) && both.some((b) => b.standing === "friends"), JSON.stringify(both));
    assert.deepEqual([(await feed(ava)).friends, (await feed(ben)).friends], [[ben.id], [ava.id]]);
  },
  async "saying no is silent, and asking again never gets through"() {
    const [ava, ben] = await people("Ava", "Ben");
    listen(ben);
    await ask("befriend", { key: ava.key, who: ben.id });
    await ask("letGo", { key: ben.key, who: ava.id });
    assert.deepEqual([(await page(ben)).asks, (await page(ava)).asked[0].standing], [[], "asked"]);
    assert.equal((await ask("befriend", { key: ava.key, who: ben.id })).standing, "asked");
    await ask("letGo", { key: ava.key, who: ben.id });
    assert.deepEqual([(await page(ava)).asked, (await ask("befriend", { key: ava.key, who: ben.id })).standing, (await page(ben)).asks], [[], "asked", []]);
    await settled();
    assert.equal(told(ben, "told_ask"), 1);
    assert.equal((await ask("befriend", { key: ben.key, who: ava.id })).standing, "asked");
    assert.deepEqual([(await page(ava)).asks.map((a) => a.name), (await feed(ben)).friends], [["Ben"], []]);
  },
  async "taking back a request leaves nothing"() {
    const [ava, ben] = await people("Ava", "Ben");
    await ask("befriend", { key: ava.key, who: ben.id });
    await ask("letGo", { key: ava.key, who: ben.id });
    assert.deepEqual([(await page(ava)).asked, (await page(ben)).asks], [[], []]);
    assert.equal((await ask("befriend", { key: ben.key, who: ava.id })).standing, "asked");
  },
  async "removing a friend hides both ways, and a removed friend can't work around it"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal");
    await ties(ava, [ben, cal]);
    const dish = await cook(ava.key, { name: "Gone soup" });
    await ask("review", { key: ben.key, dish, kind: "typed", words: "from ben with love" });
    await ask("bite", { key: ben.key, dish });
    await ask("letGo", { key: ava.key, who: ben.id });
    await nowhere(ben, ["Gone soup", ...facesOf(ava)]);
    await nowhere(ava, ["from ben with love", ...facesOf(ben)]);
    const plate = await plateOf(ava.key, dish);
    assert.deepEqual([plate.bites, plate.othersAte, plate.biteSizes, plate.reviews], [[], 1, {}, []]);
    const { people: found } = await ask("find", { key: ben.key, words: query(`select username from members where id = '${ava.id}'`) });
    assert.equal(found[0].standing, "none");
    for (let i = 0; i < 2; i++) {
      await ask("letGo", { key: ben.key, who: ava.id });
      await ask("befriend", { key: ben.key, who: ava.id });
    }
    assert.deepEqual([(await page(ava)).asks, (await page(ben)).friends], [[], []]);
    await refused("unknown_dish", "review", { key: ben.key, dish, kind: "typed", words: "still here" });
  },
  async "a blocked person can't find, ask, scan, link, invite or see"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal"), room = await group(ava, [ben, cal], "Pals blocked"), name = query(`select username from members where id = '${ava.id}'`);
    const { code } = await ask("scanCode", { key: ava.key }), { code: link } = await ask("link", { key: ava.key }), dish = await cook(ava.key, { name: "Hidden ham" });
    await ask("block", { key: ava.key, who: ben.id });
    assert.deepEqual((await ask("find", { key: ben.key, words: name })).people, []);
    await refused("unknown_person", "befriend", { key: ben.key, who: ava.id });
    for (const used of [code, link]) await refused("unknown_code", "useCode", { key: ben.key, code: used });
    await refused("not_friends", "invite", { key: ben.key, group: room, who: [ava.id] });
    await refused("unknown_dish", "bite", { key: ben.key, dish });
    await nowhere(ben, ["Hidden ham", ava.id, ...facesOf(ava)]);
    assert.ok(!JSON.stringify([await feed(ava)]).includes(ben.id));
    assert.deepEqual((await page(ava)).blocked.map((b) => b.name), ["Ben"]);
    const other = await group(cal, [ben], "Pals blocked too");
    await tie(cal, ava);
    await ask("invite", { key: cal.key, group: other, who: [ava.id] });
    assert.ok(!JSON.stringify((await page(ava)).invites).includes(ben.id));
    await ask("answerInvite", { key: ava.key, group: other, yes: true });
    assert.deepEqual([(await feed(ava)).friends, (await feed(ben)).friends], [[cal.id], [cal.id]]);
    await ask("unblock", { key: ava.key, who: ben.id });
    assert.equal((await ask("befriend", { key: ben.key, who: ava.id })).standing, "asked");
  },
  async "search shows names and never faces, and people can stay out of it"() {
    const tag = handle(), [ava, ben, cal] = [await person("Ava"), await person("Ben", { username: tag }), await person("Cal")];
    await ties(cal, [ava, ben]);
    const find = async (words, who = ava) => (await ask("find", { key: who.key, words })).people;
    const [hit] = await find("@" + tag.toUpperCase());
    assert.deepEqual(hit, { id: ben.id, name: "Ben", username: tag, hat: "classic", standing: "none", common: 1 });
    assert.deepEqual([await find("be"), await find("%%%"), await find("___"), await find(query(`select username from members where id = '${ava.id}'`))], [[], [], [], []]);
    await ask("findable", { key: ben.key, on: false });
    assert.deepEqual([await find(tag), (await find(tag, cal)).length], [[], 1]);
    const stranger = await person("Stranger");
    await refused("unknown_person", "befriend", { key: stranger.key, who: ben.id });
    query(`insert into events (member_id, kind) select '${stranger.id}', 'looked_up' from generate_series(1, 120)`);
    await refused("slow_down", "find", { key: stranger.key, words: tag });
    query(`insert into events (member_id, kind) select '${stranger.id}', 'asked_friend' from generate_series(1, 30)`);
    await refused("slow_down", "befriend", { key: stranger.key, who: ava.id });
  },
  async "a scanned code makes friends right away and dies after 10 minutes"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal"), { code, endsAt } = await ask("scanCode", { key: ava.key });
    assert.ok(Math.abs(Date.parse(endsAt) - Date.now() - 600000) < 5000);
    assert.deepEqual(Object.keys(await ask("whoseCode", { code })).sort(), ["hat", "kind", "name", "ok", "username"]);
    await refused("own_code", "useCode", { key: ava.key, code });
    assert.equal((await ask("useCode", { key: ben.key, code: code.toLowerCase() })).standing, "friends");
    assert.deepEqual((await feed(ava)).friends, [ben.id]);
    query(`update friend_codes set ends_at = now() - interval '1 second' where code = '${code}'`);
    for (const [what, body] of [["useCode", { key: cal.key }], ["whoseCode", {}]]) await refused("unknown_code", what, { ...body, code });
    await refused("unknown_code", "useCode", { key: cal.key, code: "" });
  },
  async "a link only asks, and a new link kills the old one"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal"), { code } = await ask("link", { key: ava.key });
    await ask("findable", { key: ava.key, on: false });
    assert.match(code, /^[A-Z2-9]{8}$/);
    assert.equal((await ask("link", { key: ava.key })).code, code);
    assert.equal((await ask("whoseCode", { code: `${code.slice(0, 4).toLowerCase()}-${code.slice(4)}` })).kind, "link");
    assert.equal((await ask("useCode", { key: ben.key, code })).standing, "asked");
    assert.deepEqual([(await feed(ben)).friends, (await page(ava)).asks.map((a) => a.name)], [[], ["Ben"]]);
    const { code: next } = await ask("link", { key: ava.key, fresh: true });
    assert.notEqual(next, code);
    await refused("unknown_code", "useCode", { key: cal.key, code });
    assert.equal((await ask("useCode", { key: cal.key, code: next })).standing, "asked");
  },
  async "a group is invited friends, and joining makes friends with everybody in it"() {
    const [ava, ben, cal, dee] = await people("Ava", "Ben", "Cal", "Dee");
    await ties(ava, [ben, cal]);
    await tie(cal, dee);
    listen(ben);
    await refused("not_friends", "makeGroup", { key: ava.key, name: "Pals x", who: [ben.id, dee.id] });
    await refused("empty_group", "makeGroup", { key: ava.key, name: "Pals x", who: [] });
    await refused("bad_words", "makeGroup", { key: ava.key, name: "kys", who: [ben.id] });
    const makeId = crypto.randomUUID(), make = () => ask("makeGroup", { key: ava.key, name: "Pals soup", who: [ben.id, cal.id], makeId }), { id } = await make();
    assert.equal((await make()).id, id);
    await settled();
    assert.equal(told(ben, "told_invite"), 1);
    const { invites } = await page(cal);
    assert.deepEqual([invites.length, invites[0].name, invites[0].from, invites[0].people.map((p) => p.name)], [1, "Pals soup", "Ava", ["Ava"]]);
    await refused("unknown_group", "invite", { key: cal.key, group: id, who: [dee.id] });
    await refused("unknown_group", "week", { key: cal.key, group: id });
    for (const { key } of [ben, cal]) await ask("answerInvite", { key, group: id, yes: true });
    assert.deepEqual([(await feed(ben)).friends.sort(), (await feed(ben)).groups[0].members.length], [[ava.id, cal.id].sort(), 3]);
    await ask("invite", { key: cal.key, group: id, who: [dee.id] });
    assert.deepEqual([(await feed(ava)).groups[0].waiting, (await feed(ava)).friends.includes(dee.id)], [[{ id: dee.id, name: "Dee", hat: "classic" }], false]);
    await nowhere(ava, facesOf(dee));
    await nowhere(dee, facesOf(ava));
    await ask("answerInvite", { key: dee.key, group: id, yes: true });
    assert.equal((await feed(dee)).friends.length, 3);
    await refused("unknown_group", "answerInvite", { key: dee.key, group: id, yes: true });
  },
  async "group ids are no way in"() {
    const [ava, ben, eve] = await people("Ava", "Ben", "Eve"), id = await group(ava, [ben], "Pals private");
    await refused("unknown_group", "group", { code: id });
    await refused("unknown_group", "join", { code: id, name: "Eve", hat: "classic", agreed: true }, { closed: picture(), open: picture() });
    for (const [what, more] of [["invite", { who: [] }], ["leaveGroup", {}], ["answerInvite", { yes: true }], ["week", {}]]) await refused("unknown_group", what, { key: eve.key, group: id, ...more });
    assert.equal((await feed(ava)).groups[0].code, null);
  },
  async "somebody who refused you isn't made your friend by a group"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal"), id = await group(ava, [ben], "Pals refused");
    await tie(ava, cal);
    await ask("befriend", { key: cal.key, who: ben.id });
    await ask("letGo", { key: ben.key, who: cal.id });
    await ask("invite", { key: ava.key, group: id, who: [cal.id] });
    await ask("answerInvite", { key: cal.key, group: id, yes: true });
    assert.deepEqual([(await feed(ben)).friends, (await feed(cal)).friends], [[ava.id], [ava.id]]);
    const dish = await cook(ben.key, { name: "Not for Cal" });
    assert.ok(!(await feed(cal)).dishes.some((d) => d.id === dish));
    assert.deepEqual((await raceOf(ben, dish, id)).tableFor, [ava.id]);
  },
  async "a group holds 8, invites included"() {
    const [ava, ...others] = await people("Ava", ..."BCDEFGHI");
    const id = await group(ava, others.slice(0, 6), "Pals full");
    await ties(ava, others.slice(6));
    await refused("group_full", "invite", { key: ava.key, group: id, who: others.slice(6).map((o) => o.id) });
    assert.equal((await feed(ava)).groups[0].waiting.length, 0);
    assert.ok((await ask("invite", { key: ava.key, group: id, who: [others[6].id] })).ok);
    await refused("group_full", "invite", { key: ava.key, group: id, who: [others[7].id] });
    await ask("answerInvite", { key: others[6].key, group: id, yes: false });
    assert.ok((await ask("invite", { key: ava.key, group: id, who: [others[7].id] })).ok);
  },
  async "one dish races in every group, and friends outside never hold it up"() {
    const [ava, ben, cal, dee, eli, fay, out] = await people("Ava", "Ben", "Cal", "Dee", "Eli", "Fay", "Out");
    const one = await group(ava, [ben, cal, dee], "Pals one"), two = await group(ava, [ben, eli, fay], "Pals two");
    await tie(ava, out);
    const dish = await cook(ava.key), bite = ({ key }) => ask("bite", { key, dish });
    assert.deepEqual((await plateOf(ava.key, dish)).races.map((r) => [r.group, r.size, r.ate, r.clean]), [[one, 3, 0, false], [two, 3, 0, false]]);
    assert.deepEqual((await plateOf(out.key, dish)).races, []);
    assert.deepEqual((await bite(out)).won, []);
    for (const who of [cal, dee, eli]) assert.deepEqual((await bite(who)).won, []);
    const { won, clean } = await bite(ben);
    assert.deepEqual([won.map((w) => w.group), won[0].cleanIn >= 1, clean], [[one], true, true]);
    assert.deepEqual([(await raceOf(ava, dish, one)).clean, (await raceOf(ava, dish, two)).clean, (await raceOf(ava, dish, two)).ate], [true, false, 2]);
    assert.deepEqual((await bite(fay)).won.map((w) => w.group), [two]);
    const { groups } = await feed(ava);
    assert.deepEqual(groups.map((g) => g.gold.dish), [dish, dish]);
    assert.ok(!JSON.stringify(await feed(dee)).includes(two));
    assert.equal((await ask("week", { key: fay.key, group: two })).gold.bites.length, 3);
    await refused("unknown_group", "week", { key: fay.key, group: one });
    const seen = await plateOf(dee.key, dish);
    assert.deepEqual([seen.bites.sort(), seen.othersAte], [[ben.id, cal.id, dee.id].sort(), 3]);
    await nowhere(dee, [eli.id, fay.id, out.id, ...facesOf(eli)]);
  },
  async "two last bites for two groups stop each clock once"() {
    const [ava, ben, cal, dee, eli] = await people("Ava", "Ben", "Cal", "Dee", "Eli");
    const one = await group(ava, [ben, cal, dee], "Pals both"), two = await group(ava, [ben, cal, eli], "Pals both too"), dish = await cook(ava.key);
    for (const { key } of [dee, eli]) await ask("bite", { key, dish });
    const last = await Promise.all([ben, cal].map(({ key }) => ask("bite", { key, dish })));
    assert.deepEqual(last.map((b) => b.won.length).sort(), [0, 2]);
    assert.equal(query(`select string_agg(detail, ',' order by detail) from events where kind = 'cleaned_plate' and dish_id = '${dish}'`), [one, two].sort().join(","));
  },
  async "who counts is fixed when you post, and nobody gets stuck"() {
    const [ava, ben, cal, dee, eli] = await people("Ava", "Ben", "Cal", "Dee", "Eli"), id = await group(ava, [ben, cal, dee, eli], "Pals fixed"), dish = await cook(ava.key), late = await person("Late");
    await tie(ava, late);
    await ask("invite", { key: ava.key, group: id, who: [late.id] });
    await ask("answerInvite", { key: late.key, group: id, yes: true });
    const race = () => raceOf(ava, dish, id);
    assert.equal((await race()).size, 4);
    for (const { key } of [late, ben, cal, dee]) await ask("bite", { key, dish });
    assert.equal((await race()).clean, false);
    await ask("letGo", { key: eli.key, who: ava.id });
    assert.deepEqual([(await race()).size, (await race()).clean], [3, true]);
    await ask("leaveGroup", { key: ben.key, group: id });
    assert.deepEqual([(await race()).clean, (await feed(ben)).groups, (await feed(ben)).friends.includes(ava.id)], [true, [], true]);
    const next = await cook(ava.key);
    assert.deepEqual((await raceOf(ava, next, id)).size, 3);
    await ask("leaveGroup", { key: dee.key, group: id });
    assert.deepEqual([(await raceOf(ava, next, id)).size, (await raceOf(ava, next, id)).clean], [2, false]);
    for (const { key } of [cal, late]) await ask("bite", { key, dish: next });
    assert.equal((await raceOf(ava, next, id)).clean, false);
  },
  async "one Devour a day covers every group"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal");
    await group(ava, [cal], "Pals dev one");
    await group(ben, [cal], "Pals dev two");
    const [first, second] = [await cook(ava.key), await cook(ben.key)];
    assert.equal((await ask("bite", { key: cal.key, dish: first, size: "devour" })).size, "devour");
    const next = await ask("bite", { key: cal.key, dish: second, size: "devour" });
    assert.deepEqual([next.size, next.devourLeft], ["chomp", false]);
  },
  async "food's up goes to your groups, or to every friend if you have none"() {
    const [ava, ben, cal, solo] = await people("Ava", "Ben", "Cal", "Solo");
    await group(ava, [ben], "Pals notes");
    await tie(ava, cal);
    await ties(solo, [cal, ben]);
    [ben, cal].forEach(listen);
    await cook(ava.key);
    await settled();
    assert.deepEqual([told(ben, "told_post"), told(cal, "told_post")], [1, 0]);
    await cook(solo.key);
    await settled();
    assert.deepEqual([told(ben, "told_post"), told(cal, "told_post")], [2, 1]);
    await cook(ava.key);
    await settled();
    assert.equal(told(ben, "told_post"), 2);
  },
  async "three sounds go where your face goes and nowhere else"() {
    const [ava, ben, cal, out] = await people("Ava", "Ben", "Cal", "Out"), three = () => ({ ba: sound(), ki: sound(), mo: sound() }), saved = () => JSON.parse(query(`select to_json(sound_files(sounds)) from members where id = '${ava.id}'`));
    await group(ben, [ava, cal], "Pals sounds");
    await tie(ben, out);
    const heard = async (who) => (await feed(who)).members.find((m) => m.id === ava.id)?.sounds, wrong = new File(["hi"], "p.txt", { type: "text/plain" }), long = new File([new Uint8Array(100001)], "l.m4a", { type: "audio/mp4" });
    assert.equal(await heard(ava), null);
    await refused("first_three", "sounds", { key: ava.key }, { ba: sound(), ki: sound() });
    for (const bad of [{ ...three(), mo: wrong }, { ...three(), mo: long }, {}]) assert.equal((await ask("sounds", { key: ava.key }, bad)).error, "bad_file");
    await refused("unknown_chef", "sounds", { key: "NOPE" }, three());
    assert.ok((await ask("sounds", { key: ava.key }, three())).ok);
    const first = saved(), { links } = await feed(cal);
    assert.deepEqual([Object.values(await heard(cal)).sort(), stored(first)], [[...first].sort(), 3]);
    for (const path of first) assert.equal((await fetch(HOST + links[path])).status, 200);
    await cook(ben.key);
    await nowhere(out, first);
    await ask("befriend", { key: out.key, who: ava.id });
    await nowhere(out, first);
    await nowhere(ava, []);
    const { people: found } = await ask("find", { key: out.key, words: query(`select username from members where id = '${ava.id}'`) });
    assert.ok(found.length === 1 && !("sounds" in found[0]));
    await ask("sounds", { key: ava.key }, three());
    const second = saved();
    assert.deepEqual([stored(first), stored(second)], [0, 3]);
    query(`update storage.objects set created_at = now() - interval '2 days' where name in ('${second.join("','")}')`);
    admin("loose", "--yes");
    assert.equal(stored(second), 3);
    assert.ok((await ask("report", { key: cal.key, about: "chef", who: ava.id })).ok);
    assert.equal(query(`select cardinality(more) from reports where who = '${ava.id}'`), "3");
    query(`delete from reports where who = '${ava.id}'`);
    admin("silence", ava.id);
    assert.equal(stored(second), 3);
    admin("silence", ava.id, "--yes");
    assert.deepEqual([await heard(cal), stored(second)], [null, 0]);
    await ask("sounds", { key: ava.key }, three());
    const third = saved();
    await ask("block", { key: ava.key, who: cal.id });
    await nowhere(cal, third);
    for (let i = 0; i < 2; i++) assert.ok((await ask("sounds", { key: ava.key, none: true })).ok);
    assert.deepEqual([await heard(ava), stored(third)], [null, 0]);
    await ask("sounds", { key: ava.key }, three());
    const last = saved();
    await ask("leave", { key: ava.key });
    assert.equal(stored(last), 0);
  },
  async "up to 8 sounds, changed one at a time, and a squeak friends hear"() {
    const [ava, ben] = await people("Ava", "Ben"), first = () => ({ ba: sound(), ki: sound(), mo: sound() }), say = (body, files) => ask("sounds", { key: ava.key, ...body }, files);
    await tie(ava, ben);
    const heard = async () => (await feed(ben)).members.find((m) => m.id === ava.id), names = async () => Object.keys((await heard()).sounds || {}).sort().join(" ");
    assert.equal((await heard()).squeak, 45);
    for (const early of [{ wee: sound() }, { ba: sound() }]) assert.equal((await say({}, early)).error, "first_three");
    assert.ok((await say({}, first())).ok);
    const core = (await heard()).sounds;
    await Promise.all(["wee", "nom", "yah", "boo", "pip"].map((name) => say({}, { [name]: sound() })));
    assert.equal(await names(), "ba boo ki mo nom pip wee yah");
    const full = (await heard()).sounds;
    assert.deepEqual([full.ba, full.ki, full.mo], [core.ba, core.ki, core.mo]);
    assert.ok((await say({}, { wee: sound() })).ok);
    assert.ok((await say({ drop: ["nom"] })).ok);
    assert.ok((await say({ drop: ["nom", "pip"] }, { ki: sound() })).ok);
    assert.equal(await names(), "ba boo ki mo wee yah");
    const now = (await heard()).sounds;
    assert.deepEqual([stored([full.wee, full.nom, full.pip, full.ki]), stored(Object.values(now)), now.ba === core.ba], [0, 6, true]);
    assert.equal((await say({ drop: ["mo"] })).error, "first_three");
    for (const [body, more] of [[{ drop: ["zap"] }], [{ drop: "wee" }], [{}, { zap: sound() }]]) assert.equal((await say(body, more)).error, "bad_sound");
    assert.deepEqual((await heard()).sounds, now);
    for (const bad of [-1, 101, 4.5, "60", null]) await refused("bad_squeak", "squeak", { key: ava.key, squeak: bad });
    for (const good of [0, 100, 72]) assert.ok((await ask("squeak", { key: ava.key, squeak: good })).ok);
    assert.ok((await say({ none: true })).ok);
    assert.deepEqual([(await heard()).squeak, (await heard()).sounds], [72, null]);
    assert.equal(stored(Object.values(now)), 0);
  },
  async "a comment can be eaten once, spat out, and only by people who can see it"() {
    const [ava, ben, cal, dan, out] = await people("Ava", "Ben", "Cal", "Dan", "Out");
    await group(ava, [ben, cal, dan], "Pals eaten");
    await tie(ben, out);
    const { id: dish } = await ask("post", { key: ava.key, name: "Pie", source: "cooked", storyKind: "typed", storyWords: "made it myself" }, { photo: picture() });
    const talk = async () => {
      await ask("review", { key: ben.key, dish, kind: "typed", words: "so good" });
      await ask("comeback", { key: ava.key, dish, review: ben.id, kind: "typed", words: "you asked" });
    };
    await talk();
    const lines = async (who) => { const { story, reviews: [r] } = await plateOf(who.key, dish); return [story, r, r?.comebacks[0]].map((l) => l && [l.eaten, l.iAte]); };
    const reply = async () => (await plateOf(ava.key, dish)).reviews[0].comebacks[0].id;
    const review = { about: "review", dish, who: ben.id }, story = { about: "story", dish }, comeback = { about: "comeback", dish, comeback: await reply() }, eat = (who, line, on = true) => ask("eat", { key: who.key, ...line, on });
    assert.deepEqual(await lines(cal), [[0, false], [0, false], [0, false]]);
    await Promise.all([1, 2, 3].map(() => eat(cal, review)));
    assert.deepEqual(await eat(cal, story), { ok: true, eaten: 1, iAte: true });
    await eat(cal, comeback);
    await eat(ben, comeback);
    await eat(ava, review);
    assert.deepEqual([await lines(cal), await lines(ava), await lines(dan)], [[[1, true], [2, true], [2, true]], [[1, false], [2, true], [2, false]], [[1, false], [2, false], [2, false]]]);
    for (const [who, line] of [[ava, story], [ava, comeback], [ben, review]]) assert.equal((await eat(who, line)).error, "own_line");
    for (const line of [review, story, comeback]) assert.equal((await eat(out, line)).error, "unknown_dish");
    const other = await cook(ava.key);
    for (const line of [{ about: "story", dish: other }, { ...comeback, dish: other }, { ...review, who: cal.id }, { about: "dish", dish }, { about: "comeback", dish }]) assert.equal((await eat(dan, line)).error, "unknown_thing");
    const { version } = await feed(dan);
    assert.deepEqual(await eat(cal, story, false), { ok: true, eaten: 0, iAte: false });
    assert.ok((await eat(cal, story, false)).ok);
    assert.ok(!(await ask("feed", { key: dan.key, have: version })).same);
    await ask("hide", { key: dan.key, about: "chef", who: cal.id });
    assert.deepEqual(await lines(dan), [[0, false], [1, false], [1, false]]);
    await ask("hide", { key: dan.key, about: "comeback", dish, comeback: comeback.comeback });
    assert.equal((await eat(dan, comeback)).error, "unknown_thing");
    await ask("hide", { key: dan.key, about: "review", dish, who: ben.id });
    assert.equal((await eat(dan, review)).error, "unknown_thing");
    await ask("block", { key: ben.key, who: cal.id });
    assert.deepEqual([(await lines(ben))[1], (await lines(ava))[1], (await eat(cal, review)).error], [[1, false], [2, true], "unknown_thing"]);
    assert.equal((await eat(cal, comeback)).error, "unknown_thing");
    await talk();
    assert.deepEqual((await lines(ava)).slice(1), [[0, false], [0, false]]);
    assert.equal((await eat(ava, comeback)).error, "unknown_thing");
    const fresh = { about: "comeback", dish, comeback: await reply() };
    await eat(ben, fresh);
    await eat(ben, story);
    assert.deepEqual([(await ask("past", { key: ava.key })).dishes.find((d) => d.id === dish).story.eaten], [1]);
    await ask("leave", { key: ben.key });
    assert.equal((await lines(ava))[0][0], 0);
    await ask("unpost", { key: ava.key, dish });
    assert.equal(query(`select count(*) from eaten_lines where dish_id = '${dish}'`), "0");
  },
  async "strangers on a friend's dish are only a number, in reviews, comebacks and reports too"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal");
    await ties(ava, [ben, cal]);
    const dish = await cook(ava.key);
    await ask("bite", { key: ben.key, dish });
    await ask("review", { key: ben.key, dish, kind: "voice", words: "ben said this", levels: [1] }, { recording: sound() });
    await ask("comeback", { key: ava.key, dish, review: ben.id, kind: "typed", words: "ava said this" });
    const comeback = (await plateOf(ava.key, dish)).reviews[0].comebacks[0].id, recording = query(`select recording from reviews where dish_id = '${dish}'`);
    await nowhere(cal, [ben.id, "ben said this", "ava said this", recording, ...facesOf(ben)]);
    assert.equal((await plateOf(cal.key, dish)).othersAte, 1);
    await refused("unknown_review", "comeback", { key: cal.key, dish, review: ben.id, kind: "typed", words: "who are you" });
    for (const [about, more] of [["review", { who: ben.id }], ["comeback", { comeback }], ["chef", { who: ben.id }]]) for (const what of ["report", "hide"]) await refused("unknown_thing", what, { key: cal.key, about, dish, ...more });
  },
  async "a taped photo of people stays with people who share a group with the cook"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal");
    await group(ava, [ben], "Pals photo");
    await tie(ava, cal);
    const { id: dish } = await ask("post", { key: ava.key, source: "cooked", setting: [{ kind: "photo", caption: "us four", x: 0, y: 0, turn: 0 }, { kind: "place", name: "Home", x: 0, y: 0, turn: 0 }] }, { photo: picture(), taped: picture() });
    assert.deepEqual([(await plateOf(ben.key, dish)).setting.length, (await plateOf(cal.key, dish)).setting.map((t) => t.kind)], [2, ["place"]]);
    await nowhere(cal, ["us four", query(`select setting -> 0 ->> 'photo' from dishes where id = '${dish}'`)]);
    await refused("unknown_thing", "report", { key: cal.key, about: "photo", dish });
  },
  async "awards count only the group's own people and plates"() {
    const [ava, ben, cal, out] = await people("Ava", "Ben", "Cal", "Out"), id = await group(ava, [ben, cal], "Pals awards");
    await tie(ava, out);
    const dish = await cook(ava.key);
    await ask("bite", { key: out.key, dish, size: "devour" });
    await ask("bite", { key: ben.key, dish });
    const week = await ask("week", { key: cal.key, group: id });
    assert.deepEqual([week.firstBite, week.mostDevoured], [{ who: ben.id, count: 1 }, null]);
    await ask("letGo", { key: cal.key, who: ava.id });
    await ask("bite", { key: ben.key, dish });
    assert.ok(!JSON.stringify(await ask("week", { key: cal.key, group: id })).includes(dish));
  },
  async "you can report somebody who asks you, before you say yes"() {
    const [ava, ben, cal] = await people("Ava", "Ben", "Cal");
    await refused("unknown_thing", "report", { key: ava.key, about: "chef", who: ben.id });
    await ask("befriend", { key: ben.key, who: ava.id });
    assert.ok((await ask("report", { key: ava.key, about: "chef", who: ben.id })).ok);
    assert.equal(query(`select group_code is null from reports where who = '${ben.id}'`), "t");
    assert.match(admin("reports"), new RegExp(`Ava reported a chef by Ben \\(${ben.id}\\)\n`));
    query(`delete from reports where who = '${ben.id}'`);
    await refused("unknown_thing", "report", { key: cal.key, about: "chef", who: ben.id });
  },
  async "the feed comes in pages"() {
    const [ava, ben] = await people("Ava", "Ben");
    await tie(ava, ben);
    query(`insert into dishes (member_id, name, source, photo, created_at) select '${ava.id}', 'Pals ' || i, 'cooked', 'none', now() - i * interval '1 minute' from generate_series(1, 35) i`);
    const first = await feed(ben), next = await ask("feed", { key: ben.key, before: first.dishes.at(-1).at });
    assert.deepEqual([first.dishes.length, first.more, next.dishes.length, next.more, next.dishes[0].name], [30, true, 5, false, "Pals 31"]);
    const older = { key: ben.key, before: first.dishes.at(-1).at, have: next.version };
    await tie(ben, await person("New"));
    assert.deepEqual([(await ask("feed", older)).same, (await ask("feed", { key: ben.key, have: first.version })).same], [true, undefined]);
    query(`update dishes set name = 'Renamed' where member_id = '${ava.id}' and name = 'Pals 33'`);
    assert.equal((await ask("feed", older)).same, undefined);
    await refused("bad_time", "feed", { key: ben.key, before: "soon" });
    query(`insert into events (member_id, kind) select '${ava.id}', 'posted' from generate_series(1, 30)`);
    assert.equal((await ask("post", { key: ava.key, source: "cooked" }, { photo: picture() })).error, "slow_down");
  },
  async "leaving takes you off every list, table and empty group"() {
    const [ava, ben, cal, dee, eli] = await people("Ava", "Ben", "Cal", "Dee", "Eli"), id = await group(ava, [ben, cal, dee, eli], "Pals leave"), pair = await group(eli, [], "Pals none").catch(() => null), dish = await cook(ava.key), faces = facesOf(eli);
    assert.equal(pair, null);
    for (const { key } of [ben, cal, dee]) await ask("bite", { key, dish });
    assert.equal((await raceOf(ava, dish, id)).clean, false);
    await ask("leave", { key: eli.key });
    assert.deepEqual([(await raceOf(ava, dish, id)).clean, (await feed(ava)).friends.length, (await feed(ava)).groups[0].members.length, stored(faces)], [true, 3, 4, 0]);
    for (const { key } of [ava, ben, cal, dee]) await ask("leave", { key });
    assert.equal(query(`select count(*) from groups where code = '${id}'`), "0");
  },
  async "somebody in a code group can also make friends outside it"() {
    const code = query("select add_group('Pals code', 'anything')"), [ann, bo] = await Promise.all([join(code, "Ann"), join(code, "Bo")]), cal = await person("Cal"), annId = await idOf(ann);
    assert.deepEqual((await ask("feed", { key: ann })).friends, [await idOf(bo)]);
    assert.ok((await ask("username", { key: ann, username: handle() })).ok);
    await ask("befriend", { key: cal.key, who: annId });
    assert.equal((await ask("befriend", { key: ann, who: cal.id })).standing, "friends");
    const dish = await cook(ann);
    assert.ok(await plateOf(cal.key, dish));
    assert.ok(!(await feed(cal)).members.some((m) => m.name === "Bo"));
    await refused("unknown_dish", "bite", { key: cal.key, dish: await cook(bo) });
  }
};

query("update settings set most_joins_an_hour = 100000, most_knocks_an_hour = 100000");
await run(checks, "Pals");
