// Exercise outside the quests: typing it in, recording a walk with pretend GPS, pausing, closing the app midway, records, undoing, offline.
// Start `npm run dev:local` first, then: node tests/e2e/exercise.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const FS = "http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true, geolocation: { latitude: 14.58, longitude: 120.98, accuracy: 6 }, permissions: ["geolocation"] });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  await p.clock.install();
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
    await pop.locator("#email-input").fill("move-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const v = (x) => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === "object" ? { mapValue: { fields: f(x) } } : typeof x === "number" ? { integerValue: x } : typeof x === "boolean" ? { booleanValue: x } : { stringValue: x };
    const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
    const put = async (path, data, mask = []) => { const r = await fetch(user + path + "?" + mask.map((m) => "updateMask.fieldPaths=" + m).join("&"), { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f(data) }) }); if (!r.ok) throw new Error(await r.text()); };
    const plain = (x) => x.mapValue ? open(x.mapValue.fields) : x.arrayValue ? (x.arrayValue.values ?? []).map(plain) : x.integerValue !== undefined ? Number(x.integerValue) : Object.values(x)[0];
    const open = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, x]) => [k, plain(x)]));
    const saved = async () => open((await (await fetch(user, { headers: owner })).json()).fields);
    const until = async (test) => { for (let i = 0; i < 40; i++) { const h = await saved(); if (test(h)) return h; await p.waitForTimeout(150); } throw new Error("waited too long for the saved hero"); };
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    const shift = (n) => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const xp = (t) => p.getByText(t, { exact: true }).first().waitFor();
    const dayDoc = async () => open((await (await fetch(user + "/days/" + today, { headers: owner })).json()).fields);
    const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: S + "/" + n + ".png", fullPage: true }); };

    // By hand
    await tab("Log");
    const panel = p.locator("section", { has: p.getByRole("heading", { name: "Exercise", exact: true }) });
    await panel.getByText("It counts too", { exact: false }).waitFor();
    await panel.screenshot({ path: S + "/x-empty.png" });
    await p.getByRole("link", { name: "Add exercise" }).click();
    await p.getByText("How long?").waitFor();
    await btn("Save exercise").click();
    ok("it asks for the minutes", await p.getByText("Enter whole minutes", { exact: false }).isVisible());
    await btn("Run").click();
    await p.getByLabel("Minutes", { exact: true }).fill("10");
    await p.getByLabel(/^Distance/).fill("42");
    await btn("Save exercise").click();
    ok("an impossible speed is caught", await p.getByText("faster than anyone", { exact: false }).isVisible());
    await btn("Basketball").click();
    ok("distance goes away for sports", await p.getByLabel(/^Distance/).count() === 0);
    await btn("45").click();
    await shot("x-form");
    await btn("Save exercise").click();
    await p.waitForURL("**/log");
    await panel.getByText("Basketball").waitFor();
    await xp("20 / 100 XP");
    ok("45 minutes of basketball is saved and gives 20 XP", (await dayDoc()).active === 45);

    await p.getByRole("link", { name: "Add exercise" }).click();
    await btn("Strength").click();
    await btn("30").click();
    await btn("Add a move").click();
    await btn("Save exercise").click();
    ok("a move needs a name", await p.getByText("Each move needs a name", { exact: false }).isVisible());
    await p.getByLabel("Move 1").fill("Bench press");
    await p.getByLabel("Kg").fill("42,5");
    await p.setViewportSize({ width: 320, height: 568 });
    ok("the form fits a small phone", await fits());
    await shot("x-form-small");
    await p.setViewportSize({ width: 390, height: 844 });
    await btn("Save exercise").click();
    await p.waitForURL("**/log");
    await panel.getByText("Strength").click();
    await panel.getByText("3 × 10 at 42.5 kg").waitFor();
    await xp("20 / 100 XP");
    ok("a gym session keeps its sets, and a second exercise pays nothing more", true);

    // GPS
    let lat = 14.58, lng = 120.98;
    // Small steps, like a real phone: about 11 m every 8 seconds.
    const go = async (steps, dlat, dlng) => {
      for (let i = 0; i < steps; i++) {
        lat += dlat; lng += dlng;
        await ctx.setGeolocation({ latitude: lat, longitude: lng, accuracy: 6 });
        await p.clock.fastForward(8000);
        await p.waitForTimeout(25);
      }
    };
    await p.getByRole("link", { name: "Record with GPS" }).click();
    await p.getByText("What will you do?").waitFor();
    await shot("x-ready");
    await btn("Start walk").click();
    await p.getByText("GPS is good").waitFor();
    ok("recording starts and finds the place", true);
    await go(60, 0.0001, 0);
    const kms = async () => Number(await p.locator("dd").first().textContent());
    const first = await kms();
    ok(`distance grows (${first} km)`, first > 0.6 && first < 0.72);
    const streets = (where) => where.locator('.street-map[data-state="ready"]').waitFor({ timeout: 20000 });
    await streets(p);
    ok("the streets show while recording", await p.getByRole("link", { name: "OpenStreetMap" }).isVisible());
    await p.waitForTimeout(2500);
    await shot("x-live");
    await btn("Pause").click();
    await p.getByText("Paused").first().waitFor();
    const t0 = await p.locator("dd").nth(1).textContent();
    await p.clock.fastForward(60000);
    lat += 0.004;
    await ctx.setGeolocation({ latitude: lat, longitude: lng, accuracy: 6 });
    ok("a pause stops the time", (await p.locator("dd").nth(1).textContent()) === t0);
    await btn("Carry on").click();
    await p.getByText("GPS is good").waitFor();
    await p.waitForTimeout(200);
    ok("what was covered while paused doesn't count", Math.abs(await kms() - first) < 0.03);
    await go(20, 0, 0.0001);

    await p.getByRole("link", { name: "Back to log" }).click();
    await panel.getByRole("link", { name: /^Walk/ }).waitFor();
    ok("the log shows it while it goes on", true);
    await go(10, 0, 0.0001);
    const before = await panel.getByRole("link", { name: /^Walk/ }).textContent();
    await p.reload();
    await panel.getByRole("link", { name: /^Walk/ }).waitFor();
    const km = (t) => Number(/([\d.]+) km/.exec(t)[1]);
    ok("closing the app keeps the recording", km(before) > 0.9 && Math.abs(km(await panel.getByRole("link", { name: /^Walk/ }).textContent()) - km(before)) < 0.03);
    await panel.getByRole("link", { name: /^Walk/ }).click();
    await p.getByText("GPS is good").waitFor();
    await go(20, -0.0001, 0);
    await p.getByText("Each kilometre").waitFor();
    await p.setViewportSize({ width: 320, height: 568 });
    ok("the recorder fits a small phone", await fits());
    await shot("x-live-small");
    await p.setViewportSize({ width: 390, height: 844 });
    await btn("Finish").click();
    await p.getByText("Well done!").waitFor();
    await streets(p);
    await p.waitForTimeout(2500);
    await shot("x-review");
    await p.getByRole("button", { name: /^Save walk, 1\.\d+ km/ }).click();
    await p.waitForURL("**/log");
    await panel.locator("summary", { hasText: "Walk" }).click();
    await panel.getByRole("img", { name: /^The route/ }).waitFor();
    await streets(panel);
    await p.waitForTimeout(2500);
    await panel.screenshot({ path: S + "/x-log.png" });
    await btn("Open the big map").click();
    const big = p.getByRole("dialog", { name: "Map" });
    await streets(big);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: S + "/x-big.png" });
    ok("the big map fills the screen", await big.evaluate((e) => { const b = e.getBoundingClientRect(), m = e.querySelector("canvas").getBoundingClientRect(); return b.top === 0 && m.bottom > innerHeight - 50 && m.width === innerWidth; }));
    const had = await big.locator(".maplibregl-marker").first().boundingBox();
    await p.mouse.move(200, 500); await p.mouse.down(); await p.mouse.move(120, 420, { steps: 5 }); await p.mouse.up();
    await p.waitForTimeout(300);
    ok("it can be moved around", Math.abs((await big.locator(".maplibregl-marker").first().boundingBox()).x - had.x) > 40);
    await big.getByRole("button", { name: "Close" }).click();
    await big.waitFor({ state: "detached" });
    ok("closing it goes back to the walk", await panel.locator("details[open]").count() === 1);

    // The picture to share
    await p.evaluate(() => {
      window.shared = [];
      const real = window.matchMedia.bind(window);
      window.matchMedia = (q) => (q === "(pointer: coarse)" ? { matches: true } : real(q));
      navigator.canShare = () => true;
      navigator.share = async ({ files: [f] }) => { shared.push({ name: f.name, type: f.type, bytes: Array.from(new Uint8Array(await f.arrayBuffer())) }); };
    });
    await btn("Share as a picture").click();
    const win = p.getByRole("dialog", { name: "Share picture" }), share = win.getByRole("button", { name: "Share or save" });
    const take = async (name) => {
      await share.click({ timeout: 25000 });
      await p.waitForFunction(() => shared.length);
      const f = await p.evaluate(() => shared.pop()), png = Buffer.from(f.bytes);
      require("node:fs").writeFileSync(S + "/" + name + ".png", png);
      return { ...f, png, size: [png.readUInt32BE(16), png.readUInt32BE(20)].join("x") };
    };
    const safe = await take("x-share-streets");
    ok("a picture with streets goes to the share sheet", safe.size === "1080x1350" && safe.type === "image/png" && await win.getByText("Your name and start time are not in", { exact: false }).isVisible());
    await p.screenshot({ path: S + "/x-share-window.png" });
    ok("home is hidden unless asked", await win.getByRole("switch").isChecked());
    await win.getByRole("switch").click();
    await win.getByText("People may see where you live", { exact: false }).waitFor();
    const whole = await take("x-share-whole");
    ok("turning that off shows the whole way", !whole.png.equals(safe.png));
    await win.getByRole("switch").click();
    await win.getByRole("button", { name: "Line only" }).click();
    await take("x-share-line");
    await win.getByRole("button", { name: "No route" }).click();
    await take("x-share-none");
    ok("the route can be left out", await win.getByRole("switch").count() === 0);
    await p.route("https://tiles.openfreemap.org/**", (r) => r.abort());
    await win.getByRole("button", { name: "Street map" }).click();
    await win.getByText("The street map couldn't load", { exact: false }).waitFor({ timeout: 20000 });
    ok("without the map server it still makes one, and says so", await share.isEnabled());
    await p.unroute("https://tiles.openfreemap.org/**");
    await p.setViewportSize({ width: 320, height: 568 });
    ok("the share window fits a small phone", await win.evaluate((e) => e.scrollWidth <= e.clientWidth));
    await p.screenshot({ path: S + "/x-share-small.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    await win.getByRole("button", { name: "Close" }).click();
    await win.waitFor({ state: "detached" });
    const d = await dayDoc(), w = d.acts.find((a) => a.type === "walk");
    ok(`the walk is saved with its route and splits (${w.km} km)`, w.km > 1.1 && w.km < 1.3 && w.gps.route.length > 5 && w.gps.route.length < 400 && w.gps.splits.length === 1 && w.gps.best1 > 0);
    ok("nothing of it stays on the phone", await p.evaluate(() => localStorage.getItem("fitquest:track")) === null);

    // Long enough for the steps quest, typed in
    await p.getByRole("link", { name: "Add exercise" }).click();
    await btn("Walk").click();
    await p.getByLabel("Minutes", { exact: true }).fill("100");
    await p.getByLabel(/^Distance/).fill("8");
    await btn("Save exercise").click();
    await p.waitForURL("**/log");
    await tab("Quests");
    ok("walking far enough clears the steps quest", await p.getByRole("checkbox", { name: /steps/ }).isChecked());

    // Older days, records and history
    const old = (n, km, secs, best1) => ({ quests: d.quests, done: [], active: Math.round(secs / 60), acts: [{ id: crypto.randomUUID(), type: "run", minutes: Math.round(secs / 60), km, gps: { start: Date.parse(shift(-n)), secs, splits: Array(Math.floor(km)).fill(0).map((_, i) => best1 + i * 9), best1, ...(km >= 5 && { best5: best1 * 5 + 40 }), route: w.gps.route } }] });
    await put("/days/" + shift(-3), old(3, 5, 1800, 340));
    await put("/days/" + shift(-20), old(20, 3, 1000, 320));
    await tab("Progress");
    await p.getByRole("link", { name: /^Exercise/ }).click();
    await p.getByRole("heading", { name: "Records" }).waitFor();
    await p.locator(".record", { hasText: "Fastest km" }).getByText("5:20").waitFor();
    ok("records find the farthest and the fastest", await p.getByText("Fastest 5 km", { exact: true }).isVisible() && await p.locator(".record").getByText("29:00").isVisible());
    const all = p.getByRole("list", { name: "All exercise" });
    ok("the list has everything, newest first", await all.locator("details").count() === 6 && /today/.test(await all.locator("summary").first().textContent()));
    await shot("x-history");
    await all.locator("summary", { hasText: "5 km" }).first().click();
    await p.setViewportSize({ width: 320, height: 568 });
    await streets(all);
    ok("the history fits a small phone", await fits());
    await shot("x-history-small");
    await p.setViewportSize({ width: 390, height: 844 });
    const last = all.locator("details").last();
    await last.locator("summary").click();
    ok("an old one can't be removed any more", await last.getByRole("button", { name: "Remove" }).count() === 0 && await last.getByRole("button", { name: "Share as a picture" }).isVisible());
    const three = all.locator("details", { hasText: "5 km, 30:00" });
    await three.getByRole("button", { name: "Remove" }).click();
    await three.getByRole("button", { name: "Tap again to remove" }).click();
    await three.waitFor({ state: "detached" });
    ok("one from this week can be removed", await all.locator("details").count() === 5);

    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Calendar/ }).click();
    await p.getByText("Other exercise").waitFor();
    ok("the calendar shows it", await p.getByText("45 min", { exact: true }).isVisible());
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Weekly report/ }).click();
    const next = btn("Week after");
    await next.waitFor();
    if (await next.isEnabled()) await next.click();
    await p.getByText("of other exercise", { exact: false }).waitFor();
    ok("the weekly report counts it", true);
    await p.getByRole("link", { name: "Back to progress" }).click();

    // Offline, then undo everything
    await tab("Log");
    await p.route("**/api/activity", (r) => r.abort());
    await p.getByRole("link", { name: "Add exercise" }).click();
    await btn("Dance").click();
    await btn("15").click();
    await btn("Save exercise").click();
    await p.waitForURL("**/log");
    await panel.getByText("Dance").waitFor();
    ok("offline it shows at once and waits", !(await dayDoc()).acts.some((a) => a.type === "dance"));
    await p.unroute("**/api/activity");
    await p.clock.fastForward(31000);
    for (let i = 0; i < 40 && !(await dayDoc()).acts.some((a) => a.type === "dance"); i++) await p.waitForTimeout(200);
    ok("and is sent later", (await dayDoc()).acts.some((a) => a.type === "dance"));
    await p.route("https://tiles.openfreemap.org/**", (r) => r.abort());
    await p.reload();
    await panel.locator("summary", { hasText: "1.21 km" }).click();
    await panel.locator('.street-map[data-state="waiting"] svg[aria-label^="The route"]').waitFor();
    await p.clock.fastForward(13000);
    await panel.getByText("The street map couldn't load", { exact: false }).waitFor();
    ok("without the map server the drawn route takes its place", await panel.getByRole("img", { name: /^The route/ }).isVisible());
    await panel.screenshot({ path: S + "/x-nomap.png" });
    await panel.locator("summary", { hasText: "1.21 km" }).click();
    for (const name of ["Basketball", "Strength", "Walk", "Walk", "Dance"]) {
      const card = panel.locator("details", { hasText: name }).first(), n = await panel.locator("details").count();
      if (!(await card.evaluate((e) => e.open))) await card.locator("summary").click();
      await card.getByRole("button", { name: "Remove" }).click();
      await card.getByRole("button", { name: "Tap again to remove" }).click();
      for (let i = 0; i < 40 && await panel.locator("details").count() === n; i++) await p.waitForTimeout(100);
    }
    const end = await until((h) => h.progress.xp === 0 && h.progress.level === 1);
    ok("removing everything takes back all XP, gold and the steps quest", end.progress.gold === 0 && (await dayDoc()).done.length === 0 && !(await dayDoc()).acts);

    // No permission
    await ctx.clearPermissions();
    await ctx.setGeolocation(null);
    await p.evaluate(() => { navigator.geolocation.watchPosition = (_, no) => { setTimeout(() => no({ code: 1, PERMISSION_DENIED: 1 })); return 1; }; });
    await p.getByRole("link", { name: "Record with GPS" }).click();
    await btn("Start walk").click();
    await p.getByText("isn't allowed to use your location", { exact: false }).waitFor();
    ok("without permission it says how to turn it on", await btn("Start walk").isVisible());
    await shot("x-denied");

    const bad = async (data) => (await api("/api/activity", { day: today, ...data })).status();
    const id = crypto.randomUUID();
    ok("the server refuses nonsense, other days and strangers", [await bad({ add: { id, type: "run", minutes: 1, km: 50 } }), await bad({ add: { id, type: "fly", minutes: 5 } }), (await api("/api/activity", { day: "2026-01-01", remove: id })).status(), (await p.request.post(B + "/api/activity", { data: { day: today, remove: id } })).status()].join() === "400,400,409,401");
    await Promise.all([1, 2, 3].map(() => bad({ add: { id, type: "yoga", minutes: 20 } })));
    ok("the same one sent three times counts once", (await dayDoc()).acts.length === 1 && (await saved()).progress.xp === 20);

    const real = errs.filter((e) => !/net::ERR|Failed to load resource|WebChannel|Could not reach Cloud Firestore/.test(e));
    ok("no errors on the screen", !real.length);
    if (real.length) console.log(real);
  } catch (e) {
    console.log("FAIL stopped: " + e.message.slice(0, 700));
    process.exitCode = 1;
    await p.screenshot({ path: S + "/x-stop.png" }).catch(() => {});
  }
  await b.close();
})();
