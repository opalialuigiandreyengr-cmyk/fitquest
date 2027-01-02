// Fasting timer: starting, the last meal, reaching the goal, the 16-hour stop, eating between fasts, and who never sees it.
// Start `npm run dev:local` first, then: node tests/e2e/fasting.cjs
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
    await pop.locator("#email-input").fill("fasting-" + Date.now() + "@example.com");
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
    const H = 3600000;
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const row = p.getByRole("link", { name: /^Fasting timer/ });
    const clock = (at) => new Date(at + 8 * H).toISOString().slice(11, 16);
    const says = (at) => new Intl.DateTimeFormat("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" }).format(at);
    const stored = async () => (await (await fetch(user, { headers: owner })).json()).fields.fasting?.mapValue.fields;
    // Puts the timer in a given state, as if hours had passed.
    const set = (fasting) => put("", { fasting }, "?updateMask.fieldPaths=fasting");
    const call = (body) => api("/api/fast", body);

    await tab("Log");
    await row.click();
    await btn("Start 12 hours").waitFor();
    await btn(/^14 hours/).click();
    const ate = Math.floor((Date.now() - 2 * H) / 60000) * 60000;
    await p.getByLabel("I finished eating at").fill(clock(ate));
    await p.getByText(`You can eat again from ${says(ate + 14 * H)}.`).waitFor();
    ok("it says when to eat before starting", true);
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/f-start.png", fullPage: true });

    await p.route("**/api/fast", (r) => r.abort());
    await btn("Start 14 hours").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    ok("offline it says so", !(await stored()));
    await p.unroute("**/api/fast");
    await btn("Start 14 hours").click();
    const timer = p.getByRole("timer");
    await timer.getByText(/^2 h/).waitFor();
    ok("it counts from the last meal", +(await stored()).now.mapValue.fields.start.integerValue === ate);
    await call({ start: Date.now(), hours: 12 });
    ok("a second start changes nothing", +(await stored()).now.mapValue.fields.start.integerValue === ate);

    await set({ now: { start: Date.now() - 9 * H, hours: 14 } });
    await timer.getByText(/^9 h/).waitFor();
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/f-run.png", fullPage: true });
    await p.clock.fastForward(5 * H + 60000);
    await p.getByText("You reached your goal. Time to eat!").waitFor();
    ok("the clock moves it to the goal", true);
    await p.clock.setSystemTime(Date.now());
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });
    await p.getByRole("link", { name: "Back to log" }).click();
    await row.getByText(/^9 h.* of 14 h$/).waitFor();
    ok("the Log tab shows it running", true);
    await row.click();

    await btn("I'm eating now").click();
    const list = p.getByRole("list", { name: "Last fasts" });
    await list.getByText(/^9 h/).waitFor();
    ok("stopping early is saved, without blame", !(await stored()).now);
    await p.getByText("Time to eat well", { exact: true }).waitFor();
    const soon = await call({ start: Date.now(), hours: 12 });
    ok("there has to be time to eat in between", soon.status() === 409 && /8 hours to eat/.test(await soon.text()) && await p.getByRole("button", { name: /^Start/ }).count() === 0);
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/f-past.png", fullPage: true });
    await list.getByRole("button", { name: /^Remove/ }).click();
    ok("one tap never removes", await list.getByRole("listitem").count() === 1);
    await list.getByRole("button", { name: /^Confirm/ }).click();
    await list.waitFor({ state: "detached" });
    ok("a fast can be removed", true);

    await set({ now: { start: Date.now() - 20 * H, hours: 12 } });
    await p.getByText("The timer stopped at 16 hours.", { exact: false }).waitFor();
    ok("it never counts past 16 hours", await timer.getByText("16 h", { exact: true }).count() === 1 && await p.getByLabel("I ate at").inputValue().then((v) => [0, 60000].some((m) => clock(Date.now() - 8 * H - m) === v)));
    await btn("Save").click();
    await list.getByText("12 h", { exact: true }).waitFor();
    ok("a forgotten one is saved with the right time", true);
    await set({ now: { start: Date.now() - 3 * H, hours: 12 } });
    await btn("Stop without saving").click();
    await btn("Tap again to stop").click();
    await btn("Start 12 hours").waitFor();
    ok("it can be dropped", !(await stored())?.now);

    const codes = [];
    for (const body of [{ start: Date.now(), hours: 24 }, { start: Date.now(), hours: 13 }, { start: Date.now() - 13 * H, hours: 12 }, { end: "x" }]) codes.push((await call(body)).status());
    const stranger = (await p.request.post(B + "/api/fast", { data: { end: null } })).status();
    ok("the server refuses long fasts, odd times and strangers", codes.join() === "400,400,409,400" && stranger === 401);

    const safe = await api("/api/hero", { ...hero, healthFlags: ["diabetes"] }, "PUT");
    if (!safe.ok()) throw new Error("flags " + await safe.text());
    await p.getByText("The fasting timer is off for your health settings.", { exact: false }).waitFor();
    ok("a health condition turns it off, on the server too", (await call({ start: Date.now(), hours: 12 })).status() === 403);
    await p.getByRole("link", { name: "Back to log" }).click();
    await p.getByRole("heading", { name: "Last night's sleep" }).waitFor();
    ok("and the Log tab doesn't offer it", await row.count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/fxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
