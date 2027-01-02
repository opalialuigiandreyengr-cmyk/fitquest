// Streaks: what counts, shields for missed days, and the comeback quest. Past days are faked in the local database.
// Start `npm run dev:local` first, then: node tests/e2e/streak.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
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
    await pop.locator("#email-input").fill("streak-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const DB = `http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/users/${uid}`;
    const owner = { authorization: "Bearer owner" };
    const hero = async () => (await (await p.request.get(DB, { headers: owner })).json()).fields;
    const back = (n) => new Date(Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date())) - n * 86400000).toISOString().slice(0, 10);
    // Puts the streak `n` days ago, and clears today.
    const travel = async (n, streak) => {
      const all = { counted: true, count: 0, best: 0, shields: 0, used: 0, lost: 0, ...streak };
      const fields = { day: { stringValue: back(n) }, ...Object.fromEntries(Object.entries(all).map(([k, v]) => [k, typeof v === "boolean" ? { booleanValue: v } : { integerValue: String(v) }])) };
      await p.request.delete(`${DB}/days/${back(0)}`, { headers: owner });
      await p.request.patch(`${DB}?updateMask.fieldPaths=streak`, { headers: owner, data: { fields: { streak: { mapValue: { fields } } } } });
      await p.waitForTimeout(500);
    };
    const panel = p.locator(".panel", { has: p.locator(".streak-pip") });
    const says = (t) => panel.getByText(t).waitFor();
    const quest = (t) => p.locator("label.quest", { hasText: t });
    const xp = async () => { const g = (await hero()).progress.mapValue.fields; return `${g.level.integerValue}/${g.xp.integerValue}/${g.gold.integerValue}`; };

    await says("Clear 3 more quests to start a streak.");
    await quest(/Walk [\d,]+ steps/).click();
    await says("Clear 2 more quests to start");
    await quest("Sleep 7 hours").click();
    await quest("Drink").click();
    await says("Today counts.");
    ok("three quests make the day count", await panel.getByText("1 day in a row").count() === 1);
    await p.waitForTimeout(400);
    await quest("Drink").click();
    await says("Clear 1 more quest to start");
    ok("undoing one takes the day back", await panel.getByText("Your streak").count() === 1);
    await quest("Move gently").click();
    await says("Today counts.");
    await p.waitForTimeout(600);
    ok("the minimum quest alone is enough", (await hero()).streak.mapValue.fields.counted.booleanValue === true);

    await travel(1, { count: 4, best: 9 });
    await says("5 days in a row");
    ok("the next day keeps the streak and shows the best", await panel.getByText("Best: 9 days").count() === 1 && await panel.getByText("Clear 3 more quests today to keep it.").count() === 1);
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({ path: S + "/s1-keep.png" });

    await travel(1, { count: 5, best: 9 });
    await quest("Move gently").click();
    await says("7 days in a row");
    await p.getByRole("img", { name: "1 of 2 shields" }).waitFor();
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/s2-shield.png" });
    ok("seven days earn a shield", await p.getByRole("img", { name: "7 of 7 days toward a shield" }).count() === 1);

    await travel(3, { count: 11, best: 12, shields: 2 });
    await says("2 shields covered the days you missed");
    ok("shields cover missed days by themselves", await panel.getByText("12 days in a row").count() === 1 && await p.getByRole("img", { name: "0 of 2 shields" }).count() === 1);

    await travel(4, { count: 11, best: 12, shields: 1 });
    await says("Comeback quest: +30 XP and 10 gold");
    await p.evaluate(() => scrollTo(0, 0));
    await p.screenshot({ path: S + "/s3-comeback.png" });
    const start = await xp();
    await quest("Move gently").click();
    await says("Comeback complete!");
    await p.waitForTimeout(900);
    if (await p.locator("dialog[open]").count()) await p.keyboard.press("Escape"); // The comeback can level up.
    const paid = await xp();
    await quest("Move gently").click();
    await says("Comeback quest:");
    await p.waitForTimeout(700);
    ok("the comeback pays 40 XP in all, and undo takes back exactly that", paid !== start && await xp() === start);
    await Promise.all([1, 2, 3].map(() => api("/api/quests", { day: back(0), id: "minimum", done: true })));
    ok("repeating the request never pays twice", await xp() === paid);
    const r = await Promise.all([api("/api/quests", { day: back(1), id: "minimum", done: true }), p.request.post(B + "/api/quests", { data: { day: back(0), id: "minimum", done: true } })]);
    ok("yesterday and signed-out requests refused", r.map((x) => x.status()).join() === "409,401");

    await travel(1, { count: 2 });
    const post = (ml) => api("/api/water", { day: back(0), add: { id: crypto.randomUUID(), ml } });
    await post(1500); await post(1500);
    await quest(/Walk [\d,]+ steps/).click();
    await quest("Sleep 7 hours").click();
    await says("4 days in a row");
    ok("quests cleared by the trackers count too", true);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    ok("small phone fits", await fits());
    await p.screenshot({ path: S + "/s4-small.png" });
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/sfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
