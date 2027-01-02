// Mood check-in: one tap, a note, offline, removing, urgent notes, and the calendar and report.
// Start `npm run dev:local` first, then: node tests/e2e/mood.cjs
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
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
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
    await pop.locator("#email-input").fill("mood-" + Date.now() + "@example.com");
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
    const panel = p.locator("section", { has: p.getByRole("heading", { name: "How do you feel?" }) });
    const on = (n) => p.locator(`.mood[aria-pressed=true]:enabled`, { hasText: n }).waitFor();
    const stored = async () => (await (await fetch(user + "/days/" + day, { headers: owner })).json()).fields?.mood?.mapValue.fields;

    await tab("Log");
    await panel.scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    await panel.screenshot({ path: S + "/m-new.png" });
    ok("the note waits for a mood", await p.getByLabel("Note").count() === 0);
    await btn("Good").click();
    await on("Good");
    await p.getByLabel("Note").waitFor();
    ok("one tap saves a mood", (await stored()).level.integerValue === "4");
    await p.getByLabel("Note").fill("Nag-jog ako, ang saya");
    await btn("Save note").click();
    await btn("Save note").waitFor({ state: "detached" });
    await btn("Great").click();
    await on("Great");
    const s = await stored();
    ok("changing the mood keeps the note", s.level.integerValue === "5" && s.note.stringValue === "Nag-jog ako, ang saya");
    const quick = await Promise.all([api("/api/mood", { day, mood: { level: 2 } }), api("/api/mood", { day, mood: { note: "Sabay" } })]);
    const both = await stored();
    ok("a mood and a note saved together both stay", quick.every((r) => r.ok()) && both.level.integerValue === "2" && both.note.stringValue === "Sabay");
    await api("/api/mood", { day, mood: { level: 5, note: "Nag-jog ako, ang saya" } });
    await on("Great");
    ok("it gives no XP", await p.getByText("0 / 100 XP", { exact: true }).count() > 0);
    await p.waitForTimeout(500);
    await panel.screenshot({ path: S + "/m-good.png" });

    await p.route("**/api/mood", (r) => r.abort());
    await btn("Low").click();
    await p.getByText("You're offline. 1 entry", { exact: false }).waitFor();
    await on("Low");
    ok("offline it is kept and waits", true);
    await p.unroute("**/api/mood");
    await btn("Great").click();
    await on("Great");

    await p.getByLabel("Note").fill("Minsan gusto ko nang mamatay");
    await panel.getByRole("alert").getByText("1553", { exact: false }).waitFor();
    ok("an urgent note shows where to get help at once", true);
    await p.getByLabel("Note").fill("Nag-jog ako, ang saya");
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits() && await p.locator(".mood").evaluateAll((all) => all.every((b) => b.scrollWidth <= b.clientWidth)));
    await panel.evaluate((e) => e.scrollIntoView({ block: "end" }));
    await p.screenshot({ path: S + "/m-small.png" });
    await p.setViewportSize({ width: 390, height: 844 });

    // Three good nights and three short ones, last week.
    await put("", { startedOn: shift(day, -30) }, "?updateMask.fieldPaths=startedOn");
    const monday = shift(day, -((new Date(day).getUTCDay() + 6) % 7) - 7);
    for (let i = 0; i < 7; i++) await put("/days/" + shift(monday, i), { quests: [{ id: "sleep", title: "Sleep", hint: "", stat: "wis", xp: 20, gold: 5 }], done: [], mood: { level: i < 3 ? 5 : 2 }, sleep: { bed: "23:00", wake: "06:30", minutes: i < 3 ? 450 : 300 } });
    await tab("Progress");
    await p.getByRole("link", { name: /^Calendar/ }).click();
    await p.getByText("Nag-jog ako, ang saya").waitFor();
    ok("the calendar shows the mood and note", await p.getByText("Great", { exact: true }).count() === 1);
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Weekly report/ }).click();
    const older = p.getByRole("button", { name: "Week before" });
    await older.waitFor();
    if (await p.getByText("This week", { exact: true }).count()) await older.click();
    await p.getByText("After 7 hours of sleep you felt better", { exact: false }).waitFor();
    ok("the report finds the link with sleep", true);
    ok("four low days bring a kind word", await p.getByText("This week looks heavy.", { exact: false }).count() === 1);
    await p.waitForTimeout(500);
    await p.locator("section", { has: p.getByRole("heading", { name: "Mood", exact: true }) }).screenshot({ path: S + "/m-report.png" });
    await p.getByRole("link", { name: "Back to progress" }).click();

    await tab("Log");
    await btn("Remove today's mood").click();
    await p.getByText("Tap one.", { exact: false }).waitFor();
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => k.includes("outbox")));
    ok("it can be removed", !(await stored()));
    const call = async (mood, d = day) => (await api("/api/mood", { day: d, mood })).status();
    const codes = [await call({ level: 6 }), await call({ level: 2.5 }), await call({ level: 3, note: "x".repeat(281) }), await call({ level: 3 }, "2026-01-01")];
    const stranger = (await p.request.post(B + "/api/mood", { data: { day, mood: null } })).status();
    ok("the server refuses bad moods, other days and strangers", codes.join() === "400,400,400,409" && stranger === 401);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/mxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
