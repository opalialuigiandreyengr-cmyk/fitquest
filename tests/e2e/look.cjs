// Character and colours: who the hero is drawn as, the app's colours, saving, failing, and opening again.
// Start `npm run dev:local` first, then: node tests/e2e/look.cjs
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
    await pop.locator("#email-input").fill("look-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "female", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const face = (where) => p.locator(where).locator(".portrait-face img").first().getAttribute("src");
    const glow = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-glow").trim());
    const saved = async () => { const f = (await (await fetch(user, { headers: owner })).json()).fields; return { look: Object.fromEntries(Object.entries(f.look?.mapValue.fields ?? {}).map(([k, v]) => [k, v.stringValue])), kcal: JSON.stringify(f.targets), sex: f.profile.mapValue.fields.sex.stringValue }; };
    const shot = async (name) => { await p.clock.runFor(300).catch(() => {}); await p.waitForTimeout(900); await p.screenshot({ path: `${S}/${name}.png` }); };
    const before = await saved();

    await p.locator(".portrait-face img").first().waitFor();
    ok("a woman's hero is drawn as a woman without choosing anything", (await face("main")).includes("her-vanguard"));
    await shot("k-quests-blue");
    await p.goto(B + "/settings");
    await p.getByRole("link", { name: /Character and colors/ }).click();
    await btn("Sakura pink").waitFor();
    ok("the right character is marked", await btn("Woman").getAttribute("aria-pressed") === "true" && await btn("Hunter blue").getAttribute("aria-pressed") === "true");
    await shot("k-look");

    await p.route("**/api/look", (r) => r.fulfill({ status: 500, json: { error: "Pretend problem." } }), { times: 1 });
    await btn("Sakura pink").click();
    await p.getByText("Pretend problem.").waitFor();
    ok("when it can't be saved, the old colour comes back", await glow() === "#4cc3ff" && await btn("Hunter blue").getAttribute("aria-pressed") === "true" && !(await saved()).look.theme);

    for (const [name, id] of [["Night violet", "violet"], ["Forest green", "green"], ["Sakura pink", "pink"]]) {
      const reply = p.waitForResponse("**/api/look");
      await btn(name).click();
      const changed = await glow();
      await reply;
      await p.locator(`button[aria-pressed="true"]:has-text("${name}"):not([disabled])`).waitFor();
      ok(`${name} shows at once and is saved`, changed !== "#4cc3ff" && (await saved()).look.theme === id);
      await shot("k-look-" + id);
    }
    await p.setViewportSize({ width: 320, height: 568 });
    ok("fits a small phone", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.setViewportSize({ width: 390, height: 844 });

    // The colour is there before the app's own code runs.
    const early = await ctx.newPage();
    await early.route("**/*.js*", (r) => r.abort());
    await early.goto(B + "/quests", { waitUntil: "commit" });
    await early.locator(".splash").waitFor();
    ok("opening again never flashes blue", await early.evaluate(() => document.documentElement.dataset.theme) === "pink");
    await early.close();

    await p.goto(B + "/quests");
    await p.locator(".portrait-face img").first().waitFor();
    ok("the theme stays after opening again", await glow() !== "#4cc3ff");
    await shot("k-quests-pink");
    for (const tab of ["Log", "Coach", "Progress", "Hero"]) { await p.getByRole("link", { name: tab, exact: true }).click(); await shot("k-" + tab.toLowerCase() + "-pink"); }
    await p.goto(B + "/hero/shop");
    await p.locator(".wear-hunter img").first().waitFor({ state: "attached" });
    const back = await p.locator(".wear-hunter img").evaluateAll((list) => list.map((i) => i.src).join());
    await p.getByRole("button", { name: "Outfits" }).click();
    const outfits = await p.locator(".wear-item .portrait-face img").evaluateAll((list) => list.map((i) => i.src));
    ok("from behind and in every outfit it is her", back.includes("her-hunter") && outfits.length === 5 && outfits.every((s) => s.includes("her-vanguard")));
    await p.locator(".wear-stage").scrollIntoViewIfNeeded();
    await shot("k-shop-pink");

    await p.goto(B + "/progress/body");
    await shot("k-body-pink");
    await p.goto(B + "/quests");
    await p.getByRole("button", { name: "Enter" }).first().click();
    await shot("k-gate-pink");
    await p.evaluate(() => document.querySelector("canvas.move-figure")?.scrollIntoView({ block: "center" }));
    await shot("k-move-pink");

    await p.goto(B + "/settings/look");
    await btn("Man").click();
    await p.locator('button[aria-pressed="true"]:has-text("Man"):not([disabled])').waitFor();
    await p.waitForTimeout(500);
    const after = await saved();
    ok("choosing the man changes only the drawing", after.look.body === "man" && after.look.theme === "pink" && after.kcal === before.kcal && after.sex === "female");
    await p.goto(B + "/quests");
    await p.locator(".portrait-face img").first().waitFor();
    ok("and he shows everywhere", !(await face("main")).includes("her-"));
    const refused = await Promise.all([api("/api/look", {}), api("/api/look", { theme: "nope" }), api("/api/look", { body: 4 }), p.request.post(B + "/api/look", { data: { theme: "pink" } })]);
    ok("the server refuses nonsense and strangers", refused.map((r) => r.status()).join() === "400,400,400,401");

    await p.goto(B + "/settings");
    await btn("Sign out").click();
    await btn("Tap again to sign out").click();
    await p.getByRole("button", { name: "Continue with Google" }).waitFor();
    ok("signing out goes back to blue", await glow() === "#4cc3ff");
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/sxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
