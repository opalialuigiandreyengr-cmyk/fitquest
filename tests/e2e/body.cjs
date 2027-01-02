// Body measurements: saving, typos, big jumps, the chart, fixing today, removing, and when it is hidden.
// Start `npm run dev:local` first, then: node tests/e2e/body.cjs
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
    await pop.locator("#email-input").fill("body-" + Date.now() + "@example.com");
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
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const box = (n) => p.getByLabel(`${n} (cm)`);
    const part = (n) => p.getByRole("group", { name: "Body part" }).getByRole("button", { name: new RegExp("^" + n) });

    await tab("Progress");
    await p.getByRole("link", { name: /^Body measurements/ }).click();
    await part("Waist").waitFor();
    await btn("Save").click();
    await p.getByText("Fill in at least one.").waitFor();
    await box("Waist").fill("9");
    await btn("Save").click();
    await p.getByText("Use 40 to 250 cm.").waitFor();
    ok("an empty form and a typo are explained", true);
    await box("Arm").focus();
    ok("the tape moves to the part being filled in", await part("Arm").getAttribute("aria-pressed") === "true");
    await box("Waist").fill("88,5");
    await box("Chest").fill("96");
    await btn("Save").click();
    await part("Waist").getByText("88.5 cm").waitFor();
    await p.getByText("Saved.", { exact: true }).waitFor();
    await btn("Update").waitFor();
    await part("Waist").click();
    ok("sizes are saved, typed with a comma", await part("Chest").getByText("96 cm").count() === 1 && await p.getByText("Your first one is saved.", { exact: false }).count() === 1);
    ok("it gives the aim for this height", await p.getByText("For you that's 84 cm or less.", { exact: false }).count() === 1);
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/b-first.png", fullPage: true });

    // Older ones, so there is a line to draw and something to compare with.
    await put("", { measured: [{ day: shift(day, -60), waist: 94, chest: 98, hips: 101, arm: 30 }, { day: shift(day, -30), waist: 91.5, arm: 30.5 }, { day, waist: 88.5, chest: 96 }] }, "?updateMask.fieldPaths=measured");
    await p.getByText("5.5 cm down since", { exact: false }).waitFor();
    const chart = p.getByRole("img", { name: /^Waist from/ });
    await chart.scrollIntoViewIfNeeded();
    const b2 = await chart.boundingBox();
    await p.touchscreen.tap(b2.x + b2.width * 0.15, b2.y + b2.height / 2);
    ok("tapping the chart reads that day", await p.getByRole("status").getByText("94 cm", { exact: true }).count() === 1);
    await chart.press("ArrowRight");
    ok("the arrow keys work too", await p.getByRole("status").getByText("91.5 cm", { exact: true }).count() === 1);
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/b-chart.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await p.screenshot({ path: S + "/b-small.png", fullPage: true });
    await p.setViewportSize({ width: 390, height: 844 });

    await box("Waist").fill("78");
    await btn("Update").click();
    await p.getByText("Waist was 91.5 cm last time.", { exact: false }).waitFor();
    ok("a big jump is asked about first", await part("Waist").getByText("88.5 cm").count() === 1);
    await btn("Yes, save it").click();
    await part("Waist").getByText("78 cm").waitFor();
    await p.getByText("under half your height. That's a healthy sign", { exact: false }).waitFor();
    ok("today can be fixed", true);

    await p.route("**/api/measure", (r) => r.abort());
    await box("Chest").fill("95");
    await btn("Update").click();
    await btn("Yes, save it").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    ok("offline it says so and keeps what was typed", await box("Chest").inputValue() === "95");
    await p.unroute("**/api/measure");

    await p.getByText("All measurements").first().click();
    const list = p.getByRole("list", { name: "All measurements" });
    await list.getByRole("button", { name: /^Remove/ }).last().click();
    ok("one tap never removes", await list.getByRole("listitem").count() === 3);
    await list.getByRole("button", { name: /^Confirm/ }).click();
    await p.waitForFunction(() => document.querySelectorAll("ul[aria-label='All measurements'] li").length === 2);
    ok("an old mistake can be removed", true);

    const call = async (body) => (await api("/api/measure", body)).status();
    const codes = [await call({ day, sizes: { waist: 900 } }), await call({ day: "2026-01-01", sizes: { waist: 90 } }), await call({ remove: "x" })];
    const stranger = (await p.request.post(B + "/api/measure", { data: { day, sizes: { waist: 90 } } })).status();
    ok("the server refuses bad sizes, other days and strangers", codes.join() === "400,409,400" && stranger === 401);

    const safe = await api("/api/hero", { ...hero, healthFlags: ["eatingDisorder"], goal: "fit", goalWeightKg: 64 }, "PUT");
    if (!safe.ok()) throw new Error("flags " + await safe.text());
    await p.getByText("Body measurements are off for your health settings.", { exact: false }).waitFor();
    await p.getByRole("link", { name: "Back to progress" }).click();
    await p.getByRole("link", { name: /^Calendar/ }).waitFor();
    ok("it is hidden for an eating disorder history", await p.getByRole("link", { name: /^Body measurements/ }).count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/bxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
