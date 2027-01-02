// Workouts that get harder: how it felt, next time's numbers, new moves, a heavier dumbbell, and a health condition.
// Start `npm run dev:local` first, then: node tests/e2e/harder.cjs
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
    await pop.locator("#email-input").fill("harder-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    const put = (over) => api("/api/hero", { ...profile, ...over }, "PUT");
    if (!(await put({})).ok()) throw new Error("hero");
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const user = FS + "users/" + uid;
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const gate = p.locator("dialog.gate"), enter = p.locator(".gate-card").getByRole("button", { name: "Enter", exact: true });
    const rows = () => gate.getByRole("list", { name: "Moves" }).getByRole("listitem").allInnerTexts();
    const felt = (name) => gate.getByRole("group", { name: "How did it feel?" }).getByRole("button", { name });
    const note = gate.getByRole("status").filter({ hasText: "ext time" });
    /** Pretends it is another day: today's workout goes away, and what was learned stays. */
    const again = async () => { await fetch(user + "/days/" + day, { method: "DELETE", headers: owner }); await enter.waitFor(); };
    const saved = async () => (await (await fetch(user, { headers: owner })).json()).fields.feats?.mapValue.fields.next?.mapValue.fields ?? {};
    const amount = (all, id) => Number(all[id]?.mapValue.fields.amount.integerValue);
    /** Starts every move at a number, as if it had come that far. */
    const setNext = (all) => fetch(user + "?updateMask.fieldPaths=feats.next", { method: "PATCH", headers: owner, body: JSON.stringify({ fields: { feats: { mapValue: { fields: { next: { mapValue: { fields: Object.fromEntries(Object.entries(all).map(([id, [n, d]]) => [id, { mapValue: { fields: { amount: { integerValue: n }, day: { stringValue: d ?? day }, level: { stringValue: "new" }, row: { integerValue: 0 } } } }])) } } } } } } }) });
    const fight = async () => {
      await btn("Enter the gate").click();
      for (let i = 0; i < 90 && !(await gate.getByText("Gate cleared").count()); i++) {
        if (await btn("I'm ready").count()) await btn("I'm ready").click();
        else if (await btn("Start").count()) { await btn("Start").click(); await p.clock.fastForward(5000); await p.clock.fastForward(300000); }
        else if (await btn("Done, strike!").count()) await btn("Done, strike!").click();
        await p.waitForTimeout(120);
      }
      await gate.getByText("How did it feel?").first().waitFor();
    };
    const claim = async () => { await btn("Claim reward").click(); await gate.waitFor({ state: "detached" }); };

    await p.locator(".splash").waitFor({ state: "detached" });
    await enter.click();
    ok("it says how the numbers change", await gate.getByText("The numbers follow how your gates go.", { exact: false }).isVisible());
    const first = await rows();
    await fight();
    await note.waitFor();
    ok("one good gate keeps the numbers", /Do them once more and they go up/.test(await note.innerText()));
    await felt("Too hard").click();
    await note.getByText("down from", { exact: false }).first().waitFor();
    await felt("Easy").click();
    await note.getByText("up from", { exact: false }).first().waitFor();
    const promised = (await note.getByRole("listitem").allInnerTexts()).filter((t) => t.includes("up from"));
    ok("how it felt changes next time, shown before claiming", promised.length >= 3 && !(await note.innerText()).includes("down"));
    await p.waitForTimeout(2300);
    await felt("Easy").scrollIntoViewIfNeeded();
    await p.screenshot({ path: S + "/h-feel.png" });
    await p.setViewportSize({ width: 320, height: 568 });
    await btn("Claim reward").scrollIntoViewIfNeeded();
    await p.screenshot({ path: S + "/h-feel-small.png" });
    ok("it fits a small phone", await fits() && await gate.evaluate((e) => e.scrollWidth <= e.clientWidth));
    await p.setViewportSize({ width: 390, height: 844 });
    await claim();
    await again();
    await enter.click();
    await gate.getByText("Up from", { exact: false }).first().waitFor();
    const second = await rows();
    ok("the next gate asks for more, as promised", promised.every((t) => { const [, name, to, from] = t.match(/^(.*?): (\d+)(?: s)? \(up from (\d+)\)/); return second.some((r) => r.startsWith(name) && r.includes("Up from " + from) && r.includes("× " + to)); }));
    console.log("   before:", first.join(" | ").replace(/\n+/g, " "), "\n   after:", second.join(" | ").replace(/\n+/g, " "));
    await p.waitForTimeout(700);
    await gate.getByRole("list", { name: "Moves" }).getByRole("listitem").last().scrollIntoViewIfNeeded();
    await p.screenshot({ path: S + "/h-plan.png" });
    await btn("Close").click();
    await gate.waitFor({ state: "detached" });

    // The server: two good ones in a row, a cut one, and nonsense
    const send = (moves, more = {}) => api("/api/workout", { day, planned: 2, minutes: 9, moves, ...more });
    await setNext({});
    const squat = (sets, aim = { sets: 2, amount: 8 }) => [{ id: "squat", sets, aim }];
    await send(squat([8, 8])); const a = amount(await saved(), "squat"); await again();
    await send(squat([8, 8])); const b2 = amount(await saved(), "squat");
    await send(squat([9, 9], { sets: 2, amount: 9 }), { feel: "easy" }); const c = amount(await saved(), "squat");
    ok("twice in a row goes up once, and sending again changes nothing", [a, b2, c].join() === "8,9,9");
    await again();
    const bad = [await send(squat([8, 8], { sets: 2, amount: 9999 })), await send(squat([8, 8]), { feel: "great" })].map((r) => r.status());
    const old = await send([{ id: "squat", sets: [8, 8] }]);
    ok("nonsense is refused, and an older app still saves", bad.join() === "400,400" && old.status() === 200 && amount(await saved(), "squat") === 9);

    // New moves, and a break
    await setNext({ squat: [12], kneepush: [12], march: [60] });
    await again();
    await enter.click();
    await btn("Enter the gate").click();
    while (!/push-up/i.test(await gate.locator("h3").innerText())) await btn("Skip move").click();
    const names = [];
    for (let i = 0; i < 4; i++) { names.push(await gate.locator("h3").innerText()); if (names.at(-1) === "Push-up") break; await btn("Swap move").click(); }
    ok("a beginner who got stronger can do real push-ups, starting small", names.at(-1) === "Push-up" && (await gate.getByRole("timer").innerText()).startsWith("5"));
    await btn("Start over").click(); await btn("Tap again to lose this fight").click();
    await btn("Close").click();
    await gate.waitFor({ state: "detached" });
    await setNext({ squat: [15, "2020-01-01"], sitstand: [15, "2020-01-01"], calf: [15, "2020-01-01"] });
    await enter.click();
    await gate.getByText("Welcome back.", { exact: false }).waitFor();
    ok("after a long break it starts lower", (await rows()).every((t) => !/× 15$/m.test(t)));
    await btn("Close").click();
    await gate.waitFor({ state: "detached" });

    // A heavier dumbbell
    await put({ equipment: ["dumbbells"], goal: "muscle", goalWeightKg: 68 });
    const lifts = ["goblet", "press", "dbrow", "rdl"];
    await setNext(Object.fromEntries(lifts.map((id) => [id, [12]])));
    await fetch(user + "?updateMask.fieldPaths=feats.load", { method: "PATCH", headers: owner, body: JSON.stringify({ fields: { feats: { mapValue: { fields: { load: { mapValue: { fields: Object.fromEntries(lifts.map((id) => [id, { integerValue: 10 }])) } } } } } } }) });
    await p.waitForTimeout(600);
    await enter.click();
    await btn("Enter the gate").click();
    const use = btn("Use 11 kg × 8");
    for (let i = 0; i < 6 && !(await use.count()); i++) await btn("Skip move").click();
    await use.waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/h-heavier.png" });
    await use.click();
    ok("strong with a dumbbell: a heavier one with fewer reps, in one tap", await gate.getByLabel("in kg", { exact: false }).inputValue() === "11" && (await gate.getByRole("timer").innerText()).startsWith("8") && await use.count() === 0);
    await btn("Start over").click(); await btn("Tap again to lose this fight").click();
    await btn("Close").click();
    await gate.waitFor({ state: "detached" });

    // A health condition
    await put({ healthFlags: ["heart"] });
    await setNext({});
    await p.waitForTimeout(600);
    await enter.click();
    await gate.getByText("never go up by themselves", { exact: false }).waitFor();
    await fight();
    await felt("Easy").click();
    const easy = await note.innerText();
    await felt("Too hard").click();
    await note.getByText("down from", { exact: false }).first().waitFor();
    ok("with a health condition it only ever gets easier", easy.includes("Tap Too hard") && !(await note.innerText()).includes("up from"));
    await claim();
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/hfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
