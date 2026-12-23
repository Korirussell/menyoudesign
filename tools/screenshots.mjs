import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const BASE = process.env.MENYOU_URL || "http://localhost:3000";
const OUT = fileURLToPath(new URL("../screenshots/", import.meta.url));

const PAGES = 3;
const PARKED = /^(menu-book|recipe-card|dish-asked|feed-recipe-ask|tell-sheet|recap-|teach-voice|sounds-sheet)/;

const NEWCOMER = ["menyou.startNewcomer()", "menyou.getStarted()", "menyou.setState({ birthday: { month: '04', day: '17', year: '2005' } })", "menyou.checkBirthday()", "menyou.signIn()"];

const LINK_REVIEWS = ["menyou.makeLink('p5')", ...[["priya", "gordon would cry"], ["dev", "who hurt you"]].map(([who, text]) => `menyou.sendToCook('p5', menyou.newVisitor('${who}'), { kind: 'typed', text: '${text}', dur: '' })`)];
const MINI_APP = ["menyou.openMiniApp(menyou.state.posts.find((p) => p.id === 'p5'))", "menyou.startMini()"];
const MINI_FACE = [...MINI_APP, "menyou.setMini({ aged: true })", "menyou.miniSpeak()"];
const MINI_TAKE = [...MINI_FACE, "menyou.doodleMini()", "menyou.patchVisitor(menyou.state.mini.who, { c: 'assets/faces/jennah_closed.webp', o: 'assets/faces/jennah_open.webp', real: true })", "menyou.checkTake({ kind: 'typed', text: 'ok I would eat this off the floor', dur: '' })"];

