// The main story: opening, reading, paying once, order, undoing, older heroes, offline, and small phones.
// Start `npm run dev:local` first, then: node tests/e2e/story.cjs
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
    await pop.locator("#email-input").fill("story-" + Date.now() + "@example.com");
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


    const card = p.locator(".story-card"), reader = p.locator(".story[open]"), text = p.locator(".story-text");
    const settled = () => p.waitForFunction(() => !document.querySelector(".story-text .opacity-0")?.textContent);
    // A tap first finishes the line, and the next one goes on.
    const skipTo = async (n) => { while (!(await p.locator('.story-dots[aria-label^="Line ' + n + ' of"]').count())) await btn("Next").click(); await settled(); };
    const read = async () => { while (await btn("Next").count()) await btn("Next").click(); await settled(); };
    const before = (await saved()).progress;
    await card.getByText("The village that waits").waitFor();
    await card.scrollIntoViewIfNeeded();
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/st-card.png" });
    ok("a new hero can read chapter 1 at once", await card.getByText("New chapter").isVisible());
    await card.getByRole("button", { name: "Read" }).click();
    await reader.waitFor();
    await settled();
    ok("it opens with the scene", await text.getByText("Every house has a light on").isVisible() && await btn("Previous line").isDisabled());
    ok("the top of the window touches the top of the screen", await p.evaluate(() => document.querySelector(".story .sheet-head").getBoundingClientRect().top === 0));
    await btn("Next").click();
    await settled();
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/st-tala.png" });
    ok("Tala speaks", await p.locator(".story-name").innerText() === "Tala");
    await text.click();
    await settled();
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/st-hero.png" });
    ok("a tap on the words goes on, and the hero answers by name", await p.locator(".story-name").innerText() === "Ryu Test");
    await btn("Previous line").click();
    await settled();
    ok("it can go back a line", await p.locator(".story-name").innerText() === "Tala");
    await btn("Close").first().click();
    await reader.waitFor({ state: "detached" });
    ok("closing early finishes nothing", !(await saved()).story && await card.getByText("New chapter").isVisible());
    await card.getByRole("button", { name: "Read" }).click();
    await reader.waitFor();
    await read();
    await p.waitForTimeout(500);
    ok("it says what the hero came for", await p.locator(".story-text").innerText().then((t) => t.includes("Then it waits for you at the top, Ryu Test.")));
    await ctx.setOffline(true);
    await btn("Finish chapter").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    await ctx.setOffline(false);
    ok("offline it says so and keeps the place", !(await saved()).story);
    await p.waitForTimeout(1500);
    await btn("Finish chapter").click();
    await p.getByText("Chapter 1 complete").waitFor();
    await p.waitForTimeout(2200);
    await p.screenshot({ path: S + "/st-won.png" });
    const paid = await saved();
    ok("finishing pays 40 XP and 30 gold", paid.story.read === 1 && paid.progress.xp === before.xp + 40 && paid.progress.gold === before.gold + 30);
    await btn("Done").click();
    await card.getByText("10 more quests").waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/st-wait.png" });
    ok("the next chapter says how far it is", await card.getByText("Chapter 2 is ahead").isVisible());

    const again = await api("/api/story", { chapter: 1 });
    ok("repeating it never pays twice", again.ok() && (await saved()).progress.gold === paid.progress.gold);
    ok("a closed chapter is refused", (await api("/api/story", { chapter: 2 })).status() === 409 && (await api("/api/story", { chapter: 99 })).status() === 400);
    ok("strangers get nothing", (await p.request.post(B + "/api/story", { data: { chapter: 1 } })).status() === 401);
    await quest("water", true);
    await card.getByText("9 more quests").waitFor();
    await quest("water", false);
    await card.getByText("10 more quests").waitFor();
    ok("each quest is a lantern, and undoing one puts it out", true);

    // Someone who has played for a long time.
    await put("", { tally: { quests: 312, full: 9, steps: 50, water: 60, protein: 40, sleep: 60 } }, ["tally"]);
    await card.getByText("Something in the trees").waitFor();
    ok("chapters can't be skipped", (await api("/api/story", { chapter: 5 })).status() === 409);
    await card.getByRole("link", { name: "All chapters" }).click();
    await p.getByText("one for each quest you cleared").waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/st-road.png", fullPage: true });
    ok("the road shows where you are", await p.locator('.story-road li[data-state="done"]').count() === 1 && await p.locator('.story-road li[data-state="now"]').count() === 1 && await p.getByText("Your goal of 58 kg waits at Dawnpeak.", { exact: false }).isVisible());
    await p.getByRole("button", { name: /read again/ }).click();
    await reader.waitFor();
    await read();
    await btn("Close").last().click();
    await reader.waitFor({ state: "detached" });
    ok("an old chapter can be read again without pay", (await saved()).progress.gold === paid.progress.gold);

    // Every chapter, up to the Idle King.
    for (let n = 2; n <= 9; n++) {
      await p.getByRole("button", { name: new RegExp("^Chapter " + n + ",.*new") }).click();
      await reader.waitFor();
      await skipTo(4);
      await p.waitForTimeout(450);
      await p.screenshot({ path: S + "/st-c" + n + ".png" });
      await read();
      await btn("Finish chapter").click();
      await p.getByText("Chapter " + n + " complete").waitFor();
      await btn("Done").click();
      await reader.waitFor({ state: "detached" });
    }
    ok("nine chapters in a row can be read", (await saved()).story.read === 9);
    await p.getByText("88 more quests open chapter 10").waitFor();
    await put("", { tally: { quests: 400, full: 9, steps: 50, water: 60, protein: 40, sleep: 60 } }, ["tally"]);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.getByRole("button", { name: /^Chapter 10,/ }).click();
    await reader.waitFor();
    await skipTo(6);
    await p.waitForTimeout(600);
    await p.screenshot({ path: S + "/st-small.png" });
    ok("it fits a small phone", await fits() && await p.evaluate(() => { const r = document.querySelector(".story-box").getBoundingClientRect(); return r.bottom <= innerHeight && r.top > 130; }));
    await read();
    await btn("Finish chapter").click();
    await p.getByText("You have finished the main story.", { exact: true }).waitFor();
    await btn("Done").click();
    ok("the story ends", (await saved()).story.read === 10 && await p.getByText("Your lanterns keep burning.", { exact: false }).isVisible());
    await p.screenshot({ path: S + "/st-small-road.png" });
    await p.getByRole("link", { name: "Back to quests" }).click();
    await card.getByText("Dawnpeak reached").waitFor();
    ok("the card says it is done", await fits());

    // No weight for someone it could harm, and no typing with effects off.
    await put("", { profile: { healthFlags: ["eatingDisorder"] } }, ["profile.healthFlags"]);
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto(B + "/quests/story");
    await p.getByText("The road counts the quests you clear", { exact: false }).waitFor();
    await p.getByText("58 kg").waitFor({ state: "detached" });
    ok("no goal weight for someone it could harm", await p.getByText("kg").count() === 0);
    await p.getByRole("button", { name: /^Chapter 1,/ }).click();
    await reader.waitFor();
    ok("with less motion the words are there at once", await p.locator(".story-text .opacity-0").count() === 0);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/stfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
