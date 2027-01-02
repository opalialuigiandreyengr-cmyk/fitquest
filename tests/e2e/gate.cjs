// The workout gate: a whole fight with timers, leaving and coming back, and the reward. Time is fast-forwarded.
// Start `npm run dev:local` first, then: node tests/e2e/gate.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };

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
    await pop.locator("#email-input").fill("gate-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const gate = p.locator("dialog.gate");
    const health = async () => Number(await gate.getByRole("progressbar").getAttribute("aria-valuenow"));
    const shot = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: `${S}/${n}.png` }); };
    await p.locator(".splash").waitFor({ state: "detached" });
    await p.locator(".gate-card:not(.boss-card, .story-card) h2").waitFor();
    await shot("g1-card");
    const today = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "short" }).format(new Date()).toLowerCase();
    const put = (over) => api("/api/hero", { ...profile, ...over }, "PUT");
    const changed = await put({ trainingDays: [today === "mon" ? "tue" : "mon"], healthFlags: ["heart"], injuries: "bad knee" });
    await p.getByText("Rest day gate").waitFor();
    await btn("Enter").click();
    ok("rest days get a gentle stretching gate, with a doctor note", changed.ok() && await gate.getByText("Ask your doctor before you start.", { exact: false }).count() === 1 && await gate.getByText("load your knee", { exact: false }).count() === 1);
    await shot("g0-rest");
    await btn("Close").click();
    await put({});
    await p.getByText("Today's gate").waitFor();
    await btn("Enter").click();
    ok("the gate card stays still when tapped", await p.locator(".gate-card:not(.boss-card, .story-card)").evaluate((e) => { e.scrollTop = 50; return e.scrollTop === 0; }));
    const moves = await gate.getByRole("list", { name: "Moves" }).getByRole("listitem").count();
    await shot("g2-plan");
    ok("the gate shows its moves first", moves >= 4 && await fits());
    const inView = (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
    ok("it says the plan follows the goal and equipment", await gate.getByText("Built for losing weight", { exact: false }).count() === 1 && await gate.getByText("No gym equipment today", { exact: false }).count() === 1);
    ok("the start button shows without scrolling", await inView(btn("Enter the gate")));
    const look = () => p.evaluate(() => document.documentElement.dataset.effects);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.reload();
    await btn("Enter").click();
    await gate.getByText("Game effects are off").waitFor();
    const calm = await look();
    await btn("Turn on game effects").click();
    await gate.getByText("Game effects are off").waitFor({ state: "detached" });
    ok("with Reduce Motion the fight is calm, until effects are turned on", calm === "calm" && await look() === "full");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.setViewportSize({ width: 320, height: 568 });
    await shot("g2-small");
    ok("the plan fits a small phone", await fits() && await inView(btn("Enter the gate")));
    await p.setViewportSize({ width: 390, height: 844 });
    await btn("Enter the gate").click();
    await gate.getByText("Warm-up march").waitFor();
    ok("the guardian starts at full health", await health() === 100);
    await shot("g3-set");
    await btn("Start").click();
    await gate.getByText("get ready").waitFor();
    const frame = () => gate.locator(".move-figure").evaluate((c) => c.toDataURL());
    await p.emulateMedia({ reducedMotion: "reduce" });
    const first = await frame();
    await p.waitForTimeout(700);
    ok("the exercise figure moves, even with Reduce Motion on", await frame() !== first);
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.clock.fastForward(4000);
    await gate.getByText("seconds", { exact: true }).waitFor();
    await p.clock.fastForward(61000);
    await gate.getByText("Charging mana").waitFor();
    ok("a timed set finishes by itself and hits", await health() < 100);
    await p.waitForTimeout(250);
    await p.screenshot({ path: S + "/g4-hit.png" });
    await shot("g5-rest");
    await p.clock.fastForward(20000);
    await btn("Done, strike!").waitFor();
    ok("the rest ends by itself", true);
    await gate.getByText("How to do it").click();
    ok("each move explains itself", await gate.locator("ol li").count() === 3);
    const name = await gate.locator("h3").innerText();
    if (await btn("Swap move").count()) { await btn("Swap move").click(); ok("a move can be swapped", await gate.locator("h3").innerText() !== name); }
    await p.setViewportSize({ width: 320, height: 568 });
    await shot("g5-small");
    ok("the fight fits a small phone", await fits() && await inView(btn("Done, strike!")));
    await p.setViewportSize({ width: 390, height: 844 });
    await btn("More reps").click();
    await btn("Done, strike!").click();
    await p.waitForTimeout(330);
    await p.screenshot({ path: S + "/g6-strike.png" });
    await btn("+15 seconds").click();
    await btn("I'm ready").click();
    const before = await health();

    await p.reload();
    await btn("Continue").click();
    await gate.locator("h3").waitFor();
    ok("closing the app doesn't lose the fight", await health() === before);
    let drawn = true;
    for (const monster of ["wolf", "knight", "golem"]) {
      await p.evaluate((m) => { const k = Object.keys(localStorage).find((x) => x.startsWith("fitquest:gate:")); localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage[k]), monster: m })); }, monster);
      await p.reload();
      await btn("Continue").click();
      await gate.locator("h3").waitFor();
      await p.waitForTimeout(700);
      drawn &&= await gate.locator("img").evaluateAll((all) => all.length === 4 && all.every((i) => i.complete && i.naturalWidth > 500));
      await shot("g-" + monster);
    }
    ok("every guardian and its hall are drawn", drawn);
    // Counts redraws. The clock here is simulated, so this shows that they move every frame, not the real speed.
    const counted = await p.evaluate(() => new Promise((done) => {
      const draw = WebGLRenderingContext.prototype.drawArrays;
      const per = new Map();
      WebGLRenderingContext.prototype.drawArrays = function (...a) { per.set(this, (per.get(this) ?? 0) + 1); return draw.apply(this, a); };
      setTimeout(() => { WebGLRenderingContext.prototype.drawArrays = draw; done([...per.values()]); }, 2000);
    }));
    console.log("   redraws per simulated second:", counted.map((n) => n / 2).join(", "));
    const seen = await gate.locator(".gate-beast").screenshot();
    await p.waitForTimeout(500);
    ok("the guardian and the hero move smoothly", counted.length >= 2 && counted.every((n) => n / 2 >= 30) && !seen.equals(await gate.locator(".gate-beast").screenshot()));
    let skipped = false;
    for (let i = 0; i < 40 && !(await gate.getByText("Gate cleared").count()); i++) {
      if (await btn("I'm ready").count()) await btn("I'm ready").click();
      else if (await btn("Start").count()) { await btn("Start").click(); await p.clock.fastForward(5000); await p.clock.fastForward(300000); }
      else if (!skipped && await btn("Finish now").count()) { await btn("Skip move").click(); skipped = true; }
      else await btn("Done, strike!").click();
      await p.waitForTimeout(260);
    }
    ok("the guardian falls, even with one move skipped", skipped && await gate.getByText("Gate cleared").count() === 1);
    await p.waitForTimeout(2300);
    await p.screenshot({ path: S + "/g7-won.png" });
    await p.route("**/api/workout", (r) => r.fulfill({ status: 500, json: { error: "Pretend problem." } }), { times: 1 });
    await btn("Claim reward").click();
    await gate.getByText("Pretend problem.").waitFor();
    await btn("Claim reward").click();
    await gate.waitFor({ state: "detached" });
    await p.locator(".gate-card").getByText("Gate cleared").waitFor();
    ok("the reward is claimed, after a failed try too", await p.getByText("55 / 100 XP").count() === 1 && await p.getByText("1 of 5 cleared").count() === 1);
    await shot("g8-cleared");
    await p.locator("label.quest", { hasText: "Sleep 7 hours" }).click();
    await p.waitForTimeout(280);
    await p.screenshot({ path: S + "/g9-quest.png" });
    const during = await fits() && await p.locator(".quest-burst").count() === 1;
    await p.locator(".quest-burst").waitFor({ state: "detached" });
    ok("the quest burst stays on the screen, then goes away", during && await fits());
    await p.locator("label.quest", { hasText: "Drink" }).click();
    await p.getByText("Today counts.").waitFor();
    ok("it counts for the streak, shown beside the level", await p.locator("header").getByText("-day streak").count() === 1);

    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    const good = { day, planned: 4, minutes: 10, moves: [{ id: "squat", sets: [8, 8] }] };
    await api("/api/workout", good);
    await p.waitForTimeout(500);
    ok("sending it again never pays twice", await p.getByText("90 / 100 XP").count() === 1);
    const r = await Promise.all([api("/api/workout", { ...good, planned: 5 }), api("/api/workout", { ...good, moves: [{ id: "nope", sets: [8] }] }), api("/api/workout", { ...good, day: "2020-01-01" }), p.request.post(B + "/api/workout", { data: good })]);
    ok("too few sets, unknown moves, other days and signed-out requests refused", r.map((x) => x.status()).join() === "400,400,409,401");
    await p.locator("label.quest", { hasText: "Walk 6" }).click();
    await p.locator("dialog.level-up").waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/g10-level.png" });
    await btn("Keep going").click();

    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/gfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
