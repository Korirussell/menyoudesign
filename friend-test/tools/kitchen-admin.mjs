const { SUPABASE_URL, SUPABASE_SECRET_KEY: KEY } = process.env;
const FOLDERS = ["faces", "dishes", "reviews", "stories", "tables", "sounds"], PAGE = 1000, DAY = 24 * 3600 * 1000, HOUR_S = 3600, MB = 1e6;
const [what, ...rest] = process.argv.slice(2), sure = rest.includes("--yes"), target = rest.find((word) => !word.startsWith("--"));

const HELP = `node tools/kitchen-admin.mjs <what>

  sizes             how much space the files use
  chefs [group]     who is in a group, or everyone, with the id that remove needs
  remove <id>       delete one person, their dishes, reviews and files
  reports           what people reported and nobody has handled yet
  takedown <id>     delete the dish, group photo, review or comeback in a report
  handled <id>      cross a report off without deleting anything
  alerts <id>       send "New report" notifications to this person
  silence <id>      delete one person's three sounds, so they get the house voice
  loose             delete files older than a day that nothing points to
  wipe              delete every group, person, dish, report and file

remove, takedown, silence, loose and wipe only say what they would do until you add --yes.`;

async function call(path, method = "GET", body) {
  const headers = { apikey: KEY, "content-type": "application/json" };
  if (KEY.startsWith("eyJ")) headers.authorization = `Bearer ${KEY}`;
  const res = await fetch(SUPABASE_URL + path, { method, headers, body: body && JSON.stringify(body) }), text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path.split("?")[0]} answered ${res.status}`);
  return text ? JSON.parse(text) : null;
}

async function everyPage(ask) {
  const all = [];
  for (let page; !page || page.length === PAGE;) all.push(...(page = await ask(all.length)));
  return all;
}

const rows = (table, columns, order) => everyPage((offset) => call(`/rest/v1/${table}?select=${columns}&order=${order}&limit=${PAGE}&offset=${offset}`));

async function files() {
  const shelves = await Promise.all(FOLDERS.map(async (folder) => {
    const found = await everyPage((offset) => call("/storage/v1/object/list/kitchen", "POST", { prefix: folder, limit: PAGE, offset, sortBy: { column: "name", order: "asc" } }));
    return found.filter((file) => file.id).map((file) => ({ folder, path: `${folder}/${file.name}`, bytes: file.metadata?.size || 0, at: Date.parse(file.created_at) }));
  }));
  return shelves.flat();
}

async function throwOut(paths) {
  for (let i = 0; i < paths.length; i += 100) await call("/storage/v1/object/kitchen", "DELETE", { prefixes: paths.slice(i, i + 100) });
}

async function pointedTo() {
  const [members, dishes, reviews, comebacks] = await Promise.all([rows("members", "face_closed,face_open,sounds", "id"), rows("dishes", "photo,story_recording,setting", "id"), rows("reviews", "recording", "dish_id,member_id"), rows("comebacks", "recording", "id")]);
  return new Set([...members, ...members.map((chef) => chef.sounds || {}), ...dishes, ...reviews, ...comebacks].flatMap(Object.values).flatMap((held) => Array.isArray(held) ? held.map((thing) => thing.photo) : held).filter(Boolean));
}

const openReport = async () => (await call(`/rest/v1/reports?select=id,about,who,who_name&id=eq.${encodeURIComponent(target)}`))[0];
const size = (list) => (list.reduce((sum, file) => sum + file.bytes, 0) / MB).toFixed(2) + " MB";
const ending = () => sure ? "Done." : "Nothing was deleted. Add --yes to do it.";

const JOBS = {
  async sizes() {
    const all = await files();
    for (const folder of FOLDERS) {
      const here = all.filter((file) => file.folder === folder);
      console.log(`${folder}: ${here.length} files, ${size(here)}, ${here.length ? (here.reduce((sum, file) => sum + file.bytes, 0) / here.length / MB).toFixed(3) : 0} MB each on average`);
    }
    console.log(`all: ${all.length} files, ${size(all)} of 1000 MB`);
  },
  async chefs() {
    const seated = target && await call(`/rest/v1/seats?select=chef:members!seats_member_id_fkey(id,name,username)&order=joined_at&joined_at=not.is.null&group_code=eq.${encodeURIComponent(target.toUpperCase())}`);
    for (const chef of seated ? seated.map((seat) => seat.chef) : await rows("members", "id,name,username", "agreed_at,id")) console.log(chef.id, chef.name, chef.username ? `@${chef.username}` : "");
  },
  async remove() {
    if (!target) return console.log(HELP);
    const [chef] = await call(`/rest/v1/members?select=name,chef_key&id=eq.${encodeURIComponent(target)}`);
    if (!chef) return console.log("Nobody has that id.");
    const paths = await call("/rest/v1/rpc/files_of", "POST", { who: target });
    if (sure) await throwOut(await call("/rest/v1/rpc/leave_test", "POST", { key: chef.chef_key }));
    console.log(`${chef.name} and ${paths.length} files. ${ending()}`);
  },
  async reports() {
    const open = await call("/rest/v1/reports?select=*&handled_at=is.null&order=made_at");
    for (const it of open) {
      const links = await Promise.all([it.file, ...it.more].filter(Boolean).map((path) => call(`/storage/v1/object/sign/kitchen/${path}`, "POST", { expiresIn: HOUR_S }).then((link) => `  ${SUPABASE_URL}/storage/v1${link.signedURL}`, () => "  the file is gone")));
      console.log([`${it.id}  ${it.made_at.slice(0, 16)}`, `  ${it.reporter_name} reported a ${it.about} by ${it.who_name} (${it.who})${it.group_code ? ` in ${it.group_code}` : ""}`, it.words && `  "${it.words}"`, ...links].filter(Boolean).join("\n"));
    }
    console.log(`${open.length} open reports.`);
  },
  async takedown() {
    const it = target && await openReport();
    if (!it) return console.log("There's no report with that id.");
    if (it.about === "chef") return console.log(`That report is about a person. Use: remove ${it.who}, or: silence ${it.who}`);
    if (sure) await throwOut(await call("/rest/v1/rpc/take_down", "POST", { report: it.id }));
    console.log(`The ${it.about} by ${it.who_name}. ${ending()}`);
  },
  async handled() {
    const it = target && await openReport();
    if (!it) return console.log("There's no report with that id.");
    await call(`/rest/v1/reports?id=eq.${it.id}`, "PATCH", { handled_at: new Date() });
    console.log("Crossed off.");
  },
  async alerts() {
    if (!target) return console.log(HELP);
    await call("/rest/v1/settings?only_row=is.true", "PATCH", { alerts_to: target });
    console.log("Reports will notify that person, if their notifications are on.");
  },
  async silence() {
    if (!target) return console.log(HELP);
    const [chef] = await call(`/rest/v1/members?select=name,chef_key,sounds&id=eq.${encodeURIComponent(target)}`);
    if (!chef?.sounds) return console.log("Nobody with that id has sounds.");
    if (sure) await throwOut(await call("/rest/v1/rpc/set_sounds", "POST", { key: chef.chef_key, sounds: null }));
    console.log(`${chef.name}'s three sounds. ${ending()}`);
  },
  async loose() {
    const all = await files(), needed = await pointedTo(), old = Date.now() - DAY;
    const loose = all.filter((file) => file.at < old && !needed.has(file.path));
    if (sure) await throwOut(loose.map((file) => file.path));
    console.log(`${loose.length} loose files, ${size(loose)}. ${ending()}`);
  },
  async wipe() {
    const [groups, members, all] = await Promise.all([rows("groups", "code", "code"), rows("members", "id", "id"), files()]);
    if (sure) {
      await call("/rest/v1/members?id=not.is.null", "DELETE");
      await call("/rest/v1/groups?code=not.is.null", "DELETE");
      await call("/rest/v1/reports?id=not.is.null", "DELETE");
      await throwOut((await files()).map((file) => file.path));
    }
    console.log(`${groups.length} groups, ${members.length} people and ${all.length} files on ${new URL(SUPABASE_URL).host}. ${ending()}`);
  }
};

if (!JOBS[what] || !SUPABASE_URL || !KEY) {
  console.log(HELP + "\n\nIt needs SUPABASE_URL and SUPABASE_SECRET_KEY.");
  process.exit(1);
}
await JOBS[what]();
