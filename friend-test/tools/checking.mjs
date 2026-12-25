import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

export const API = process.env.KITCHEN || "http://127.0.0.1:54321/functions/v1/api";
export const HOST = new URL(API).origin;
export const STACK = "http://127.0.0.1:54321";
export const DB = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
export const query = (text) => execFileSync("psql", [DB, "-Atqc", text], { encoding: "utf8" }).trim();
export const SECRET = process.env.SUPABASE_SECRET_KEY || execFileSync("docker", ["exec", "supabase_edge_runtime_menyou-friend-test", "printenv", "SUPABASE_SERVICE_ROLE_KEY"], { encoding: "utf8" }).trim();
export const admin = (...words) => execFileSync("node", [new URL("kitchen-admin.mjs", import.meta.url).pathname, ...words], { encoding: "utf8", env: { ...process.env, SUPABASE_URL: STACK, SUPABASE_SECRET_KEY: SECRET } });
export const picture = () => new File([new Uint8Array([255, 216, 255])], "p.jpg", { type: "image/jpeg" });
export const sound = () => new File([new Uint8Array([1, 2, 3])], "r.m4a", { type: "audio/mp4" });

export async function ask(what, body = {}, files = {}) {
  const form = new FormData();
  form.set("ask", JSON.stringify({ do: what, ...body }));
  for (const [name, file] of Object.entries(files)) form.set(name, file);
  const res = await fetch(API, { method: "POST", body: form });
  return { ok: res.ok, ...(await res.json()) };
}
export const refused = async (reason, ...args) => assert.equal((await ask(...args)).error, reason);
export const join = (code, name) => ask("join", { code, name, hat: "classic", agreed: true }, { closed: picture(), open: picture() }).then((r) => (assert.ok(r.key, JSON.stringify(r)), r.key));
export const stored = (paths) => Number(query(`select count(*) from storage.objects where bucket_id = 'kitchen' and name in (${paths.map((p) => `'${p}'`)})`));
export const zoneAt = (hour) => { const ahead = ((hour - new Date().getUTCHours() + 36) % 24) - 12; return `Etc/GMT${ahead > 0 ? "-" : "+"}${Math.abs(ahead)}`; };
export const room = (name, hour = 13) => query(`select add_group('${name}', 'anything', time_zone => '${zoneAt(hour)}')`);
export const crowd = (code, size) => Promise.all(Array.from({ length: size }, (_, i) => join(code, "Chef " + i)));
export const cook = async (key, more = {}) => (await ask("post", { key, name: "Pie", source: "cooked", ...more }, { photo: picture() })).id;
export const idOf = async (key) => (await ask("feed", { key })).me;
export const plateOf = async (key, id) => (await ask("feed", { key })).dishes.find((d) => d.id === id);
export const files = () => Number(query("select count(*) from storage.objects where bucket_id = 'kitchen'"));

export async function run(checks, prefix) {
  const before = files(), made = `delete from groups where name like '${prefix} %'`;
  query(made);
  const results = await Promise.allSettled(Object.entries(checks).map(async ([name, check]) => { try { await check(); console.log("✓", name); } catch (e) { console.log("✗", name, "\n ", e.message); throw e; } }));
  for (const key of query(`select distinct m.chef_key from members m left join seats s on s.member_id = m.id left join groups g on g.code = s.group_code where g.name like '${prefix} %' or m.username like '${prefix.toLowerCase()}\\_%'`).split("\n").filter(Boolean)) await ask("leave", { key });
  query(made);
  console.log(`${files() - before} files left behind`);
  process.exit(results.some((r) => r.status === "rejected") ? 1 : 0);
}
