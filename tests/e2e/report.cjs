// Weekly report: this week, past weeks, charts, a quiet week, the first week, and what is hidden for some health flags.
// Start `npm run dev:local` first, then: node tests/e2e/report.cjs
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
    await pop.locator("#email-input").fill("report-" + Date.now() + "@example.com");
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
    const monday = shift(day, -((new Date(day).getUTCDay() + 6) % 7)), last = shift(monday, -7), older = shift(monday, -21);
    const quests = ["train", "steps", "protein", "water", "sleep"].map((id) => ({ id, title: id, hint: "", stat: "str", xp: 10, gold: 5, ...(id === "water" && { goal: 2500 }), ...(id === "protein" && { goal: 110 }) }));
    const full = (d, done, ml, kcal, more = {}) => put("/days/" + d, { quests, done, drinks: [{ id: "d" + d, ml }], meals: [{ id: "m" + d, foodId: "x", name: "Adobo", portion: "1 cup", qty: 1, kcal, proteinG: 90 }], ...more });
    await put("", { startedOn: shift(older, 2) }, "?updateMask.fieldPaths=startedOn");

    const open = async () => { await p.getByRole("navigation").getByRole("link", { name: "Progress", exact: true }).click(); await p.getByRole("link", { name: /^Weekly report/ }).click(); await p.getByRole("navigation", { name: "Choose a week" }).waitFor(); };
    const title = (t) => p.getByRole("heading", { name: t, exact: true }).waitFor();
    const go = (n) => p.getByRole("button", { name: n, exact: true }).click();

    // Last week: water every day, sleep never.
    const all = ["train", "steps", "protein", "water"];
    for (let i = 0; i < 7; i++) await full(shift(last, i), i < 5 ? all : ["water"], 2000 + i * 200, 1600 + i * 50, i < 2 ? { workout: { minutes: 20, moves: [{ id: "squat", sets: [10] }] } } : {});
    await full(shift(last, -3), ["water", "steps", "sleep"], 1500, 1500);
    await put("/weights/" + shift(last, -3), { kg: 65 });
    await put("/weights/" + shift(last, 5), { kg: 64.2 });

    await open();
    if (day === monday) { ok("on Monday it opens last week", await p.getByText("Last week", { exact: true }).count() === 1); await go("Week after"); }
    await title("Your week starts here");
    ok("a new week starts with a friendly blank", await p.getByRole("button", { name: "Week after" }).isDisabled());
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/r-empty.png" });

    await api("/api/water", { day, add: { id: "00000000-0000-4000-8000-000000000001", ml: 1500 } });
    await api("/api/quests", { day, id: "sleep", done: true });
    await p.getByText("1.5 L", { exact: true }).first().waitFor();
    ok("today's log shows up by itself", await p.getByText("so far.", { exact: false }).count() > 0);
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/r-now.png", fullPage: true });

    await go("Week before");
    await title("Steady week");
    ok("last week's score is right", await p.getByText("You cleared 63% of your daily quests.").count() === 1);
    ok("it names the strongest habit and one to work on", await p.getByText("Water, 7 of 7 days").count() === 1 && await p.getByText("Sleep, 0 of 7 days.").count() === 1);
    ok("workouts and minutes add up", await p.getByText("40 minutes in gates").count() === 1);
    ok("it compares with the week before", await p.getByText("more than the week before").count() >= 3);
    ok("water and meal averages are right", await p.getByText("2.6 L", { exact: true }).count() >= 1 && await p.getByText("1,750 kcal", { exact: true }).count() >= 1);
    ok("weight compares averages", await p.getByText("0.8 kg down from the week before.").count() === 1);
    ok("the grid reads as a table", await p.getByRole("row", { name: /Sleep/ }).getByText("Missed").count() === 7);
    const chart = p.getByRole("img", { name: /^Water a day/ });
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    await p.touchscreen.tap(box.x + box.width * (46 + 41.4 * 0.5) / 336, box.y + box.height / 2);
    ok("tapping a column reads that day", await p.getByRole("status").filter({ hasText: "Monday" }).getByText("2 L", { exact: true }).count() === 1);
    await chart.press("ArrowRight");
    ok("the arrow keys work too", await p.getByRole("status").filter({ hasText: "Tuesday" }).getByText("2.2 L", { exact: true }).count() === 1);
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/r-last.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    ok("it fits a small phone", await fits());
    await p.screenshot({ path: S + "/r-small.png", fullPage: true });
    await p.setViewportSize({ width: 390, height: 844 });

    await go("Week before");
    await p.getByText("2 weeks ago").waitFor();
    await go("Week before");
    await title("A quiet week");
    ok("it stops at the first week", await p.getByRole("button", { name: "Week before" }).isDisabled());

    const safe = await api("/api/hero", { ...hero, healthFlags: ["eatingDisorder"], goal: "fit", goalWeightKg: 64 }, "PUT");
    if (!safe.ok()) throw new Error("flags " + await safe.text());
    await go("Week after"); await go("Week after");
    await p.getByRole("img", { name: /^Protein a day/ }).waitFor();
    ok("calories and weight are hidden for an eating disorder history", await p.getByText("kcal").count() === 0 && await p.getByRole("heading", { name: "Weight" }).count() === 0);
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Weekly report/ }).waitFor();
    await p.waitForTimeout(800);
    await p.screenshot({ path: S + "/r-tab.png" });
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/rxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
