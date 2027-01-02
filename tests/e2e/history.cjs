// Workout history and personal records: old workouts are counted in, then a fight beats a best.
// Start `npm run dev:local` first, then: node tests/e2e/history.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const FS = "http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const ago = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date(Date.now() - n * 864e5));

// Firestore's REST format.
const value = (v) => typeof v === "number" ? { integerValue: v } : typeof v === "string" ? { stringValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(value) } } : { mapValue: { fields: fields(v) } };
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, value(v)]));
const put = (path, data, mask = "") => fetch(FS + path + mask, { method: "PATCH", headers: { authorization: "Bearer owner", "content-type": "application/json" }, body: JSON.stringify({ fields: fields(data) }) });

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
    await pop.locator("#email-input").fill("history-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    const hero = (over) => p.request.put(B + "/api/hero", { headers: { authorization: tok }, data: { ...profile, ...over } });
    await hero({});
    await p.waitForURL("**/quests");
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const panel = (name) => p.locator("section", { has: p.getByRole("heading", { name, exact: true }) });
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;

    await tab("Progress");
    await p.getByText("Clear your first gate to start.").waitFor();
    ok("before the first workout, it says what to do", await btn("Go to today's gate").count() === 1 && await panel("Personal records").count() === 0);

    // Saved before records existed, so there are no totals on the hero.
    await put("users/" + uid, { startedOn: ago(130) }, "?updateMask.fieldPaths=startedOn");
    const moves = [["squat", [8, 11]], ["pushup", [6]], ["kneepush", [9, 9, 8]], ["wallpush", [11]], ["sitstand", [11]], ["calf", [14]], ["bagrow", [11]], ["bridge", [13]], ["deadbug", [7]], ["birddog", [7]], ["plank", [25]], ["march", [60, 50]], ["stepjack", [40]]];
    const workout = (m) => ({ minutes: 20, moves: m.map(([id, sets]) => ({ id, sets })) });
    const days = [2, 5, 9, 12, 16, 20, 23, 30, 37, 41, 55, 110];
    for (const [i, n] of days.entries()) {
      const rest = n === 5;
      await put("users/" + uid + "/days/" + ago(n), { quests: [{ id: rest ? "recover" : "train" }], done: [], workout: workout(rest ? [["child", [60]], ["chestopen", [30, 30]]] : n === 110 ? [["squat", [5]], ["pullup", [4]]] : n === 2 ? moves : [["squat", [8, 8 + (i % 3)]], ["plank", [20]]]) });
    }
    const log = panel("Workouts");
    await log.getByText("20 min").first().waitFor();
    const past = log.getByRole("list", { name: "Past workouts" });
    await log.getByRole("img", { name: "11 gates cleared in the last 12 weeks" }).waitFor();
    ok("the map counts the last 12 weeks", true);
    ok("the newest three show first", await past.locator("details").count() === 3 && await past.getByText("Drowse Wisp").count() === 1);
    const records = panel("Personal records");
    ok("records show from old workouts, without stretches", await records.locator("li").count() === 4 && await records.getByText("Show all 13").count() === 1);
    await p.waitForTimeout(700);
    ok("each past gate shows its guardian", await past.locator("img").evaluateAll((all) => all.length === 3 && all.every((i) => i.naturalWidth > 500 && i.offsetHeight > 50)));
    await log.screenshot({ path: S + "/h-log.png" });
    await records.screenshot({ path: S + "/h-records.png" });
    await past.locator("summary").first().click();
    ok("a workout opens to show every set", await past.getByText("9, 9, 8 reps").isVisible() && await past.getByText("60, 50 s").isVisible());
    await log.screenshot({ path: S + "/h-open.png" });
    await btn("Show more workouts").click();
    ok("more workouts can be shown", await past.locator("details").count() === 11);
    await btn("Look further back").click();
    await p.waitForFunction(() => document.querySelectorAll(".past").length === 12);
    ok("older ones load when asked for, until the first day is reached", await btn("Look further back").count() === 0);
    await btn("Show all 14").click();
    ok("all records can be shown", await records.locator("li").count() === 14);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    await log.screenshot({ path: S + "/h-small.png" });
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    await tab("Quests");
    await btn("Enter").click();
    await btn("Enter the gate").click();
    const gate = p.locator("dialog.gate");
    await gate.getByText("Warm-up march").waitFor();
    ok("the warm-up has no best to chase", await gate.getByText("our best").count() === 0);
    await btn("Skip move").click();
    while (await btn("Start").count()) await btn("Skip move").click();
    await gate.getByText("Your best: ").waitFor();
    const move = await gate.locator("h3").innerText();
    const best = Number((await gate.getByText("Your best: ").innerText()).match(/\d+/)[0]);
    for (let i = 0; i < 12 && !(await gate.getByText("Beats your best").count()); i++) await btn("More reps").click();
    ok("the fight shows the best, and says when a set would beat it", await gate.getByText(`Beats your best of ${best}`).count() === 1);
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/h-beat.png" });
    await hero({ healthFlags: ["heart"] });
    await gate.getByText(`Your best: ${best}`).waitFor();
    ok("nobody with a health condition is pushed to beat it", await gate.getByText("Beats your best").count() === 0);
    await hero({});
    await gate.getByText("Beats your best").waitFor();
    await btn("Done, strike!").click();
    await p.waitForTimeout(420);
    ok("beating it is announced", await gate.getByText("New record!").count() === 1);
    await p.screenshot({ path: S + "/h-strike.png" });
    for (let i = 0; i < 50 && !(await gate.getByText("Gate cleared").count()); i++) {
      if (await btn("I'm ready").count()) await btn("I'm ready").click();
      else if (await btn("Finish now").count()) await btn("Finish now").click();
      else if (await btn("Start").count()) { await btn("Start").click(); await p.clock.fastForward(5000); await p.clock.fastForward(300000); }
      else await btn("Done, strike!").click();
      await p.waitForTimeout(260);
    }
    const won = gate.getByRole("list", { name: "New records" });
    ok("the win lists the new record", await won.getByText("New record: " + move.toLowerCase()).count() === 1 && await won.getByText(`Your best was ${best}`).count() >= 1);
    await p.waitForTimeout(2300);
    await p.screenshot({ path: S + "/h-won.png" });
    await btn("Claim reward").click();
    await gate.waitFor({ state: "detached" });
    await tab("Progress");
    await past.getByText("Today").waitFor();
    const row = records.locator("li", { hasText: move });
    ok("the record and workout are saved", await row.getByText("Today").count() === 1 && (await row.innerText()).includes(String(best + 1)));
    const gates = log.locator("dl > div", { hasText: "Gates" });
    ok("workouts from before records are counted in, once", (await gates.innerText()).includes("13"));
    const saved = (await (await fetch(FS + "users/" + uid, { headers: { authorization: "Bearer owner" } })).json()).fields.feats.mapValue.fields;
    ok("bests older than the 12 weeks are kept", saved.best.mapValue.fields.pullup.mapValue.fields.amount.integerValue === "4");
    await p.request.post(B + "/api/workout", { headers: { authorization: tok }, data: { day: ago(0), planned: 1, minutes: 9, moves: [{ id: "squat", sets: [500] }] } });
    await p.waitForTimeout(500);
    ok("sending again changes nothing", (await gates.innerText()).includes("13") && await records.getByText("500").count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/hifail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
