// Badges and titles: earning, undoing, wearing, older heroes, offline, and what the server refuses.
// Start `npm run dev:local` first, then: node tests/e2e/badges.cjs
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
    await pop.locator("#email-input").fill("badges-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const v = (x) => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === "object" ? { mapValue: { fields: f(x) } } : typeof x === "number" ? { integerValue: x } : typeof x === "boolean" ? { booleanValue: x } : { stringValue: x };
    const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
    const put = async (path, data, mask = []) => { const r = await fetch(user + path + "?" + mask.map((m) => "updateMask.fieldPaths=" + m).join("&"), { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f(data) }) }); if (!r.ok) throw new Error(await r.text()); };
    const plain = (x) => x.mapValue ? open(x.mapValue.fields) : x.arrayValue ? (x.arrayValue.values ?? []).map(plain) : x.integerValue !== undefined ? Number(x.integerValue) : Object.values(x)[0];
    const open = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, x]) => [k, plain(x)]));
    const saved = async () => open((await (await fetch(user, { headers: owner })).json()).fields);
    const until = async (test) => { for (let i = 0; i < 40; i++) { const h = await saved(); if (test(h)) return h; await p.waitForTimeout(150); } throw new Error("waited too long for the saved hero"); };
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    const shift = (n) => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const news = p.locator(".badge-news");
    const quest = (id, done) => api("/api/quests", { day: today, id, done });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const row = p.getByRole("link", { name: /^Badges and titles/ });

    ok("a new hero starts counting at zero", (await saved()).tally.quests === 0);
    for (const id of ["steps", "protein", "water", "sleep"]) await quest(id, true);
    await p.waitForTimeout(1500);
    ok("no badge comes early", await news.count() === 0);
    await quest("train", true);
    await news.waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/ba-news.png" });
    ok("clearing every quest gives a badge at once", await news.getByText("Clean sweep").isVisible());
    ok("the note starts below the top bar", await p.evaluate(() => document.querySelector(".badge-news").getBoundingClientRect().top >= document.querySelector(".top-rail").getBoundingClientRect().bottom));
    await quest("train", false);
    const undone = await until((h) => h.tally.full === 0);
    ok("undoing takes it back exactly", undone.tally.quests === 4 && undone.tally.water === 1);
    await quest("train", false);
    await quest("train", true);
    await quest("train", true);
    ok("repeats never count twice", (await saved()).tally.quests === 5);
    await news.waitFor({ state: "hidden" });

    await tab("Hero");
    await row.getByText("1 new").waitFor();
    ok("the Hero tab counts new ones", true);
    await row.click();
    await btn("Clean sweep, earned").click();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/ba-first.png" });
    ok("a new one is marked", await p.locator(".badge-tag[data-new]").count() === 1);
    await until((h) => h.badges?.seen?.includes("full-1"));
    await btn("Wear this title").click();
    await btn("Take off this title").waitFor();
    ok("its title can be worn", (await saved()).badges.title === "full-1" && await p.locator(".title-ribbon").innerText() === "Clean sweep");
    await btn("Untouchable, locked").click();
    ok("a locked one says what it takes", await p.getByText("Mythic. 150 days with every quest cleared.").isVisible() && await p.getByText("149 more to go").isVisible() && await btn("Wear this title").count() === 0);

    const no = await api("/api/badges", { title: "full-4" });
    ok("the server refuses a title that isn't earned", no.status() === 409 && (await saved()).badges.title === "full-1");
    await api("/api/badges", { seen: ["full-4", "x"] });
    ok("it ignores badges that aren't earned", (await saved()).badges.seen.join() === "full-1");
    ok("strangers get nothing", (await p.request.post(B + "/api/badges", { data: {} })).status() === 401);

    await p.getByRole("link", { name: "Back to hero" }).click();
    await p.locator(".title-ribbon").waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/ba-hero.png" });
    ok("the title shows under the name", await row.getByText("1 of 40").isVisible());
    await tab("Quests");
    await p.locator(".hero-banner").getByText("Clean sweep").waitFor();
    ok("and on top of the other tabs", true);

    // A hero from before badges: the days are there, but were never counted.
    const QUESTS = ["train", "steps", "protein", "water", "sleep"];
    for (let i = 1; i <= 34; i++) await put("/days/" + shift(-i), { quests: QUESTS.map((id) => ({ id, title: id, hint: "", stat: "vit", xp: 15, gold: 5 })), done: i % 3 ? ["water", "sleep", "steps"] : QUESTS });
    await put("", { progress: { level: 26, xp: 300, gold: 50, stats: { str: 9, end: 9, agi: 9, vit: 20, wis: 9 } }, feats: { gates: 52, minutes: 900, best: {} }, boss: { now: { week: shift(-400), from: shift(-400), hits: {} }, trophies: { dragon: 2, toad: 4 } }, streak: { day: today, counted: true, count: 30, best: 101, shields: 1, used: 0, lost: 0 } }, ["progress", "feats", "boss", "streak", "tally"]);
    await p.reload();
    await news.waitFor({ timeout: 20000 });
    const old = await until((h) => h.tally);
    ok("old days are counted once the app opens", old.tally.quests === 5 + 23 * 3 + 11 * 5 && old.tally.full === 12 && old.tally.water === 35 && old.tally.protein === 12);
    ok("many at once are told in one note", await news.getByText(/^\d+ new badges$/).isVisible());
    await p.screenshot({ path: S + "/ba-many.png" });
    await news.click();
    await p.getByText("badges earned").waitFor();
    await p.waitForTimeout(900);
    ok("the note opens the badges", p.url().endsWith("/hero/badges") && await btn("Eternal flame, earned").count() === 1 && await btn("Moonkeeper, earned").count() === 1 && await btn("Errand runner, earned").count() === 1);
    await p.screenshot({ path: S + "/ba-all.png", fullPage: true });
    await btn("Eternal flame, earned").click();
    await ctx.setOffline(true);
    await btn("Wear this title").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    ok("offline it says so", (await saved()).badges.title === "full-1");
    await ctx.setOffline(false);
    await btn("Wear this title").click();
    await btn("Take off this title").waitFor();
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/ba-small.png", fullPage: true });
    const fitB = await fits();
    await p.getByRole("link", { name: "Back to hero" }).click();
    await row.waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/ba-small-hero.png" });
    ok("it fits a small phone", fitB && await fits());
    await p.setViewportSize({ width: 390, height: 844 });
    await row.click();
    await btn("Take off").click();
    await p.locator(".title-ribbon").waitFor({ state: "detached" });
    ok("a title comes off again", (await saved()).badges.title === undefined);
    await p.reload();
    await p.getByText("badges earned").waitFor();
    await tab("Quests").catch(() => p.goto(B + "/quests"));
    await p.waitForTimeout(3000);
    ok("badges already seen aren't told again", await news.count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/bafail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
