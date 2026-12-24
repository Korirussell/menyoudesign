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
  async "bites have sizes, cooks swat once, and a finished plate is noted"() {
    const code = query("select add_group('Check G', 'anything')"), [ana, ben, cal] = await Promise.all([join(code, "Ana"), join(code, "Ben"), join(code, "Cal")]);
    const { id } = await ask("post", { key: ana, name: "Pie", source: "cooked", plate: "foil" }, { photo: picture() });
    const benId = (await ask("feed", { key: ben })).me, cleaned = () => query(`select count(*) from events where kind = 'cleaned_plate' and dish_id = '${id}'`);
    await refused("bad_bite", "bite", { key: ben, dish: id, size: "inhale" });
    await ask("bite", { key: ben, dish: id, size: "devour" });
    assert.equal(cleaned(), "0");
    await ask("bite", { key: cal, dish: id });
    assert.equal(cleaned(), "1");
    await refused("unknown_dish", "swat", { key: cal, dish: id, who: benId });
    for (let i = 0; i < 2; i++) assert.ok((await ask("swat", { key: ana, dish: id, who: benId })).ok);
    const [dish] = (await ask("feed", { key: ana })).dishes;
    assert.deepEqual([dish.plate, dish.bites.length, dish.biteSizes[benId], dish.swatted], ["foil", 2, "devour", [benId]]);
    assert.equal(query(`select count(*) from events where kind = 'swatted' and dish_id = '${id}'`), "1");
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
