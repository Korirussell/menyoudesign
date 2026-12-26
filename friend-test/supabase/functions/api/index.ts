import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { APPS, tellPhone } from "./apns.ts";
import { isBlocked } from "./blocked.ts";

const SECRET = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const supabase = createClient(Deno.env.get("SUPABASE_URL")!, SECRET, { auth: { persistSession: false } });
const kitchen = supabase.storage.from("kitchen");
const HOUR = 3600;
const OPEN_DOOR = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS" };
const KINDS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "audio/mp4": "m4a", "audio/webm": "webm" };
const REASONS = ["unknown_chef", "unknown_group", "group_full", "unknown_dish", "own_dish", "cooking_only", "unknown_review", "your_turn_is_over", "unknown_thing", "unknown_ask", "unknown_person", "not_friends", "unknown_code", "own_code", "bad_username", "username_taken", "empty_group", "too_many_groups", "slow_down", "busy_kitchen", "own_line", "first_three"];
const NOTES = ["opened", "played", "tapped_push", "reported", "looked_back", "searched", "invited"];
const THINGS = ["dish", "review", "comeback", "chef", "photo"], NEW_REPORT = { title: "New report", body: "Look at your reports when you can." };
const PLATES = ["porcelain", "paper", "diner", "tray", "foil", "cloche", "photo"], SERVINGS = ["food", "drink"], BITES = ["nibble", "chomp", "devour"], MOST_LEVELS = 240, MOST_SPOKEN = 300, GROUP_NAME = 24, GROUP_FRIENDS = 7, SOUNDS = ["ba", "ki", "mo", "wee", "nom", "yah", "boo", "pip"], LINES = ["review", "comeback", "story"], MOST_SOUND_BYTES = 100_000;
const OURS = ["menyou", "admin", "support", "help", "official", "moderator"];
const SETTING: Record<string, Record<string, number>> = { drink: {}, receipt: { total: 12, from: 24 }, place: { name: 24 }, photo: { caption: 24 } }, PICTURES: Record<string, string> = { drink: "drink", photo: "taped" };

class Refused extends Error {}

type Upload = [folder: string, file: File | null, family: string];
type Ask = { address: string; do: string; key: string; [name: string]: any };

async function sql(name: string, args: Record<string, unknown> = {}) {
  const { data, error } = await supabase.rpc(name, args);
  if (!error) return data;
  if (REASONS.includes(error.message)) throw new Refused(error.message);
  throw new Error(name + ": " + error.message);
}

async function store(folder: string, file: File | null, family: string) {
  const type = (file?.type || "").split(";")[0], ending = KINDS[type];
  if (!file || !ending || !type.startsWith(family)) throw new Refused("bad_file");
  const path = `${folder}/${crypto.randomUUID()}.${ending}`;
  const { error } = await kitchen.upload(path, await file.arrayBuffer(), { contentType: type });
  if (error) throw error;
  return path;
}

async function clear(paths: (string | null)[]) {
  const real = paths.filter(Boolean) as string[];
  if (!real.length) return;
  const { error } = await kitchen.remove(real);
  if (error) console.error(`${real.length} files left for kitchen-admin loose`);
}

async function keeping<T>(paths: (string | null)[], work: () => Promise<T>) {
  try {
    return await work();
  } catch (e) {
    await clear(paths);
    throw e;
  }
}

async function storeAll(wanted: Upload[]) {
  const tries = await Promise.allSettled(wanted.map((one) => store(...one))), failed = tries.find((t) => t.status === "rejected");
  const paths = tries.map((t) => t.status === "fulfilled" ? t.value : null);
  if (!failed) return paths as string[];
  await clear(paths);
  throw (failed as PromiseRejectedResult).reason;
}

const storeFaces = (form: FormData) => storeAll([["faces", file(form, "closed"), "image/"], ["faces", file(form, "open"), "image/"]]);

