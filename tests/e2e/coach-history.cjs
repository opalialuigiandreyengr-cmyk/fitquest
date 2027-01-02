// Saved coach chats: automatic, back after signing out, and deletable to free space.
// Start `npm run dev:local` first, then: node tests/e2e/coach-history.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const fake = require("./fake-openrouter.cjs");
const MAIL = "history-" + Date.now() + "@example.com";
const KEY = "sk-or-v1-" + "5e7".repeat(20);

(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("pageerror", (e) => errs.push("PE " + e.message));
  const router = { left: 47 };
  const server = await fake.start(router);
  let tok, leaks = 0;
  p.on("response", async (r) => { if (r.url().startsWith(B) && (await r.text().catch(() => "")).includes(KEY)) leaks++; });
  p.on("request", (r) => { const a = r.headers().authorization; if (a && r.url().includes("/api/")) tok = a; });
  try {
    await p.goto(B, { timeout: 40000 });
    const [pop] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: "Continue with Google" }).click()]);
    await pop.waitForLoadState("load");
    for (let i = 0; i < 8 && !(await pop.locator("#email-input").isVisible()); i++) {
      await pop.getByText("Add new account").click({ timeout: 3000 }).catch(() => {});
      await pop.waitForTimeout(700);
    }
    await pop.locator("#email-input").fill(MAIL);
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const box = p.getByLabel("Message to the coach");
    const chat = p.getByRole("list", { name: "Chat" });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const say = async (text) => { await box.fill(text); await btn("Send").click(); };
    const asked = () => router.asked.length;
    const sent = () => JSON.parse(router.asked.at(-1)).messages;
    router.asked = [];
    await api("/api/ai/key", { key: KEY }, "PUT");
    const list = async () => (await api("/api/chats", undefined, "GET")).json();
    const sheet = p.getByRole("dialog", { name: "Past chats" });
    const until = async (check) => { for (let i = 0; i < 40; i++) { if (await check()) return true; await p.waitForTimeout(150); } return false; };
    const puts = [];
    p.on("request", (r) => r.method() === "PUT" && r.url().includes("/api/chats/") && puts.push(r.postData()));
    const saves = () => puts.length;
    await tab("Coach");
    await btn("Send").waitFor();
    router.pace = 60;
    router.answers = ["Squats today. Three sets of ten, then rest and drink water before the next round starts."];
    await say("Leg workout please");
    await chat.getByText("Squats").waitFor();
    ok("the question is saved before the answer is complete", await until(async () => (await list()).chats.length === 1));
    await chat.getByText("round starts.").waitFor();
    ok("the whole chat saves by itself", await until(async () => (await list()).chats[0].count === 2));
    ok("an arriving answer isn't saved over and over", saves() <= 3);
    router.pace = 15;
    await say("I want to die");
    await chat.getByText("1553").waitFor();
    router.answers = ["Walk a little."];
    await say("And cardio?");
    await chat.getByText("Walk a little.").waitFor();
    await until(async () => (await list()).chats[0].count === 4);
    ok("self-harm messages stay out of the account", (await list()).chats[0].count === 4 && !puts.join().includes("want to die"));

    await btn("New chat").click();
    await p.getByText("Continue a chat").waitFor();
    router.answers = ["Tinola is a good one. [LOG WATER 500]"];
    await say("Healthy ulam?");
    await btn("Log water").click();
    await chat.getByText("Logged. See it").waitFor();
    await until(async () => (await list()).chats.length === 2);

    // Suddenly signed out: nothing is left on the phone.
    await p.waitForTimeout(600);
    await p.evaluate(async () => { localStorage.clear(); for (const d of await indexedDB.databases()) indexedDB.deleteDatabase(d.name); });
    await p.goto(B);
    await p.getByRole("button", { name: "Continue with Google" }).waitFor();
    const [again] = await Promise.all([p.waitForEvent("popup"), btn("Continue with Google").click()]);
    await again.getByText(MAIL).first().click();
    await p.waitForURL("**/quests");
    await p.locator(".splash").waitFor({ state: "detached" });
    await tab("Coach");
    await p.getByText("Continue a chat").waitFor();
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/h1-continue.png" });
    ok("after being signed out, past chats are offered", await p.getByRole("button", { name: /Healthy ulam/ }).count() === 1 && await p.getByRole("button", { name: /Leg workout/ }).count() === 1);
    await p.getByRole("button", { name: /Healthy ulam/ }).click();
    await chat.getByText("Tinola is a good one.").waitFor();
    ok("it reopens with its used card still used", await chat.getByText("Logged. See it").count() === 1 && await btn("Log water").count() === 0);
    router.answers = ["Chicken and malunggay."];
    await say("What goes in it?");
    await chat.getByText("malunggay").waitFor();
    ok("the chat goes on where it stopped", JSON.stringify(JSON.parse(router.asked.at(-1)).messages).includes("Healthy ulam?"));

    await btn("Past chats").click();
    await sheet.getByText("Open now").waitFor();
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/h2-list.png" });
    await sheet.getByRole("button", { name: /^Leg workout/ }).click();
    await sheet.waitFor({ state: "detached" });
    ok("choosing another chat switches to it", await chat.getByText("Squats").count() === 1 && await chat.getByText("Tinola").count() === 0);

    // Another device adds to the same chat, then this one does too.
    const leg = (await list()).chats.find((c) => c.title.startsWith("Leg")).id;
    const text = (t, role = "user") => ({ id: crypto.randomUUID(), role, text: t });
    await api(`/api/chats/${leg}`, { messages: [text("From my laptop")] }, "PUT");
    router.answers = ["Ten minutes."];
    await say("How long?");
    await chat.getByText("Ten minutes.").waitFor();
    await until(async () => (await list()).chats.find((c) => c.id === leg).count === 7);
    await p.reload();
    await chat.getByText("From my laptop").waitFor();
    await p.locator(".splash").waitFor({ state: "detached" });
    ok("two devices don't overwrite each other", await chat.getByText("Ten minutes.").count() === 1);

    const big = () => api(`/api/chats/${crypto.randomUUID()}`, { messages: Array.from({ length: 19 }, () => text("x".repeat(20000))) }, "PUT");
    const filled = [await big(), await big(), await big()].map((r) => r.status());
    ok("space per person is limited", filled.join() === "200,200,507");
    const rest = 1_000_000 - (await list()).used;
    await api(`/api/chats/${crypto.randomUUID()}`, { messages: Array.from({ length: Math.ceil(rest / 20000) }, () => text("y".repeat(Math.floor(rest / Math.ceil(rest / 20000)) - 90))) }, "PUT");
    router.answers = ["Breathe out as you push. ".repeat(60)];
    await say("z".repeat(900));
    await p.getByText("Your chat space is full").waitFor();
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/h3-full.png" });
    await until(async () => await btn("Send").count() === 1);
    await p.getByRole("button", { name: "See past chats" }).click();
    await sheet.getByRole("button", { name: /^Delete x/ }).first().click();
    await p.waitForTimeout(200);
    await p.screenshot({ path: S + "/h4-delete.png" });
    await sheet.getByRole("button", { name: "Delete", exact: true }).click();
    await sheet.getByText("Chat deleted.").waitFor({ state: "attached" });
    await btn("Close").click();
    await sheet.waitFor({ state: "detached" });
    ok("a full space is explained, and deleting one makes room again", await until(async () => await p.getByText("Your chat space is full").count() === 0) && await until(async () => (await list()).chats.find((c) => c.id === leg).count === 9));

    await p.route("**/api/chats/*", (r) => r.request().method() === "PUT" ? r.abort() : r.continue());
    router.answers = ["Okay."];
    await say("Not saved yet");
    await chat.getByText("Okay.").waitFor();
    await tab("Hero");
    await p.getByRole("link", { name: "Settings" }).click();
    await btn("Sign out").click();
    await btn("Tap again to sign out").click();
    await p.getByText("couldn't be saved, and signing out deletes it").waitFor();
    ok("signing out warns when the last chat isn't saved", await btn("Sign out anyway").count() === 1);
    await p.unroute("**/api/chats/*");

    await p.getByRole("link", { name: "Back to hero" }).click();
    await tab("Coach");
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    ok("small phone fits", await fits());
    await btn("Past chats").click();
    await sheet.getByRole("button", { name: "Delete all chats" }).click();
    await sheet.getByRole("button", { name: "Tap again to delete all" }).click();
    await sheet.getByText("No saved chats yet").waitFor();
    await p.waitForTimeout(700);
    const gone = await api(`/api/chats/${leg}`, undefined, "GET");
    ok("deleting all clears the account and the phone, and nothing comes back", (await list()).used === 0 && (await gone.json()).messages === null && !(await p.evaluate(() => JSON.stringify(localStorage))).includes("Squats"));

    const raw = (path, method, data, headers) => p.request.fetch(B + path, { method, data, headers });
    const bad = await Promise.all([raw("/api/chats", "GET"), raw(`/api/chats/${leg}`, "GET"), api("/api/chats/nope", { messages: [text("x")] }, "PUT"), api(`/api/chats/${leg}`, { messages: [] }, "PUT"), api(`/api/chats/${leg}`, { messages: [text("i want to kill myself")] }, "PUT")]);
    ok("signed-out and bad requests refused", bad.map((r) => r.status()).join() === "401,401,400,400,400");
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/hfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
