// App feel: opening scene, moving between screens, pull to refresh and closing windows.
// Start `npm run dev:local` first, then: node tests/e2e/native.cjs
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
    await pop.locator("#email-input").fill("native-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const cdp = await ctx.newCDPSession(p);
    const speed = (playbackRate) => cdp.send("Animation.setPlaybackRate", { playbackRate });
    await cdp.send("Animation.enable");
    const moving = () => p.evaluate(() => document.getAnimations().map((a) => `${a.effect.pseudoElement ?? ""} ${a.animationName ?? ""}`).filter((n) => n.includes("::view-transition")));
    const touch = (type, y, x = 200) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const pull = async (from, to, hold) => {
      await touch("touchStart", from);
      for (let i = 1; i <= 10; i++) { await touch("touchMove", from + ((to - from) * i) / 10); await p.waitForTimeout(16); }
      await hold?.();
      await touch("touchEnd", to);
    };
    const offset = () => p.evaluate(() => document.querySelector(".pull-page").style.transform);

    await p.locator(".splash").waitFor({ state: "detached" });
    await p.getByText("0 of 5 cleared").waitFor().catch(() => {});

    // Opening scene, slowed down so it can be seen.
    const slow = (page) => page.route("**/*accounts:lookup*", async (r) => { await new Promise((z) => setTimeout(z, 2200)); await r.continue().catch(() => {}); });
    const barMoves = (page) => page.evaluate(async () => {
      const seen = [];
      for (let i = 0; i < 6; i++) { seen.push(document.querySelector(".boot-bar > div").offsetWidth); await new Promise((z) => setTimeout(z, 180)); }
      return seen.every((w, i) => !i || w > seen[i - 1]);
    });
    await slow(p);
    await p.goto(B + "/quests", { waitUntil: "commit" });
    await p.getByText("Summoning your hero").waitFor();
    await p.waitForTimeout(600);
    ok("loading bar keeps moving", await barMoves(p));
    await p.screenshot({ path: S + "/n1-splash.png" });
    await p.evaluate(() => new MutationObserver(() => { if (document.querySelector(".splash[data-open]")) document.documentElement.dataset.opened = "1"; }).observe(document.body, { subtree: true, attributes: true, childList: true }));
    await p.locator(".splash[data-open]").waitFor({ state: "attached" });
    await p.evaluate(() => document.getAnimations().forEach((a) => { if (a.effect.pseudoElement?.startsWith("::")) { a.pause(); a.currentTime = 90; } }));
    await p.screenshot({ path: S + "/n2-open.png" });
    await p.locator(".splash").waitFor({ state: "detached" });
    ok("opening scene plays, opens and is removed", await p.evaluate(() => document.documentElement.dataset.opened === "1"));
    await p.unroute("**/*accounts:lookup*");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await slow(p);
    await p.goto(B + "/quests", { waitUntil: "commit" });
    await p.getByText("Summoning your hero").waitFor();
    await p.waitForTimeout(600);
    ok("loading bar also moves with Reduce Motion on", await barMoves(p));
    await p.unroute("**/*accounts:lookup*");
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.locator(".splash").waitFor({ state: "detached" });

    await p.route("**/api/session", async (r) => { await new Promise((z) => setTimeout(z, 4000)); await r.continue().catch(() => {}); });
    await p.route("**/Listen/**", (r) => r.abort());
    await p.goto(B + "/quests", { waitUntil: "commit" });
    await p.getByText("Ryu Test").waitFor({ timeout: 3500 });
    ok("opens from the phone's own copy without waiting for the server", true);
    await p.unroute("**/api/session");
    await p.unroute("**/Listen/**");
    await p.route("**/api/session", (r) => r.fulfill({ json: { allowed: false } }));
    await p.goto(B + "/quests");
    await p.getByRole("heading", { name: "This gate is locked" }).waitFor();
    ok("someone off the guest list is still shut out", await p.getByText("Ryu Test").count() === 0);
    await p.unroute("**/api/session");
    await p.goto(B + "/quests");
    await p.getByText("Ryu Test").waitFor();
    await p.locator(".splash").waitFor({ state: "detached" });
    await p.waitForTimeout(500);

    let pages = 0;
    p.on("request", (r) => r.url().includes("_rsc=") && pages++);
    await speed(0.1);
    await tab("Log");
    await p.waitForFunction(() => document.getAnimations().some((a) => a.animationName === "tab-in"));
    ok("tabs slide at once, without asking the server", pages === 0 && (await moving()).length === 0);
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/n3-tab.png" });
    await speed(1);
    await p.getByRole("heading", { name: "Meals" }).waitFor();
    await p.waitForTimeout(500);

    await tab("Hero");
    await p.waitForURL("**/hero");
    await p.waitForTimeout(600);
    await p.evaluate(() => scrollTo(0, 1e6));
    await p.waitForTimeout(200);
    await p.screenshot({ path: S + "/n4-hero.png" });
    await speed(0.1);
    await p.getByRole("link", { name: "Settings" }).click();
    await p.waitForFunction(() => document.getAnimations().some((a) => a.effect.pseudoElement?.startsWith("::view-transition-new")));
    const push = await moving();
    ok("opening settings slides both screens", push.some((n) => n.includes("slide-in")) && push.some((n) => n.includes("slide-out")));
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/n5-push.png" });
    await speed(1);
    await p.getByText("Not set up").waitFor();
    await p.waitForTimeout(600);
    ok("title bar is solid to the very top", await p.evaluate(() => {
      const e = document.elementFromPoint(innerWidth / 2, 4).closest(".sub-head");
      return !!e && e.getBoundingClientRect().top === 0 && getComputedStyle(e).backgroundColor === "rgb(14, 29, 71)";
    }));
    await btn("Sign out").click();
    ok("sign out asks first", await btn("Tap again to sign out").count() === 1);
    await p.getByRole("link", { name: "Back to hero" }).click();
    await p.waitForURL("**/hero");
    await p.waitForTimeout(700);

    // Pull to refresh
    await p.evaluate(() => scrollTo(0, 0));
    let checks = 0;
    p.on("request", (r) => r.url().endsWith("/api/version") && checks++);
    await pull(200, 250);
    await p.waitForTimeout(500);
    ok("a small pull springs back and does nothing", checks === 0 && await offset() === "");
    await pull(200, 420, async () => p.screenshot({ path: S + "/n6-pull.png" }));
    await p.getByText("Refreshing…").waitFor();
    await p.getByText("Up to date").waitFor();
    await p.screenshot({ path: S + "/n7-done.png" });
    await p.getByText("Up to date").waitFor({ state: "detached" });
    await p.waitForTimeout(400);
    ok("a full pull refreshes, then settles", checks === 1 && await offset() === "");
    await p.evaluate(() => scrollTo(0, 120));
    await pull(300, 360);
    ok("pulling while scrolled down just scrolls", checks === 1 && await offset() === "");
    await p.waitForTimeout(300);
    await p.evaluate(() => scrollTo(0, 0));
    await p.route("**/api/version", (r) => r.abort());
    await pull(200, 420);
    await p.getByText("Can't reach FitQuest").waitFor();
    ok("offline refresh says so", true);
    await p.getByText("Can't reach FitQuest").waitFor({ state: "detached" });
    await p.unroute("**/api/version");
    await p.route("**/api/version", (r) => r.fulfill({ json: { version: "newer" } }));
    await p.evaluate(() => { window.old = true; });
    await pull(200, 420);
    await p.waitForFunction(() => !window.old);
    await p.getByText("Daily targets").waitFor();
    ok("a newer version loads itself", true);
    await p.unroute("**/api/version");
    await p.locator(".splash").waitFor({ state: "detached" });

    await p.evaluate(() => scrollTo(0, 300));
    await tab("Hero");
    await p.waitForFunction(() => scrollY === 0);
    ok("tapping the open tab goes to its top", true);

    // Food window
    await tab("Log");
    await btn("Add food").click();
    await p.waitForTimeout(600);
    await pull(300, 600);
    ok("no refresh while a window is open", checks === 3);
    await btn("Silog").click();
    await p.getByLabel("Search foods").click();
    await p.keyboard.type("tap", { delay: 40 });
    ok("search keeps focus inside a group", await p.getByLabel("Search foods").inputValue() === "tap");
    await p.keyboard.press("Escape");
    if (await p.getByRole("dialog").count() && await p.getByLabel("Search foods").inputValue() === "") await p.keyboard.press("Escape");
    await p.getByRole("dialog").waitFor({ state: "detached" });
    ok("window slides away and closes", true);
    await p.goBack();
    await p.waitForURL("**/hero");
    await p.getByText("Daily targets").waitFor();
    ok("phone back gesture returns to the last tab", true);
    await p.getByRole("link", { name: "Settings" }).click();
    await btn("Sign out").click();
    await btn("Tap again to sign out").click();
    await btn("Continue with Google").waitFor();
    await p.waitForTimeout(500);
    const left = await p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name).filter((n) => n.startsWith("firestore")));
    ok("signing out removes the copy on this phone", (await p.evaluate(async (names) => {
      for (const n of names) {
        const db = await new Promise((r) => { const q = indexedDB.open(n); q.onsuccess = () => r(q.result); });
        const has = db.objectStoreNames.contains("remoteDocumentsV14") && await new Promise((r) => { const q = db.transaction("remoteDocumentsV14").objectStore("remoteDocumentsV14").count(); q.onsuccess = () => r(q.result); });
        db.close();
        if (has) return false;
      }
      return true;
    }, left)));

    const calm = await b.newPage({ reducedMotion: "reduce", viewport: { width: 320, height: 568 } });
    await calm.goto(B);
    await calm.getByRole("button", { name: "Continue with Google" }).waitFor();
    await calm.locator(".splash").waitFor({ state: "detached" });
    ok("works with reduced motion", true);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/nfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
