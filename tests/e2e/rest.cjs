// Resting today: training swapped for stretching by hand or with the coach's card, and back.
// Start `npm run dev:local` first, then: node tests/e2e/rest.cjs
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
    await pop.locator("#email-input").fill("rest-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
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
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    const rest = (on, more = {}) => api("/api/rest", { day, rest: on, ...more });
    const text = (t) => p.getByText(t, { exact: true });
    const offer = p.getByRole("button", { name: /Too tired\? Rest today/ }), back = p.getByRole("button", { name: /Train after all/ });
    const quest = (n) => p.getByRole("checkbox", { name: n });
    const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${S}/${n}.png` }); };
    await p.locator(".splash").waitFor({ state: "detached" });
    await text("Today's gate").waitFor();
    await offer.waitFor();
    ok("a training day offers to rest", await quest(/Strength training/).count() === 1);
    await shot("rt1-offer");

    // A training fight that was already started has to wait.
    await btn("Enter").click();
    await btn("Enter the gate").click();
    await p.getByText("Warm-up march").waitFor();
    await btn("Close").click();
    await btn("Continue").waitFor();
    await p.locator("dialog.gate").waitFor({ state: "detached" });
    const top = () => p.evaluate(() => Math.round(scrollY)), before = await top();
    await offer.click();
    await text("Rest day gate").waitFor();
    await back.waitFor();
    await p.waitForTimeout(400);
    console.log("scroll", before, await top());
    ok("the page stays where it was", Math.abs(await top() - before) < 5);
    ok("one tap makes it stretching, in the gate and the quests", await quest(/Stretch for 10 minutes/).count() === 1 && await quest(/Strength training/).count() === 0 && await btn("Enter").count() === 1);
    await shot("rt2-resting");
    ok("resting gives no XP by itself", await p.getByText("0 / 100 XP", { exact: true }).count() === 1);
    await p.reload();
    await text("Rest day gate").waitFor();
    ok("it is still so after reopening", true);
    await p.locator(".splash").waitFor({ state: "detached" });
    await back.click();
    await text("Today's gate").waitFor();
    ok("training comes back, with the fight where it was", await quest(/Strength training/).count() === 1 && await btn("Continue").count() === 1);

    const twice = await Promise.all([rest(true), rest(true), rest(true)]);
    await text("Rest day gate").waitFor();
    await p.locator("label.quest", { hasText: "Stretch for 10" }).click();
    await p.getByText("20 / 100 XP", { exact: true }).waitFor();
    await back.waitFor({ state: "detached" });
    const late = await rest(false);
    ok("once the stretch is done it can't be swapped", twice.every((r) => r.ok()) && late.status() === 400 && (await late.json()).error.includes("already done"));
    await p.locator("label.quest", { hasText: "Stretch for 10" }).click();
    await back.waitFor();
    await p.getByText("0 / 100 XP", { exact: true }).waitFor();
    ok("undoing the stretch takes its XP back and opens the choice", true);
    await back.click();
    await offer.waitFor();
    const bad = await Promise.all([rest("yes"), rest(true, { day: "2020-01-01" }), p.request.post(B + "/api/rest", { data: { day, rest: true } })]);
    ok("the server refuses nonsense, other days and strangers", bad.map((r) => r.status()).join() === "400,409,401");

    await ctx.setOffline(true);
    await offer.click();
    await p.getByText("You're offline. 1 entry", { exact: false }).waitFor();
    ok("it works without internet", await text("Rest day gate").count() === 1);
    await ctx.setOffline(false);
    await p.getByText("You're offline", { exact: false }).waitFor({ state: "detached" });
    await p.reload();
    await text("Rest day gate").waitFor();
    ok("and is sent when back online", true);
    await p.locator(".splash").waitFor({ state: "detached" });
    await p.setViewportSize({ width: 320, height: 568 });
    await back.scrollIntoViewIfNeeded();
    await shot("rt3-small");
    ok("small phone fits", await fits());
    await p.setViewportSize({ width: 390, height: 844 });
    await back.click();
    await offer.waitFor();

    const card = p.getByRole("region", { name: "Rest today" });
    await tab("Coach");
    await btn("Send").waitFor();
    router.pace = 60;
    router.answers = ["A short night is a good reason to go easy. Tap the card if you like.\n\n[REST TODAY]"];
    await say("I slept badly, should I rest?");
    let peeked = false;
    while (!(await card.count())) { if (/\[|REST T/.test(await chat.innerText().catch(() => ""))) peeked = true; await p.waitForTimeout(25); }
    await btn("Rest today").waitFor();
    await shot("rt4-card");
    await tab("Quests");
    await offer.waitFor();
    ok("the coach offers a card, hides its code, and changes nothing by itself", !peeked && await text("Today's gate").count() === 1);
    await tab("Coach");
    await btn("Rest today").click();
    await card.getByText("Resting today.", { exact: false }).waitFor();
    await shot("rt5-card-done");
    router.answers = ["Enjoy it. [REST TODAY]"];
    await say("thanks");
    await card.last().getByText("You're already resting today.").waitFor();
    ok("the coach is told, and a second offer can't be tapped", router.asked.at(-1).includes("- REST TODAY") && await btn("Rest today").count() === 0);
    await tab("Quests");
    await text("Rest day gate").waitFor();
    ok("the card's tap rests today", await quest(/Stretch for 10 minutes/).count() === 1);
    await tab("Coach");
    await btn("Train after all").click();
    await card.first().getByText("Training stays on.").waitFor();
    await btn("I'll train").click();
    await tab("Quests");
    await offer.waitFor();
    ok("the card can take it back too", await quest(/Strength training/).count() === 1);

    await p.locator("label.quest", { hasText: "Strength training" }).click();
    await p.getByText("40 / 100 XP", { exact: true }).waitFor();
    await offer.waitFor({ state: "detached" });
    router.answers = ["Rest now. [REST TODAY]"];
    await tab("Coach");
    await say("I'm tired");
    await card.last().getByText("Today's workout is already done.", { exact: false }).waitFor();
    ok("after training there is nothing to offer", await btn("Rest today").count() === 0);
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/rtfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
