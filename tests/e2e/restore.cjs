// Loading a full copy, clearing the data and deleting the account: refused files, retries, and that nothing is lost or left behind.
// Start `npm run dev:local` first, then: node tests/e2e/restore.cjs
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
  const errs = [];
  p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  p.on("response", (r) => r.status() === 404 && console.log("404", r.url().slice(0, 200)));
  p.on("pageerror", (e) => errs.push("PE " + e.message));
  let tok;
  p.on("request", (r) => { const a = r.headers().authorization; if (a && r.url().includes("/api/")) tok = a; });
  const email = "restore-" + Date.now() + "@example.com";
  const signIn = async () => {
    const [pop] = await Promise.all([p.waitForEvent("popup"), p.getByRole("button", { name: "Continue with Google" }).click()]);
    await pop.waitForLoadState("load");
    for (let i = 0; i < 8 && !(await pop.locator("#email-input").isVisible()); i++) {
      await pop.getByText("Add new account").click({ timeout: 3000 }).catch(() => {});
      await pop.waitForTimeout(700);
    }
    await pop.locator("#email-input").fill(email);
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");
  };
  try {
    await p.goto(B, { timeout: 40000 });
    await signIn();

    const api = (path, data, method = "POST") => p.request.fetch(B + path, { method, headers: { authorization: tok }, data });
    const hero = { heroName: "Ryu Test", path: "vanguard", birthDate: "1995-06-15", sex: "male", heightCm: 170, weightKg: 64, goalWeightKg: 58, goal: "lose", activity: "light", experience: "new", equipment: [], trainingDays: ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], sessionMinutes: 30, injuries: "", diet: "none", allergies: "", sleepTime: "23:00", wakeTime: "06:30", healthFlags: [] };
    const made = await api("/api/hero", hero, "PUT");
    if (!made.ok()) throw new Error("hero " + await made.text());
    await p.waitForURL("**/quests");
    const uid = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const user = FS + "users/" + uid, owner = { authorization: "Bearer owner", "content-type": "application/json" };
    const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    // Turns plain data into what the emulator takes.
    const v = (x) => Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === "object" ? { mapValue: { fields: f(x) } } : typeof x === "number" ? (Number.isInteger(x) ? { integerValue: x } : { doubleValue: x }) : typeof x === "boolean" ? { booleanValue: x } : { stringValue: x };
    const f = (o) => Object.fromEntries(Object.entries(o).map(([k, x]) => [k, v(x)]));
    const put = async (path, data, mask = "") => { const r = await fetch(user + path + mask, { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f(data) }) }); if (!r.ok) throw new Error(await r.text()); };
    const shift = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
    const fs = require("node:fs");
    const get = async (path) => { const r = await fetch(user + path, { headers: owner }); return r.status === 404 ? null : r.json(); };
    // The emulator gives 150 at a time, whatever is asked.
    const docs = async (path, who = user) => {
      const found = [];
      for (let page = ""; page !== undefined;) {
        const r = await (await fetch(`${who}${path}?pageSize=150&pageToken=${encodeURIComponent(page)}`, { headers: owner })).json();
        found.push(...(r.documents ?? []));
        page = r.nextPageToken;
      }
      return found;
    };
    const plain = (x) => x.mapValue ? open(x.mapValue.fields) : x.arrayValue ? (x.arrayValue.values ?? []).map(plain) : x.integerValue !== undefined ? Number(x.integerValue) : Object.values(x)[0];
    const open = (f) => Object.fromEntries(Object.entries(f ?? {}).filter(([k]) => !["updatedAt", "createdAt"].includes(k)).sort().map(([k, x]) => [k, plain(x)]));
    // Everything in the account, without the times of saving, which are new on purpose.
    const all = async () => {
      const list = async (c) => Object.fromEntries((await docs(c)).map((d) => [d.name.split("/").pop(), open(d.fields)]));
      return { hero: open((await get(""))?.fields), days: await list("/days"), weights: await list("/weights"), chats: Object.values(await list("/chats")).map((c) => c.messages).sort() };
    };
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const link = (n) => p.getByRole("link", { name: n, exact: true });
    const toSettings = async () => { await p.getByRole("navigation").getByRole("link", { name: "Hero", exact: true }).click(); await link("Settings").click(); };
    const choose = (name, text) => p.getByLabel("Full copy file").setInputFiles({ name, mimeType: "application/json", buffer: Buffer.from(text) });
    const uuid = () => crypto.randomUUID();

    // Someone else's records, to prove they are never touched.
    const other = FS + "users/someone-else-" + Date.now();
    await fetch(other, { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f({ keep: 1 }) }) });
    await fetch(other + "/days/" + day, { method: "PATCH", headers: owner, body: JSON.stringify({ fields: f({ keep: 1 }) }) });

    // A well used account: 210 days, so the copy goes in more than one part.
    const quests = [{ id: "water", title: "Drink 2 L of water", hint: "", stat: "vit", xp: 15, gold: 5, goal: 2000 }];
    for (let i = 1; i <= 210; i += 30) await Promise.all(Array.from({ length: 30 }, (_, k) => put("/days/" + shift(day, -(i + k)), { quests, done: ["water"], drinks: [{ id: uuid(), ml: 2000 }], mood: { level: 4, note: "Masaya ñ" } })));
    await put("/weights/" + shift(day, -5), { kg: 64.8 });
    for (const [path, data] of [["/api/water", { day, add: { id: uuid(), ml: 500 } }], ["/api/measure", { day, sizes: { waist: 80 } }], ["/api/foods", { save: { id: "my-lugaw", name: "Lugaw ni Nanay", portion: "1 bowl", kcal: 200, proteinG: 5 } }], ["/api/shop", { do: "add", id: uuid(), treat: { name: "Movie night", price: 150 } }]]) {
      const r = await api(path, data);
      if (!r.ok()) console.log("seed", path, r.status(), await r.text());
    }
    await put("", { progress: { level: 9, xp: 120, gold: 345, stats: { str: 9, end: 6, agi: 6, vit: 12, wis: 5 }, training: { vit: 2 } }, startedOn: shift(day, -210), startWeightKg: 68 }, "?updateMask.fieldPaths=progress&updateMask.fieldPaths=startedOn&updateMask.fieldPaths=startWeightKg");
    await put("/private/ai", { key: "sealed-secret" });
    const chatId = uuid();
    const chat = await api("/api/chats/" + chatId, { messages: [{ id: uuid(), role: "user", text: "Kumusta coach" }] }, "PUT");
    if (!chat.ok()) throw new Error("chat " + await chat.text());
    const before = await all();
    if (Object.keys(before.days).length !== 211) throw new Error("seed " + Object.keys(before.days).length);

    await toSettings();
    await link("Save or load my data").click();
    await p.evaluate(() => { navigator.canShare = () => false; });
    await btn("Make a full copy").click();
    await btn("Save the full copy").waitFor();
    const [d] = await Promise.all([p.waitForEvent("download"), btn("Save the full copy").click()]);
    const copy = fs.readFileSync(await d.path(), "utf8");

    // Files that must not load.
    await choose("x.csv", "Date,Water\n2027-01-01,500");
    await p.getByText("isn't a full copy from FitQuest", { exact: false }).waitFor();
    await choose("x.json", JSON.stringify({ ...JSON.parse(copy), version: 2 }));
    await p.getByText("newer FitQuest", { exact: false }).waitFor();
    await choose("x.json", JSON.stringify({ ...JSON.parse(copy), hero: { profile: {} } }));
    await p.getByText("damaged", { exact: false }).waitFor();
    ok("other, newer and damaged files are refused", !(await btn("Load this copy").count()) && JSON.stringify(await all()) === JSON.stringify(before));

    // Clear.
    await link("Back to settings").click();
    await link("Clear or delete").click();
    await btn("Clear my data…").click();
    await btn("Clear my data").click();
    await p.getByText("Type CLEAR first.").waitFor();
    await p.getByLabel("Type CLEAR to confirm").fill("delete");
    await btn("Clear my data").click();
    ok("nothing is cleared without the word", await p.getByText("Type CLEAR first.").isVisible() && JSON.stringify(await all()) === JSON.stringify(before));
    await p.screenshot({ path: S + "/er-clear.png", fullPage: true });
    await p.getByLabel("Type CLEAR to confirm").fill("clear");
    await ctx.setOffline(true);
    await btn("Clear my data").click();
    await p.getByText("Can't reach FitQuest", { exact: false }).waitFor();
    ok("offline it says so and clears nothing", JSON.stringify(await all()) === JSON.stringify(before));
    await ctx.setOffline(false);
    await p.evaluate((u) => { localStorage.setItem("fitquest:gate:" + u, "{}"); localStorage.setItem("fitquest:sound", "off"); }, uid);
    await Promise.all([p.waitForEvent("load"), btn("Clear my data").click()]);
    await p.waitForURL("**/quests");
    const fresh = await all();
    ok("clearing starts over at level 1", fresh.hero.progress.level === 1 && fresh.hero.progress.gold === 0 && fresh.hero.startedOn === day && !fresh.hero.measured && !fresh.hero.foods && !fresh.hero.shop && !fresh.hero.streak);
    ok("days, weigh-ins and chats are gone", !Object.keys(fresh.days).length && Object.keys(fresh.weights).join() === day && !fresh.chats.length && (await (await api("/api/chats", undefined, "GET")).json()).chats.length === 0);
    ok("the profile and AI key stay", fresh.hero.profile.heroName === "Ryu Test" && !!(await get("/private/ai")));
    ok("the phone forgets the old fight and keeps choices", await p.evaluate((u) => !localStorage.getItem("fitquest:gate:" + u) && localStorage.getItem("fitquest:sound") === "off", uid));
    await p.waitForTimeout(800);
    await p.screenshot({ path: S + "/er-fresh.png" });

    // Load it back.
    await put("/days/" + shift(day, -300), { quests, done: [] });
    await toSettings();
    await link("Save or load my data").click();
    await choose("copy.json", copy);
    await p.getByText("level 9", { exact: false }).waitFor();
    ok("the file is described before anything changes", await p.getByText("211 days, 2 weigh-ins and 1 coach chat", { exact: false }).isVisible() && (await all()).hero.progress.level === 1);
    await btn("Load this copy").scrollIntoViewIfNeeded();
    await p.screenshot({ path: S + "/er-preview.png", fullPage: true });
    await btn("Load this copy").click();
    await btn("Yes, replace everything").waitFor();
    // The connection drops in the middle, and it is tried again.
    let calls = 0; const seen = [];
    await p.route("**/api/restore", async (r) => { calls++; seen.push(await p.getByRole("progressbar", { name: "Loading your copy" }).getAttribute("aria-valuenow").catch(() => null)); if (calls === 2) return r.abort(); if (calls === 5) await p.screenshot({ path: S + "/er-loading.png" }); return r.continue(); });
    await btn("Yes, replace everything").click();
    await p.getByText("Your file is safe", { exact: false }).waitFor();
    ok("a lost connection keeps the file ready to try again", (await all()).hero.progress.level === 1 && await btn("Yes, replace everything").isVisible());
    await Promise.all([p.waitForEvent("load"), btn("Yes, replace everything").click()]);
    await p.waitForURL("**/quests");
    await p.unroute("**/api/restore");
    const after = await all();
    for (const k of ["hero", "days", "weights", "chats"]) ok("after loading, " + k + " match the original exactly", JSON.stringify(after[k]) === JSON.stringify(before[k]) || (console.log(k, JSON.stringify(after[k]).slice(0, 1500), "\nWAS", JSON.stringify(before[k]).slice(0, 1500)), false));
    ok("the bar follows real steps", new Set(seen.slice(2)).size >= 3);
    const list = (await (await api("/api/chats", undefined, "GET")).json()).chats;
    const back = list.length === 1 && await (await api("/api/chats/" + list[0].id, undefined, "GET")).json();
    ok("the chat opens again", back && back.messages[0].text === "Kumusta coach");
    await p.getByText("Level 9", { exact: false }).first().waitFor();
    await p.screenshot({ path: S + "/er-back.png" });

    // The server checks for itself.
    const raw = JSON.parse(copy);
    const bad = await api("/api/restore", { hero: { ...raw.hero, profile: { ...raw.hero.profile, birthDate: "2015-01-01" } }, weights: [], keep: [] });
    ok("the server refuses an unusable hero", bad.status() === 400 && JSON.stringify(await all()) === JSON.stringify(after));
    const low = await api("/api/restore", { hero: { ...raw.hero, targets: { kcal: 300 }, reminders: { on: true }, hacked: 1 }, weights: raw.weights, keep: Object.keys(raw.days) });
    const safe = (await all()).hero;
    ok("the server works out safe targets and ignores the rest", low.ok() && safe.targets.kcal >= 1500 && !safe.hacked && !safe.reminders);
    ok("strangers can't use any of it", (await p.request.post(B + "/api/restore", { data: {} })).status() === 401 && (await p.request.post(B + "/api/account")).status() === 401 && (await p.request.delete(B + "/api/account")).status() === 401);

    // Small phone.
    await p.setViewportSize({ width: 320, height: 568 });
    await toSettings();
    await link("Clear or delete").waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/er-settings.png", fullPage: true });
    const fitS = await fits();
    await link("Save or load my data").click();
    await choose("copy.json", copy);
    await btn("Load this copy").waitFor();
    await p.waitForTimeout(900);
    await p.screenshot({ path: S + "/er-small.png", fullPage: true });
    const fitE = await fits();
    await link("Back to settings").click();
    await link("Clear or delete").click();
    await btn("Delete my account…").click();
    ok("it all fits a small phone", fitS && fitE && await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    // Delete.
    await btn("Cancel").click();
    ok("cancel closes it", await btn("Delete my account…").isVisible());
    await btn("Delete my account…").click();
    await p.getByLabel("Type DELETE to confirm").fill("Delete ");
    await p.screenshot({ path: S + "/er-delete.png", fullPage: true });
    await p.route("**/api/account", (x) => x.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "The server hit a problem. Try again in a moment." }) }));
    await btn("Delete my account").click();
    await p.getByText("The server hit a problem.", { exact: false }).waitFor();
    ok("if deleting fails it says so and stays signed in", await btn("Delete my account").isEnabled() && !!(await get("")));
    await p.unroute("**/api/account");
    const places = [];
    p.on("framenavigated", (fr) => fr === p.mainFrame() && places.push(new URL(fr.url()).pathname));
    await btn("Delete my account").click();
    await p.getByText("Your account and all your records are deleted.").waitFor({ timeout: 20000 });
    await p.waitForTimeout(1500);
    await p.screenshot({ path: S + "/er-gone.png" });
    ok("it signs out to the first screen, without a detour", !places.includes("/awaken") && await btn("Continue with Google").isVisible());
    const left = [await get(""), ...(await Promise.all(["/days", "/weights", "/chats", "/private"].map((c) => docs(c)))).flat()].filter(Boolean);
    ok("nothing is left in the database", left.length === 0);
    const who = await (await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-fitquest/accounts:lookup", { method: "POST", headers: owner, body: JSON.stringify({ localId: [uid] }) })).json();
    ok("the sign-in is gone", !who.users?.length);
    ok("nothing is left on the phone", await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("fitquest:") && !k.endsWith("effects"))));
    ok("other people's records are untouched", (await fetch(other, { headers: owner })).ok && (await fetch(other + "/days/" + day, { headers: owner })).ok);

    // Back again with a new, empty account, and the copy loads there too.
    await signIn();
    await p.getByText("Been here before?").waitFor();
    await p.getByText("Been here before?").scrollIntoViewIfNeeded();
    await choose("copy.json", copy);
    await btn("Load this copy").waitFor();
    await p.screenshot({ path: S + "/er-new.png", fullPage: true });
    await btn("Load this copy").click();
    await p.waitForURL("**/quests");
    await p.getByText("Level 9", { exact: false }).first().waitFor();
    const mine = JSON.parse(Buffer.from(tok.split(".")[1], "base64url")).user_id;
    const moved = (await docs("/days", FS + "users/" + mine)).length;
    ok("a copy also loads into a new account", mine !== uid && moved === 211);
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/erfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
})();
