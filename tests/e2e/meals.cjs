// Meal log: starter foods, own foods, corrected numbers and the protein quest.
// Start `npm run dev:local` first, then: node tests/e2e/meals.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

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
    await pop.locator("#email-input").fill("meals-" + Date.now() + "@example.com");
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
    const fits = (sel) => p.evaluate((s) => { const e = s ? document.querySelector(s) : document.documentElement; return e.scrollWidth <= e.clientWidth; }, sel);
    const questDone = async () => { await tab("Quests"); const v = await p.getByRole("checkbox", { name: /of protein/ }).isChecked(); await tab("Log"); await panel.getByText("of 95 g").waitFor(); return v; };
    // Waits until screens and windows have stopped moving.
    const still = () => p.waitForFunction(() => !document.getAnimations().some((a) => a.effect.getTiming().iterations !== Infinity && a.playState === "running"));
    // iOS 26+ blurs the top of the app unless a box like this is there. See .top-rail in globals.css.
    const solidTop = () => p.evaluate(() => {
      let e = document.elementFromPoint(innerWidth / 2, 4);
      while (e && !["fixed", "sticky"].includes(getComputedStyle(e).position)) e = e.parentElement;
      if (!e) return false;
      const box = e.getBoundingClientRect();
      return box.width >= innerWidth * 0.9 && box.height > 10 && box.height < innerHeight && getComputedStyle(e).backgroundColor === "rgb(14, 29, 71)";
    });
    await tab("Log");
    await panel.getByText("95 g of protein to go.").waitFor();
    await still();
    const atTop = await solidTop();
    await p.evaluate(() => scrollTo(0, 400));
    ok("solid top edge on the page, also when scrolled", atTop && await solidTop());
    ok("no see-through iPhone status bar", await p.locator('meta[name="apple-mobile-web-app-status-bar-style"][content="black-translucent"]').count() === 0);
    await p.waitForTimeout(500);
    await panel.screenshot({ path: S + "/m1-empty.png" });

    await btn("Add food").click();
    await sheet.getByRole("heading", { name: "Add food" }).waitFor();
    await still();
    await p.screenshot({ path: S + "/m2-groups.png" });
    ok("solid top edge in the food window", await solidTop());
    await btn("Silog").click();
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/m3-silog.png" });
    ok("picker fits the screen", await fits(".sheet"));
    await btn(/Tapsilog/).click();
    await sheet.getByRole("heading", { name: "Tapsilog" }).waitFor();
    await btn("More").click();
    await sheet.getByText("900 kcal").waitFor();
    await p.screenshot({ path: S + "/m4-portions.png" });
    await btn("Less").click();
    await btn("Add to today").click();
    await panel.getByText("63 g of protein to go.").waitFor();
    ok("Tapsilog adds 600 kcal and 32 g", await panel.getByText("600 kcal, 32 g protein").count() === 1);
    ok("quest not cleared early", !(await questDone()));

    await btn("Add food").click();
    await p.getByLabel("Search foods").fill("kanin white");
    ok("search works in Filipino and English", await sheet.locator(".food-row").count() === 1);
    await p.getByLabel("Search foods").fill("pizza");
    await sheet.getByText('No food here matches "pizza"').waitFor();
    await btn("Add my own food").click();
    ok("search text carries into the new food", await sheet.getByLabel("Food name").inputValue() === "pizza");
    await btn("Add to today").click();
    await sheet.getByText("Enter the calories").waitFor();
    await p.screenshot({ path: S + "/m5-own-errors.png" });
    ok("empty form explains what is missing", await sheet.getByText("Say how much one portion is").count() === 1);
    await sheet.getByLabel("Food name").fill("Ate Baby's tinapa rice");
    await sheet.getByLabel("One portion is").fill("1 bowl");
    await sheet.getByLabel(/^Calories/).fill("100");
    await sheet.getByLabel(/^Protein/).fill("60");
    await btn("Add to today").click();
    await sheet.getByText("more protein than those calories").waitFor();
    ok("impossible protein refused", true);
    await sheet.getByLabel(/^Calories/).fill("500");
    await sheet.getByLabel(/^Protein/).fill("31,5");
    await btn("More").click(); await btn("More").click();
    await p.screenshot({ path: S + "/m6-own.png" });

    await p.route("**/api/meals", (r) => r.abort());
    await btn("Add to today").click();
    await sheet.getByText("Can't reach FitQuest").waitFor();
    ok("offline: form stays with everything typed", await sheet.getByLabel("Food name").inputValue() === "Ate Baby's tinapa rice");
    await p.unroute("**/api/meals");
    await btn("Add to today").click();
    await panel.getByText("Protein target reached!").waitFor();
    await p.getByText("20 / 100 XP").waitFor();
    ok("target reached: quest clears itself, +20 XP", await questDone());
    await p.waitForTimeout(900);
    await panel.screenshot({ path: S + "/m7-full.png" });
    ok("totals are right", await panel.getByText("1,600", { exact: true }).count() === 1 && await panel.getByText("1,000 kcal, 63 g protein").count() === 1);

    await btn("Remove Ate Baby's tinapa rice").click();
    await p.getByText("0 / 100 XP", { exact: true }).waitFor();
    ok("removing it takes the XP back", !(await questDone()));

    await p.reload();
    await panel.getByText("63 g of protein to go.").waitFor();
    await btn("Add food").click();
    await btn("My foods").click();
    await btn(/tinapa rice/).waitFor();
    ok("own food kept once, even after the retry", await sheet.locator(".food-row").count() === 1);
    await btn(/tinapa rice/).click();
    await btn("Delete this food").click();
    await btn("Tap again to delete").click();
    await sheet.getByText("Foods you add are kept here").waitFor();
    ok("own food can be deleted", true);

    // A tap in the instant the old window closes
    await p.evaluate(() => {
      document.querySelector("dialog[open]").close();
      [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "Add food").click();
    });
    await p.waitForTimeout(400);
    ok("a quick tap on Add food is not lost", await sheet.count() === 1 && await sheet.isVisible());
    await btn("Rice & bread").click();
    await sheet.getByRole("button", { name: /White rice/ }).click();
    await btn("Correct the numbers").click();
    await sheet.getByLabel(/^Calories/).fill("180");
    await btn("Add to today").click();
    await panel.getByText("180 kcal, 4 g protein").waitFor();
    await btn("Add food").click();
    await btn("Rice & bread").click();
    await sheet.locator(".food-row", { hasText: "White rice" }).getByText("180 kcal").waitFor();
    ok("corrected number is remembered", true);
    await sheet.getByRole("button", { name: /White rice/ }).click();
    await btn("Back to the original numbers").click();
    await sheet.locator(".food-row", { hasText: "White rice" }).getByText("205 kcal").waitFor();
    ok("original number can come back", true);
    await api("/api/hero", profile, "PUT");
    await btn("Close").click();

    const food = { id: "egg-test", name: "Egg test", portion: "1 egg", kcal: 700, proteinG: 60 };
    const add = (over = {}, id = crypto.randomUUID(), day = today) => api("/api/meals", { day, add: { id, food, qty: 1, ...over } });
    const id = crypto.randomUUID();
    const same = await Promise.all([add({}, id), add({}, id), add({}, id)]);
    await panel.getByText("Protein target reached!").waitFor();
    await p.getByText("20 / 100 XP").waitFor();
    await p.waitForTimeout(400);
    ok("repeated request counts once", same.every((x) => x.ok()) && await panel.getByText("Egg test").count() === 1);
    await panel.getByText("past today's target").or(panel.getByText("kcal left")).waitFor();
    await add({ food: { ...food, kcal: 3000, proteinG: 1 } });
    await panel.getByText("past today's target").waitFor();
    await p.waitForTimeout(800);
    ok("going over costs no XP", await p.getByText("20 / 100 XP").count() === 1);
    const bad = await Promise.all([add({ qty: 0 }), add({ qty: -1 }), add({ qty: 1.3 }), add({ qty: 11 }), add({ food: { ...food, kcal: -5 } }), add({ food: { ...food, proteinG: 999 } }), api("/api/foods", { save: { ...food, name: "" } })]);
    ok("bad meals refused by server", bad.every((r) => r.status() === 400));
    ok("yesterday refused", (await add({}, undefined, "2026-01-01")).status() === 409);
    ok("signed-out request refused", (await p.request.post(B + "/api/foods", { data: { save: food } })).status() === 401);

    await api("/api/hero", { ...profile, healthFlags: ["eatingDisorder", "kidney"] }, "PUT");
    await panel.getByText("Logging food is optional").waitFor();
    ok("gentle wording for health answers", await panel.getByText("past today's target").count() === 0 && await panel.getByText("ask your doctor").count() === 1);

    ok("no sideways scroll", await fits());
    await p.screenshot({ path: S + "/m8-log.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("small phone: log fits", await fits());
    await panel.screenshot({ path: S + "/m9-small.png" });
    await btn("Add food").click();
    await p.waitForTimeout(400);
    ok("small phone: picker fits", await fits(".sheet"));
    await p.screenshot({ path: S + "/m10-small.png" });
    await p.keyboard.press("Escape");
    await sheet.waitFor({ state: "detached" });
    ok("window closes", true);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/mfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
