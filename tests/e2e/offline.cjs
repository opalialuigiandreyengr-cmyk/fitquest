// Offline mode: every screen opens without internet, and what is logged waits on the phone until it can be sent.
// Needs a finished build: run `npm run prod:local` instead of dev:local.
// Then: node tests/e2e/offline.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const REAL = process.env.BASE_URL || "http://localhost:3000", B = "http://localhost:3005";
const http = require("node:http");
// Stands between the phone and the app, to play Wi-Fi that leads nowhere.
let stuck = false;
const wire = http.createServer((q, r) => {
  if (stuck) return;
  q.pipe(http.request(REAL + q.url, { method: q.method, headers: q.headers }, (a) => { r.writeHead(a.statusCode, a.headers); a.pipe(r); }).on("error", () => r.destroy()));
}).listen(3005);
const FS = "http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("response", (r) => r.status() === 404 && console.log("404", r.url().slice(0, 200)));
  p.on("pageerror", (e) => errs.push("PE " + e.message));
  let tok;
  p.on("request", (r) => { const a = r.headers().authorization; if (a && r.url().includes("/api/")) tok = a; });
  try {
    await p.goto(B, { timeout: 40000 });
    const [pop] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: "Continue with Google" }).click()]);
    await pop.waitForLoadState("load");
    for (let i = 0; i < 8 && !(await pop.locator("#email-input").isVisible()); i++) {
      await pop.getByText("Add new account").click({ timeout: 3000 }).catch(() => {});
      await pop.waitForTimeout(700);
    }
    await pop.locator("#email-input").fill("offline-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const hero = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    const made = await api("/api/hero", hero, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    // Turns plain data into what the emulator takes.
    const v = (x) => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === "object" ? { mapValue: { fields: f(x) } } : typeof x === "number" ? (Number.isInteger(x) ? { integerValue: x } : { doubleValue: x }) : typeof x === "boolean" ? { booleanValue: x } : { stringValue: x };
    const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
    const put = async (path, data, mask = "") => { const r = await fetch(user + path + mask, { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f(data) }) }); if (!r.ok) throw new Error(await r.text()); };
    const shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const note = p.getByText("You're offline.", { exact: false });
    const text = (t) => p.getByText(t, { exact: false }).first().waitFor();
    const SCREENS = { "/quests": "cleared", "/log": "Fasting timer", "/coach": "Coach", "/progress": "Progress", "/hero": "Ryu Test", "/log/exercise": "How long?", "/log/record": "What will you do?", "/progress/activities": "Exercise", "/log/fasting": "Stay safe", "/quests/story": "Main story", "/progress/body": "Body", "/progress/calendar": "Calendar", "/progress/report": "report", "/hero/badges": "badges earned", "/hero/edit": "Hero name", "/hero/goal": "goal", "/hero/shop": "shop", "/settings": "Opens offline", "/settings/ai": "AI", "/settings/erase": "Delete my account", "/settings/export": "Full copy", "/settings/look": "App colors", "/settings/reminders": "Reminders" };

    const drank = await api("/api/water", { day, add: { id: "11111111-1111-4111-8111-111111111111", ml: 750 } });
    if (!drank.ok()) throw new Error("water " + await drank.text());
    await tab("Log");
    await text("750");
    await p.goto(B + "/settings");
    await p.getByRole("button", { name: /^Opens offline\s*Ready$/ }).waitFor({ timeout: 30000 });
    ok("the app gets its offline copy by itself", true);
    const copy = await p.evaluate(async () => {
      let files = 0, bytes = 0, text = "";
      for (const n of await caches.keys()) for (const q of await (await caches.open(n)).keys()) { const b = await (await (await caches.open(n)).match(q, { ignoreVary: true })).blob(); files++; bytes += b.size; if (!/image|font/.test(b.type)) text += await b.text(); }
      return { files, kb: Math.round(bytes / 1024), own: /Ryu Test|offline-\d+@/.test(text) };
    });
    console.log("copy:", copy.files, "files,", copy.kb, "KB");
    ok("nothing personal is in that copy", !copy.own);

    await ctx.setOffline(true);
    await note.waitFor();
    ok("it says so when the internet goes", true);
    await p.evaluate(() => { window.same = 1; });
    await p.getByRole("link", { name: /^Reminders/ }).click();
    await p.waitForURL("**/settings/reminders");
    await p.waitForTimeout(600);
    ok("screens still open smoothly", await p.evaluate(() => window.same === 1));

    // Like closing the app and opening it again on a plane.
    const missing = [];
    for (const [path, words] of Object.entries(SCREENS)) {
      const t = Date.now();
      await p.goto(B + path);
      await p.locator(".splash").waitFor({ state: "detached" }).catch(() => missing.push(path + " splash"));
      await text(words).catch(() => missing.push(path));
      if (new URL(p.url()).pathname !== path) missing.push(path + " moved to " + p.url());
      if (Date.now() - t > 5000) missing.push(path + " slow " + (Date.now() - t));
      if (!(await p.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth)))) missing.push(path + " picture");
    }
    console.log("trouble:", missing);
    ok("every screen opens without internet", !missing.length);
    const start = Date.now();
    await p.goto(B);
    await p.waitForURL("**/quests");
    await text("cleared");
    ok("it opens from the Home Screen", true);
    console.log("open ms:", Date.now() - start);
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/o-quests.png" });
    await tab("Log");
    await text("750");
    ok("today's entries are there", true);
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/o-log.png" });
    await p.evaluate(() => scrollTo(0, 0));
    await p.getByRole("button", { name: /250/ }).first().click();
    await text("1,000");
    await p.getByText("You're offline. 1 entry", { exact: false }).waitFor();
    await p.getByRole("button", { name: "Add food" }).click();
    const sheet = p.locator("dialog");
    await sheet.getByRole("searchbox").or(sheet.getByRole("textbox")).first().fill("Boiled egg");
    await sheet.getByRole("button", { name: /^Boiled egg/ }).first().click();
    await p.getByRole("button", { name: "Add to today" }).click();
    await p.getByRole("list", { name: "Eaten today" }).getByText("Boiled egg").waitFor();
    await tab("Quests");
    await p.getByText(/^Walk .* steps$/).click();
    await p.getByText("You're offline. 3 entries", { exact: false }).waitFor();
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/o-kept.png" });
    ok("water, food and a quest are kept on the phone", await p.getByRole("checkbox", { name: /steps/ }).isChecked());
    await p.goto(B);
    await p.getByText("1 of 5 cleared").waitFor();
    await tab("Log");
    await text("1,000");
    ok("they are still there after closing the app", await p.getByText("You're offline. 3 entries", { exact: false }).count() === 1 && await p.getByText("Boiled egg").count() === 1);
    for (let i = 0; i < 3; i++) { await p.getByRole("button", { name: /^Other/ }).click(); await p.getByLabel("Amount in ml").fill("1500"); await p.getByRole("button", { name: "Add", exact: true }).click(); await p.waitForTimeout(200); }
    await text("5,500");
    await p.getByRole("button", { name: /^Other/ }).click();
    await p.getByLabel("Amount in ml").fill("1000");
    await p.getByRole("button", { name: "Add", exact: true }).click();
    await text("more than 6 L");
    ok("the 6 L limit holds without internet too", await p.getByText("5,500").count() > 0);
    await tab("Coach");
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/o-coach.png" });
    ok("the notice doesn't cover the chat box", await p.evaluate(() => document.querySelector("textarea").getBoundingClientRect().bottom <= document.querySelector(".offline-note").getBoundingClientRect().top));
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    await ctx.setOffline(false);
    await note.waitFor({ state: "detached" });
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => k.includes("outbox")), null, { timeout: 20000 });
    const read = async (path) => (await (await fetch(user + path, { headers: owner })).json()).fields;
    const mine = await read("/days/" + day);
    const count = (k) => mine[k]?.arrayValue.values?.length ?? 0;
    ok("back online, everything is sent once", count("drinks") === 5 && count("meals") === 1 && mine.done.arrayValue.values.some((x) => x.stringValue === "steps"));
    await tab("Log");
    await text("5,500");
    ok("and it still shows", await p.getByText("Boiled egg").count() === 1);

    // Logged yesterday evening, sent this morning. It belongs to yesterday.
    const before = shift(day, -1), box = (items) => p.evaluate(([k, i]) => localStorage.setItem(k, JSON.stringify(i)), ["fitquest:outbox:" + uid, items]);
    await put("", { startedOn: shift(day, -20), streak: { day: shift(day, -2), counted: true, count: 4, best: 4, shields: 0, used: 0, lost: 0 } }, "?updateMask.fieldPaths=startedOn&updateMask.fieldPaths=streak");
    await box([...["steps", "protein"].map((id, i) => ({ key: "k" + i, kind: "quests", day: before, data: { id, done: true } })),
      { key: "s", kind: "sleep", day: before, data: { sleep: { bed: "22:00", wake: "06:00" } } }, { key: "m", kind: "mood", day: before, data: { mood: { level: 4 } } },
      { key: "w", kind: "workout", day: before, data: { planned: 3, minutes: 20, moves: [{ id: "squat", sets: [10, 10, 10] }] } }, { key: "old", kind: "quests", day: shift(day, -12), data: { id: "steps", done: true } }]);
    await p.goto(B + "/quests");
    await p.getByText("1 entry couldn't be saved.", { exact: false }).waitFor();
    await p.getByRole("button", { name: "Keep going" }).click(); // The late quests were enough for level 2.
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/o-refused.png" });
    const late = await read("/days/" + before), st = (await read("")).streak.mapValue.fields;
    ok("late entries count for their own day and keep the streak", ["steps", "protein", "sleep"].every((id) => late.done.arrayValue.values.some((x) => x.stringValue === id)) && st.day.stringValue === before && st.counted.booleanValue && +st.count.integerValue === 5);
    ok("so do late sleep, mood and a workout", !!late.sleep && !!late.mood && +late.workout.mapValue.fields.minutes.integerValue === 20);
    await p.getByRole("button", { name: "Okay", exact: true }).click();
    await p.waitForTimeout(300);
    ok("one that is too old is told, then dropped", await p.getByText("couldn't be saved.", { exact: false }).count() === 0 && !(await read("/days/" + shift(day, -12))));
    const plain = await api("/api/quests", { day: before, id: "water", done: true });
    ok("the server still refuses other days without that mark", plain.status() === 409);

    // Wi-Fi without internet: the phone thinks it's online.
    stuck = true;
    const t = Date.now();
    await p.goto(B + "/quests");
    await text("cleared");
    console.log("stuck Wi-Fi open ms:", Date.now() - t);
    ok("Wi-Fi that leads nowhere doesn't keep it closed", Date.now() - t < 8000);
    stuck = false;

    // A newer version replaces the old copy.
    await p.evaluate(async () => { await (await caches.open("app-old")).put("/offline-done", new Response("")); });
    await p.goto(B + "/settings");
    await p.waitForFunction(async () => (await caches.keys()).length === 1, null, { timeout: 15000 });
    ok("older copies are removed", true);

    await p.getByRole("link", { name: "Back to hero" }).click();
    await tab("Quests");
    await ctx.setOffline(true);
    await p.getByText(/^Eat .* protein$/).click();
    await p.getByText("You're offline. 1 entry", { exact: false }).waitFor();
    await tab("Hero");
    await p.getByRole("link", { name: "Settings" }).click();
    await p.getByRole("button", { name: "Sign out", exact: true }).click();
    await p.getByRole("button", { name: "Tap again to sign out" }).click();
    await p.getByText("signing out deletes it", { exact: false }).waitFor();
    ok("signing out warns about entries that weren't sent", true);
    await p.getByRole("button", { name: "Sign out anyway" }).click();
    await p.getByRole("button", { name: "Continue with Google" }).waitFor();
    await p.waitForTimeout(1500); // The app reloads itself once everything is cleared.
    await p.goto(B + "/progress");
    await p.getByRole("button", { name: "Continue with Google" }).waitFor();
    ok("signed out offline, nothing of the hero is left", await p.getByText("Ryu Test").count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/oxfail.png" });
  }
  console.log("console errors:", errs.filter((e) => !/INTERNET_DISCONNECTED/.test(e)));
  await b.close();
  wire.close();
  wire.closeAllConnections();
})();
