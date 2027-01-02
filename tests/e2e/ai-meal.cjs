// Describe a meal to AI, check the estimate, then log it.
// Start `npm run dev:local` first, then: node tests/e2e/ai-meal.cjs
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
    await pop.locator("#email-input").fill("aimeal-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: typeof name === "string" });
    const panel = p.locator("section", { has: p.getByRole("heading", { name: "Meals" }) });
    const sheet = p.getByRole("dialog");
    const row = (name) => sheet.locator("li", { hasText: name });
    const box = p.getByLabel("Or type what you ate");
    const fits = () => p.evaluate(() => { const e = document.querySelector(".sheet"); return e.scrollWidth <= e.clientWidth; });
    const items = (...list) => JSON.stringify({ items: list.map(([list_id, name, portion, qty, kcal, protein_g]) => ({ list_id, name, portion, qty, kcal, protein_g })) });
    const meal = (data, headers = { authorization: tok }) => p.request.post(B + "/api/ai/meal", { headers, data });
    await tab("Log");
    await panel.getByText("95 g of protein to go.").waitFor();

    await btn("Add food").click();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/a1-button.png" });
    await btn("Photo or describe with AI").click();
    await sheet.getByText("AI needs your OpenRouter key first").waitFor();
    ok("without a key it points to Settings", await sheet.getByRole("link", { name: "Open Settings" }).count() === 1 && (await meal({ text: "rice" })).status() === 404);
    await sheet.getByRole("link", { name: "Open Settings" }).click();
    await p.getByLabel("OpenRouter key", { exact: true }).fill(KEY);
    await btn("Check and save key").click();
    await p.getByText("Key works and is saved.").waitFor();
    await p.getByText("Automatic").waitFor();
    await btn("Change").click();
    await p.locator("label.choice", { hasText: "Pretend: Cook" }).click();
    await p.waitForTimeout(500);
    ok("only free models are offered", await p.getByText("Pricey").count() === 0);
    await p.locator("section").first().screenshot({ path: S + "/a2-models.png" });
    const put = (model) => p.request.put(B + "/api/ai/model", { headers: { authorization: tok }, data: { model } });
    ok("paid or unknown model refused by server", (await put("pretend/pricey")).status() === 400 && (await put("x/y:free")).status() === 400);
    await p.reload();
    await p.getByText("Pretend: Cook").waitFor();
    ok("chosen model is remembered", true);

    await p.goto(B + "/log");
    await btn("Add food").click();
    await p.getByLabel("Search foods").fill("lechon manok");
    await btn("Photo or describe with AI").click();
    await box.waitFor();
    ok("search text carries over", await box.inputValue() === "lechon manok");
    router.answers = [{ status: 429, error: { code: 429, message: "Rate limit exceeded: free-models-per-day" } }];
    await box.fill("2 cups rice, lechon manok leg, 1/4 cup monggo");
    await p.screenshot({ path: S + "/a3-typed.png" });
    await btn("Estimate with AI").click();
    await sheet.getByText("They reset at 8 AM").waitFor();
    ok("daily limit explained, typed text kept", (await box.inputValue()).startsWith("2 cups rice"));

    router.delay = 1500;
    router.answers = ["I think it was tasty!", items(["rice", "Rice", "1 cup", 2, 999, 99], [null, "Lechon manok", "1 leg", 1, 350, 30], ["monggo", "Monggo", "1 cup", 0.25, 1, 1])];
    await btn("Estimate with AI").click();
    await sheet.getByText("Reading your meal").waitFor();
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/a4-reading.png" });
    await row("Lechon manok").waitFor();
    router.delay = 200;
    ok("odd answer is asked again once by itself", router.asked.length === 3);
    ok("listed food uses our numbers, not the AI's", await row("White rice").getByText("410 kcal").count() === 1 && await row("White rice").getByText("From your food list").count() === 1);
    ok("other food is marked as an AI estimate", await row("Lechon manok").getByText("AI estimate").count() === 1);
    ok("nothing is logged before the owner agrees", await p.evaluate(() => document.querySelector('[aria-label="Eaten today"]') === null));
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/a5-check.png" });
    ok("check screen fits", await fits());

    const sent = JSON.parse(router.asked.at(-1));
    const all = router.asked.join(" ");
    ok("only a free model, the instructions and the typed text are sent", sent.model === "pretend/cook:free" && sent.messages.length === 2 && sent.messages[1].content === "2 cups rice, lechon manok leg, 1/4 cup monggo");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    ok("no name, email, id, birthday or key in it", !["Ryu Test", "@example.com", uid, "1995", KEY].some((x) => all.includes(x)));

    await row("Lechon manok").getByText("Fix the numbers").click();
    await row("Lechon manok").getByLabel(/^Protein/).fill("300");
    await btn("Add 3 foods to today").click();
    await sheet.getByText("Check the numbers for Lechon manok").waitFor();
    ok("impossible number blocks saving", true);
    await row("Lechon manok").getByLabel(/^Protein/).fill("40");
    await btn("Less White rice").click();
    await btn("Leave out Ginisang monggo").click();
    await sheet.getByText("658 kcal, 46 g protein").waitFor();
    await sheet.getByText("Keep the AI foods").click();

    let calls = 0;
    await p.route("**/api/meals", async (r) => { if (++calls === 2) { await r.fetch(); return r.abort(); } return r.continue(); });
    await btn("Add 2 foods to today").click();
    await sheet.waitFor({ state: "detached" });
    await p.unroute("**/api/meals");
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => k.includes("outbox")), null, { timeout: 20000 });
    await p.waitForTimeout(600);
    ok("bad connection while saving never logs twice", await panel.getByRole("listitem").count() === 2 && await panel.getByText("658", { exact: true }).count() === 1);
    await p.screenshot({ path: S + "/a6-log.png" });
    await btn("Add food").click();
    await btn("My foods").click();
    await sheet.locator(".food-row", { hasText: "Lechon manok" }).getByText("40 g protein").waitFor();
    ok("kept AI food is in My foods with the fixed number", true);
    await btn("Back").click();

    await btn("Photo or describe with AI").click();
    await box.fill("my shoes");
    router.answers = [items()];
    await btn("Estimate with AI").click();
    await sheet.getByText("found no food").waitFor();
    ok("not food: says so", true);
    router.answers = [items([null, "Protein shake", "1 cup", 1, 400, 90])];
    await box.fill("big protein shake");
    await btn("Estimate with AI").click();
    await row("Protein shake").waitFor();
    await btn("Add 1 food to today").click();
    await panel.getByText("Protein target reached!").waitFor();
    await p.getByText("20 / 100 XP").waitFor();
    ok("AI meal clears the protein quest", true);
    ok("one-off AI food isn't kept or made a recent", await (async () => { await btn("Add food").click(); await sheet.getByRole("heading", { name: "Recent" }).waitFor(); return await sheet.getByText("Protein shake").count() === 0; })());

    const bad = await Promise.all([meal({ text: "" }), meal({ text: "x".repeat(501) }), meal({}), meal({ text: "rice" }, {})]);
    ok("bad and signed-out requests refused", bad.map((r) => r.status()).join() === "400,400,400,401");
    await p.setViewportSize({ width: 320, height: 568 });
    await btn("Photo or describe with AI").click();
    router.answers = [items(["tapsilog", "x", "x", 1.5, 1, 1], [null, "Extra long homemade vegetable lumpia with sauce", "1 piece", 10, 290, 12.5])];
    await box.fill("tapsilog and lumpia");
    await btn("Estimate with AI").click();
    await row("Tapsilog").waitFor();
    ok("small phone: check screen fits", await fits());
    await p.screenshot({ path: S + "/a7-small.png" });
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/afail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