async function links({ members = [], dishes = [], groups = [], gold }: any) {
  const paths = [...new Set([gold?.photo, ...groups.map((g: any) => g.gold?.photo), ...members.flatMap((m: any) => [m.closed, m.open, ...Object.values(m.sounds || {})]), ...dishes.flatMap((d: any) => [d.photo, d.story?.recording, ...d.setting.map((t: any) => t.photo), ...d.reviews.flatMap((r: any) => [r.recording, ...(r.comebacks || []).map((c: any) => c.recording)])])])].filter(Boolean);
  if (!paths.length) return {};
  const { data, error } = await kitchen.createSignedUrls(paths, HOUR);
  if (error) throw error;
  return Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path, x.signedUrl.slice(x.signedUrl.indexOf("/storage/"))]));
}

async function pushKeys() {
  const kept = await sql("keep_push_keys", { public_key: null, private_key: null });
  if (kept.push_public) return kept;
  const made = webpush.generateVAPIDKeys();
  return await sql("keep_push_keys", { public_key: made.publicKey, private_key: made.privateKey });
}

const NEWS: Record<string, (from: string, plate: string, drink: boolean) => { title: string; body: string }> = {
  told_review: (from, plate) => ({ title: `${from} reviewed ${plate || "your dish"}`, body: "Their head is on your plate. Tap to hear it." }),
  told_post: (from, plate, drink) => ({ title: `${from} put ${drink ? "a drink" : "food"} up`, body: `${plate ? plate + ". " : ""}Come and get it.` }),
  told_devour: (from, plate, drink) => ({ title: `${from} ${drink ? "chugged" : "devoured"} ${plate || (drink ? "your drink" : "your dish")}`, body: `You got today's only ${drink ? "chug" : "Devour"}.` }),
  told_comeback: (from, plate) => ({ title: `${from} answered you`, body: plate ? `On ${plate}. Tap to hear it.` : "Tap to hear it." })
};

async function tell(ask: Ask, dish: string, about: string, site: string, drink = false) {
  const { from, dish: plate, to } = await (about === "told_comeback" ? sql("tell_comeback", { key: ask.key, dish, review_by: ask.review }) : sql("tell_about", { key: ask.key, dish, about }));
  if (!to.length) return;
  await ringAll(to, NEWS[about](from, plate, drink), site, dish);
}

const HELLOS: Record<string, (from: string, group?: string) => { title: string; body: string }> = {
  told_ask: (from) => ({ title: `${from} wants to be friends`, body: "Say yes and you'll see each other's food." }),
  told_yes: (from) => ({ title: `You and ${from} are friends`, body: "Their food is in your feed now." }),
  told_invite: (from, group) => ({ title: `${from} saved you a seat`, body: `Join ${group}.` })
};

async function greet(key: string, who: string[], about: string, site: string, group?: { id: string; name: string }) {
  if (!who.length) return;
  const { me, from, to } = await sql("tell_person", { key, who, about });
  if (to.length) await ringAll(to, HELLOS[about](from, group?.name), site, undefined, { about: about.replace("told_", ""), who: me, group: group?.id });
}

async function meet(key: string, asking: Promise<any>, site: string) {
  const { tell: about, ...tie } = await asking;
  if (about) later(greet(key, [tie.who], about, site));
  return tie;
}

async function ringAll(to: any[], words: { title: string; body: string }, site: string, dish?: string, opens?: object) {
  const phones = to.filter((ear: any) => ear.endpoint.startsWith(APPS)), browsers = to.filter((ear: any) => !ear.endpoint.startsWith(APPS));
  await Promise.all([...phones.map((ear: any) => ring(ear, () => tellPhone(ear.endpoint, words, dish, false, opens))), tellBrowsers(browsers, words, dish, site)]);
}

async function sendChompNotes(secret: string) {
  const notes = await sql("chomp_notes", { secret: String(secret) });
  await Promise.all(notes.flatMap(({ dish, name, serving, friends, to }: any) => {
    const words = serving === "drink"
      ? { title: `${listed(friends)} sipped ${name || "your drink"}`, body: "Tap to see what's left." }
      : { title: `${listed(friends)} chomped ${name || "your dish"}`, body: "Tap to see the bite marks." };
    return to.filter((ear: any) => ear.endpoint.startsWith(APPS)).map((ear: any) => ring(ear, () => tellPhone(ear.endpoint, words, dish, true)));
  }));
}

