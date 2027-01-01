// Photograph a meal, check the AI estimate, then log it.
// Start `npm run dev:local` first, then: node tests/e2e/ai-photo.cjs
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
    await pop.locator("#email-input").fill("aiphoto-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const profile = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 60, goalWeightKg: 58, activity: "light", experience: "new", equipment: [], trainingDays: ["mon"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    await api("/api/hero", profile, "PUT"); // 95 g of protein
    await p.waitForURL("**/quests");
    const tab = (n) => p.getByRole("navigation").getByRole("link", { name: n, exact: true }).click();
    const btn = (name) => p.getByRole("button", { name, exact: typeof name === "string" });
    const panel = p.locator("section", { has: p.getByRole("heading", { name: "Meals" }) });
    const sheet = p.getByRole("dialog");
    const row = (name) => sheet.locator("li", { hasText: name });
    const fits = () => p.evaluate(() => { const e = document.querySelector(".sheet"); return e.scrollWidth <= e.clientWidth; });
    const items = (...list) => JSON.stringify({ items: list.map(([list_id, name, portion, qty, kcal, protein_g]) => ({ list_id, name, portion, qty, kcal, protein_g })) });
    const meal = (data, headers = { authorization: tok }) => p.request.post(B + "/api/ai/meal", { headers, data });
    await api("/api/ai/key", { key: KEY }, "PUT");
    await tab("Log");
    await panel.getByText("95 g of protein to go.").waitFor();

    // A big photo with a hidden note inside, where phones keep the location.
    const camera = await ctx.newPage();
    await camera.setViewportSize({ width: 1500, height: 1000 });
    await camera.setContent("<body style='margin:0;background:radial-gradient(circle at 50% 50%,#fff 0 22%,#c96 23% 34%,#3a7 35% 42%,#eee 43% 60%,#654 61%)'>");
    const plain = await camera.screenshot({ type: "jpeg", quality: 95 });
    await camera.close();
    const secret = Buffer.from("Exif\0\0HIDDEN-LOCATION-14.5995N-120.9842E");
    const photo = Buffer.concat([plain.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, secret.length + 2]), secret, plain.subarray(2)]);
    const choose = (buffer, name = "meal.jpg", mimeType = "image/jpeg") => sheet.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer });

    await btn("Add food").click();
    await btn("Photo or describe with AI").click();
    await sheet.getByText("Take or choose a photo").waitFor();
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/p1-start.png" });
    await btn("Estimate with AI").click();
    await sheet.getByText("Add a photo or type what you ate first").waitFor();
    ok("needs a photo or text", true);
    await choose(Buffer.from("not a picture"), "x.jpg");
    await sheet.getByText("couldn't be opened").waitFor();
    ok("broken picture explained", true);

    await choose(photo);
    await sheet.getByAltText("Your meal").waitFor();
    await sheet.getByLabel(/Anything the photo can't show/).fill("ate only half the rice");
    await p.screenshot({ path: S + "/p2-chosen.png" });
    router.answers = [{ status: 502, error: { code: 502, message: "x" } }];
    await btn("Estimate with AI").click();
    await sheet.getByText("The AI had a problem").waitFor();
    ok("after an error the photo and note are still there", await sheet.getByAltText("Your meal").count() === 1 && await sheet.getByLabel(/Anything the photo/).inputValue() === "ate only half the rice");
    router.answers = [items(["rice", "Rice", "1 cup", 0.5, 9, 9], [null, "Grilled pork chop", "1 piece", 1, 320, 29])];
    await btn("Estimate with AI").click();
    await row("Grilled pork chop").waitFor();
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/p3-check.png" });
    ok("check screen shows the photo and fits", await sheet.getByAltText("Your meal").count() === 1 && await fits());

    const sent = JSON.parse(router.asked.at(-1));
    const [note, image] = sent.messages[1].content;
    const bytes = Buffer.from(image.image_url.url.split(",")[1], "base64");
    const size = await p.evaluate(async (url) => { const i = new Image(); i.src = url; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, image.image_url.url);
    ok("photo was shrunk, and its hidden location removed", size.join() === "1024,683" && photo.includes("HIDDEN-LOCATION") && !bytes.includes("HIDDEN") && !bytes.includes("Exif"));
    ok("note goes with it, to the free router", note.text === "ate only half the rice" && sent.model === "openrouter/free");
    await btn("Add 2 foods to today").click();
    await panel.getByText("320 kcal, 29 g protein").waitFor();
    await panel.getByText("103 kcal, 2 g protein").waitFor();
    ok("photo meal is logged", true);

    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const stored = await Promise.all(["", "/days/" + new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date()), "/private/ai"].map(async (x) => (await p.request.get(`http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/users/${uid}${x}`, { headers: { authorization: "Bearer owner" } })).text()));
    ok("the photo is not stored anywhere", stored.every((t) => t.includes('"fields"') && !t.includes("image/jpeg") && !t.includes("/9j/")));

    const url = image.image_url.url;
    const ask = (data, headers = { authorization: tok }) => p.request.post(B + "/api/ai/meal", { headers, data });
    router.answers = [];
    await api("/api/ai/model", { model: "pretend/cook:free" }, "PUT");
    await ask({ photo: url });
    ok("model that can't see photos is swapped for Automatic", JSON.parse(router.asked.at(-1)).model === "openrouter/free");
    await api("/api/ai/model", { model: "pretend/chef:free" }, "PUT");
    await ask({ photo: url });
    ok("model that can see photos is used", JSON.parse(router.asked.at(-1)).model === "pretend/chef:free");
    const before = router.asked.length;
    const bad = await Promise.all([ask({ photo: "https://example.com/a.jpg" }), ask({ photo: "data:image/jpeg;base64,/9j/" + "A".repeat(2_000_001) }), ask({ photo: "data:text/html;base64,/9j/AAAA" }), ask({ photo: url }, {})]);
    ok("links, huge files, wrong types and signed-out requests refused", bad.map((r) => r.status()).join() === "400,400,400,401" && router.asked.length === before);

    await btn("Add food").click();
    await btn("Photo or describe with AI").click();
    await choose(photo);
    await sheet.getByAltText("Your meal").waitFor();
    router.answers = [items()];
    await btn("Estimate with AI").click();
    await sheet.getByText("saw no food in that photo").waitFor();
    await btn("Remove photo").click();
    await sheet.getByText("Take or choose a photo").waitFor();
    ok("no food in the photo: says so, and it can be removed", true);
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("small phone: fits", await fits());
    ok("the key never came back to the browser", leaks === 0);
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/pfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  server.close();
})();
