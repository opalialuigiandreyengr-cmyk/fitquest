// Save my data: the spreadsheet, the full copy, offline, the share sheet, and what stays out of the files.
// Start `npm run dev:local` first, then: node tests/e2e/export.cjs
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
    await pop.locator("#email-input").fill("export-" + Date.now() + "@example.com");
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
    const fs = require("node:fs");
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    await put("/days/" + shift(day, -400), { quests: [], done: [], mood: { level: 4, note: "Masaya, ang ñ" }, drinks: [{ id: "x", ml: 750 }] });
    await put("/days/" + shift(day, -2), { quests: [], done: [], sleep: { bed: "23:00", wake: "06:30", minutes: 450 }, meals: [{ id: "m", foodId: "f", name: "Adobo, manok", portion: "1 cup", qty: 2, kcal: 400, proteinG: 30 }] });
    await put("/private/ai", { key: "sealed-secret" });
    const chatId = "3f0c1f0e-7f5b-4a53-9a51-0f3f6f1c2a11";
    const chat = await api("/api/chats/" + chatId, { messages: [{ id: "3f0c1f0e-7f5b-4a53-9a51-0f3f6f1c2a12", role: "user", text: "Kumusta coach" }] }, "PUT");
    if (!chat.ok()) throw new Error("chat " + await chat.text());

    await tab("Hero");
    await p.getByRole("link", { name: "Settings" }).click();
    await p.getByRole("link", { name: "Save or load my data" }).click();
    await btn("Make a spreadsheet").waitFor();
    ok("it opens from settings", true);

    await ctx.setOffline(true);
    await btn("Make a spreadsheet").click();
    await p.clock.runFor(15000);
    await p.getByText("Can't reach your records.", { exact: false }).waitFor();
    ok("offline it says so instead of saving half a file", await btn("Make a spreadsheet").isEnabled());
    await ctx.setOffline(false);

    // First without a share sheet, as on a computer.
    await p.evaluate(() => { navigator.canShare = () => false; });
    const save = async (make, take) => {
      for (let i = 0; i < 6 && !(await btn(take).count()); i++) { if (await btn(make).isEnabled().catch(() => false)) await btn(make).click(); await p.clock.runFor(3000); await p.waitForTimeout(700); }
      await btn(take).waitFor();
      const [d] = await Promise.all([p.waitForEvent("download"), btn(take).click()]);
      return { name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), "utf8") };
    };
    const sheet = await save("Make a spreadsheet", "Save the spreadsheet");
    const lines = sheet.text.trim().split("\r\n");
    ok("the spreadsheet has every day, even old ones", sheet.name === `fitquest-${day}.csv` && lines.length === 4 && lines[1].startsWith(shift(day, -400)) && lines[1].includes('"Masaya, ang ñ"') && lines[2].includes('"Adobo, manok x2"') && lines[3].includes(",64,"));
    const copy = await save("Make a full copy", "Save the full copy");
    const all = JSON.parse(copy.text);
    ok("the full copy has the hero, days, weights and chats", copy.name === `fitquest-full-${day}.json` && all.hero.profile.heroName === "Ryu Test" && Object.keys(all.days).length >= 2 && all.weights.length === 1 && all.chats[0].messages[0].text === "Kumusta coach");
    ok("no email or AI key is in the files", !/@example|sealed-secret|private/.test(copy.text + sheet.text));
    await p.screenshot({ path: S + "/e-ready.png", fullPage: true });

    // Then with one, as on a phone.
    await p.evaluate(() => { window.shared = []; const real = window.matchMedia.bind(window); window.matchMedia = (q) => q.includes("coarse") ? { matches: true } : real(q); navigator.canShare = () => true; navigator.share = async ({ files }) => { shared.push(files[0].name); throw Object.assign(new Error("closed"), { name: "AbortError" }); }; });
    let extra = 0;
    p.on("download", () => extra++);
    await btn("Save the spreadsheet").click();
    await p.waitForFunction(() => shared.length === 1);
    await p.waitForTimeout(400);
    ok("a phone gets its share sheet, and closing it is fine", extra === 0 && await p.evaluate(() => shared[0].endsWith(".csv")));
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });
    await p.getByRole("link", { name: "Back to settings" }).click();
    await p.getByRole("link", { name: "Save or load my data" }).waitFor();
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/exfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
