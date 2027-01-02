// Offline mode: every screen opens without internet, saving says it can't, and it all comes back.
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
    const SCREENS = { "/quests": "cleared", "/log": "Fasting timer", "/coach": "Coach", "/progress": "Progress", "/hero": "Ryu Test", "/log/fasting": "Stay safe", "/progress/body": "Body", "/progress/calendar": "Calendar", "/progress/report": "report", "/hero/edit": "Hero name", "/hero/goal": "goal", "/hero/shop": "shop", "/settings": "Opens offline", "/settings/ai": "AI", "/settings/export": "Save my data", "/settings/reminders": "Reminders" };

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
    await p.getByText("Can't reach FitQuest", { exact: false }).first().waitFor();
    ok("saving says it can't, and changes nothing", await p.getByText("1,000").count() === 0);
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
    await tab("Log");
    await p.getByRole("button", { name: /250/ }).first().click();
    await text("1,000");
    ok("back online, saving works again", true);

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

    await ctx.setOffline(true);
    await p.getByRole("button", { name: "Sign out", exact: true }).click();
    await p.getByRole("button", { name: "Tap again to sign out" }).click();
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
