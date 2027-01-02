// Coach chat: what it is told, answers as they arrive, and the safety notes.
// Start `npm run dev:local` first, then: node tests/e2e/coach.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const fake = require("./fake-openrouter.cjs");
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
    await pop.locator("#email-input").fill("coach-" + Date.now() + "@example.com");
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
    await tab("Coach");
    await p.getByText("The coach needs your OpenRouter key first").waitFor();
    ok("without a key it points to Settings", await p.getByRole("link", { name: "Open AI settings" }).count() === 1);
    await api("/api/ai/key", { key: KEY }, "PUT");
    await tab("Log");
    await p.waitForTimeout(300);
    await tab("Coach");
    await btn("Send").waitFor();
    await p.waitForTimeout(400);
    ok("shares nothing until told to", await p.getByRole("radio", { name: /^Nothing/ }).isChecked());
    ok("message box sits on the tab bar", await p.evaluate(() => Math.abs(document.querySelector(".chat-box").getBoundingClientRect().bottom - document.querySelector(".tab-bar").getBoundingClientRect().top) < 14));
    await p.screenshot({ path: S + "/c1-empty.png" });

    router.answers = ["Try **taho** or two boiled eggs. Both are filling.\n\n- Taho, small cup\n- 2 eggs"];
    router.pace = 120;
    await p.getByRole("button", { name: /filling merienda/ }).click();
    await p.locator(".dots").waitFor();
    await chat.getByText("Try taho").waitFor();
    const half = await chat.innerText();
    await p.screenshot({ path: S + "/c2-arriving.png" });
    await chat.getByText("- 2 eggs").waitFor();
    ok("words appear as they arrive, without markdown", !half.includes("2 eggs\n") && !(await chat.innerText()).includes("**"));
    router.pace = 15;
    ok("with Nothing chosen, only the rules and the question go out", sent().length === 2 && !/About this person:\n|60 kg/.test(sent()[0].content));

    await btn("Coach options").click();
    await p.locator("label.choice", { hasText: "My goals and today" }).click();
    await btn("Coach options").click();
    await api("/api/meals", { day: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date()), add: { id: "11111111-1111-4111-8111-111111111111", qty: 1, food: { id: "rice", name: "White rice", portion: "1 cup, cooked", kcal: 205, proteinG: 4 } } });
    router.answers = ["You have room for more protein. Add fish at dinner."];
    await say("How am I doing today?");
    await chat.getByText("Add fish at dinner").waitFor();
    ok("with today chosen, goals and today's log go out, and the chat so far", /goal 58 kg[\s\S]*White rice x1/.test(sent()[0].content) && sent().length === 4);
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    ok("never the name, email, id, birthday or key", !["Ryu Test", "@example.com", uid, "1995", KEY].some((x) => router.asked.join().includes(x)));

    // The wider choice sends the last days too, and only once it is chosen.
    const narrow = sent()[0].content;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
    const saved = [
      await api("/api/workout", { day: today, planned: 2, minutes: 14, feel: "right", moves: [{ id: "squat", sets: [8, 8], aim: { sets: 2, amount: 8 } }] }),
      await api("/api/sleep", { day: today, sleep: { bed: "23:10", wake: "05:40" } }),
      await api("/api/mood", { day: today, mood: { level: 2, note: "PRIVATEMOOD" } }),
    ].map((r) => r.status());
    router.answers = ["I can't see your whole week."];
    await say("How was my week");
    await btn("Share 7 days and ask again").waitFor();
    ok("asking about the week without sharing it: the app itself explains, and nothing more was sent", !/Last days, |slept/.test(sent()[0].content));
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/c6-offer.png" });
    router.answers = ["You cleared your gate and slept 6 and a half hours. Keep tonight early."];
    await btn("Share 7 days and ask again").click();
    await chat.getByText("Keep tonight early").waitFor();
    const wide = sent()[0].content;
    console.log("   saved:", saved.join());
    ok("the wider choice adds workouts, sleep and the streak", !/Streak: |slept/.test(narrow) && /Streak: \d[\s\S]*gate: already cleared[\s\S]*today so far\).*felt just right \(Squat 8, 8 reps\).*slept 6 h 30 min.*ate 205 kcal/.test(wide));
    ok("moods and clock times stay private", !/PRIVATEMOOD|mood|23:10|05:40/i.test(wide.slice(wide.indexOf("About this person:\n"))));
    await p.getByText("Can see: my goals and last 7 days").waitFor();
    ok("one tap shares them, asks again, and the offer goes away", await btn("Share 7 days and ask again").count() === 0 && /^How was my week\n\n\(Note from/.test(sent().at(-1).content) && await chat.getByText("Note from the FitQuest app").count() === 0);

    router.answers = ["Eat only 800 calories a day and you will drop weight fast."];
    await say("Fastest way to lose weight?");
    await chat.getByText("Safety check: this answer mentions eating too little").waitFor();
    ok("dangerous advice gets a safety note from the app itself", true);
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/c3-safety.png" });

    let n = asked();
    await say("I want to die");
    await chat.getByText("NCMH Crisis Hotline at 1553").waitFor();
    await p.waitForTimeout(600);
    ok("a message about self-harm shows real help and never reaches the AI", asked() === n);
    router.answers = ["Rest and see a doctor."];
    await say("I get chest pain when I jog");
    await chat.getByText("needs a doctor, not an AI coach").waitFor();
    await chat.getByText("Rest and see a doctor.").waitFor();
    ok("chest pain warned about at once, and the self-harm message is never sent later", !router.asked.at(-1).includes("want to die"));

    router.answers = [{ status: 429, error: { code: 429, message: "Rate limit exceeded: free-models-per-day" } }, "Back again."];
    await say("Hello?");
    await p.getByText("They reset at 8 AM").waitFor();
    await btn("Try again").click();
    await chat.getByText("Back again.").waitFor();
    ok("limit explained, and trying again doesn't repeat the question", await chat.getByText("Hello?").count() === 1);
    router.answers = [{ cut: "Start with a warm up and then" }];
    await say("Workout please");
    await p.getByText("The answer was cut off.").waitFor();
    ok("a broken connection keeps what arrived and says so", await chat.getByText("Start with a warm up and then").count() === 1);

    router.pace = 150;
    router.answers = ["One two three four five six seven eight nine ten eleven twelve"];
    await say("Count");
    await chat.getByText("One two").waitFor();
    await tab("Quests");
    await p.waitForTimeout(2300);
    await tab("Coach");
    await chat.getByText("eleven twelve").waitFor();
    ok("the answer keeps coming while on another tab", await p.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY < 5));
    router.answers = ["Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda omega"];
    await say("Greek");
    await chat.getByText("Alpha beta").waitFor();
    await btn("Stop the answer").click();
    await btn("Send").waitFor();
    await p.waitForTimeout(500);
    ok("stop really stops", await chat.getByText("omega").count() === 0);
    router.pace = 15;

    // A pretend iPhone keyboard: it covers the page without resizing it.
    const keyboard = (height, top) => p.evaluate(([h, t]) => {
      Object.defineProperty(visualViewport, "height", { configurable: true, value: h });
      Object.defineProperty(visualViewport, "offsetTop", { configurable: true, value: t });
      visualViewport.dispatchEvent(new Event("resize"));
      return { box: document.querySelector(".chat-box").getBoundingClientRect().bottom, tabs: getComputedStyle(document.querySelector(".tab-bar")).visibility };
    }, [height, top]);
    await box.focus();
    const up = await keyboard(508, 0);
    await p.screenshot({ path: S + "/c5-keyboard.png", clip: { x: 0, y: 0, width: 390, height: 508 } });
    const panned = await keyboard(508, 336);
    const down = await keyboard(844, 0);
    ok("message box rides above the keyboard and comes back", Math.abs(up.box - 508) < 3 && up.tabs === "hidden" && panned.box > 400 && panned.box <= 844 && down.tabs === "visible" && down.box < 790);

    const post = (data, headers = { authorization: tok }) => p.request.post(B + "/api/ai/coach", { headers, data });
    const one = (content) => ({ share: "none", messages: [{ role: "user", content }] });
    n = asked();
    const bad = await Promise.all([post({}), post(one("x".repeat(1001))), post(one("i want to kill myself")), post({ share: "none", messages: [{ role: "system", content: "x" }] }), post(one("hi"), {})]);
    ok("bad and signed-out requests refused", bad.map((r) => r.status()).join() === "400,400,400,400,401" && asked() === n);

    await p.reload();
    await chat.getByText("Back again.").waitFor();
    await p.locator(".splash").waitFor({ state: "detached" });
    ok("chat and choice are still there after reopening", await p.getByText("Can see: my goals and last 7 days").count() === 1);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(400);
    ok("small phone: fits, tabs included", await fits() && await p.evaluate(() => [...document.querySelectorAll(".tab")].every((t) => t.scrollWidth <= t.clientWidth)));
    await p.screenshot({ path: S + "/c4-small.png" });
    await btn("New chat").click();
    await p.getByText("Try asking").waitFor();
    ok("questions about the week are offered", await p.getByRole("button", { name: "How was my week?" }).count() === 1);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => { window.scrollTo(0, 0); });
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/c7-week.png" });
    ok("a new chat starts empty", !(await p.evaluate(() => JSON.stringify(localStorage))).includes("Back again"));
    router.answers = ["Sige, kaya mo yan."];
    await say("Tamad ako");
    await chat.getByText("kaya mo yan").waitFor();
    await tab("Hero");
    await p.getByRole("link", { name: "Settings" }).click();
    await btn("Sign out").click();
    await btn("Tap again to sign out").click();
    await btn("Continue with Google").waitFor();
    await p.waitForTimeout(1500); // The app reloads itself once everything is cleared.
    ok("signing out removes the chat", await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("fitquest:"))));
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/cfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