async function sendLateCalls(secret: string, site: string) {
  const calls = await sql("late_calls", { secret: String(secret) });
  await Promise.all(calls.map(({ id, from, dish, serving, to }: any) => ringAll(to, NEWS.told_post(from, dish, serving === "drink"), site, id)));
}

function listed(names: string[]) {
  if (names.length > 3) return `${names.length} friends`;
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}

async function tellBrowsers(ears: any[], words: object, dish: string | undefined, site: string) {
  if (!ears.length) return;
  const keys = await pushKeys(), vapidDetails = { subject: site, publicKey: keys.push_public, privateKey: keys.push_private };
  await Promise.all(ears.map((ear) => ring(ear, () => webpush.sendNotification(ear, JSON.stringify({ ...words, dish }), { vapidDetails, TTL: 12 * HOUR, timeout: 8000 }))));
}

async function ring(ear: any, send: () => Promise<unknown>) {
  try { await send(); } catch (e: any) {
    if (e.statusCode === 404 || e.statusCode === 410) return sql("forget_push", { gone: ear.endpoint });
    console.error("push failed", e.statusCode || e.message);
  }
}

function later(work: Promise<unknown>) {
  const quiet = work.catch((e) => console.error(e));
  (globalThis as any).EdgeRuntime?.waitUntil(quiet);
}

