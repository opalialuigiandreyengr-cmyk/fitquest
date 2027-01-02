// Logging water and meals from the coach: offered as cards, saved only after a tap.
// Start `npm run dev:local` first, then: node tests/e2e/coach-log.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const fake = require("./fake-openrouter.cjs");
const KEY = "sk-or-v1-" + "5e7".repeat(20);

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("pageerror", (e) => errs.push("PE " + e.message));
  const router = { left: 47 };
  const server = await fake.start(router);
  let tok, leaks = 0;
  p.on("response", async (r) => { if (r.url().startsWith(B) && (await r.text().catch(() => "")).includes(KEY)) leaks++; });
  p.on("request", (r) => { const a = r.headers().authorization; if (a && r.url().includes("/api/")) tok = a; });
  try {
    await p.goto(B, { timeout: 40000 });
    const [pop] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: "Continue with Google" }).click()]);
    await pop.waitForLoadState("load");
    for (let i = 0; i < 8 && !(await pop.locator("#email-input").isVisible()); i++) {
      await pop.getByText("Add new account").click({ timeout: 3000 }).catch(() => {});
      await pop.waitForTimeout(700);
    }
    await pop.locator("#email-input").fill("coachlog-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const box = p.getByLabel("Message to the coach");
    const chat = p.getByRole("list", { name: "Chat" });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const say = async (text) => { await box.fill(text); await btn("Send").click(); };
    const asked = () => router.asked.length;
    const sent = () => JSON.parse(router.asked.at(-1)).messages;
    router.asked = [];
    router.answers = [];
    await api("/api/ai/key", { key: KEY }, "PUT");
    const card = (name) => p.getByRole("region", { name });
    const logged = async () => { await tab("Log"); await p.getByText("ml to go.").or(p.getByText("Potion full!")).waitFor(); await p.waitForTimeout(600); const t = await p.locator("main").innerText(); await tab("Coach"); return t; };
    const posts = [];
    p.on("request", (r) => r.method() === "POST" && /api\/(water|meals)$/.test(r.url()) && posts.push(r.url()));
    await tab("Coach");
    await btn("Send").waitFor();

    router.pace = 90;
    router.answers = ["Good job. Tap the card to add it.\n\n[LOG WATER 500]"];
    await p.getByRole("button", { name: /I drank 2 glasses/ }).click();
    let peeked = false;
    while (!(await card("Log water").count())) { if (/\[|LOG WA/.test(await chat.innerText().catch(() => ""))) peeked = true; await p.waitForTimeout(25); }
    router.pace = 15;
    ok("water is offered as a card, and its code is never shown", !peeked && (await card("Log water").innerText()).includes("500 ml of water"));
    await p.waitForTimeout(500);
    ok("nothing is saved before the tap", posts.length === 0);
    await p.screenshot({ path: S + "/l1-water.png" });
    await btn("Log water").click();
    await p.getByText("Logged. See it").waitFor();
    ok("one tap logs it once, and the card is used up", posts.length === 1 && await btn("Log water").count() === 0 && /500\s*ml\s*of/.test(await logged()));

    router.answers = ["Nice meal.\n\n[LOG MEAL 2 cups rice and a mystery stew]"];
    await say("I ate 2 cups rice and a mystery stew");
    await btn("Check meal").waitFor();
    ok("the coach is told what was already logged", JSON.parse(router.asked.at(-1)).messages[0].content.includes("- WATER 500"));
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/l2-meal.png" });
    router.answers = [JSON.stringify({ items: [{ list_id: "", name: "Mystery stew", portion: "1 bowl", qty: 1, kcal: 300, protein_g: 20 }] })];
    await btn("Check meal").click();
    await p.getByText("Check this before you add it").waitFor();
    ok("the meal opens on its estimate, sent once", asked() === 3 && router.asked.at(-1).includes("mystery stew") && posts.length === 1);
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/l3-check.png" });
    await btn("Close").click();
    await p.locator("dialog").waitFor({ state: "detached" });
    ok("closing without adding saves nothing and keeps the card", posts.length === 1 && await btn("Check meal").count() === 1);
    router.answers = [JSON.stringify({ items: [{ list_id: "", name: "Mystery stew", portion: "1 bowl", qty: 1, kcal: 300, protein_g: 20 }] })];
    await btn("Check meal").click();
    await btn("Add 1 food to today").click();
    await p.locator("dialog").waitFor({ state: "detached" });
    await card("Log meal").getByText("Logged.").waitFor();
    ok("adding it logs the meal", /Mystery stew[\s\S]*300 kcal/.test(await logged()) && await btn("Check meal").count() === 0);

    router.answers = ["Here you go. [LOG WATER 250]"];
    await say("one glass");
    await btn("Not now").click();
    ok("Not now leaves it out", await chat.getByText("Not logged.", { exact: true }).count() === 1 && posts.length === 2);

    router.answers = ["Okay. [LOG WATER 2000]"];
    await say("2 liters");
    await btn("Log water").waitFor();
    let calls = 0;
    await p.route("**/api/water", (r) => (++calls === 2 ? r.fulfill({ status: 500, json: { error: "Pretend problem." } }) : r.continue()));
    await btn("Log water").click();
    await p.getByText("Pretend problem.").waitFor();
    await btn("Log water").click();
    await card("Log water").last().getByText("Logged.").waitFor();
    await p.unroute("**/api/water");
    ok("trying again after a problem doesn't log twice", /2,500\s*ml\s*of/.test(await logged()));

    router.answers = ["I've logged your water."];
    await say("log water");
    await chat.getByText("Nothing was logged.").waitFor();
    ok("a false 'I logged it' is corrected by the app", true);

    router.answers = ["Sure. [LOG WATER 300]"];
    await say("300 ml");
    await btn("Log water").waitFor();
    await p.evaluate(() => {
      const k = Object.keys(localStorage).find((x) => x.includes("coach:"));
      localStorage.setItem(k, localStorage.getItem(k).replace(/"day":"[\d-]+"/g, '"day":"2020-01-01"'));
    });
    await p.reload();
    await p.getByText("This is from another day").waitFor();
    await p.locator(".splash").waitFor({ state: "detached" });
    ok("used cards stay used after reopening, and old offers expire", await btn("Log water").count() === 0 && await chat.getByText("Logged. See it").count() === 3);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("small phone fits", await fits());
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/lfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
