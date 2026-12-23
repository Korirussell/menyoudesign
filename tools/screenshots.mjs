import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const BASE = process.env.MENYOU_URL || "http://localhost:3000";
const OUT = fileURLToPath(new URL("../screenshots/", import.meta.url));

const PAGES = 3;

const NEWCOMER = ["menyou.startNewcomer()", "menyou.getStarted()", "menyou.setState({ birthday: { month: '04', day: '17', year: '2005' } })", "menyou.checkBirthday()", "menyou.signIn()"];

const SHOTS = [
  ["feed", []],
  ["feed-playing", ["menyou.playReview('p1', 'jennah', true)"], 900],
  ["feed-chomp", ["menyou.chomp('p1')"], 420],
  ["feed-dorm-hack", ["document.querySelector('.scroll').scrollTop = 960"]],
  ["feed-leftovers", ["document.querySelector('.scroll').scrollTop = 2260"]],
  ["feed-empty", ["menyou.setState({ emptyDemo: true })"]],
  ["dish", ["menyou.go({ s: 'dish', id: 'p1' })"]],
  ["dish-no-reviews", ["menyou.go({ s: 'dish', id: 'p3' })"]],
  ["dish-caption-playing", ["menyou.go({ s: 'dish', id: 'p1' })", "menyou.playCaption('p1')"], 700],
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
  ["start-clip-5-finished", ["menyou.openStartClip()", "menyou.setStarting({ photo: 'assets/photos/croffle_photo.webp', food: 'croffles', step: 'say', name: '3 am croffle' })", "menyou.sayToFood({ kind: 'typed', text: 'this croffle has commitment issues', dur: '' })", "menyou.sendClipTo('jennah')", "menyou.clipAnswered({ who: 'jennah', kind: 'typed', text: 'ok but who taught you that', dur: '' })"], 4600],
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
  ["roast-link-sheet", ["menyou.go({ s: 'dish', id: 'p5' })", "menyou.openLink('p5')"], 900],
  ["roast-link-page", ["menyou.openWebPage('p5')"]],
  ["roast-link-friend-as-doodle", ["menyou.openWebPage('p5')", "menyou.playOnWeb(menyou.state.posts.find((p) => p.id === 'p5'), { who: 'jennah', kind: 'typed', text: 'wait is that SPICY honey??' })"], 700],
  ["roast-link-say-it-out-loud", ["menyou.openWebPage('p5')", "menyou.setWeblink({ step: 'app' })"]],
  ["roast-link-sent", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'who hurt you' })", "menyou.postWebRoast()"], 1000],
  ["roast-link-chomp", ["menyou.openWebPage('p5')", "menyou.chomp('p5', menyou.state.weblink.who)"], 700],
  ["roast-link-type", ["menyou.openWebPage('p5')", "menyou.setWeblink({ text: 'who hurt you' })"]],
  ["roasts-to-okay", ["menyou.addRoast('p5', menyou.newVisitor('priya'), 'gordon would cry'); menyou.addRoast('p5', menyou.newVisitor('dev'), 'who hurt you')", "menyou.go({ s: 'dish', id: 'p5' })"]],
  ["notifications-roasts-to-okay", ["menyou.addRoast('p5', menyou.newVisitor('priya'), 'gordon would cry'); menyou.addRoast('p5', menyou.newVisitor('dev'), 'who hurt you')", "menyou.go({ s: 'notifs' })"]],
  ["review-cancel", ["menyou.setState({ rec: { post: 'p1', ms: 3400, dx: -110, line: 'this croffle has commitment issues', who: 'adil' } })"]],
  ["camera-1-snap", ["menyou.openCam()"]],
  ["camera-2-cut", ["menyou.openCam()", "menyou.setCam({ step: 'cut' })"], 700],
  ["camera-3-ready", ["menyou.openCam()", "menyou.setCam({ step: 'ready' })"]],
  ["camera-3-ready-takeout", ["menyou.openCam()", "menyou.setCam({ step: 'ready', source: 'takeout', name: 'Truck Tacos', capVoice: { ms: 6200 } })"]],
  ["camera-4-style-view", ["menyou.openCam()", "menyou.setCam({ step: 'style', table: 'check' })"]],
  ["camera-4-style-background", ["menyou.openCam()", "menyou.setCam({ step: 'style', view: 'square', panel: 'table', table: 'marble' })"]],
  ["camera-4-style-stickers", ["menyou.openCam()", "menyou.setCam({ step: 'style', view: 'sticker', panel: 'stickers' })", "menyou.addSticker('star')", "menyou.addSticker('heart')", "menyou.addSticker('sparkle')"]],
  ["camera-4-style-photo", ["menyou.openCam()", "menyou.setCam({ step: 'style', view: 'photo' })"]],
  ["camera-4-style-labels", ["menyou.openCam()", "menyou.setCam({ step: 'style', panel: 'labels' })", "document.querySelectorAll('button.chip')[4].click()", "document.querySelectorAll('button.chip')[5].click()"]],
  ["camera-5-done", ["menyou.openCam()", "menyou.setCam({ step: 'done' })"]],
  ["menu-book", ["menyou.openBook('me')"]],
  ["menu-book-search", ["menyou.openBook('me', 'pasta water')"]],
  ["recipe-card", ["menyou.openRecipe('b1')"]],
  ["recipe-card-friend", ["menyou.openRecipe('p1')"]],
  ["recipe-card-edit", ["menyou.openRecipe('b1')", "menyou.fixRecipe('b1')", "document.querySelector('.recipe').parentElement.scrollTop = 300"]],
  ["dish-asked", ["menyou.go({ s: 'dish', id: 'p3' })", "menyou.askRecipe('p3')"]],
  ["recipe-card-my-order", ["menyou.openRecipe('b4')", "menyou.setVerdict('b4', 'again')"]],
  ["takeout-ranked", ["menyou.openSpots()"]],
  ["camera-3-ready-framed", ["menyou.openCam()", "menyou.setCam({ step: 'ready', noCut: true, cutFailed: true, view: 'frame', table: 'check' })"]],
  ["year-1-title", ["menyou.openYear()", "void menyou.playYear(0)"], 1300],
  ["year-2-count", ["menyou.openYear()", "void menyou.playYear(1)"], 1300],
  ["year-3-most-made", ["menyou.openYear()", "void menyou.playYear(2)"], 1300],
  ["year-4-roast-doodle", ["menyou.openYear()", "void menyou.playYear(3)"], 1300],
  ["year-5-roast", ["menyou.openYear()", "void menyou.playYear(4)"], 1300],
  ["year-6-bitten", ["menyou.openYear()", "void menyou.playYear(6)"], 1300],
  ["year-7-end", ["menyou.openYear()", "void menyou.playYear(7)"], 1300],
  ["recipe-card-takeout", ["menyou.openRecipe('p9')"]],
  ["recipe-card-to-tell", ["menyou.openRecipe('p5')"]],
  ["recipe-card-guessed", ["menyou.openCam()", "menyou.postDish()", "menyou.openRecipe(menyou.state.posts[0].id)"]],
  ["menu-book-saved", ["menyou.openBook('me')", "menyou.setState({ book: { who: 'me', q: '', source: 'saved' } })"]],
  ["menu-book-friend", ["menyou.openBook('jennah')"]],
  ["feed-recipe-ask", ["document.querySelector('.recipeask').scrollIntoView({ block: 'center' })"]],
  ["tell-sheet", ["menyou.openTell('p5')"], 500],
  ["tell-sheet-takeout", ["menyou.openTell('b4')"], 500],
  ["recap-1-month", ["menyou.openRecap()", "menyou.showRecap(0)"], 1000],
  ["recap-2-dishes", ["menyou.openRecap()", "menyou.showRecap(1)"], 1000],
  ["recap-3-most-made", ["menyou.openRecap()", "menyou.showRecap(2)"], 1000],
  ["recap-4-talker", ["menyou.openRecap()", "menyou.showRecap(3)"], 1000],
  ["recap-5-favourite", ["menyou.openRecap()", "menyou.showRecap(4)"], 1000],
  ["recap-6-menu", ["menyou.openRecap()", "menyou.showRecap(5)"], 1000],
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
  ["notifications-bites", ["menyou.openCam()", "menyou.postDish()", "menyou.friendBites(menyou.state.posts[0].id, 'mahdy')", "menyou.friendBites(menyou.state.posts[0].id, 'jennah')", "menyou.go({ s: 'notifs' })"]],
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
  ["widgets-bite", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetShown: 'bite' })"]],
  ["widgets-large", ["menyou.go({ s: 'widgets' })", "menyou.setState({ widgetSize: 'large', widgetShown: 'review' })"]],
  ["onboarding-welcome-talks", ["menyou.startNewcomer()"], 1700],
  ["onboarding-welcome", ["menyou.startNewcomer()"], 4400],
  ["onboarding-birthday", ["menyou.startNewcomer()", "menyou.getStarted()"]],
  ["onboarding-birthday-check", ["menyou.startNewcomer()", "menyou.getStarted()", "menyou.setState({ birthday: { month: '04', day: '17', year: '2005' } })", "menyou.checkBirthday()"]],
  ["onboarding-from-group-link", ["menyou.startNewcomer(true)"], 4400],
  ["onboarding-too-young", ["menyou.startNewcomer()", "menyou.go({ s: 'too-young' })"]],
  ["onboarding-1-name", NEWCOMER],
  ["onboarding-2-face", [...NEWCOMER, "menyou.openFace()"]],
  ["onboarding-2-face-yell", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'open' } })"]],
  ["onboarding-2-face-camera-off", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'off' } })"]],
  ["onboarding-2-face-hat", [...NEWCOMER, "menyou.openFace()", "menyou.setState({ selfie: { step: 'got' } })"], 700],
  ["onboarding-head-talks", [...NEWCOMER, "menyou.openShop()"], 1500],
  ["onboarding-invite", [...NEWCOMER, "menyou.go({ s: 'onb-invite' })", "menyou.setState({ onb: { contacts: true } })"]],
  ["onboarding-widget", [...NEWCOMER, "menyou.go({ s: 'onb-widget' })"]],
  ["feed-new-person", [...NEWCOMER, "menyou.finishOnboarding()"]],
  ["restaurant-new-person", [...NEWCOMER, "menyou.finishOnboarding()", "menyou.root('you')"]]
];

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const queue = SHOTS.map((shot, i) => [String(i + 1).padStart(2, "0"), ...shot]);

async function shoot() {
  const page = await browser.newPage({ viewport: { width: 600, height: 920 }, deviceScaleFactor: 2 });
  while (queue.length) {
    const [number, name, steps, wait = 350] = queue.shift();
    await page.goto(BASE);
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
