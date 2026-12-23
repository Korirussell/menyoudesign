import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const APP = process.env.APP || "http://localhost:5000/", SHOTS = process.env.SHOTS || "/tmp/friend-test-shots", PHOTO = process.env.PHOTO;
const query = (text) => execFileSync("psql", ["postgresql://postgres:postgres@127.0.0.1:54322/postgres", "-Atqc", text], { encoding: "utf8" }).trim();
mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const problems = [];

async function phone(who, options = {}) {
  const context = await browser.newContext({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 1, permissions: ["camera", "microphone"], ...options });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${who}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.g|ERR_/.test(m.text() + m.location().url)) problems.push(`${who}: ${m.text()}`); });
  page.on("dialog", (d) => d.accept());
  return page;
}
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
const press = (page, name) => page.getByRole("button", { name, exact: false }).first().click();

async function join(code, name, shots) {
  const page = await phone(name);
  await page.goto(APP + "?g=" + code);
  await page.getByText("I'm 18 or older and I agree").click();
  if (shots) await shot(page, "1-agree");
  await press(page, "Next: your name");
  await page.getByLabel("Your name").fill(name);
  await press(page, "Next: your face");
  await page.waitForFunction(() => document.getElementById("selfie")?.videoWidth > 0);
  if (shots) await shot(page, "2-face");
  await press(page, "Snap 1 of 2");
  await page.waitForTimeout(1500);
  assert.equal(await page.getByText("That's my chef").count(), 0);
  await press(page, "Snap 2 of 2");
  await page.getByRole("button", { name: "mango hat" }).click();
  if (shots) await shot(page, "3-chef");
  await press(page, "That's my chef");
  await page.getByText("Post a dish").waitFor();
  return page;
}

async function post(page, name, source) {
  await page.locator("input[type=file]").setInputFiles(PHOTO);
  await page.getByLabel("Dish name").fill(name);
  if (source) await press(page, source);
  await press(page, "Put it on the menu");
  await page.getByText(name).waitFor();
}

