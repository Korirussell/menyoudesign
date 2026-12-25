import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const API = process.env.KITCHEN || "http://127.0.0.1:54321/functions/v1/api";
const HOST = new URL(API).origin;
const STACK = "http://127.0.0.1:54321";
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const query = (text) => execFileSync("psql", [DB, "-Atqc", text], { encoding: "utf8" }).trim();
const SECRET = process.env.SUPABASE_SECRET_KEY || execFileSync("docker", ["exec", "supabase_edge_runtime_menyou-friend-test", "printenv", "SUPABASE_SERVICE_ROLE_KEY"], { encoding: "utf8" }).trim();
const admin = (...words) => execFileSync("node", [new URL("kitchen-admin.mjs", import.meta.url).pathname, ...words], { encoding: "utf8", env: { ...process.env, SUPABASE_URL: STACK, SUPABASE_SECRET_KEY: SECRET } });
const picture = () => new File([new Uint8Array([255, 216, 255])], "p.jpg", { type: "image/jpeg" });
const sound = () => new File([new Uint8Array([1, 2, 3])], "r.m4a", { type: "audio/mp4" });

async function ask(what, body = {}, files = {}) {
  const form = new FormData();
  form.set("ask", JSON.stringify({ do: what, ...body }));
  for (const [name, file] of Object.entries(files)) form.set(name, file);
  const res = await fetch(API, { method: "POST", body: form });
  return { ok: res.ok, ...(await res.json()) };
}
const refused = async (reason, ...args) => assert.equal((await ask(...args)).error, reason);
const join = (code, name) => ask("join", { code, name, hat: "classic", agreed: true }, { closed: picture(), open: picture() }).then((r) => (assert.ok(r.key, JSON.stringify(r)), r.key));
const stored = (paths) => Number(query(`select count(*) from storage.objects where bucket_id = 'kitchen' and name in (${paths.map((p) => `'${p}'`)})`));
const zoneAt = (hour) => { const ahead = ((hour - new Date().getUTCHours() + 36) % 24) - 12; return `Etc/GMT${ahead > 0 ? "-" : "+"}${Math.abs(ahead)}`; };
const room = (name, hour = 13) => query(`select add_group('${name}', 'anything', time_zone => '${zoneAt(hour)}')`);
const crowd = (code, size) => Promise.all(Array.from({ length: size }, (_, i) => join(code, "Chef " + i)));
const cook = async (key, more = {}) => (await ask("post", { key, name: "Pie", source: "cooked", ...more }, { photo: picture() })).id;
const idOf = async (key) => (await ask("feed", { key })).me;
const plateOf = async (key, id) => (await ask("feed", { key })).dishes.find((d) => d.id === id);
const files = () => Number(query("select count(*) from storage.objects where bucket_id = 'kitchen'"));

