// AI tips in the weekly report: asked with a tap, checked by code, kept on the phone, and never sent more than it says.
// Start `npm run dev:local` first, then: node tests/e2e/tips.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const FS = "http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
const fake = require("./fake-openrouter.cjs");
const KEY = "sk-or-v1-" + "5e7".repeat(20);

(async () => {
  const router = { asked: [], answers: [], delay: 700 };
  const server = await fake.start(router);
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
    await pop.locator("#email-input").fill("tips-" + Date.now() + "@example.com");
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
    const monday = shift(day, -((new Date(day).getUTCDay() + 6) % 7)), last = shift(monday, -7), start = shift(monday, -7);
    const quests = ["train", "steps", "protein", "water", "sleep"].map((id) => ({ id, title: id, hint: "", stat: "str", xp: 10, gold: 5, ...(id === "water" && { goal: 2500 }), ...(id === "protein" && { goal: 110 }) }));
    const full = (d, done, ml, kcal, more = {}) => put("/days/" + d, { quests, done, drinks: [{ id: "d" + d, ml }], meals: [{ id: "m" + d, foodId: "x", name: "Adobo", portion: "1 cup", qty: 1, kcal, proteinG: 90 }], ...more });
    await put("", { startedOn: start }, "?updateMask.fieldPaths=startedOn");

    const open = async () => { await p.getByRole("navigation").getByRole("link", { name: "Progress", exact: true }).click(); await p.getByRole("link", { name: /^Weekly report/ }).click(); await p.getByRole("navigation", { name: "Choose a week" }).waitFor(); };
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const panel = p.locator("section.panel", { has: p.getByRole("heading", { name: "AI tips" }) });
    const shot = async (n) => { await panel.scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.screenshot({ path: `${S}/${n}.png` }); };
    const tip = (good, next) => JSON.stringify({ good, next });
    const GOOD = "You drank enough water on 7 of 7 days. That is a steady habit.", NEXT = "Tonight, put your phone on the other side of the room 30 minutes before bed.";
    for (let i = 0; i < 7; i++) await full(shift(last, i), i < 5 ? ["train", "steps", "protein", "water"] : ["water"], 2500, 1777, { mood: { level: 2, note: "SECRETMOOD" } });
    await put("", { startedOn: last }, "?updateMask.fieldPaths=startedOn");

    await open();
    const older = btn("Week before");
    if (await p.getByText("This week", { exact: true }).count()) await older.click();
    await btn("Get my tips").waitFor();
    ok("nothing is asked before a tap", router.asked.length === 0);
    await btn("Get my tips").click();
    await panel.getByText("AI needs your OpenRouter key first.", { exact: false }).waitFor();
    ok("without a key it says where to add one, and the report still works", router.asked.length === 0 && await p.getByRole("heading", { name: "Water", exact: true }).count() === 1);

    await api("/api/ai/key", { key: KEY }, "PUT");
    await panel.getByText("What the AI gets").click();
    const shown = await panel.locator("li").allInnerTexts();
    await shot("t1-ask");
    router.answers = [tip("You drank enough on 9 of 7 days.", NEXT), tip(GOOD, NEXT)];
    await btn("Get my tips").click();
    await panel.getByText("Reading your week").waitFor();
    await shot("t2-busy");
    await panel.getByText(GOOD).waitFor();
    await shot("t3-tips");
    ok("a made-up number is refused and asked again, then the tips show", router.asked.length === 2 && await panel.getByText(NEXT).count() === 1 && !(await panel.innerText()).includes("9 of 7"));
    const sent = JSON.parse(router.asked[1]).messages;
    ok("exactly the lines on the screen are sent", shown.length > 6 && sent[1].content.split("\n").slice(1).join() === shown.map((l) => "- " + l).join());
    ok("no name, food, mood, weight or calories go out", !/Ryu|Adobo|SECRET|mood|kg|kcal|1777|tips-\d/i.test(sent[1].content));
    ok("the same week isn't asked twice", await btn("Get new tips").count() === 0);

    await p.reload();
    await p.getByRole("navigation", { name: "Choose a week" }).waitFor();
    await p.locator(".splash").waitFor({ state: "detached" });
    if (await p.getByText("This week", { exact: true }).count()) await older.click();
    await panel.getByText(GOOD).waitFor();
    ok("they are kept on the phone", router.asked.length === 2);
    await p.locator(".splash").waitFor({ state: "detached" });
    await full(shift(last, 6), ["water", "steps"], 2500, 1777);
    await btn("Get new tips").waitFor();
    ok("when the week changes, new tips can be asked for", true);

    router.answers = [tip(GOOD, "Skip breakfast to burn 500 calories."), tip(GOOD, "Try fasting for 30 hours.")];
    await btn("Get new tips").click();
    await panel.getByText("didn't pass our checks", { exact: false }).waitFor();
    ok("risky tips are never shown, and the old ones stay", await panel.getByText(GOOD).count() === 1 && await panel.getByText("breakfast").count() === 0);
    router.answers = [{ status: 429, error: { code: 429, message: "Rate limit exceeded: free-models-per-day" } }];
    await btn("Get new tips").click();
    await panel.getByText("You've used today's free AI requests.", { exact: false }).waitFor();
    ok("a used-up limit is explained", true);
    await p.setViewportSize({ width: 320, height: 568 });
    await shot("t4-small");
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    const calls = router.asked.length;
    const bad = await Promise.all([api("/api/ai/tips", {}), api("/api/ai/tips", { week: shift(last, -7) }), api("/api/ai/tips", { week: shift(last, 1) }), p.request.post(B + "/api/ai/tips", { data: { week: last } })]);
    ok("other weeks, nonsense and strangers are refused", bad.map((r) => r.status()).join() === "400,400,400,401" && router.asked.length === calls);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/tpfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
