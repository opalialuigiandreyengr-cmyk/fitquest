// Sleep log: saving, the quest, short nights, wrong times, removing, and the report and calendar.
// Start `npm run dev:local` first, then: node tests/e2e/sleep.cjs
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
    await pop.locator("#email-input").fill("sleep-" + Date.now() + "@example.com");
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
    const panel = p.locator("section", { has: p.getByRole("heading", { name: "Last night's sleep" }) });
    const set = async (bed, wake) => { await p.getByLabel("Went to bed").fill(bed); await p.getByLabel("Woke up").fill(wake); };
    const xp = (t) => p.getByText(t, { exact: true }).first().waitFor();
    const call = async (sleep) => (await api("/api/sleep", { day, sleep })).status();

    await tab("Log");
    await panel.getByRole("img", { name: "7 h 30 min of sleep" }).waitFor();
    ok("it starts from the times in the profile", await p.getByLabel("Went to bed").inputValue() === "23:00" && await xp("0 / 100 XP") === undefined);
    await panel.scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    await panel.screenshot({ path: S + "/z-new.png" });

    await set("11:00", "06:30");
    await btn("Save my sleep").click();
    await p.getByText("That makes 19 h 30 min. Check AM and PM.").waitFor();
    ok("an AM and PM mix-up is caught", true);
    await set("01:00", "05:30");
    await btn("Save my sleep").click();
    await p.getByText("That was a short night.", { exact: false }).waitFor();
    await xp("0 / 100 XP");
    ok("a short night is saved kindly, without the quest", true);
    await p.waitForTimeout(300);
    await panel.screenshot({ path: S + "/z-short.png" });

    await set("22:45", "06:30");
    await btn("Update my sleep").click();
    await p.getByText("Well rested! Sleep quest cleared.").waitFor();
    await xp("20 / 100 XP");
    ok("7 hours clears the quest", true);
    await p.waitForTimeout(300);
    await panel.screenshot({ path: S + "/z-good.png" });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await panel.screenshot({ path: S + "/z-small.png" });
    await p.setViewportSize({ width: 390, height: 844 });
    await tab("Quests");
    ok("the quest shows as cleared", await p.getByRole("checkbox", { name: /Sleep 7 hours/ }).isChecked());

    await tab("Progress");
    await p.getByRole("link", { name: /^Calendar/ }).click();
    await p.getByText("7 h 45 min", { exact: true }).waitFor();
    ok("the calendar shows it", true);
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Weekly report/ }).click();
    const next = p.getByRole("button", { name: "Week after" });
    await next.waitFor();
    if (await next.isEnabled()) await next.click();
    await p.getByRole("img", { name: /^Sleep a night/ }).waitFor();
    ok("the weekly report shows it", await p.getByText("7 h 45 min", { exact: true }).count() >= 1);
    await p.waitForTimeout(500);
    await p.locator("section", { has: p.getByRole("heading", { name: "Sleep", exact: true }) }).screenshot({ path: S + "/z-report.png" });
    await p.getByRole("link", { name: "Back to progress" }).click();

    await tab("Log");
    await p.route("**/api/sleep", (r) => r.abort());
    await btn("Remove this night").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    ok("offline it says so and keeps the night", await btn("Remove this night").count() === 1);
    await p.unroute("**/api/sleep");
    await btn("Remove this night").click();
    await btn("Save my sleep").waitFor();
    await xp("0 / 100 XP");
    ok("removing takes the quest back", true);

    const codes = [await call({ bed: "25:00", wake: "06:00" }), await call({ bed: "06:00", wake: "06:00" }), await call({ bed: "08:00", wake: "06:00" }), (await api("/api/sleep", { day: "2026-01-01", sleep: null })).status()];
    const stranger = (await p.request.post(B + "/api/sleep", { data: { day, sleep: null } })).status();
    ok("the server refuses bad times, other days and strangers", codes.join() === "400,400,400,409" && stranger === 401);
    await Promise.all([1, 2, 3].map(() => call({ bed: "22:00", wake: "06:00" })));
    await xp("20 / 100 XP");
    ok("the same night sent three times pays once", true);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/zxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
