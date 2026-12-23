import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const API = process.env.KITCHEN || "http://127.0.0.1:54321/functions/v1/api";
const HOST = new URL(API).origin;
const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const query = (text) => execFileSync("psql", [DB, "-Atqc", text], { encoding: "utf8" }).trim();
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
    for (let i = 0; i < 3; i++) assert.ok((await ask("post", { key, source: "cooked" }, { photo: picture() })).id);
    await refused("three_a_day", "post", { key, source: "cooked" }, { photo: picture() });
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
