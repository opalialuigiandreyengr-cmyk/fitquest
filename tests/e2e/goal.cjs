// Main goal and BMI: first setup, changing the goal, heroes from before, and who never sees BMI.
// Start `npm run dev:local` first, then: node tests/e2e/goal.cjs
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
  await p.clock.install();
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
    await pop.locator("#email-input").fill("goal-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const pick = (name) => p.locator("label.choice", { hasText: name }).first().click();
    const box = (name) => p.getByLabel(name, { exact: false });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const panel = (name) => p.locator("section", { has: p.getByRole("heading", { name, exact: true }) });

    // First setup, by hand
    await box("Hero name").fill("Ryu Test");
    await pick("Vanguard");
    await btn("Continue").click();
    await box("Birth date").fill("1995-06-15");
    await pick("Male");
    await box("Height").fill("170");
    await box("Current weight").fill("90,5");
    await box("Goal weight").fill("80");
    await btn("Continue").click();
    ok("setup asks for a main goal", await p.getByText("Choose your main goal.").count() === 1);
    await pick("Lose weight");
    ok("it shows the healthy weights and a first step", await p.getByText("Healthy for your height: 53.5 to 66.3 kg. A good first goal is 5% less: 86 kg.").count() === 1);
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/b-setup.png", fullPage: true });
    await box("Goal weight").fill("95");
    await btn("Continue").click();
    ok("a goal weight that says the opposite is explained", await p.getByText("To lose weight, pick a goal below 90.5 kg.").count() === 1);
    await box("Goal weight").fill("80");
    await btn("Continue").click();
    await pick("Lightly active");
    await p.locator("fieldset", { hasText: "Workout experience" }).locator("label.choice").first().click();
    await p.locator("fieldset", { hasText: "Training days" }).locator("label.choice").first().click();
    await btn("Continue").click();
    await btn("Continue").click();
    await btn("Continue").click();
    await p.getByText("your main goal is to lose weight", { exact: false }).waitFor();
    ok("the summary shows the goal and BMI", await p.getByRole("img", { name: "BMI 31.3, obesity range. Your goal weight is BMI 27.7." }).count() === 1);
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/b-summary.png", fullPage: true });
    await btn("Begin my quest").click();
    await p.waitForURL("**/quests");

    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    await tab("Hero");
    await panel("My goal").getByText("Lose weight").waitFor();
    ok("the Hero tab shows the goal", await panel("My goal").getByText("90.5 kg now, 80 kg goal, 10.5 kg to go").count() === 1);
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/b-hero.png", fullPage: true });

    // Gain muscle
    await p.getByRole("link", { name: "Change goal" }).click();
    await btn("Save goal").waitFor();
    await pick("Gain muscle");
    ok("muscle with a lower weight says what happens", await p.getByText("you will eat a little less while you train for muscle", { exact: false }).count() === 1);
    await box("Goal weight").fill("95,5");
    await p.getByText("gaining about", { exact: false }).waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/b-goal.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(200);
    const small = await fits();
    await p.setViewportSize({ width: 390, height: 844 });
    await btn("Save goal").click();
    await panel("My goal").getByText("Gain muscle").waitFor();
    ok("the goal changes food and training", await panel("My goal").getByText("more than your body uses", { exact: false }).count() === 1 && await panel("My goal").getByText("Strength first", { exact: false }).count() === 1);
    await p.getByRole("link", { name: "Change goal" }).click();
    await pick("Stay fit");
    ok("staying fit fills in the weight", await box("Weight to keep").inputValue() === "90.5");
    await btn("Save goal").click();
    await panel("My goal").getByText("Keep close to 90.5 kg").waitFor();

    // A new weigh-in moves BMI
    await p.waitForTimeout(300);
    await tab("Log");
    await p.getByLabel("Weight in kg").fill("87");
    await btn("Update today's weight").click();
    await p.getByText("Saved 87 kg").waitFor();
    await tab("Progress");
    await panel("Body status").getByText("30.1").waitFor();
    ok("logging a weight updates BMI", true);
    ok("staying fit never asks to gain weight back", await p.getByText("Your calories are set to keep your weight steady.").count() === 1 && await p.getByText("gaining about").count() === 0);
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/b-progress.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(200);
    ok("it fits a small phone", small && await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    // A hero from before goals, then one who must not see BMI
    const old = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 87, goalWeightKg: 80, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    const before = await api("/api/hero", old, "PUT");
    await tab("Hero");
    await p.getByRole("link", { name: "Choose my goal" }).waitFor();
    ok("an older hero is asked to confirm", before.ok() && await p.getByText("We guessed this from your goal weight.", { exact: false }).count() === 1);
    await p.getByRole("link", { name: "Choose my goal" }).click();
    await btn("Save goal").click();
    await p.getByRole("link", { name: "Change goal" }).waitFor();
    ok("confirming takes one tap", true);
    const bad = await api("/api/hero", { ...old, goal: "lose", goalWeightKg: 99 }, "PUT");
    await api("/api/hero", { ...old, goal: "lose", healthFlags: ["eatingDisorder"] }, "PUT");
    await p.getByText("Gentle moves only, because of your health answers.").waitFor();
    ok("BMI is hidden after an eating disorder, and the server refuses a mismatch", await p.getByText("BMI").count() === 0 && bad.status() === 400);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/bfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
