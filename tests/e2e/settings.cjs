// Settings: the OpenRouter key is checked, locked away and never shown again.
// Start `npm run dev:local` first, then: node tests/e2e/settings.cjs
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
    await pop.locator("#email-input").fill("settings-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const field = p.getByLabel("OpenRouter key", { exact: true });
    const ai = (method, data, headers = { authorization: tok }) => p.request.fetch(B + "/api/ai/key", { method, headers, data });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await tab("Hero");
    await p.waitForTimeout(400);
    await p.evaluate(() => scrollTo(0, 1e6));
    await p.screenshot({ path: S + "/s1-hero.png" });
    await p.getByRole("link", { name: "Settings" }).click();
    await p.getByText("Not set up").waitFor();
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/s0-settings.png" });
    const effects = p.getByRole("button", { name: "Game effects" });
    const was = await p.evaluate(() => document.documentElement.dataset.effects);
    await effects.click();
    ok("game effects can be switched off", was === "full" && await p.evaluate(() => document.documentElement.dataset.effects) === "calm" && (await effects.innerText()).includes("Off"));
    await effects.click();
    await p.getByRole("button", { name: "Check for updates" }).click();
    await p.getByText("You have the latest").waitFor();
    ok("checks for updates", true);
    await p.getByRole("link", { name: "AI assistant" }).click();
    await p.getByText("System core asleep").waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/s2-empty.png", fullPage: true });
    ok("check without a key explains itself", (await ai("POST")).status() === 404);

    await field.fill("hello");
    await btn("Check and save key").click();
    await p.getByText("doesn't look like an OpenRouter key").waitFor();
    ok("nonsense refused", true);
    await field.fill("sk-or-v1-bad" + "0".repeat(40));
    await btn("Check and save key").click();
    await p.getByText("doesn't accept this key").waitFor();
    await field.fill("sk-or-v1-manage" + "0".repeat(40));
    await btn("Check and save key").click();
    await p.getByText("That's a management key").waitFor();
    router.down = true;
    await field.fill(KEY);
    await btn("Check and save key").click();
    await p.getByText("OpenRouter didn't answer properly").waitFor();
    router.down = false;
    ok("refused keys are not saved", (await (await ai("GET")).json()).saved === false);
    ok("key is hidden while typing", await field.getAttribute("type") === "password");

    await btn("Check and save key").click();
    await p.getByText("Key works and is saved.").waitFor();
    await p.getByText("47 of 50").waitFor();
    ok("good key saved, free requests shown, training warning shown", await p.getByText("lets free models learn").count() === 1);
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/s3-saved.png", fullPage: true });

    await p.reload();
    await p.getByText("System core awake").waitFor();
    ok("after reopening: saved, and the key is nowhere on the page", !(await p.content()).includes(KEY) && await field.count() === 0);
    router.left = 46; router.trainingOff = true;
    await btn("Check my key").click();
    await p.getByText("46 of 50").waitFor();
    ok("checking again works", await p.getByText("stops free models from learning").count() === 1);

    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const doc = `http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/users/${uid}/private/ai`;
    const stored = await p.request.get(doc, { headers: { authorization: "Bearer owner" } });
    const text = await stored.text();
    ok("database holds only the encrypted key", stored.ok() && text.includes('"tag"') && !text.includes("sk-or"));
    ok("browser can't read even that", (await p.request.get(doc, { headers: { authorization: tok } })).status() === 403);
    ok("signed-out requests refused", (await Promise.all(["GET", "PUT", "POST", "DELETE"].map((m) => ai(m, m === "PUT" ? { key: KEY } : undefined, {})))).every((r) => r.status() === 401));

    await btn("Replace key").click();
    await field.waitFor();
    await btn("Keep the key I have").click();
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("small phone: no sideways scroll", await fits());
    await btn("Delete key").click();
    await btn("Tap again to delete").click();
    await p.getByText("System core asleep").waitFor();
    ok("delete really deletes", !(await (await p.request.get(doc, { headers: { authorization: "Bearer owner" } })).ok()));
    await p.getByRole("link", { name: "Back to settings" }).click();
    await p.getByText("Not set up").waitFor();
    await p.getByRole("link", { name: "Back to hero" }).click();
    await p.waitForURL("**/hero");
    ok("no answer from FitQuest ever contained the key", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/sfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