const SHOTS = [
  ["feed", []],
  ["feed-playing", ["menyou.playReview('p1', 'jennah', true)"], 900],
  ["feed-chomp", ["menyou.chomp('p1')"], 420],
  ["feed-dorm-hack", ["document.querySelector('.scroll').scrollTop = 960"]],
  ["feed-leftovers", ["document.querySelector('.scroll').scrollTop = 2260"]],
  ["feed-empty", ["menyou.setState({ emptyDemo: true })"]],
  ["dish", ["menyou.go({ s: 'dish', id: 'p1' })"]],
  ["dish-no-reviews", ["menyou.go({ s: 'dish', id: 'p3' })"]],
  ["dish-mine-crowded", ["menyou.go({ s: 'dish', id: 'p5' })"]],
  ["dish-head-steam", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.playReview('p5', 'jennah', false)"], 1150],
  ["dish-head-hat-pop", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.playReview('p5', 'mahdy', false)"], 520],
  ["dish-head-burnt", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.playReview('p5', 'adil', false)"], 1900],
  ["dish-typed-review", ["menyou.go({ s: 'dish', id: 'p4' })"]],
  ["review-recording", ["menyou.setState({ rec: { post: 'p1', ms: 3400, dx: 0, line: 'this croffle has commitment issues', who: 'adil' }, v: { on: true, open: true, loud: 0.9, side: 1 } })"]],
  ["review-type-sheet", ["menyou.openType('p1')"], 500],
  ["comeback-thread", ["menyou.go({ s: 'dish', id: 'p5' })", "document.querySelector('.screen .scroll').scrollTop = 900"]],
  ["comeback-playing", ["menyou.go({ s: 'dish', id: 'p1' })", "menyou.playComeback('p1', 'jennah', 1, false)"], 700],
  ["comeback-sheet", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.openComeback('p5', 'jennah')"], 500],
  ["comeback-sheet-typing", ["menyou.go({ s: 'dish', id: 'p1' })", "menyou.openComeback('p1', 'mahdy')", "menyou.setComeback({ typing: true, text: 'he made me two' })"], 500],
  ["review-undo", ["menyou.go({ s: 'dish', id: 'p1' })", "menyou.postReview('p1', { kind: 'voice', text: 'this croffle has commitment issues', dur: '0:03', recording: null })"], 900],
  ["start-clip-1-pick", ["menyou.openStartClip()"]],
  ["start-clip-2-say-it", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })"], 700],
  ["start-clip-3-send", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })", "menyou.sayToFood({ kind: 'typed', text: 'this croffle has commitment issues', dur: '' })"], 500],
  ["start-clip-4-waiting", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })", "menyou.sayToFood({ kind: 'typed', text: 'this croffle has commitment issues', dur: '' })", "menyou.sendClipTo('jennah')"], 900],
  ["start-clip-5-finished", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })", "menyou.sayToFood({ kind: 'typed', text: 'this croffle has commitment issues', dur: '' })", "menyou.sendClipTo('jennah')", "menyou.clipAnswered({ who: 'jennah', kind: 'typed', text: 'ok but who taught you that', dur: '' })"], 3300],
  ["start-clip-6-last-word", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })", "menyou.sayToFood({ kind: 'typed', text: 'this croffle has commitment issues', dur: '' })", "menyou.sendClipTo('jennah')", "menyou.clipAnswered({ who: 'jennah', kind: 'typed', text: 'ok but who taught you that', dur: '' })", "menyou.changeClip('last')"], 3200],
  ["finish-clip", ["menyou.openFinishClip('clip-jennah')"], 1300],
  ["widget-add-1-hold", ["menyou.showWidgetSteps()"], 1200],
  ["widget-add-2-edit", ["menyou.showWidgetSteps()"], 4600],
  ["widget-add-3-done", ["menyou.showWidgetSteps()"], 7400],
  ["feed-munching", [], 700],
  ["feed-munching-two", ["menyou.setState({ munch: { p1: 'gone' } })", "document.querySelector('.scroll').scrollTop = 200"], 900],
  ["feed-caught", ["menyou.setState({ munch: { p1: 'gone' } })", "document.querySelector('.scroll').scrollTop = 380"], 330],
  ["share-ready", ["menyou.openShare('p5', 'adil')"], 4400],
  ["share-doodle", ["menyou.openShare('p5', 'jennah')"], 1500],
  ["review-link-sheet", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.openLink('p5')"], 900],
  ["review-link-page", ["menyou.openWebPage('p5')"]],
  ["review-link-type", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'who hurt you' })"]],
  ["review-link-blocked-words", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'should you be eating that' })", "menyou.postWebReview()"]],
  ["review-link-birthday", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'who hurt you' })", "menyou.postWebReview()"]],
  ["review-link-sent", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'who hurt you', aged: true })", "menyou.postWebReview()"], 1000],
  ["review-link-chomp", ["menyou.openWebPage('p5')", "menyou.chomp('p5', menyou.state.weblink.who)"], 700],
  ["link-reviews-to-okay", [...LINK_REVIEWS, "menyou.go({ s: 'dish', id: 'p5' })", "document.querySelector('.screen .scroll').scrollTop = 330"]],
  ["link-review-no-thanks", [...LINK_REVIEWS, "menyou.go({ s: 'dish', id: 'p5' })", "menyou.turnDownLinkReview(menyou.state.linkReviews[1])"], 500],
  ["notifications-link-reviews", [...LINK_REVIEWS, "menyou.go({ s: 'notifs' })"]],
  ["mini-app-1-card", ["menyou.openMiniApp(menyou.state.posts.find((p) => p.id === 'p5'))"], 700],
  ["mini-app-2-plate", MINI_APP],
  ["mini-app-3-birthday", [...MINI_APP, "menyou.miniSpeak()"]],
  ["mini-app-4-face", MINI_FACE],
  ["mini-app-5-say-it", [...MINI_FACE, "menyou.doodleMini()", "menyou.patchVisitor(menyou.state.mini.who, { c: 'assets/faces/jennah_closed.webp', o: 'assets/faces/jennah_open.webp', real: true })"]],
  ["mini-app-6-check", MINI_TAKE, 500],
  ["mini-app-7-sent", [...MINI_TAKE, "menyou.setMini({ name: 'zee' })", "menyou.sendTake()"], 500],
  ["meal-night-buzz", ["menyou.makeSunday(true)"], 700],
  ["meal-night-you-ate", ["menyou.setState({ sunday: true, posts: menyou.state.posts.map((p) => (p.id === 'p5' ? { ...p, mins: 3, days: 0 } : p)) })"]],
  ["meal-night-days", ["menyou.openGroup('crew')", "menyou.toggleMealDay('crew', 'wed')"], 500],
  ["always-okay-ask", ["menyou.openClipOkay('c1')", "menyou.answerClip('real')"], 500],
  ["always-okay-new-member", ["menyou.setAlways('crew', true)", "menyou.patchGroup('crew', (g) => ({ members: g.members.concat(['lena']) }))", "menyou.go({ s: 'settings' })", "menyou.setState({ sheet: 'clips' })"], 500],
  ["review-cancel", ["menyou.setState({ rec: { post: 'p1', ms: 3400, dx: -110, line: 'this croffle has commitment issues', who: 'adil' } })"]],
  ["camera-1-snap", ["menyou.openCam()"]],
  ["camera-2-cut", ["menyou.openCam()", "menyou.setCam({ step: 'cut' })"], 700],
  ["camera-3-ready", ["menyou.openCam()", "menyou.setCam({ step: 'ready' })"]],
  ["camera-4-done", ["menyou.openCam()", "menyou.setCam({ step: 'done' })"]],
  ["camera-3-ready-group", ["menyou.openCam()", "menyou.setCam({ step: 'ready', group: menyou.state.groups[0].id })"]],
  ["ate-out-takeout", ["menyou.openTell('b4')"], 500],
  ["ate-out-dining", ["menyou.openTell('p7')"], 500],
  ["ate-out-card", ["menyou.openRecipe('p9')"]],
  ["where-to-eat", ["menyou.openSpots()"]],
  ["where-to-eat-dining", ["menyou.openSpots()", "menyou.setState({ spotKind: 'dining' })"]],
  ["feed-sunday", ["menyou.setState({ sunday: true })"]],
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => ["sunday-roast-" + (n + 1), ["menyou.openSundayRoast(menyou.state.groups[0].id)", "void menyou.playShow(" + n + ")"], 1300]),
  ["camera-3-ready-framed", ["menyou.openCam()", "menyou.setCam({ step: 'ready', noCut: true, cutFailed: true, view: 'frame', table: 'check' })"]],
  ["year-1-title", ["menyou.openYear()", "void menyou.playShow(0)"], 1300],
  ["year-2-count", ["menyou.openYear()", "void menyou.playShow(1)"], 1300],
  ["year-3-most-made", ["menyou.openYear()", "void menyou.playShow(2)"], 1300],
  ["year-4-roast-doodle", ["menyou.openYear()", "void menyou.playShow(3)"], 1300],
  ["year-5-roast", ["menyou.openYear()", "void menyou.playShow(4)"], 1300],
  ["year-6-chomped", ["menyou.openYear()", "void menyou.playShow(6)"], 1300],
  ["year-7-end", ["menyou.openYear()", "void menyou.playShow(7)"], 1300],
  ["restaurant-you", ["menyou.root('you')"]],
  ["restaurant-friend", ["menyou.go({ s: 'rest', who: 'jennah' })"]],
  ["restaurant-greeting", ["menyou.go({ s: 'rest', who: 'adil' })", "menyou.greet('adil')"], 800],
  ["closet-hats", ["menyou.go({ s: 'level' })"]],
  ["closet-tables", ["menyou.go({ s: 'level' })", "menyou.setState({ cat: 'tables' })"]],
  ["friends-sheet", ["menyou.setState({ sheet: 'friends' })"], 500],
  ["group-sheet", ["menyou.openGroup('brunch')"], 500],
  ["group-new", ["menyou.newGroup()"], 500],
  ["add-friends-sheet", ["menyou.setState({ sheet: 'add' })"], 500],
  ["find-username", ["menyou.setState({ sheet: 'find', findText: '@lenabakes' })"], 500],
  ["my-code", ["menyou.openCode('mine')"]],
  ["scan-code", ["menyou.openCode('scan')"], 900],
  ["scan-found", ["menyou.openCode('scan')"], 3300],
  ["notifications", ["menyou.go({ s: 'notifs' })"]],
  ["notifications-chomps", ["menyou.openCam()", "menyou.postDish()", "menyou.friendBites(menyou.state.posts[0].id, 'mahdy')", "menyou.friendBites(menyou.state.posts[0].id, 'jennah')", "menyou.go({ s: 'notifs' })"]],
  ["notifications-ask", ["menyou.setState({ notifPermission: 'unasked' })", "menyou.askForNotifs()"], 500],
  ["notifications-iphone-prompt", ["menyou.setState({ iosPrompt: true })"], 500],
  ["more-sheet", ["menyou.setState({ sheet: 'more', sheetPost: 'p1', sheetWho: 'adil' })"], 500],
  ["report-sheet", ["menyou.setState({ sheet: 'report', sheetPost: 'p1', sheetWho: 'adil' })"], 500],
  ["blocked", ["menyou.setState({ blocked: { mahdy: true } })", "menyou.go({ s: 'blocked' })"]],
  ["settings", ["menyou.go({ s: 'settings' })"]],
  ["clips-with-you", ["menyou.go({ s: 'settings' })", "menyou.setState({ sheet: 'clips' })"], 500],
  ["clip-okay", ["menyou.openClipOkay('c1')"], 500],
  ["delete-sheet", ["menyou.go({ s: 'settings' })", "menyou.setState({ sheet: 'delete' })"], 500],
  ["deleted", ["menyou.setState({ deleted: true })"]],
  ["voice", ["menyou.go({ s: 'voice' })"]],
  ["teach-voice", ["menyou.openTeach()", "menyou.setState({ teach: { got: [true, false, false], hold: 1 } })"]],
  ["sounds-sheet", [...NEWCOMER, "menyou.finishOnboarding()", "menyou.postReview('welcome', { kind: 'voice', text: 'the fold on these', dur: '0:03' })", "menyou.closeUndo()"], 4600],
  ["widgets-small", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetShown: 'review' })"]],
  ["widgets-medium", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetSize: 'medium', widgetShown: 'review' })"]],
  ["widgets-new-dish", ["menyou.go({ s: 'widgets' })"]],
  ["widgets-chomp", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetShown: 'bite' })"]],
  ["widgets-large", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetSize: 'large', widgetShown: 'review' })"]],
  ["onboarding-welcome-talks", ["menyou.startNewcomer()"], 1700],
  ["onboarding-welcome", ["menyou.startNewcomer()"], 4400],
  ["onboarding-birthday", ["menyou.startNewcomer()", "menyou.getStarted()"]],
  ["onboarding-birthday-check", ["menyou.startNewcomer()", "menyou.getStarted()", "menyou.setState({ birthday: { month: '04', day: '17', year: '2005' } })", "menyou.checkBirthday()"]],
  ["onboarding-from-group-link", ["menyou.startNewcomer(true)"], 4400],
  ["onboarding-too-young", ["menyou.startNewcomer()", "menyou.go({ s: 'too-young' })"]],
  ["restaurant-rename", ["menyou.go({ s: 'settings' })", "[...document.querySelectorAll('button')].find((b) => b.textContent.includes('Restaurant name')).click()"]],
  ["onboarding-face", [...NEWCOMER, "menyou.openFace()"]],
  ["onboarding-face-yell", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'open' } })"]],
  ["onboarding-face-camera-off", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'off' } })"]],
  ["onboarding-face-hat", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'got' } })"], 700],
  ["onboarding-head-talks", [...NEWCOMER, "menyou.openShop()"], 1500],
  ["onboarding-invite", [...NEWCOMER, "menyou.go({ s: 'onb-invite' })", "menyou.setState({ onb: { contacts: true } })"]],
  ["feed-new-person", [...NEWCOMER, "menyou.finishOnboarding()"]],
  ["restaurant-new-person", [...NEWCOMER, "menyou.finishOnboarding()", "menyou.root('you')"]],
  ["camera-style-view", ["menyou.openCam()", "menyou.setCam({ step: 'style' })"]],
  ["camera-style-background", ["menyou.openCam()", "menyou.setCam({ step: 'style', view: 'square', panel: 'table', table: 'marble' })"]],
  ["camera-style-stickers", ["menyou.openCam()", "menyou.setCam({ step: 'style', view: 'sticker', panel: 'stickers' })", "menyou.addSticker('star')", "menyou.addSticker('heart')", "menyou.addSticker('sparkle')"]]
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const queue = SHOTS.map((shot, i) => [String(i + 1).padStart(2, "0"), ...shot]);

async function shoot() {
  const page = await browser.newPage({ viewport: { width: 600, height: 920 }, deviceScaleFactor: 2 });
  while (queue.length) {
    const [number, name, steps, wait = 350] = queue.shift();
    await page.goto(BASE + (PARKED.test(name) ? "/?later" : ""));
    await page.waitForFunction(() => window.menyou);
    await page.evaluate(() => {
      let byte = 0;
      speechSynthesis.speak = () => {};
      Math.random = () => 0.5;
      crypto.getRandomValues = (bytes) => bytes.fill((byte += 37) % 248);
    });
    await page.addStyleTag({ content: "#phone { border-radius: 0 !important; box-shadow: none !important; }" });
    for (const js of steps) await page.evaluate(js);
    await page.waitForTimeout(wait);
    await page.locator("#phone").screenshot({ path: `${OUT}${number}-${name}.png` });
  }
}

await Promise.all(Array.from({ length: PAGES }, shoot));
await browser.close();
console.log(`${SHOTS.length} screenshots in screenshots/`);
