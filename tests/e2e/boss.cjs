// Weekly boss: hits from quests, undo, the win, trophies, a reward left from last week, and one that got away.
// Start `npm run dev:local` first, then: node tests/e2e/boss.cjs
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
    await pop.locator("#email-input").fill("boss-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const iso = (d) => new Date(d).toISOString().slice(0, 10);
    const week = iso(Date.parse(day) - ((new Date(day).getUTCDay() + 6) % 7) * 864e5);
    const lastWeek = iso(Date.parse(week) - 7 * 864e5);
    const other = day === week ? iso(Date.parse(week) + 864e5) : week;
    const left = 7 - (Date.parse(day) - Date.parse(week)) / 864e5;
    const ids = ["dragon", "moth", "toad", "tortoise"], names = ["Cinderwyrm", "Nightveil Queen", "King Gulpgut", "Mossback Titan"];
    const turn = (w) => (((Date.parse(w) - Date.parse("2026-12-28")) / (7 * 864e5)) % 4 + 4) % 4;
    const name = names[turn(week)];
    const num = (n) => ({ integerValue: n }), map = (fields) => ({ mapValue: { fields } }), str = (s) => ({ stringValue: s });
    const setBoss = (fields) => fetch(FS + "users/" + uid + "?updateMask.fieldPaths=boss", { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: { boss: map(fields) } }) });
    const fight = (w, hits) => map({ week: str(w), from: str(w), hits: map(Object.fromEntries(Object.entries(hits).map(([k, v]) => [k, num(v)]))) });
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const card = p.locator(".boss-card");
    const box = p.locator("dialog.gate");
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("dialog[open]")].every((d) => d.scrollWidth <= d.clientWidth));
    const quest = (text) => p.locator("label.quest", { hasText: text }).first();
    const hp = (n) => card.getByText(`${n} HP`, { exact: true }).waitFor();

    await card.getByText(name).waitFor();
    await hp(left * 35);
    ok("a new hero meets a boss sized for the days left", true);
    const sleepWeak = name === "Nightveil Queen";
    const sleepHit = sleepWeak ? 20 : 10;
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/w-tab.png" });
    await quest("Sleep 7 hours").click();
    await p.waitForTimeout(250);
    await p.screenshot({ path: S + "/w-hit.png" });
    await hp(left * 35 - sleepHit);
    ok("clearing a quest hits it", true);
    await p.waitForTimeout(600);
    await quest("Sleep 7 hours").click();
    await hp(left * 35);
    ok("undoing takes the hit back", true);
    await p.waitForTimeout(600);

    // A full week, nearly won
    await setBoss({ now: fight(week, { [other]: 245 - sleepHit }) });
    await hp(sleepHit);
    await card.click();
    await box.getByText("Damage this week").waitFor();
    await p.waitForTimeout(1200);
    await p.screenshot({ path: S + "/w-open.png" });
    const wide = await fits();
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(200);
    await p.screenshot({ path: S + "/w-small.png" });
    ok("it fits big and small phones", wide && await fits());
    await p.setViewportSize({ width: 390, height: 844 });
    const early = await api("/api/boss", { day });
    ok("no reward while it stands", early.status() === 409);
    await btn("Close").click();
    await box.waitFor({ state: "detached" });
    await quest("Sleep 7 hours").click();
    await card.getByText("Boss defeated").waitFor();
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/w-beaten.png" });
    await card.click();
    await btn("Claim reward").click();
    await box.getByText("Boss defeated").waitFor();
    await box.getByText("×1").waitFor();
    ok("the win shows the trophy before the level up", await btn("Keep going").count() === 0 && await box.getByText("×1").count() === 1);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: S + "/w-won.png" });
    await btn("Keep going").click();
    await btn("Done").click();
    await box.waitFor({ state: "detached" });
    await card.getByText("New boss on Monday").waitFor();
    const gold = async () => { const d = await (await fetch(FS + "users/" + uid, { headers: { authorization: "Bearer owner" } })).json(); return Number(d.fields.progress.mapValue.fields.gold.integerValue); };
    const g = await gold();
    const again = await api("/api/boss", { day });
    ok("claiming twice pays once", again.ok() && g >= 50 && await gold() === g);
    await quest("Sleep 7 hours").click();
    await p.waitForTimeout(900);
    ok("a claimed boss stays beaten", await card.getByText("New boss on Monday").count() === 1);

    // Won last week, reward still waiting
    await setBoss({ now: fight(lastWeek, { [lastWeek]: 300 }) });
    await card.getByText(names[turn(lastWeek)]).waitFor();
    await card.click();
    await btn("Claim reward").click();
    await btn("Done").click();
    await hp(245);
    ok("last week's reward can still be claimed", await gold() > g);
    await box.waitFor({ state: "detached" });

    await setBoss({ now: fight(lastWeek, { [lastWeek]: 20 }) });
    await p.waitForTimeout(500);
    await card.click();
    ok("one that got away is mentioned kindly", await box.getByText("got away last week. You lost nothing", { exact: false }).count() === 1);
    ok("strangers can't claim", (await p.request.post(B + "/api/boss", { data: { day } })).status() === 401 && (await api("/api/boss", { day: "2026-01-01" })).status() === 409);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/wfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
