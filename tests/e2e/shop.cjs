// Rewards shop: real-life rewards, a streak shield, blades, outfits and auras, confirming, undo, and what the server refuses.
// Start `npm run dev:local` first, then: node tests/e2e/shop.cjs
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
    await pop.locator("#email-input").fill("shop-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const made = await api("/api/hero", { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] }, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const gold = async () => Number((await (await fetch(user, { headers: owner })).json()).fields.progress.mapValue.fields.gold.integerValue);
    const setGold = (n) => fetch(user + "?updateMask.fieldPaths=progress.gold", { method: "PATCH", headers: owner, body: JSON.stringify({ fields: { progress: { mapValue: { fields: { gold: { integerValue: n } } } } } }) });
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const purse = (n) => p.locator(".shop-purse").getByText(n, { exact: true }).waitFor();
    const buy = async (label, price) => { await btn(`${label} for ${price} gold`).click(); await btn(`Confirm: ${label} for ${price} gold`).click(); };
    const panel = (name) => p.locator("section", { has: p.getByRole("heading", { name, exact: true }) });

    await p.getByRole("link", { name: /open the rewards shop/ }).click();
    await purse("0");
    ok("the gold count opens the shop", true);
    ok("with no gold it says how much is missing", await panel("Streak shield").getByText("120 more to go").count() === 1);
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/s-empty.png" });

    await btn("Add a reward").click();
    await btn("Save reward").click();
    ok("an empty form explains what is missing", await p.getByText("Give it a name.").count() === 1 && await p.getByText("Enter a price in gold.").count() === 1);
    await btn("Movie night").click();
    await p.getByLabel("Price").fill("5");
    await btn("Save reward").click();
    ok("a price that is too low is refused", await p.getByText("Use at least 10 gold.").count() === 1);
    await p.getByLabel("Price").fill("1,150");
    await p.waitForTimeout(200);
    await p.screenshot({ path: S + "/s-form.png" });
    await btn("Save reward").click();
    await p.getByText("1,150 more to go").waitFor();
    ok("a reward can be added, typed with a comma", true);

    await setGold(2000);
    await purse("2,000");
    await btn("Buy Movie night for 1150 gold").click();
    ok("one tap never spends gold", await gold() === 2000);
    await btn("Confirm: Buy Movie night for 1150 gold").click();
    await purse("850");
    await p.waitForTimeout(700);
    await p.screenshot({ path: S + "/s-bought.png" });
    await btn("Undo Movie night").click();
    await purse("2,000");
    ok("a reward bought by mistake can be undone", await panel("Bought").count() === 0);

    await buy("Buy a streak shield", 120);
    await p.getByText("You carry 1 of 2").waitFor();
    await buy("Buy a streak shield", 120);
    await p.getByText("You are full.", { exact: false }).waitFor();
    ok("two shields is the most", await gold() === 1760);

    const room = panel("Wardrobe"), wearing = (name) => room.locator("li", { hasText: name }).getByText("Wearing").waitFor();
    const shot = async (name) => { await room.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70)); await p.waitForTimeout(700); await p.screenshot({ path: `${S}/${name}.png` }); };
    const pictures = () => room.locator(".wear-hunter img").evaluateAll((all) => all.map((i) => i.src.split("/").pop().split(".")[0]).join());
    await shot("s-wardrobe");
    await btn("Try Moon scythe").click();
    await room.getByText("Trying it on").waitFor();
    await shot("s-moon");
    ok("a blade can be tried on for free", await pictures() === "blade-moon,hunter" && await gold() === 1760);
    await btn("Outfits").click();
    await btn("Try Wolf pelt").click();
    ok("a tried blade and outfit show together", await pictures() === "blade-moon,hunter-wolf");
    await shot("s-wolf");
    await btn("Back to mine").click();
    ok("one tap goes back to what is worn", await pictures() === "blade-light,hunter");
    await btn("Try Salakot wanderer").click();
    await buy("Buy the Salakot wanderer", 300);
    await wearing("Salakot wanderer");
    await btn("Blades").click();
    await btn("Try Fire kalis").click();
    await buy("Buy the Fire kalis", 300);
    await wearing("Fire kalis");
    ok("blades and outfits are worn when bought", await gold() === 1160 && await pictures() === "blade-kalis,hunter-wanderer");
    await shot("s-worn");
    await btn("Auras").click();
    await btn("Try Ember").click();
    await buy("Buy the Ember aura", 150);
    await wearing("Ember");
    await btn("Try Original").click();
    await btn("Wear Original").click();
    await wearing("Original");
    await btn("Try Ember").click();
    await btn("Wear Ember").click();
    await wearing("Ember");
    ok("changing between owned gear is free", await gold() === 1010);
    await shot("s-auras");
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    await p.screenshot({ path: S + "/s-small.png", fullPage: true });
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    await p.getByRole("link", { name: "Back to hero" }).click();
    await p.locator(".living").first().waitFor();
    await p.waitForTimeout(900);
    ok("going back starts at the top", await p.evaluate(() => scrollY) === 0);
    ok("the portrait wears the aura", await p.locator("svg circle[fill='#8a1f16']").count() > 0);
    await p.screenshot({ path: S + "/s-hero.png" });
    const shown = () => p.locator("img").evaluateAll((all) => all.map((i) => i.src).join());
    ok("the portrait wears the outfit", /vanguard-wanderer/.test(await shown()));
    await p.getByRole("navigation").getByRole("link", { name: "Quests", exact: true }).click();
    await p.getByRole("img", { name: "2 of 2 shields" }).waitFor();
    ok("the quest tab shows the two shields", true);
    await p.locator(".gate-card:not(.boss-card, .story-card)").getByRole("button").click();
    await p.waitForTimeout(1500);
    ok("the fight shows the blade and outfit", /blade-kalis.*hunter-wanderer/.test(await shown()));
    await p.screenshot({ path: S + "/s-blade.png" });

    // Undoing a quest after spending everything
    await p.getByRole("button", { name: "Close", exact: true }).click();
    const quest = (done) => api("/api/quests", { day, id: "sleep", done });
    await quest(true);
    await setGold(0);
    await quest(false);
    const owed = await gold();
    await quest(true);
    ok("undoing a quest can't make free gold", owed === -5 && await gold() === 0);

    const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
    await setGold(100);
    const codes = [];
    for (const a of [{ do: "gear", id: id(1), kind: "blade", item: "dawn" }, { do: "wear", kind: "outfit", item: "sun" }, { do: "gear", id: id(7), kind: "blade", item: "constructor" }, { do: "add", id: id(2), treat: { name: "Cheat", price: -500 } }, { do: "gold", id: id(3) }]) codes.push((await api("/api/shop", a)).status());
    const stranger = (await p.request.post(B + "/api/shop", { data: { do: "shield", id: id(4) } })).status();
    ok("the server refuses cheating", codes.join() === "409,409,409,400,400" && stranger === 401 && await gold() === 100);
    await api("/api/shop", { do: "add", id: id(5), treat: { name: "Nap", price: 30 } });
    await Promise.all([1, 2, 3].map(() => api("/api/shop", { do: "treat", id: id(6), treat: id(5) })));
    ok("the same purchase sent three times pays once", await gold() === 70);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/sxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
