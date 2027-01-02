// Recent and favorite foods: one-tap logging, stars, usual portions.
// Start `npm run dev:local` first, then: node tests/e2e/favorites.cjs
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
    await pop.locator("#email-input").fill("favs-" + Date.now() + "@example.com");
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
    const box = (title) => sheet.locator("section", { has: p.getByRole("heading", { name: title }) });
    const names = async (title) => (await box(title).locator(".food-row .font-medium").allInnerTexts()).map((t) => t.trim());
    const fits = () => p.evaluate(() => { const e = document.querySelector(".sheet"); return e.scrollWidth <= e.clientWidth; });
    const star = () => btn("Favorite");
    await tab("Log");
    await panel.getByText("95 g of protein to go.").waitFor();

    await btn("Add food").click();
    await btn("Silog").waitFor();
    ok("new hero sees no empty shortcut lists", await sheet.getByRole("heading", { name: /Recent|Favorites/ }).count() === 0);

    // Rice, 1.5 portions, starred before logging.
    await btn("Rice & bread").click();
    await btn(/White rice/).click();
    await star().click();
    await sheet.locator('[aria-pressed="true"]').waitFor();
    await btn("More").click();
    await btn("Add to today").click();
    await panel.getByText("308 kcal, 6 g protein").waitFor();
    await btn("Add food").click();
    await box("Favorites").getByText("White rice").waitFor();
    ok("starred food is in Favorites with last portions, not repeated in Recent", (await names("Favorites")).join() === "White rice × 1.5" && await box("Recent").count() === 0);

    await p.getByLabel("Search foods").fill("boiled egg");
    await btn(/Boiled egg/).click();
    await btn("Add to today").click();
    await panel.getByText("75 kcal, 6 g protein").waitFor();
    await btn("Add food").click();
    await box("Recent").getByText("Boiled egg").waitFor();
    await btn("Log Boiled egg now").click();
    await sheet.getByText("Added Boiled egg: 75 kcal, 6 g protein.").waitFor();
    await btn("Log White rice now").click();
    await sheet.getByText("Added White rice: 308 kcal").waitFor();
    ok("one tap logs, and the window stays open", await sheet.isVisible());
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/f1-shortcuts.png" });
    ok("picker fits the screen", await fits());

    await p.route("**/api/meals", (r) => r.abort());
    await btn("Log Boiled egg now").click();
    await sheet.getByText("Added Boiled egg").waitFor();
    await p.unroute("**/api/meals");
    // The server gets it but the phone never hears back.
    await p.route("**/api/meals", async (r) => { await r.fetch(); await r.abort(); });
    await btn("Log Boiled egg now").click();
    await p.waitForTimeout(1500);
    await p.unroute("**/api/meals");
    await btn("Log Boiled egg now").click();
    await sheet.getByText("Added Boiled egg").waitFor();
    await btn("Close").click();
    await p.waitForTimeout(500);
    await p.waitForFunction(() => !Object.keys(localStorage).some((k) => k.includes("outbox")));
    await p.waitForTimeout(500);
    ok("a bad connection never loses or repeats one", await panel.getByText("Boiled egg", { exact: true }).count() === 5);

    await p.reload();
    await btn("Add food").click();
    await box("Favorites").getByText("White rice").waitFor();
    ok("shortcuts are still there after reopening", (await names("Recent")).join() === "Boiled egg");
    await box("Favorites").getByRole("button", { name: /^White rice/ }).click();
    ok("opening a shortcut starts at the usual portions", await sheet.locator("output").innerText() === "1.5");
    await p.screenshot({ path: S + "/f2-star.png" });
    await star().click();
    await sheet.locator('[aria-pressed="false"]').waitFor();
    await btn("Back").click();
    await box("Recent").getByText("White rice").waitFor();
    ok("removing the star moves it to Recent", await box("Favorites").count() === 0);

    const own = { id: crypto.randomUUID(), name: "Nanay's lugaw", portion: "1 bowl", kcal: 220, proteinG: 8 };
    await api("/api/foods", { save: own });
    await api("/api/foods", { favorite: own.id, on: true });
    await box("Favorites").getByText("Nanay's lugaw").waitFor();
    await api("/api/foods", { remove: own.id });
    await box("Favorites").waitFor({ state: "detached" });
    ok("deleted food leaves Favorites", true);
    ok("unknown food refused", (await api("/api/foods", { favorite: "hack", on: true })).status() === 400);
    await api("/api/hero", profile, "PUT");
    for (const id of ["tapsilog", "taho", "sardines", "monggo"]) await api("/api/foods", { favorite: id, on: true });
    await box("Favorites").getByText("Ginisang monggo").waitFor();
    ok("editing the profile keeps recents", (await names("Recent")).length === 2);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("small phone: picker fits", await fits());
    await p.screenshot({ path: S + "/f3-small.png" });
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/ffail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