const checks = {
  async "a group shares dishes, chomps and reviews"() {
    const code = query("select add_group('Check A', 'anything')");
    const [ana, ben] = await Promise.all([join(code, "Ana"), join(code.toLowerCase(), "Ben")]);
    const { id } = await ask("post", { key: ana, name: "Ramen", source: "dorm" }, { photo: picture() });
    await Promise.all([ask("bite", { key: ben, dish: id }), ask("bite", { key: ben, dish: id })]);
    await ask("review", { key: ben, dish: id, kind: "typed", words: "so spicy" });
    await ask("review", { key: ben, dish: id, kind: "voice", levels: [0.2, 0.8] }, { recording: sound() });
    await refused("own_dish", "review", { key: ana, dish: id, kind: "typed", words: "i love me" });
    const feed = await ask("feed", { key: ana }), [dish] = feed.dishes;
    assert.deepEqual([feed.members.length, dish.name, dish.daysAgo, dish.bites.length, dish.reviews.length], [2, "Ramen", 0, 1, 1]);
    assert.deepEqual(dish.reviews[0].levels, [0.2, 0.8]);
    assert.equal((await fetch(HOST + feed.links[dish.photo])).status, 200);
    assert.notEqual((await fetch(`${HOST}/storage/v1/object/public/kitchen/${dish.photo}`)).status, 200);
  },
  async "another group can't see or touch it"() {
    const [one, two] = [query("select add_group('Check B', 'anything')"), query("select add_group('Check C', 'anything')")];
    const [ana, cal] = await Promise.all([join(one, "Ana"), join(two, "Cal")]);
    const { id } = await ask("post", { key: ana, source: "cooked" }, { photo: picture() });
    assert.equal((await ask("feed", { key: cal })).dishes.length, 0);
    await refused("unknown_dish", "bite", { key: cal, dish: id });
    await refused("unknown_dish", "review", { key: cal, dish: id, kind: "typed", words: "sneaky" });
    await refused("unknown_dish", "note", { key: cal, dish: id, kind: "played" });
    await ask("unpost", { key: cal, dish: id });
    assert.equal((await ask("feed", { key: ana })).dishes.length, 1);
  },
  async "past dishes are only your own, and stay after the feed drops them"() {
    const code = query("select add_group('Check F', 'anything')"), [hal, ivy] = await Promise.all([join(code, "Hal"), join(code, "Ivy")]);
    const { id } = await ask("post", { key: hal, name: "Old stew", source: "cooked" }, { photo: picture() });
    await ask("post", { key: ivy, name: "Not Hal's", source: "takeout" }, { photo: picture() });
    query(`update dishes set created_at = now() - interval '20 days' where id = '${id}'`);
    assert.deepEqual((await ask("feed", { key: ivy })).dishes.map((d) => d.name), ["Not Hal's"]);
    const { dishes, links } = await ask("past", { key: hal });
    for (const kind of ["looked_back", "searched", "invited"]) assert.ok((await ask("note", { key: hal, kind })).ok);
    assert.deepEqual(dishes.map((d) => [d.name, d.daysAgo]), [["Old stew", 20]]);
    assert.equal((await fetch(HOST + links[dishes[0].photo])).status, 200);
    await refused("unknown_chef", "past", { key: "NOPE" });
  },
  async "the rules hold"() {
    const code = query("select add_group('Check D', 'cooking')"), key = await join(code, "Dee");
    await refused("unknown_group", "group", { code: "NOPE22" });
    await refused("unknown_chef", "feed", { key: "NOPE" });
    await refused("must_agree", "join", { code, name: "Eve", hat: "classic" }, { closed: picture(), open: picture() });
    await refused("bad_file", "post", { key, source: "cooked" });
    await refused("cooking_only", "post", { key, source: "takeout" }, { photo: picture() });
    for (let i = 0; i < 4; i++) assert.ok((await ask("post", { key, source: "cooked" }, { photo: picture() })).id);
  },
  async "joining twice with one ID makes one chef, even in a full group"() {
    const code = query("select add_group('Check J', 'anything')"), joinId = crypto.randomUUID();
    const knock = (name, id = joinId) => ask("join", { code, name, hat: "classic", agreed: true, joinId: id }, { closed: picture(), open: picture() });
    const faces = () => JSON.parse(query(`select json_build_array(face_closed, face_open) from members where join_id = '${joinId}'`));
    const [first, second] = await Promise.all([knock("Jo"), knock("Jo")]);
    assert.ok(first.key);
    assert.equal(first.key, second.key);
    for (let i = 0; i < 7; i++) assert.ok(await join(code, "Friend " + i));
    const old = faces();
    assert.equal((await knock("Joey")).key, first.key);
    assert.deepEqual([stored(old), stored(faces())], [0, 2]);
    assert.equal((await knock("Late", crypto.randomUUID())).error, "group_full");
    assert.equal((await knock("Odd", "not-an-id")).error, "bad_id");
    const { members } = await ask("feed", { key: first.key });
    assert.deepEqual([members.length, members.filter((m) => m.name.startsWith("Jo")).map((m) => m.name)], [8, ["Joey"]]);
    assert.equal(query(`select count(*) from events e join members m on m.id = e.member_id where m.join_id = '${joinId}' and e.kind = 'joined'`), "1");
  },
  async "a join ID only opens its own group"() {
    const [one, two] = [query("select add_group('Check K', 'anything')"), query("select add_group('Check L', 'anything')")], joinId = crypto.randomUUID();
    const [here, there] = await Promise.all([one, two].map((code) => ask("join", { code, name: "Kit", hat: "classic", agreed: true, joinId }, { closed: picture(), open: picture() })));
    assert.ok(here.key && there.key);
    assert.notEqual(here.key, there.key);
  },
  async "posting twice with one ID makes one dish"() {
    const code = query("select add_group('Check M', 'cooking')"), [mia, ned] = await Promise.all([join(code, "Mia"), join(code, "Ned")]), postId = crypto.randomUUID();
    const serve = (key, name, more = {}) => ask("post", { key, name, source: "cooked", plate: "foil", postId, ...more }, { photo: picture() });
    const [first, second] = await Promise.all([serve(mia, "Soup"), serve(mia, "Soup")]);
    assert.ok(first.id);
    assert.equal(first.id, second.id);
    await ask("bite", { key: ned, dish: first.id });
    const before = (await ask("feed", { key: ned })).dishes[0].photo;
    assert.equal((await serve(mia, "Better soup", { plate: "diner" })).id, first.id);
    const { dishes } = await ask("feed", { key: ned });
    assert.deepEqual([dishes.length, dishes[0].name, dishes[0].plate, dishes[0].bites.length], [1, "Better soup", "diner", 1]);
    assert.deepEqual([stored([before]), stored([dishes[0].photo])], [0, 1]);
    assert.equal(query(`select count(*) from events where kind = 'posted' and dish_id = '${first.id}'`), "1");
    await refused("cooking_only", "post", { key: mia, source: "takeout", postId }, { photo: picture() });
    await refused("bad_id", "post", { key: mia, source: "cooked", postId: "nope" }, { photo: picture() });
    assert.equal(stored([dishes[0].photo]), 1);
    assert.notEqual((await serve(ned, "Ned's soup")).id, first.id);
  },
  async "a cook's story and table travel with the dish, and its recording goes when the dish does"() {
    const code = query("select add_group('Check Y', 'cooking')"), [lou, max] = await Promise.all([join(code, "Lou"), join(code, "Max")]), postId = crypto.randomUUID();
    const serve = (more, files) => ask("post", { key: lou, name: "Pho", source: "cooked", ...more }, { photo: picture(), ...files }), plate = async (id) => (await ask("feed", { key: max })).dishes.find((d) => d.id === id);
    const place = { kind: "place", x: 0.9, y: 0.5, turn: 9, name: "Mum's place" }, spoken = { postId, setting: [place], storyKind: "voice", storyWords: "six hours of broth ".repeat(8), storyLevels: [0.5] };
    const { id } = await serve(spoken, { story: sound() }), first = await plate(id);
    assert.deepEqual([first.setting, first.story.kind, first.story.words, first.story.levels], [[place], "voice", spoken.storyWords.trim(), [0.5]]);
    for (const [key, what] of [[max, "feed"], [lou, "past"]]) assert.equal((await fetch(HOST + (await ask(what, { key })).links[first.story.recording])).status, 200);
    await serve(spoken, { story: sound() });
    const second = await plate(id);
    assert.deepEqual([stored([first.story.recording, first.photo]), stored([second.story.recording, second.photo])], [0, 2]);
    await serve({ postId, storyKind: "typed", storyWords: "x".repeat(100) });
    assert.deepEqual([(await plate(id)).story, (await plate(id)).setting, stored([second.story.recording])], [{ kind: "typed", words: "x".repeat(90), recording: null, levels: null }, [], 0]);
    const quiet = await serve({});
    assert.deepEqual([(await plate(quiet.id)).story, (await plate(quiet.id)).setting], [null, []]);
    const told = await serve({ ...spoken, postId: null }, { story: sound() }), { recording } = (await plate(told.id)).story;
    assert.ok((await ask("report", { key: max, about: "dish", dish: told.id })).ok);
    assert.equal(await plate(told.id), undefined);
    assert.equal(query(`select words || '|' || more[1] from reports where dish = '${told.id}'`), `Pho / Mum's place / ${spoken.storyWords.trim()}|${recording}`);
    assert.equal(admin("reports").split(`(${(await ask("feed", { key: lou })).me})`)[1].split("\n").filter((line) => line.startsWith("  http")).length >= 2, true);
    await ask("unpost", { key: lou, dish: told.id });
    assert.equal(stored([recording]), 0);
    const last = await serve({ ...spoken, postId: null }, { story: sound() }), kept = (await plate(last.id)).story.recording;
    query(`update storage.objects set created_at = now() - interval '2 days' where name = '${kept}'`);
    admin("loose", "--yes");
    assert.equal(stored([kept]), 1);
    await ask("leave", { key: lou });
    assert.equal(stored([kept]), 0);
    query(`delete from reports where group_code = '${code}'`);
  },
  async "a set table keeps its drink and group photo, and the photo can come down alone"() {
    const code = query("select add_group('Check AA', 'anything')"), [pia, rex, sol] = await Promise.all([join(code, "Pia"), join(code, "Rex"), join(code, "Sol")]), postId = crypto.randomUUID(), at = { x: 0.1, y: 0.2, turn: -9 };
    const setting = [{ kind: "drink", ...at }, { kind: "receipt", total: "$18.50", from: "Kizuna", card: "4821", ...at }, { kind: "place", name: "Kizuna Ramen", ...at }, { kind: "photo", caption: "we ordered two", ...at }];
    const serve = () => ask("post", { key: pia, name: "Ramen", source: "takeout", postId, setting }, { photo: picture(), drink: picture(), taped: picture() });
    const { id: dish } = await serve(), table = async (key) => (await ask("feed", { key })).dishes[0].setting, kinds = async (key) => (await table(key)).map((t) => t.kind).join(" "), shots = async () => (await table(pia)).filter((t) => t.photo).map((t) => t.photo);
    const [drink, receipt, place, photo] = await table(rex), { links } = await ask("feed", { key: rex });
    assert.deepEqual([receipt, place, photo.caption], [{ kind: "receipt", total: "$18.50", from: "Kizuna", ...at }, setting[2], "we ordered two"]);
    for (const shown of [drink, photo]) assert.equal((await fetch(HOST + links[shown.photo])).status, 200);
    assert.equal((await serve()).id, dish);
    const now = await shots();
    assert.deepEqual([stored([drink.photo, photo.photo]), stored(now)], [0, 2]);
    await refused("unknown_thing", "hide", { key: pia, about: "photo", dish });
    assert.ok((await ask("report", { key: rex, about: "photo", dish })).ok);
    assert.deepEqual([await kinds(rex), await kinds(sol)], ["drink receipt place", "drink receipt place photo"]);
    assert.ok((await ask("report", { key: sol, about: "dish", dish })).ok);
    assert.equal(query(`select words || '|' || cardinality(more) from reports where dish = '${dish}' and about = 'dish'`), "Ramen / Kizuna $18.50 / Kizuna Ramen / we ordered two|2");
    query(`update storage.objects set created_at = now() - interval '2 days' where name in ('${now.join("','")}')`);
    admin("loose", "--yes");
    assert.equal(stored(now), 2);
    await ask("untape", { key: rex, dish });
    assert.equal(await kinds(pia), "drink receipt place photo");
    admin("takedown", query(`select id from reports where dish = '${dish}' and about = 'photo'`), "--yes");
    assert.deepEqual([await kinds(pia), stored([now[0]]), stored([now[1]])], ["drink receipt place", 1, 0]);
    await refused("unknown_thing", "report", { key: rex, about: "photo", dish });
    await serve();
    const again = await shots();
    for (let i = 0; i < 2; i++) assert.ok((await ask("untape", { key: pia, dish })).ok);
    assert.deepEqual([await kinds(pia), stored(again)], ["drink receipt place", 1]);
    await ask("unpost", { key: pia, dish });
    assert.equal(stored(again), 0);
    await serve();
    const last = await shots();
    await ask("leave", { key: pia });
    assert.equal(stored(last), 0);
    query(`delete from reports where group_code = '${code}'`);
  },
  async "a bad story or table is refused and leaves nothing behind"() {
    const code = query("select add_group('Check Z', 'anything')"), key = await join(code, "Ola"), size = 600000 + Math.floor(Math.random() * 90000);
    const photo = new File([new Uint8Array(size)], "p.png", { type: "image/png" }), voice = { storyKind: "voice", storyLevels: [1] };
    const serve = (more, files) => ask("post", { key, source: "takeout", ...more }, { photo, ...files }).then((r) => r.error);
    assert.equal(await serve(voice), "bad_file");
    assert.equal(await serve(voice, { story: picture() }), "bad_file");
    assert.equal(await serve({ ...voice, storyLevels: [2] }, { story: sound() }), "bad_levels");
    assert.equal(await serve({ ...voice, storyWords: "kys" }, { story: sound() }), "bad_words");
    assert.equal(await serve({ storyKind: "typed", storyWords: "kys" }), "bad_words");
    const at = { x: 0.5, y: 0.5, turn: 0 }, place = { kind: "place", name: "Nonna's", ...at };
    for (const words of [{ ...place, name: "kys" }, { kind: "receipt", total: "$9", from: "kys", ...at }, { kind: "photo", caption: "kys", ...at }]) assert.equal(await serve({ setting: [words] }), "bad_words");
    for (const setting of ["mess", [null], [place, place], [{ ...place, x: "left" }], [{ kind: "place", ...at }], [{ kind: "receipt", ...at }], [{ kind: "candle", ...at }], [{ kind: "constructor", ...at }]]) assert.equal(await serve({ setting }), "bad_setting", JSON.stringify(setting));
    assert.equal(await serve({ setting: [{ kind: "drink", ...at }, { kind: "photo", ...at }] }, { drink: photo }), "bad_file");
    assert.equal(await serve({ storyKind: "typed" }), "too_short");
    assert.equal(await serve({ storyKind: "sung" }), "bad_story");
    assert.equal(query(`select count(*) from storage.objects where bucket_id = 'kitchen' and (metadata->>'size')::int = ${size}`), "0");
  },
  async "bites have sizes, and cooks swat once"() {
    const code = query("select add_group('Check G', 'anything')"), [ana, ben, cal] = await Promise.all([join(code, "Ana"), join(code, "Ben"), join(code, "Cal")]);
    const { id } = await ask("post", { key: ana, name: "Pie", source: "cooked", plate: "foil" }, { photo: picture() });
    const benId = (await ask("feed", { key: ben })).me;
    await refused("bad_bite", "bite", { key: ben, dish: id, size: "inhale" });
    await ask("bite", { key: ben, dish: id, size: "devour" });
    await ask("bite", { key: cal, dish: id });
    await refused("unknown_dish", "swat", { key: cal, dish: id, who: benId });
    for (let i = 0; i < 2; i++) assert.ok((await ask("swat", { key: ana, dish: id, who: benId })).ok);
    const [dish] = (await ask("feed", { key: ana })).dishes;
    assert.deepEqual([dish.plate, dish.bites.length, dish.biteSizes[benId], dish.swatted], ["foil", 2, "devour", [benId]]);
    assert.equal(query(`select count(*) from events where kind = 'swatted' and dish_id = '${id}'`), "1");
  },
  async "a plate is clean once everyone chomps, with at least 3 people besides the cook"() {
    for (const [size, noted] of [[2, "0"], [3, "0"], [4, "1"], [8, "1"]]) {
      const code = query(`select add_group('Check W${size}', 'anything')`), [cook, ...eaters] = await Promise.all(Array.from({ length: size }, (_, i) => join(code, "Chef " + i)));
      const { id } = await ask("post", { key: cook, source: "cooked" }, { photo: picture() }), cleaned = () => query(`select count(*) from events where kind = 'cleaned_plate' and dish_id = '${id}'`);
      for (const key of eaters.slice(1)) await ask("bite", { key, dish: id });
      assert.equal(cleaned(), "0");
      for (let i = 0; i < 2; i++) await ask("bite", { key: eaters[0], dish: id });
      assert.equal(cleaned(), noted, `${size} people`);
    }
  },
  async "only the cook garnishes, with stickers that make sense"() {
    const code = query("select add_group('Check H', 'anything')"), [ana, ben] = await Promise.all([join(code, "Ana"), join(code, "Ben")]);
    await refused("bad_plate", "post", { key: ana, source: "cooked", plate: "gold" }, { photo: picture() });
    const { id } = await ask("post", { key: ana, source: "cooked" }, { photo: picture() }), stickers = [{ id: "fire", x: 0.5, y: 0.2, turn: 10 }];
    await refused("bad_stickers", "garnish", { key: ana, dish: id, stickers: [{ id: "<b>", x: 0, y: 0, turn: 0 }] });
    await refused("unknown_dish", "garnish", { key: ben, dish: id, stickers });
    await ask("garnish", { key: ana, dish: id, stickers });
    assert.deepEqual((await ask("feed", { key: ben })).dishes[0].stickers, stickers);
  },
  async "comebacks take turns, and a new review clears them"() {
    const code = query("select add_group('Check I', 'anything')"), [ana, ben] = await Promise.all([join(code, "Ana"), join(code, "Ben")]);
    const { id } = await ask("post", { key: ana, source: "cooked" }, { photo: picture() }), benId = (await ask("feed", { key: ben })).me, on = { dish: id, review: benId };
    const thread = async () => (await ask("feed", { key: ana })).dishes[0].reviews[0].comebacks;
    await refused("unknown_review", "comeback", { key: ana, ...on, kind: "typed", words: "rude" });
    await ask("review", { key: ben, dish: id, kind: "typed", words: "dry" });
    await refused("your_turn_is_over", "comeback", { key: ben, ...on, kind: "typed", words: "me again" });
    await ask("comeback", { key: ana, ...on, kind: "typed", words: "rude" });
    await ask("comeback", { key: ana, ...on, kind: "voice", levels: [1] }, { recording: sound() });
    await ask("comeback", { key: ben, ...on, kind: "typed", words: "still dry" });
    const [voice, typed, ...rest] = await thread();
    assert.deepEqual([voice.kind, typed.words, rest.length], ["voice", "still dry", 0]);
    assert.equal((await fetch(HOST + (await ask("feed", { key: ana })).links[voice.recording])).status, 200);
    await ask("uncomeback", { key: ana, comeback: typed.id });
    assert.equal((await thread()).length, 2);
    await ask("uncomeback", { key: ben, comeback: typed.id });
    assert.equal((await thread()).length, 1);
    await ask("review", { key: ben, dish: id, kind: "typed", words: "ok it's good" });
    assert.deepEqual([(await thread()).length, query(`select count(*) from storage.objects where name = '${voice.recording}'`)], [0, "0"]);
  },
  async "nobody gets in with the public key"() {
    const open = query("select count(*) from information_schema.role_table_grants where grantee in ('anon', 'authenticated') and table_schema = 'public'");
    const runs = query("select count(*) from pg_proc p where pronamespace = 'public'::regnamespace and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))");
    const bare = query("select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
    assert.deepEqual([open, runs, bare], ["0", "0", "0"]);
  },
  async "leaving deletes every photo, recording and row"() {
    const code = query("select add_group('Check E', 'anything')"), [fay, gus] = await Promise.all([join(code, "Fay"), join(code, "Gus")]);
    const mine = (await ask("post", { key: fay, source: "cooked" }, { photo: picture() })).id, theirs = (await ask("post", { key: gus, source: "cooked" }, { photo: picture() })).id;
    await ask("review", { key: gus, dish: mine, kind: "voice", levels: [1] }, { recording: sound() });
    await ask("review", { key: fay, dish: theirs, kind: "voice", levels: [1] }, { recording: sound() });
    const paths = JSON.parse(query(`select to_json(files_of(id)) from members where chef_key = '${fay}'`));
    assert.equal(paths.length, 5);
    assert.ok((await ask("leave", { key: fay })).ok);
    assert.equal(query(`select count(*) from storage.objects where name in (${paths.map((p) => `'${p}'`)})`), "0");
    const left = await ask("feed", { key: gus });
    assert.deepEqual([left.members.length, left.dishes.length, left.dishes[0].reviews.length], [1, 1, 0]);
    assert.ok((await ask("leave", { key: fay })).ok);
    await refused("unknown_chef", "feed", { key: fay });
  },
  async "a bad second face leaves nothing behind"() {
    const code = query("select add_group('Check N', 'anything')"), key = await join(code, "Nia"), size = 700000 + Math.floor(Math.random() * 90000);
    const face = new File([new Uint8Array(size)], "p.png", { type: "image/png" }), wrong = new File(["hi"], "p.txt", { type: "text/plain" });
    const ours = () => query(`select count(*) from storage.objects where bucket_id = 'kitchen' and (metadata->>'size')::int = ${size}`);
    await refused("bad_file", "join", { code, name: "Half", hat: "classic", agreed: true }, { closed: face, open: wrong });
    await refused("bad_file", "face", { key, hat: "classic" }, { closed: face, open: wrong });
    assert.equal(ours(), "0");
    assert.ok((await ask("face", { key, hat: "classic" }, { closed: face, open: picture() })).ok);
    assert.equal(ours(), "1");
  },
  async "loudness has to be a short list of numbers from 0 to 1"() {
    const code = query("select add_group('Check P', 'anything')"), [quin, ray] = await Promise.all([join(code, "Quin"), join(code, "Ray")]);
    const { id } = await ask("post", { key: quin, source: "cooked" }, { photo: picture() }), rayId = (await ask("feed", { key: ray })).me;
    const say = (levels) => ask("review", { key: ray, dish: id, kind: "voice", levels }, { recording: sound() });
    for (const bad of ["loud", ["loud"], [1.5], [-1], [null], { 0: 1 }, Array(241).fill(0.5)]) assert.equal((await say(bad)).error, "bad_levels");
    assert.ok((await say(Array(200).fill(0.25))).ok);
    await refused("bad_levels", "comeback", { key: quin, dish: id, review: rayId, kind: "voice", levels: [2] }, { recording: sound() });
    assert.equal((await ask("feed", { key: quin })).dishes[0].reviews[0].levels.length, 200);
  },
  async "a feed that hasn't changed is a tiny answer"() {
    const code = query("select add_group('Check Q', 'anything')"), [sam, tia] = await Promise.all([join(code, "Sam"), join(code, "Tia")]);
    const { id } = await ask("post", { key: sam, source: "cooked" }, { photo: new File([new Uint8Array([1])], "p.heic", { type: "image/heic" }) });
    const first = await ask("feed", { key: sam });
    assert.match(first.dishes[0].photo, /\.heic$/);
    assert.deepEqual(await ask("feed", { key: sam, have: first.version }), { ok: true, same: true, version: first.version });
    assert.ok((await ask("feed", { key: tia, have: first.version })).dishes);
    await ask("bite", { key: tia, dish: id });
    const next = await ask("feed", { key: sam, have: first.version });
    assert.notEqual(next.version, first.version);
    assert.deepEqual([next.dishes[0].bites.length, Object.keys(next.links).length], [1, 5]);
  },
  async "anything a friend made can be reported, and the report outlives it"() {
    const [code, other] = [query("select add_group('Check R', 'anything')"), query("select add_group('Check S', 'anything')")];
    const [uma, vic, wes, far] = await Promise.all([join(code, "Uma"), join(code, "Vic"), join(code, "Wes"), join(other, "Far")]);
    const { id: dish } = await ask("post", { key: uma, name: "Odd pie", source: "cooked" }, { photo: picture() }), who = (await ask("feed", { key: vic })).me;
    await ask("review", { key: vic, dish, kind: "voice", levels: [1] }, { recording: sound() });
    await ask("comeback", { key: uma, dish, review: who, kind: "typed", words: "rude words" });
    const cook = (await ask("feed", { key: uma })).me, comeback = (await ask("feed", { key: wes })).dishes[0].reviews[0].comebacks[0].id;
    for (const about of ["dish", "review", "comeback"]) await refused("unknown_dish", "report", { key: far, about, dish, who, comeback });
    await refused("unknown_thing", "report", { key: far, about: "chef", who });
    await refused("unknown_thing", "report", { key: vic, about: "review", dish, who });
    await refused("unknown_thing", "report", { key: vic, about: "plate", dish });
    await refused("bad_id", "report", { key: vic, about: "chef", who: "me" });
    assert.ok((await ask("report", { key: wes, about: "comeback", dish, comeback })).ok);
    assert.equal((await ask("feed", { key: wes })).dishes[0].reviews[0].comebacks.length, 0);
    assert.ok((await ask("report", { key: wes, about: "review", dish, who })).ok);
    assert.equal((await ask("feed", { key: wes })).dishes[0].reviews.length, 0);
    assert.ok((await ask("report", { key: wes, about: "chef", who: cook })).ok);
    assert.equal((await ask("feed", { key: wes })).dishes.length, 1);
    assert.ok((await ask("note", { key: wes, kind: "reported", dish })).ok);
    assert.equal((await ask("feed", { key: wes })).dishes.length, 0);
    assert.equal((await ask("feed", { key: uma })).dishes[0].reviews[0].comebacks.length, 1);
    assert.match(admin("reports"), /Wes reported a comeback by Uma[^]*"rude words"/);
    const report = query(`select id from reports where group_code = '${code}' and about = 'comeback'`);
    admin("takedown", report);
    assert.equal((await ask("feed", { key: uma })).dishes[0].reviews[0].comebacks.length, 1);
    admin("takedown", report, "--yes");
    assert.equal((await ask("feed", { key: uma })).dishes[0].reviews[0].comebacks.length, 0);
    await ask("unpost", { key: uma, dish });
    await ask("leave", { key: wes });
    assert.equal(query(`select string_agg(about || ' ' || who_name || ' ' || coalesce(words, '-'), ', ' order by about) from reports where group_code = '${code}' and handled_at is null`), "chef Uma Uma, dish Uma Odd pie, review Vic -");
    query(`delete from reports where group_code = '${code}'`);
  },
  async "hiding a person hides all of it, only for you, until you bring them back"() {
    const code = query("select add_group('Check T', 'anything')"), [xia, yan, zed] = await Promise.all([join(code, "Xia"), join(code, "Yan"), join(code, "Zed")]);
    const { id: mine } = await ask("post", { key: xia, source: "cooked" }, { photo: picture() }), { id: theirs } = await ask("post", { key: yan, source: "cooked" }, { photo: picture() });
    const [xiaId, yanId, zedId] = await Promise.all([xia, yan, zed].map(async (key) => (await ask("feed", { key })).me));
    await ask("review", { key: yan, dish: mine, kind: "typed", words: "too salty" });
    await ask("review", { key: zed, dish: mine, kind: "typed", words: "lovely" });
    await ask("comeback", { key: yan, dish: mine, review: zedId, kind: "typed", words: "no it's not" });
    const seen = async (key) => { const { dishes } = await ask("feed", { key }), plate = dishes.find((d) => d.id === mine); return [dishes.length, plate.reviews.length, plate.reviews.flatMap((r) => r.comebacks).length]; };
    assert.deepEqual(await seen(xia), [2, 2, 1]);
    query(`insert into push_subscriptions (endpoint, member_id, keys) values ('apns:sandbox:${xiaId}', '${xiaId}', '{}')`);
    const ears = (kind, dish = mine) => JSON.parse(query(`select tell_about('${yan}', '${dish}', '${kind}')`)).to.length;
    assert.deepEqual([ears("told_review"), ears("told_post", theirs)], [1, 1]);
    await refused("unknown_thing", "hide", { key: xia, about: "chef", who: xiaId });
    assert.ok((await ask("hide", { key: xia, about: "chef", who: yanId })).ok);
    assert.deepEqual(await seen(xia), [1, 1, 0]);
    assert.deepEqual([ears("told_review"), ears("told_post", theirs)], [0, 0]);
    assert.deepEqual((await ask("feed", { key: xia })).hidden, [yanId]);
    assert.equal((await ask("past", { key: xia })).dishes[0].reviews.length, 1);
    assert.deepEqual([await seen(yan), await seen(zed), (await ask("feed", { key: yan })).hidden], [[2, 2, 1], [2, 2, 1], []]);
    await ask("unhide", { key: xia, who: yanId });
    assert.deepEqual(await seen(xia), [2, 2, 1]);
    await ask("hide", { key: xia, about: "dish", dish: theirs });
    await ask("hide", { key: xia, about: "review", dish: mine, who: yanId });
    assert.deepEqual([await seen(xia), ears("told_review"), await seen(zed)], [[1, 1, 1], 0, [2, 2, 1]]);
  },
  async "you can take back your own review, with its recording and comebacks"() {
    const code = query("select add_group('Check U', 'anything')"), [abe, bea] = await Promise.all([join(code, "Abe"), join(code, "Bea")]);
    const { id: dish } = await ask("post", { key: abe, source: "cooked" }, { photo: picture() }), review = (await ask("feed", { key: bea })).me, plate = async () => (await ask("feed", { key: abe })).dishes[0];
    await ask("review", { key: bea, dish, kind: "voice", levels: [1] }, { recording: sound() });
    await ask("comeback", { key: abe, dish, review, kind: "voice", levels: [1] }, { recording: sound() });
    const [{ recording, comebacks }] = (await plate()).reviews, sounds = [recording, comebacks[0].recording];
    assert.ok((await ask("unreview", { key: abe, dish })).ok);
    assert.deepEqual([(await plate()).reviews.length, stored(sounds)], [1, 2]);
    for (let i = 0; i < 2; i++) assert.ok((await ask("unreview", { key: bea, dish })).ok);
    assert.deepEqual([(await plate()).reviews.length, stored(sounds)], [0, 0]);
    assert.ok((await ask("review", { key: bea, dish, kind: "typed", words: "second thoughts" })).ok);
  },
  async "slurs and cruelty are refused, and food words aren't"() {
    const code = query("select add_group('Check V', 'anything')"), [cy, dot] = await Promise.all([join(code, "Cy"), join(code, "Dot")]);
    const { id: dish } = await ask("post", { key: cy, name: "Fat spicy noodles", source: "cooked" }, { photo: picture() });
    assert.ok(dish);
    for (const words of ["kys", "KILL YOURSELF", "k1ll yourself", "you're so fat", "you retard"]) assert.equal((await ask("review", { key: dot, dish, kind: "typed", words })).error, "bad_words", words);
    for (const words of ["so spicy it's criminal", "grape shavings on trash", "your fat noodles win", "fat dumplings, damn good", "this killed me"]) assert.ok((await ask("review", { key: dot, dish, kind: "typed", words })).ok, words);
    const long = "so good ".repeat(20).trim(), who = (await ask("feed", { key: dot })).me;
    await refused("bad_words", "review", { key: dot, dish, kind: "voice", words: "kys" }, { recording: sound() });
    assert.ok((await ask("review", { key: dot, dish, kind: "voice", words: long }, { recording: sound() })).ok);
    await refused("bad_words", "comeback", { key: cy, dish, review: who, kind: "voice", words: "kys" }, { recording: sound() });
    assert.ok((await ask("comeback", { key: cy, dish, review: who, kind: "voice", words: long }, { recording: sound() })).ok);
    const [spoken] = (await ask("feed", { key: cy })).dishes[0].reviews;
    assert.deepEqual([spoken.words, spoken.comebacks[0].words], [long, long]);
    await refused("bad_words", "post", { key: cy, name: "kys", source: "cooked" }, { photo: picture() });
    await refused("bad_words", "join", { code, name: "kys", hat: "classic", agreed: true }, { closed: picture(), open: picture() });
  },
  async "the cook gets one silent note, 30 minutes after posting, if anyone chomped"() {
    const code = room("Check X"), [ivo, jan, kim] = await Promise.all([join(code, "Ivo"), join(code, "Jan"), join(code, "Kim")]);
    const post = async (serving) => (await ask("post", { key: ivo, name: "Curry", source: "cooked", serving }, { photo: picture() })).id, [eaten, lonely, fresh] = [await post("drink"), await post(), await post()];
    const me = (await ask("feed", { key: ivo })).me, told = () => query(`select string_agg(dish_id::text, ',') from events where member_id = '${me}' and kind = 'told_chomps'`), secret = query("select timer_secret from settings");
    query(`insert into push_subscriptions (endpoint, member_id, keys) values ('apns:sandbox:${me}', '${me}', '{}')`);
    for (const key of [jan, kim]) for (const dish of [eaten, fresh]) await ask("bite", { key, dish });
    query(`update dishes set created_at = now() - interval '31 minutes', called_at = now() - interval '31 minutes' where id in ('${eaten}', '${lonely}')`);
    await refused("unknown_ask", "chompNotes", { secret: "guess" });
    await refused("unknown_ask", "chompNotes");
    assert.equal(told(), "");
    const [note] = JSON.parse(query("begin; select chomp_notes(timer_secret) from settings; rollback"));
    assert.deepEqual([note.dish, note.serving, note.friends], [eaten, "drink", ["Jan", "Kim"]]);
    const res = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "chompNotes", secret }) });
    assert.equal(res.status, 200);
    assert.equal(told(), eaten);
    await ask("bite", { key: jan, dish: lonely });
    assert.ok((await ask("chompNotes", { secret })).ok);
    assert.equal(told(), eaten);
    assert.equal(query(`select count(*) from dishes where id = '${fresh}' and noted_at is null`), "1");
  },
  async "a drink is marked as one, and anything else is food"() {
    const code = query("select add_group('Check AB', 'anything')"), [tom, uli] = await Promise.all([join(code, "Tom"), join(code, "Uli")]), postId = crypto.randomUUID();
    const serve = (more) => ask("post", { key: tom, name: "Iced latte", source: "takeout", ...more }, { photo: picture() }), servings = async () => (await ask("feed", { key: uli })).dishes.map((d) => d.serving).sort();
    await refused("bad_serving", "post", { key: tom, source: "takeout", serving: "soup" }, { photo: picture() });
    assert.ok((await serve({ serving: "drink", postId })).id);
    await serve({});
    assert.deepEqual([await servings(), (await ask("past", { key: tom })).dishes.map((d) => d.serving).sort()], [["drink", "food"], ["drink", "food"]]);
    await serve({ serving: "food", postId });
    assert.deepEqual(await servings(), ["food", "food"]);
  },
  async "the last bite stops the clock once, even when two land together"() {
    const code = room("Check AC"), [chef, ...eaters] = await crowd(code, 5), dish = await cook(chef);
    const start = await plateOf(chef, dish);
    assert.deepEqual([start.tableFor.length, start.clean, start.cleanIn, Date.parse(start.calledAt)], [4, false, null, Date.parse(start.at)]);
    for (const key of eaters.slice(2)) assert.equal((await ask("bite", { key, dish })).clean, false);
    const last = await Promise.all(eaters.slice(0, 2).map((key) => ask("bite", { key, dish })));
    assert.deepEqual(last.map((b) => b.clean).sort(), [false, true]);
    const done = await plateOf(chef, dish), { gold } = await ask("feed", { key: chef });
    assert.ok(done.clean && done.cleanIn >= 1 && done.cleanIn < 60);
    assert.deepEqual([gold.dish, gold.seconds, query(`select count(*) from events where kind = 'cleaned_plate' and dish_id = '${dish}'`)], [dish, done.cleanIn, "1"]);
    await join(code, "Late");
    assert.deepEqual([(await plateOf(chef, dish)).clean, (await plateOf(chef, dish)).tableFor.length], [true, 4]);
  },
  async "only friends who are around count, and leaving stops counting"() {
    const code = room("Check AD"), [chef, a, b, c, gone, away, hider] = await crowd(code, 7), [awayId, chefId] = [await idOf(away), await idOf(chef)];
    query(`update events set at = now() - interval '8 days' where member_id = '${awayId}'; insert into events (member_id, kind) values ('${awayId}', 'told_post')`);
    await ask("hide", { key: hider, about: "chef", who: chefId });
    const dish = await cook(chef), late = await join(code, "Late");
    assert.equal((await plateOf(chef, dish)).tableFor.length, 4);
    for (const key of [a, b, c, late, away]) await ask("bite", { key, dish });
    assert.equal((await plateOf(chef, dish)).clean, false);
    await ask("leave", { key: gone });
    const plate = await plateOf(chef, dish);
    assert.deepEqual([plate.clean, plate.tableFor.length], [true, 3]);
    await ask("leave", { key: a });
    assert.equal((await plateOf(chef, dish)).clean, true);
  },
  async "one Devour a day, and the next one is a chomp"() {
    const code = room("Check AE"), [chef, eater] = await crowd(code, 2), dishes = [await cook(chef), await cook(chef), await cook(chef)], [chefId, eaterId] = [await idOf(chef), await idOf(eater)];
    query(`insert into push_subscriptions (endpoint, member_id, keys) values ('apns:sandbox:${chefId}', '${chefId}', '{}')`);
    assert.equal((await ask("feed", { key: eater })).devourLeft, true);
    const both = await Promise.all(dishes.slice(0, 2).map((dish) => ask("bite", { key: eater, dish, size: "devour" })));
    assert.deepEqual([both.map((b) => b.size).sort(), (await ask("feed", { key: eater })).devourLeft], [["chomp", "devour"], false]);
    const again = await ask("bite", { key: eater, dish: dishes[both.findIndex((b) => b.size === "devour")], size: "devour" });
    assert.deepEqual([again.size, again.devourLeft], ["devour", false]);
    await new Promise((done) => setTimeout(done, 500));
    assert.equal(query(`select count(*) from events where member_id = '${chefId}' and kind = 'told_devour'`), "1");
    query(`update events set at = at - interval '1 day' where member_id = '${eaterId}' and kind = 'bit'`);
    assert.equal((await ask("bite", { key: eater, dish: dishes[2], size: "devour" })).size, "devour");
  },
  async "a dish from the night waits for 9 AM, for the note and the clock"() {
    const code = room("Check AF", 5), [chef, ...eaters] = await crowd(code, 4), [dish, early, half] = [await cook(chef), await cook(chef), await cook(chef)], eater = await idOf(eaters[0]);
    query(`insert into push_subscriptions (endpoint, member_id, keys) values ('apns:sandbox:${eater}', '${eater}', '{}')`);
    const told = () => query(`select string_agg(dish_id::text, ',') from events where member_id = '${eater}' and kind = 'told_post'`), secret = query("select timer_secret from settings");
    const { calledAt } = await plateOf(chef, dish);
    assert.deepEqual([query(`select to_char('${calledAt}'::timestamptz at time zone '${zoneAt(5)}', 'HH24:MI:SS')`), Date.parse(calledAt) > Date.now()], ["09:00:00", true]);
    for (const key of eaters) await ask("bite", { key, dish: early });
    await ask("bite", { key: eaters[1], dish: half });
    assert.deepEqual([(await plateOf(chef, early)).clean, (await plateOf(chef, early)).cleanIn], [true, null]);
    await ask("chompNotes", { secret });
    assert.equal(told(), "");
    query(`update dishes set called_at = now() - interval '1 second' where id in ('${dish}', '${early}')`);
    query(`update bites set created_at = now() - interval '1 hour' where dish_id = '${half}'; update dishes set called_at = now() - interval '1 second' where id = '${half}'`);
    for (let i = 0; i < 2; i++) assert.ok((await ask("chompNotes", { secret })).ok);
    assert.deepEqual([told().split(",").sort(), query(`select count(*) from dishes where waiting and id in ('${dish}', '${early}', '${half}')`)], [[dish, half].sort(), "0"]);
    for (const id of [dish, half]) for (const key of eaters) await ask("bite", { key, dish: id });
    assert.ok((await plateOf(chef, dish)).cleanIn >= 1);
    assert.deepEqual([(await plateOf(chef, half)).clean, (await plateOf(chef, half)).cleanIn], [true, null]);
  },
  async "gold is this week's fastest, the earlier one on a tie, and the next one if it's deleted"() {
    const code = room("Check AG"), [chef, other, a, b] = await crowd(code, 4), zone = zoneAt(13);
    const race = async (key, seconds, called = "now() - interval '2 hours'") => {
      const id = await cook(key);
      for (const eater of [chef, other, a, b].filter((k) => k !== key)) await ask("bite", { key: eater, dish: id });
      query(`update dishes set called_at = ${called} where id = '${id}'; update dishes set cleaned_at = called_at + interval '${seconds} seconds' where id = '${id}'; update bites set created_at = (select called_at from dishes where id = '${id}') + interval '1 second' where dish_id = '${id}'`);
      return id;
    };
    const gold = async (key = chef) => (await ask("feed", { key })).gold?.dish, monday = `(monday_of(now(), '${zone}') + time '04:00') at time zone '${zone}'`;
    const slow = await race(chef, 4000), before = await race(chef, 5, `${monday} - interval '1 minute'`);
    assert.deepEqual([await gold(), (await plateOf(chef, slow)).clean, (await plateOf(chef, slow)).cleanIn], [undefined, true, null]);
    const third = await race(chef, 40), second = await race(other, 20), first = await race(chef, 20, "now() - interval '3 hours'");
    assert.equal(await gold(), first);
    await ask("unpost", { key: chef, dish: first });
    assert.equal(await gold(), second);
    const { gold: shown, links } = await ask("week", { key: a });
    assert.deepEqual([shown.dish, shown.seconds, shown.bites.length, shown.bites[0].after], [second, 20, 3, 1]);
    assert.equal((await fetch(HOST + links[shown.photo])).status, 200);
    await ask("hide", { key: a, about: "chef", who: await idOf(other) });
    assert.deepEqual([await gold(a), (await ask("week", { key: a })).gold, await gold(b)], [undefined, null, second]);
    await ask("unpost", { key: other, dish: second });
    assert.equal(await gold(), third);
    assert.equal(query(`select id from golden('${code}', monday_of(now(), '${zone}') - 7, '${zone}')`), before);
  },
  async "awards need a clear winner, and stats are only your own"() {
    const code = room("Check AH"), [chef, a, b, c] = await crowd(code, 4), zone = zoneAt(13), ids = await Promise.all([chef, a, b, c].map(idOf));
    const plates = async (key, list) => {
      const made = await Promise.all(list.map(() => cook(key)));
      for (const [i, [called, seconds]] of list.entries()) query(`update dishes set called_at = ${called}, cleaned_at = ${called} + interval '${seconds} seconds' where id = '${made[i]}'`);
      return made;
    };
    const noon = (back) => `((food_day(now(), '${zone}') - ${back} + time '12:00') at time zone '${zone}')`, evening = (back) => `((food_day(now(), '${zone}') - ${back} + time '19:00') at time zone '${zone}')`;
    const empty = await ask("stats", { key: chef });
    assert.deepEqual([empty.fastest, empty.usual, empty.firstBites, empty.times], [null, null, 0, []]);
    const [today] = await plates(chef, [[noon(0), 100], [noon(0), 300], [noon(7), 5000], [noon(7), 7000], [evening(7), 20], [evening(7), 30], [evening(7), 40], [evening(7), 50]]);
    const mine = await ask("stats", { key: chef });
    assert.deepEqual([mine.fastest.seconds, mine.usual, mine.times.map((t) => [t.part, t.plates, t.usual])], [20, 75, [["evening", 4, 35], ["afternoon", 4, 2650]]]);
    assert.equal((await ask("stats", { key: a })).fastest, null);
    await refused("unknown_chef", "stats", { key: ids[0] });
    await refused("unknown_chef", "week", { key: "NOPE" });
    const other = await cook(chef);
    query(`update dishes set called_at = ${noon(0)} where id = '${other}'`);
    await ask("bite", { key: a, dish: today, size: "devour" });
    await ask("bite", { key: b, dish: other, size: "devour" });
    let week = await ask("week", { key: c });
    assert.deepEqual([week.firstBite, week.mostDevoured, week.comeback], [null, null, null]);
    await ask("bite", { key: c, dish: today, size: "devour" });
    const third = await cook(b);
    await ask("bite", { key: a, dish: third });
    week = await ask("week", { key: c });
    assert.deepEqual([week.firstBite, week.mostDevoured.dish, week.mostDevoured.count], [{ who: ids[1], count: 2 }, today, 2]);
    const got = await ask("stats", { key: chef }), gave = await ask("stats", { key: a });
    assert.deepEqual([got.devoursGot, got.devoursGiven, gave.devoursGiven, gave.firstBites], [3, 0, 1, 2]);
    query(`update dishes set called_at = called_at - interval '30 days', cleaned_at = cleaned_at - interval '30 days' where member_id = '${ids[0]}' and cleaned_at - called_at < interval '1 minute'`);
    assert.deepEqual((await ask("week", { key: c })).comeback, { who: ids[0], faster: 5800 });
  },
  async "the admin script lists first, and removes only what it should"() {
    const code = query("select add_group('Check O', 'anything')"), [oli, pam] = await Promise.all([join(code, "Oli"), join(code, "Pam")]);
    const { id } = await ask("post", { key: pam, source: "cooked" }, { photo: picture() });
    await ask("review", { key: oli, dish: id, kind: "voice", levels: [1] }, { recording: sound() });
    const paths = (key) => JSON.parse(query(`select to_json(files_of(id)) from members where chef_key = '${key}'`));
    const [olis, pams] = [paths(oli), paths(pam).filter((p) => !p.startsWith("reviews/"))], loose = [`faces/${crypto.randomUUID()}.png`, `faces/${crypto.randomUUID()}.png`];
    for (const path of loose) {
      const res = await fetch(`${STACK}/storage/v1/object/kitchen/${path}`, { method: "POST", headers: { apikey: SECRET, authorization: `Bearer ${SECRET}`, "content-type": "image/png" }, body: new Uint8Array([1]) });
      assert.ok(res.ok);
    }
    query(`update storage.objects set created_at = now() - interval '2 days' where name in ('${[loose[0], ...pams].join("','")}')`);
    assert.match(admin("loose"), /Nothing was deleted/);
    assert.equal(stored(loose), 2);
    assert.match(admin("loose", "--yes"), /Done/);
    assert.deepEqual([stored([loose[0]]), stored([loose[1]]), stored(pams)], [0, 1, 3]);
    const oliId = (await ask("feed", { key: oli })).me;
    assert.match(admin("chefs", code), new RegExp(`${oliId} Oli`));
    admin("remove", oliId);
    assert.equal(stored(olis), 3);
    assert.match(admin("remove", oliId, "--yes"), /Oli and 3 files\. Done/);
    const left = await ask("feed", { key: pam });
    assert.deepEqual([stored(olis), stored(pams), left.members.length, left.dishes[0].reviews.length], [0, 3, 1, 0]);
    assert.match(admin("wipe"), /Nothing was deleted/);
    query(`update storage.objects set created_at = now() - interval '2 days' where name = '${loose[1]}'`);
    admin("loose", "--yes");
  }
};

const before = files();
const made = "delete from groups where name like 'Check %'";
query(made);
const results = await Promise.allSettled(Object.entries(checks).map(async ([name, run]) => { try { await run(); console.log("✓", name); } catch (e) { console.log("✗", name, "\n ", e.message); throw e; } }));
for (const key of query("select chef_key from members m join groups g on g.code = m.group_code where g.name like 'Check %'").split("\n").filter(Boolean)) await ask("leave", { key });
query(made);
console.log(`${files() - before} files left behind`);
process.exit(results.some((r) => r.status === "rejected") ? 1 : 0);
