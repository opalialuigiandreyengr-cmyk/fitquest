// Calendar: month grid, a day with everything, an empty day, today, the first month, and what is hidden for some health flags.
// Start `npm run dev:local` first, then: node tests/e2e/calendar.cjs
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
    await pop.locator("#email-input").fill("calendar-" + Date.now() + "@example.com");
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
    const [y, m] = day.split("-").map(Number);
    const month = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7), first = new Date(Date.UTC(y, m - 3, 15)).toISOString().slice(0, 10);
    const quests = ["train", "steps", "protein", "water", "sleep"].map((id) => ({ id, title: "Quest " + id, hint: "", stat: "str", xp: 10, gold: 5 }));
    const all = quests.map((q) => q.id);
    const meal = (id, name, qty, kcal, proteinG) => ({ id, foodId: id, name, portion: "1 cup", qty, kcal, proteinG });
    await put("", { startedOn: first }, "?updateMask.fieldPaths=startedOn");
    await put(`/days/${month}-10`, { quests, done: all, workout: { minutes: 24, moves: [{ id: "squat", sets: [10, 12] }] }, drinks: [{ id: "a", ml: 1500 }, { id: "b", ml: 750 }], meals: [meal("a", "Chicken adobo", 1, 320, 28), meal("b", "Rice", 1.5, 300, 6)] });
    await put(`/days/${month}-11`, { quests, done: all.slice(0, 3) });
    await put(`/days/${month}-12`, { quests, done: ["water"] });
    await put(`/days/${month}-13`, { quests, done: [], minimum: true });
    await put(`/days/${month}-14`, { quests, done: [] });
    await put(`/weights/${month}-10`, { kg: 64.5 });

    const go = (n) => p.getByRole("button", { name: n, exact: true }).click();
    const long = (d) => new Intl.DateTimeFormat("en-PH", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(Date.parse(d));
    const cell = (d) => p.getByRole("button", { name: new RegExp("^" + long(d) + ",") });
    await p.getByRole("navigation").getByRole("link", { name: "Progress", exact: true }).click();
    await p.getByRole("link", { name: /^Calendar/ }).click();
    await p.getByRole("navigation", { name: "Choose a month" }).waitFor();
    await p.locator("section section", { hasText: "Weight" }).getByText("64 kg", { exact: true }).waitFor();
    ok("it opens on today", await cell(day).getAttribute("aria-pressed") === "true" && await p.getByRole("button", { name: "Month after" }).isDisabled());
    await api("/api/water", { day, add: { id: "00000000-0000-4000-8000-000000000001", ml: 500 } });
    await p.getByText("0.5 L", { exact: true }).waitFor();
    ok("today's log shows up by itself", true);

    await go("Month before");
    await p.getByText("1 gate and 1 all-clear day this month.").waitFor();
    ok("a month opens on its last day with entries", await cell(`${month}-13`).getAttribute("aria-pressed") === "true" && await p.getByText("Move gently for 5 minutes").count() === 1);
    const levels = await Promise.all([10, 11, 12, 13, 14, 15].map((d) => cell(`${month}-${d}`).getAttribute("data-level")));
    ok("days are coloured by their quests", levels.join() === "3,2,1,1,0,0");
    await cell(`${month}-10`).click();
    await p.getByText("5 of 5 quests cleared").waitFor();
    ok("a day shows its workout", await p.getByText("10, 12 reps").count() === 1 && await p.getByText("24 min", { exact: true }).count() === 1);
    ok("a day shows its meals", await p.getByText("620 kcal, 34 g protein").count() === 1 && await p.getByText("Chicken adobo").count() === 1);
    ok("a day shows its water and weight", await p.getByText("2.25 L", { exact: true }).count() === 1 && await p.getByText("64.5 kg", { exact: true }).count() === 1);
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/k-day.png", fullPage: true });
    const start = new Date(month + "-01").getUTCDay(), col = (start + 6) % 7;
    const [a, grid] = [await cell(`${month}-01`).boundingBox(), await p.locator(".month").boundingBox()];
    ok("the first day sits under its weekday", Math.round((a.x - grid.x) / (grid.width / 7)) === col);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    const size = await cell(`${month}-10`).boundingBox();
    ok("it fits a small phone", await fits() && size.height >= 44);
    await p.screenshot({ path: S + "/k-small.png", fullPage: true });
    await p.setViewportSize({ width: 390, height: 844 });
    await cell(`${month}-14`).click();
    await p.getByText("Nothing was logged this day.").waitFor();
    ok("an emptied day says so", true);

    await go("Month before");
    await cell(first).waitFor();
    ok("it stops at the first month, and earlier days can't be opened", await p.getByRole("button", { name: "Month before" }).isDisabled() && await cell(first.slice(0, 8) + "14").isDisabled() && await cell(first).isEnabled());
    await p.screenshot({ path: S + "/k-first.png" });

    const safe = await api("/api/hero", { ...hero, healthFlags: ["eatingDisorder"], goal: "fit", goalWeightKg: 64 }, "PUT");
    if (!safe.ok()) throw new Error("flags " + await safe.text());
    await go("Month after");
    await cell(`${month}-10`).click();
    await p.getByText("34 g protein", { exact: true }).waitFor();
    ok("calories and weight are hidden for an eating disorder history", await p.getByText("kcal").count() === 0 && await p.getByText("64.5 kg").count() === 0);
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Calendar/ }).waitFor();
    await p.waitForTimeout(800);
    await p.screenshot({ path: S + "/k-tab.png", fullPage: true });
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/kxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