const code = query("select add_group('Maple Street', 'anything')");
const install = await phone("installer", { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1" });
await install.goto(APP + "?g=" + code);
await install.getByText("Add to Home Screen, then Add").waitFor();
await shot(install, "0-install");

const [ana, ben, cam] = await Promise.all([join(code, "Ana", true), join(code, "Ben"), join(code, "Cam")]);
await post(ana, "Midnight ramen", "Dorm hack");
await shot(ana, "4-posted");
if (await ana.getByText("Not now").isVisible()) await press(ana, "Not now");

await ben.reload();
await ben.getByText("Midnight ramen").waitFor();
await press(ben, "Chomp");
await ben.waitForTimeout(700);
await shot(ben, "5-chomp");
await ben.waitForTimeout(1200);
await press(ben, "Hold to review");
await ben.getByText("Mic's on").waitFor();
const hold = async (page, ms, dx = 0) => {
  const b = await page.getByRole("button", { name: /Hold to/ }).first().boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  if (dx) await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2);
  if (ms > 2000) await shot(page, "6-recording");
  await page.mouse.up();
};
await hold(ben, 700);
await ben.getByText("Hold a little longer").waitFor();
await hold(ben, 1500, -120);
await ben.getByText("Review cancelled").waitFor();
await hold(ben, 3200);
await ben.getByText("Your head's on their plate").waitFor();
if (await ben.getByText("Not now").isVisible()) await press(ben, "Not now");

await cam.reload();
await cam.getByText("Midnight ramen").waitFor();
await cam.getByRole("button", { name: "Type a review" }).click();
await cam.getByLabel("Your review").fill("ok this is SO spicy, 10/10");
await shot(cam, "7-typing");
await press(cam, "Send review");
await cam.getByText("Your head's on their plate").waitFor();

await ana.reload();
await ana.getByText("1 bite · 2 reviews").waitFor();
await ana.evaluate(() => scrollTo(0, 0));
await ana.getByRole("button", { name: "Play Cam's review" }).click();
await ana.waitForTimeout(900);
await shot(ana, "8-talking");
await ana.waitForTimeout(2500);
await press(ana, "Play all");
await ana.getByRole("button", { name: "Stop" }).waitFor();
await ana.getByRole("button", { name: "Play all" }).waitFor({ timeout: 20000 });
const [length, levels] = query(`select r.recording || '|' || jsonb_array_length(r.levels) from reviews r where kind = 'voice' and dish_id in (select id from dishes where name = 'Midnight ramen') order by created_at desc limit 1`).split("|");
assert.ok(length && Number(levels) >= 20);

query("update dishes set created_at = now() - interval '12 days' where name = 'Midnight ramen'");
await post(ana, "Pancakes");
await ana.reload();
await ana.getByText("Pancakes").waitFor();
assert.equal(await ana.getByText("Midnight ramen").count(), 0);
await ana.getByRole("button", { name: "Your dishes" }).click();
await ana.getByText("Pancakes").waitFor();
await shot(ana, "9-past");
for (const words of ["dorm cam", "spicy"]) {
  await ana.getByLabel("Search your dishes").fill(words);
  await ana.getByText("Pancakes").waitFor({ state: "detached" });
}
await ana.getByLabel("Search your dishes").fill("pizza");
await ana.getByText("Nothing matches that").waitFor();
await ana.getByLabel("Search your dishes").fill("ramen");
await ana.waitForTimeout(1500);
await press(ana, "Midnight ramen");
await ana.getByRole("button", { name: "Play Cam's review" }).click();
await ana.locator(".talker").waitFor();
await shot(ana, "9-past-dish");
await press(ana, "Back");
assert.equal(await ana.getByLabel("Search your dishes").inputValue(), "ramen");
await press(ana, "Back");
assert.deepEqual(query("select kind || count(*) from events where kind in ('looked_back', 'searched') and at > now() - interval '1 minute' group by kind order by kind").split("\n"), ["looked_back2", "searched1"]);
query("update dishes set created_at = now() where name = 'Midnight ramen'");
await ana.reload();

await ana.getByRole("button", { name: "Settings" }).click();
await shot(ana, "9-settings");
const key = await ana.evaluate(() => localStorage.getItem("menyou-chef-key"));
const again = await phone("Ana again");
await again.goto(APP);
await again.getByLabel("Chef key").fill(key.toLowerCase().replace(/(.{4})/g, "$1-"));
await press(again, "Get back in");
await again.getByText("Midnight ramen").waitFor();

await ben.context().setOffline(true);
await ben.getByRole("button", { name: "Type a review" }).click();
await ben.getByLabel("Your review").fill("offline but hungry");
await press(ben, "Send review");
await ben.getByText("Your review didn't send").waitFor();
await ben.context().setOffline(false);
await press(ben, "Try again");
await ben.getByText("Your head's on their plate").waitFor();
assert.equal(await ben.getByText("Your review didn't send").count(), 0);

const cooks = query("select add_group('Oak House', 'cooking')"), dee = await join(cooks, "Dee");
await dee.getByText("Your group shares home cooking only").waitFor();
await dee.locator("input[type=file]").setInputFiles(PHOTO);
assert.equal(await dee.getByRole("button", { name: "Takeout" }).count(), 0);
await press(dee, "Put it on the menu");
await dee.getByText("Saved for when your friends join").waitFor();
await shot(dee, "10-cooking-group");

await press(ana, "Leave and delete everything");
await ana.getByRole("button", { name: "Delete everything", exact: true }).click();
await ana.getByText("You're joining Maple Street").waitFor();
assert.equal(query("select count(*) from dishes where name = 'Midnight ramen'"), "0");

const width = await dee.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
assert.equal(width, 0);
assert.deepEqual(problems, []);
console.log("✓ joined, posted, chomped, reviewed, came back, went offline and left");
await browser.close();