function givenId(id: unknown) {
  if (id === undefined || id === null) return null;
  if (typeof id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw new Refused("bad_id");
  return id;
}

function loudness(levels: unknown) {
  if (levels === undefined || levels === null) return null;
  if (!Array.isArray(levels) || levels.length > MOST_LEVELS || !levels.every((l) => Number.isFinite(l) && l >= 0 && l <= 1)) throw new Refused("bad_levels");
  return levels;
}

function clean(words: string) {
  if (isBlocked(words)) throw new Refused("bad_words");
  return words;
}

function said(kind: unknown, text: unknown, longest: number, shortest: number) {
  const words = clean(String(text || "").trim()), spoken = kind === "voice";
  if (!spoken && words.length < shortest) throw new Refused("too_short");
  return { spoken, words: words.slice(0, spoken ? MOST_SPOKEN : longest) || null };
}

function setThings(given: unknown): any[] {
  if (given === undefined || given === null) return [];
  if (!Array.isArray(given) || new Set(given.map((t) => t?.kind)).size < given.length) throw new Refused("bad_setting");
  return given.map((t) => {
    if (!t || !Object.hasOwn(SETTING, t.kind) || ![t.x, t.y, t.turn].every(Number.isFinite)) throw new Refused("bad_setting");
    const words = Object.fromEntries(Object.entries(SETTING[t.kind]).map(([name, most]) => [name, clean(String(t[name] || "").trim()).slice(0, most)]).filter(([, text]) => text));
    if ((t.kind === "receipt" && !words.total) || (t.kind === "place" && !words.name)) throw new Refused("bad_setting");
    return { kind: t.kind, x: t.x, y: t.y, turn: t.turn, ...words };
  });
}

function someone(who: unknown) {
  return givenId(who) || Promise.reject(new Refused("unknown_person"));
}

function company(who: unknown) {
  if (!Array.isArray(who) || who.length > GROUP_FRIENDS) throw new Refused("group_full");
  return [...new Set(who.map((id) => givenId(id) as string))];
}

function typedCode(code: unknown) {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function username(given: unknown) {
  const wanted = String(given || "").trim().replace(/^@/, "").toLowerCase();
  if (OURS.includes(wanted)) throw new Refused("username_taken");
  clean(wanted.replaceAll("_", " "));
  return clean(wanted);
}

function thing({ key, about, dish, who, comeback }: Ask) {
  if (!THINGS.includes(about)) throw new Refused("unknown_thing");
  return { key, about, dish: givenId(dish), who: givenId(who), comeback: givenId(comeback) };
}

async function versionOf(feed: unknown) {
  const print = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(feed)));
  return [...new Uint8Array(print).slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const file = (form: FormData, name: string) => form.get(name) as File | null;

const ANSWERS: Record<string, (ask: Ask, form: FormData, site: string) => Promise<unknown>> = {
  group: async ({ code }) => (await sql("group_info", { code })) || Promise.reject(new Refused("unknown_group")),
  join: async (ask, form) => {
    if (ask.agreed !== true) throw new Refused("must_agree");
    const join_id = givenId(ask.joinId);
    clean(String(ask.name || ""));
    if (!(await sql("group_info", { code: ask.code }))) throw new Refused("unknown_group");
    const faces = await storeFaces(form);
    const { key, replaced } = await keeping(faces, () => sql("join_once", { code: ask.code, name: ask.name, hat: ask.hat, face_closed: faces[0], face_open: faces[1], join_id }));
    await clear(replaced);
    return { key };
  },
  signUp: async (ask, form) => {
    if (ask.agreed !== true) throw new Refused("must_agree");
    const join_id = givenId(ask.joinId), name = clean(String(ask.name || "").trim()), wanted = username(ask.username);
    if (!join_id) throw new Refused("bad_id");
    await sql("room_for_one_more");
    await sql("name_is_free", { username: wanted, join_id });
    const faces = await storeFaces(form);
    const { key, replaced } = await keeping(faces, () => sql("sign_up", { name, hat: ask.hat, face_closed: faces[0], face_open: faces[1], username: wanted, time_zone: String(ask.timeZone || ""), join_id }));
    await clear(replaced);
    return { key };
  },
  nameFree: async (ask) => {
    await sql("knock", { address: ask.address });
    await sql("name_is_free", { username: username(ask.username), join_id: givenId(ask.joinId) });
  },
  username: (ask) => sql("pick_username", { key: ask.key, username: username(ask.username) }),
  findable: ({ key, on }) => sql("set_findable", { key, findable: on === true }),
  friends: ({ key }) => sql("friends_page", { key }),
  find: async ({ key, words }) => ({ people: await sql("find_people", { key, words: String(words || "").slice(0, 40) }) }),
  befriend: async ({ key, who }, _form, site) => meet(key, sql("befriend", { key, who: await someone(who) }), site),
  letGo: async ({ key, who }) => sql("let_go", { key, who: await someone(who) }),
  block: async ({ key, who }) => sql("block", { key, who: await someone(who) }),
  unblock: async ({ key, who }) => sql("unblock", { key, who: await someone(who) }),
  scanCode: ({ key }) => sql("make_code", { key, kind: "scan" }),
  link: ({ key, fresh }) => sql("make_code", { key, kind: "link", fresh: fresh === true }),
  whoseCode: async ({ code, address }) => (await sql("knock", { address })) || (await sql("whose_code", { code: typedCode(code) })) || Promise.reject(new Refused("unknown_code")),
  useCode: async ({ key, code, address }, _form, site) => {
    await sql("knock", { address });
    return meet(key, sql("use_code", { key, code: typedCode(code) }), site);
  },
  makeGroup: async ({ key, name, who, makeId }, _form, site) => {
    const title = clean(String(name || "").trim()).slice(0, GROUP_NAME);
    if (!title) throw new Refused("too_short");
    const { id, name: made, invited } = await sql("make_group", { key, name: title, who: company(who), make_id: givenId(makeId) });
    later(greet(key, invited, "told_invite", site, { id, name: made }));
    return { id };
  },
  invite: async ({ key, group, who }, _form, site) => {
    const { name, invited } = await sql("invite_to", { key, room: String(group || ""), who: company(who) });
    later(greet(key, invited, "told_invite", site, { id: group, name }));
  },
  answerInvite: ({ key, group, yes }) => sql("answer_invite", { key, room: String(group || ""), yes: yes === true }),
  leaveGroup: ({ key, group }) => sql("leave_group", { key, room: String(group || "") }),
  feed: async ({ key, have, before }) => {
    await pushKeys();
    if (before && Number.isNaN(Date.parse(before))) throw new Refused("bad_time");
    const feed = await sql("read_feed", { key, before: before || null }), version = await versionOf(before ? [feed.dishes, feed.more] : feed);
    return have === version ? { same: true, version } : { ...feed, version, links: await links(feed) };
  },
  past: async ({ key }) => {
    const dishes = await sql("past_dishes", { key });
    return { dishes, links: await links({ dishes }) };
  },
  post: async (ask, form, site) => {
    await sql("who_is", { key: ask.key });
    if (ask.plate && !PLATES.includes(ask.plate)) throw new Refused("bad_plate");
    if (ask.serving && !SERVINGS.includes(ask.serving)) throw new Refused("bad_serving");
    const post_id = givenId(ask.postId);
    clean(String(ask.name || ""));
    const setting = setThings(ask.setting), pictured = setting.filter((t) => PICTURES[t.kind]), kind = ask.storyKind || null;
    if (kind && !["voice", "typed"].includes(kind)) throw new Refused("bad_story");
    const { spoken, words } = kind ? said(kind, ask.storyWords, 90, 2) : { spoken: false, words: null }, levels = spoken ? loudness(ask.storyLevels) : null;
    const paths = await storeAll([["dishes", file(form, "photo"), "image/"], ...pictured.map((t): Upload => ["tables", file(form, PICTURES[t.kind]), "image/"]), ...(spoken ? [["stories", file(form, "story"), "audio/"] as Upload] : [])]);
    pictured.forEach((t, i) => { t.photo = paths[i + 1]; });
    const { id, repeat, held, replaced } = await keeping(paths, () => sql("post_dish", { key: ask.key, name: ask.name || "", source: ask.source, photo: paths[0], plate: ask.plate || null, post_id, setting, story_kind: kind, story_words: words, story_recording: spoken ? paths.at(-1) : null, story_levels: levels, serving: ask.serving || "food" }));
    await clear(replaced);
    if (!repeat && !held) later(tell(ask, id, "told_post", site, ask.serving === "drink"));
    return { id };
  },
  garnish: ({ key, dish, stickers }) => {
    const good = Array.isArray(stickers) && stickers.length <= 5 && stickers.every((k) => /^[a-z]{2,12}$/.test(k.id) && [k.x, k.y, k.turn].every(Number.isFinite));
    if (!good) throw new Refused("bad_stickers");
    return sql("garnish", { key, dish, stickers: stickers.map(({ id, x, y, turn }) => ({ id, x, y, turn })) });
  },
  bite: async (ask, _form, site) => {
    const { key, dish, size = "chomp" } = ask;
    if (!BITES.includes(size)) throw new Refused("bad_bite");
    const { fresh, serving, ...bite } = await sql("add_sized_bite", { key, dish, size });
    if (fresh && bite.size === "devour") later(tell(ask, dish, "told_devour", site, serving === "drink"));
    return bite;
  },
  week: async ({ key, group }) => {
    const week = await sql("week_awards", { key, room: group || null });
    return { ...week, links: await links(week) };
  },
  stats: ({ key }) => sql("my_stats", { key }),
  swat: ({ key, dish, who }) => sql("swat", { key, dish, who }),
  comeback: async (ask, form, site) => {
    await sql("who_is", { key: ask.key });
    const { spoken, words } = said(ask.kind, ask.words, 60, 2), levels = spoken ? loudness(ask.levels) : null;
    const recording = spoken ? await store("reviews", file(form, "recording"), "audio/") : null;
    await clear(await keeping([recording], () => sql("add_comeback", { key: ask.key, dish: ask.dish, review_by: ask.review, kind: spoken ? "voice" : "typed", words, recording, levels })));
    later(tell(ask, ask.dish, "told_comeback", site));
  },
  uncomeback: async ({ key, comeback }) => clear(await sql("remove_comeback", { key, comeback })),
  review: async (ask, form, site) => {
    await sql("who_is", { key: ask.key });
    const { spoken, words } = said(ask.kind, ask.words, 80, 3), levels = spoken ? loudness(ask.levels) : null;
    const recording = spoken ? await store("reviews", file(form, "recording"), "audio/") : null;
    const replaced = await keeping([recording], () => sql("redo_review", { key: ask.key, dish: ask.dish, kind: spoken ? "voice" : "typed", words, recording, levels }));
    await clear(replaced);
    later(tell(ask, ask.dish, "told_review", site));
  },
  unreview: async ({ key, dish }) => clear(await sql("remove_review", { key, dish: givenId(dish) })),
  report: async (ask, _form, site) => later(ringAll(await sql("report", thing(ask)), NEW_REPORT, site)),
  hide: (ask) => sql("hide", thing(ask)),
  unhide: ({ key, who }) => sql("show_chef", { key, who: givenId(who) }),
  chompNotes: async ({ secret }, _form, site) => { await Promise.all([sendChompNotes(secret), sendLateCalls(secret, site)]); },
  untape: async ({ key, dish }) => clear(await sql("remove_photo", { key, dish: givenId(dish) })),
  unpost: async ({ key, dish }) => clear(await sql("remove_dish", { key, dish })),
  face: async (ask, form) => {
    await sql("who_is", { key: ask.key });
    const faces = await storeFaces(form);
    await clear(await keeping(faces, () => sql("change_face", { key: ask.key, hat: ask.hat, face_closed: faces[0], face_open: faces[1] })));
  },
  sounds: async ({ key, none, drop = [] }, form) => {
    await sql("who_is", { key });
    if (none === true) return clear(await sql("drop_sounds", { key }));
    const names = [...new Set(form.keys())].filter((name) => name !== "ask"), given = names.map((name) => file(form, name));
    if (!Array.isArray(drop) || ![...names, ...drop].every((name) => SOUNDS.includes(name))) throw new Refused("bad_sound");
    if ((!names.length && !drop.length) || given.some((one) => !one?.size || one.size > MOST_SOUND_BYTES)) throw new Refused("bad_file");
    const paths = await storeAll(given.map((one): Upload => ["sounds", one, "audio/"]));
    await clear(await keeping(paths, () => sql("set_sounds", { key, sounds: Object.fromEntries(names.map((name, i) => [name, paths[i]])), dropped: drop })));
  },
  squeak: ({ key, squeak }) => {
    if (!Number.isInteger(squeak) || squeak < 0 || squeak > 100) throw new Refused("bad_squeak");
    return sql("set_squeak", { key, squeak });
  },
  eat: ({ key, about, dish, who, comeback, on }) => {
    if (!LINES.includes(about)) throw new Refused("unknown_thing");
    return sql("eat_line", { key, about, dish: givenId(dish), who: givenId(who), comeback: givenId(comeback), eaten: on === true });
  },
  pushOn: ({ key, endpoint, keys }) => sql("set_push", { key, endpoint, keys }),
  pushOff: ({ key }) => sql("drop_push", { key }),
  note: (ask, form, site) => {
    const { key, kind, dish, detail } = ask;
    if (!NOTES.includes(kind)) throw new Refused("bad_note");
    if (kind === "reported") return ANSWERS.report({ ...ask, about: "dish" }, form, site);
    return sql("note", { key, kind, dish: dish || null, detail: detail || null });
  },
  leave: async ({ key }) => {
    const alreadyGone = (e: unknown) => { if (e instanceof Refused && e.message === "unknown_chef") return []; throw e; };
    await clear(await sql("leave_test", { key }).catch(alreadyGone));
  }
};

const reply = (body: unknown, status = 200) => Response.json(body ?? {}, { status, headers: OPEN_DOOR });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: OPEN_DOOR });
  try {
    const plain = req.headers.get("content-type")?.startsWith("application/json"), form = plain ? new FormData() : await req.formData();
    const ask = (plain ? await req.json() : JSON.parse(String(form.get("ask")))) as Ask, answer = ANSWERS[ask.do];
    ask.address = (req.headers.get("x-forwarded-for") || "nobody").split(",")[0].trim();
    if (!answer) return reply({ error: "unknown_ask" }, 400);
    const origin = req.headers.get("origin") || "", site = origin.startsWith("https://") ? origin : "https://example.com";
    return reply(await answer(ask, form, site));
  } catch (e) {
    if (e instanceof Refused) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: "kitchen_fire" }, 500);
  }
});
