// Dumbbell weights: typing, remembering, records by weight, and what the server refuses.
// Start `npm run dev:local` first, then: node tests/e2e/dumbbells.cjs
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
    await pop.locator("#email-input").fill("dumbbells-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 64, activity: "light", experience: "new", equipment: ["dumbbells"], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const gate = p.locator("dialog.gate");
    const kg = gate.getByLabel("in kg", { exact: false });
    const strike = btn("Done, strike!");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;

    /** Opens the gate and goes to the first dumbbell move. */
    const toDumbbells = async () => {
      await btn("Enter").click();
      await btn("Enter the gate").click();
      await gate.getByText("Warm-up march").waitFor();
      while (!(await kg.count())) await btn("Skip move").click();
    };
    const finish = async () => {
      for (let i = 0; i < 60 && !(await gate.getByText("Gate cleared").count()); i++) {
        if (await btn("I'm ready").count()) await btn("I'm ready").click();
        else if (await btn("Finish now").count()) await btn("Finish now").click();
        else if (await btn("Start").count()) { await btn("Start").click(); await p.clock.fastForward(5000); await p.clock.fastForward(300000); }
        else await strike.click();
        await p.waitForTimeout(200);
      }
    };
    const claim = async () => { await btn("Claim reward").click(); await gate.waitFor({ state: "detached" }); };

    await btn("Enter").click();
    await btn("Enter the gate").click();
    await gate.getByText("Warm-up march").waitFor();
    ok("moves without dumbbells don't ask for a weight", await kg.count() === 0);
    await btn("Close").click();
    await btn("Continue").click();
    while (!(await kg.count())) await btn("Skip move").click();
    const move = await gate.locator("h3").innerText();
    ok("the weight starts empty and is optional", await kg.inputValue() === "" && await strike.isEnabled());
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/d-empty.png" });
    await kg.fill("abc");
    const bad = await strike.isDisabled() && await gate.getByText("Enter a weight from 0.5 to 100 kg.").count() === 1;
    await kg.fill("250");
    ok("a weight that can't be right is refused", bad && await strike.isDisabled());
    await kg.fill("12,5");
    ok("a decimal comma is understood", await strike.isEnabled());
    await btn("1 kg lighter").click();
    ok("the buttons change it by 1 kg", await kg.inputValue() === "11.5");
    await kg.fill("12,5");
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/d-small.png" });
    const inView = () => strike.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; });
    const filled = await inView();
    await kg.fill("");
    await p.waitForTimeout(100);
    ok("the button stays in view on a small phone", await fits() && filled && await inView());
    await kg.fill("12,5");
    await p.setViewportSize({ width: 390, height: 844 });
    await strike.click();
    await btn("I'm ready").click();
    ok("the next set keeps the weight", await gate.locator("h3").innerText() === move && await kg.inputValue() === "12.5");
    await p.reload();
    await btn("Continue").click();
    await kg.waitFor();
    ok("closing the app keeps it too", await kg.inputValue() === "12.5");
    await btn("1 kg heavier").click();
    const reps = Number((await gate.getByRole("timer").innerText()).match(/\d+/)[0]);
    await strike.click();
    await finish();
    ok("first weights are a starting mark, not a record", await gate.getByText("New record").count() === 0);
    await claim();

    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const panel = (name) => p.locator("section", { has: p.getByRole("heading", { name, exact: true }) });
    await tab("Progress");
    const row = panel("Personal records").locator("li", { hasText: move });
    await row.waitFor();
    ok("the record shows the heaviest dumbbell", (await row.innerText()).replace(/\s+/g, " ").includes(`13.5kg ${reps} reps`) || (await row.innerText()).includes("13.5"));
    await panel("Workouts").locator("summary").first().click();
    ok("the history shows the weight of each set", await panel("Workouts").getByText(`${reps} reps at 12.5 kg, then ${reps}`, { exact: false }).count() === 1);
    await p.waitForTimeout(500);
    await panel("Workouts").locator(".past").first().screenshot({ path: S + "/d-past.png" });
    await panel("Personal records").screenshot({ path: S + "/d-records.png" });

    // Pretend it is another day: today's saved workout goes away, the hero's bests stay.
    await fetch(FS + "users/" + uid + "/days/" + day, { method: "DELETE", headers: { authorization: "Bearer owner" } });
    await tab("Quests");
    await p.locator(".gate-card").getByRole("button", { name: "Enter", exact: true }).waitFor();
    await toDumbbells();
    ok("next time starts with the last weight", await kg.inputValue() === "13.5" && await gate.getByText(`Your best: 13.5 kg × ${reps}`).count() === 1);
    await kg.fill("40");
    ok("a big jump gets a warning", await gate.getByText("A big jump from 13.5 kg", { exact: false }).count() === 1);
    await kg.fill("14");
    await gate.getByText(`Beats 13.5 kg × ${reps}`).waitFor();
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/d-beat.png" });
    await strike.click();
    await p.waitForTimeout(400);
    ok("going heavier is a new record", await gate.getByText("New record!").count() === 1);
    await finish();
    ok("the win says what was beaten", await gate.getByText(`Your best was 13.5 kg × ${reps}`).count() === 1);
    await p.waitForTimeout(2300);
    await p.screenshot({ path: S + "/d-won.png" });
    await claim();

    await fetch(FS + "users/" + uid + "/days/" + day, { method: "DELETE", headers: { authorization: "Bearer owner" } });
    const send = (moves) => api("/api/workout", { day, planned: 2, minutes: 9, moves });
    const codes = [(await send([{ id: "press", sets: [8, 8], kg: [10] }])).status(), (await send([{ id: "press", sets: [8], kg: [500] }])).status(), (await send([{ id: "squat", sets: [8], kg: [10] }])).status()];
    const saved = await (await fetch(FS + "users/" + uid + "/days/" + day, { headers: { authorization: "Bearer owner" } })).text();
    ok("the server refuses wrong weights, and ignores them on other moves", codes.join() === "400,400,200" && !saved.includes('"kg"'));
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/dfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
