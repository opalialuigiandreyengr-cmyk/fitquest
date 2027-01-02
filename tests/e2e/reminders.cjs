// Reminders: turning on, the switches, what the clock sends, never twice, a phone that is gone, and signing out.
// The push service is a pretend one that opens the messages as a phone would. Chrome then shows one for real.
// Start `npm run dev:local` first, then: node tests/e2e/reminders.cjs
// Screenshots go to tests/e2e/shots. BASE_URL and CHROME_PATH override the defaults.
const { chromium } = require("playwright-core");
const S = require("node:path").join(__dirname, "shots");
require("node:fs").mkdirSync(S, { recursive: true });
const B = process.env.BASE_URL || "http://localhost:3000";
const FS = "http://127.0.0.1:8080/v1/projects/demo-fitquest/databases/(default)/documents/";
const crypto = require("node:crypto"), ece = require("http_ece");
const ok = (n, c) => { console.log(c ? "PASS" : "FAIL", n); if (!c) process.exitCode = 1; };
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

// The phone's keys, and everything the pretend push service got.
const phone = crypto.createECDH("prime256v1"); phone.generateKeys();
const auth = crypto.randomBytes(16), got = [], RUN = "/" + Date.now() + "/";
let answer = 201;
const service = require("node:http").createServer((q, r) => {
  const parts = [];
  q.on("data", (d) => parts.push(d)).on("end", () => {
    // Someone left from an earlier run.
    if (!q.url.startsWith(RUN)) return r.writeHead(410).end();
    const [, jwt, k] = q.headers.authorization.match(/^vapid t=(.+), ?k=(.+)$/);
    const [head, claims, sign] = jwt.split("."), raw = Buffer.from(k, "base64url");
    const key = crypto.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") } });
    const signed = crypto.verify("sha256", Buffer.from(head + "." + claims), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(sign, "base64url"));
    const text = ece.decrypt(Buffer.concat(parts), { version: "aes128gcm", privateKey: phone, authSecret: auth }).toString();
    got.push({ ...JSON.parse(text), text, signed, k, claims: JSON.parse(Buffer.from(claims, "base64url")), ttl: q.headers.ttl });
    r.writeHead(answer).end();
  });
});

(async () => {
  await new Promise((r) => service.listen(8788, "127.0.0.1", r));
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, hasTouch: true });
  ctx.setDefaultTimeout(12000);
  await ctx.grantPermissions(["notifications"], { origin: B });
  // Chrome can't reach its push service from a test, so only the address is pretended.
  await ctx.addInitScript(([p256dh, auth, run]) => {
    const KEY = "pretend-push", bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)).buffer;
    const make = ({ endpoint, server }) => ({ endpoint, options: { applicationServerKey: bytes(server) }, toJSON: () => ({ endpoint, keys: { p256dh, auth } }), unsubscribe: async () => { localStorage.removeItem(KEY); return true; } });
    PushManager.prototype.getSubscription = async () => { const s = localStorage.getItem(KEY); return s && make(JSON.parse(s)); };
    PushManager.prototype.subscribe = async (o) => {
      const s = { endpoint: "http://127.0.0.1:8788" + run + Math.random().toString(36).slice(2), server: btoa(String.fromCharCode(...o.applicationServerKey)) };
      localStorage.setItem(KEY, JSON.stringify(s));
      return make(s);
    };
  }, [phone.getPublicKey("base64url"), auth.toString("base64url"), RUN]);
  const p = await ctx.newPage();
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
    await pop.locator("#email-input").fill("reminders-" + Date.now() + "@example.com");
    await pop.locator("#sign-in").click();
    await p.waitForURL("**/awaken");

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
    const H = 3600000;
    const btn = (n) => p.getByRole("button", { name: n, exact: true });
    const sw = (n) => p.getByRole("switch", { name: n });
    const at = (clock) => Date.parse(`${day}T${clock}:00+08:00`);
    const tick = async (clock) => { const n = got.length; const r = await fetch(B + "/api/tick", { method: "POST", headers: { "x-test-now": String(at(clock)) } }); if (r.status !== 200) throw new Error("tick " + r.status); return got.slice(n).map((m) => m.tag).join(); };
    const read = async () => (await (await fetch(user, { headers: owner })).json()).fields;
    const phones = async () => (await (await fetch(user + "/private/push", { headers: owner })).json()).fields?.phones.arrayValue.values?.length ?? 0;
    const choice = async (name, on) => { await sw(name).setChecked(on); await p.getByText("Saved.", { exact: true }).waitFor(); };

    await p.getByRole("navigation").getByRole("link", { name: "Hero", exact: true }).click();
    await p.getByRole("link", { name: "Settings" }).click();
    await p.getByRole("link", { name: /^Reminders/ }).click();
    await btn("Turn on reminders").waitFor();
    ok("they start off", await sw("Water").count() === 0 && !(await read()).reminders);
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + "/r-off.png", fullPage: true });
    await btn("Turn on reminders").click();
    await p.getByText("Reminders are on for this phone.").waitFor();
    ok("one tap turns them on", await phones() === 1);

    await btn("Send a test").click();
    await p.getByText("Sent. It should show up", { exact: false }).waitFor();
    const test = got.at(-1);
    ok("the test arrives, locked for this phone and signed", test.title === "Reminders work" && test.signed && test.claims.aud === "http://127.0.0.1:8788" && test.claims.sub.startsWith("https://") && test.claims.exp - Date.now() / 1000 < 86400);

    await choice("Water", true);
    await p.getByLabel("Remind me at").fill("05:00");
    await btn("Save").click();
    await p.getByText("Choose a time from 7 AM to 9:30 PM.").waitFor();
    await p.getByLabel("Remind me at").fill("18:30");
    await btn("Save").click();
    await p.getByText("Saved.", { exact: true }).waitFor();
    const r = (await read()).reminders.mapValue.fields;
    ok("the switches and the time are saved", r.water.booleanValue && r.questsAt.stringValue === "18:30");
    await p.evaluate(() => scrollTo(0, 0));
    await p.waitForTimeout(400);
    await p.screenshot({ path: S + "/r-on.png", fullPage: true });
    await p.setViewportSize({ width: 320, height: 568 });
    await p.waitForTimeout(300);
    ok("it fits a small phone", await fits());
    await p.setViewportSize({ width: 390, height: 844 });

    ok("nothing early", await tick("18:15") === "");
    ok("quests at the chosen time", await tick("18:30") === "quests");
    ok("never twice", await tick("18:45") === "");
    const two = await Promise.all([1, 2, 3].map(() => fetch(B + "/api/tick", { method: "POST", headers: { "x-test-now": String(at("14:00")) } })));
    ok("three clocks at once still send one", two.every((x) => x.ok) && got.filter((m) => m.tag === "water").length === 1);
    ok("nothing at night", await tick("23:00") === "" && await tick("03:00") === "");
    await put("", { fasting: { now: { start: at("09:00") - 12 * H, hours: 12 } } }, "?updateMask.fieldPaths=fasting");
    ok("a finished fast is announced", await tick("09:00") === "fast" && got.at(-1).url === "/log/fasting");
    ok("nothing private is on the lock screen", !got.some((m) => /kg|kcal|weight|Ryu/i.test(m.text)));
    await put("/days/" + day, { quests: [], done: ["a", "b", "c"], drinks: [{ id: "a", ml: 3000 }] });
    await put("/private/push", { sent: [] }, "?updateMask.fieldPaths=sent");
    await put("", { fasting: {} }, "?updateMask.fieldPaths=fasting");
    ok("quiet once the day is done", await tick("18:30") === "" && await tick("17:00") === "");

    // Chrome itself: the real worker shows it, and a tap opens the right screen.
    const cdp = await ctx.newCDPSession(p);
    const reg = new Promise((done) => cdp.on("ServiceWorker.workerRegistrationUpdated", (e) => e.registrations[0] && done(e.registrations[0].registrationId)));
    await cdp.send("ServiceWorker.enable");
    const registrationId = await reg;
    await cdp.send("ServiceWorker.deliverPushMessage", { origin: B, registrationId, data: got.at(-1).text });
    const shown = async () => p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.body, n.data.url].join("|")));
    let list = [];
    for (let i = 0; i < 30 && !list.length; i++) { await p.waitForTimeout(100); list = await shown(); }
    ok("the phone shows it", list.length === 1 && list[0].startsWith(got.at(-1).title + "|"));
    await cdp.send("ServiceWorker.deliverPushMessage", { origin: B, registrationId, data: "broken" });
    for (let i = 0; i < 30 && list.length < 2; i++) { await p.waitForTimeout(100); list = await shown(); }
    ok("even a broken one shows something", list.some((t) => t.startsWith("FitQuest|")));
    const worker = ctx.serviceWorkers()[0];
    await worker.evaluate(async () => { const n = (await self.registration.getNotifications()).find((x) => x.data.url === "/log/fasting"); self.dispatchEvent(new NotificationEvent("notificationclick", { notification: n })); });
    await p.waitForURL("**/log/fasting");
    ok("tapping it opens the right screen", true);

    const stranger = (await p.request.get(B + "/api/reminders")).status();
    const evil = (await api("/api/reminders", { phone: { endpoint: "https://example.com/x", keys: { p256dh: phone.getPublicKey("base64url"), auth: auth.toString("base64url") } } }, "PUT")).status();
    ok("the server refuses strangers and other addresses", stranger === 401 && evil === 400 && await phones() === 1);

    // The phone's address changed while the app was closed.
    await p.evaluate(() => localStorage.removeItem("pretend-push"));
    await p.goto(B + "/settings/reminders");
    await p.getByText("Reminders are on for this phone.").waitFor();
    for (let i = 0; i < 40 && await phones() < 2; i++) await p.waitForTimeout(100);
    ok("a new address is saved by itself", await phones() === 2);
    answer = 410;
    await put("", { fasting: { now: { start: at("09:00") - 12 * H, hours: 12 } } }, "?updateMask.fieldPaths=fasting");
    await tick("09:00");
    await btn("Turn on reminders").waitFor();
    ok("phones that are gone are forgotten", await phones() === 0 && (await read()).reminders.mapValue.fields.on.booleanValue === false);
    answer = 201;
    await btn("Turn on reminders").click();
    await p.getByText("Reminders are on for this phone.").waitFor();
    await btn("Turn off on this phone").click();
    await btn("Turn on reminders").waitFor();
    ok("they can be turned off", await phones() === 0);
    await btn("Turn on reminders").click();
    await p.getByText("Reminders are on for this phone.").waitFor();

    const sick = await api("/api/hero", { ...hero, healthFlags: ["kidney"] }, "PUT");
    if (!sick.ok()) throw new Error("flags " + await sick.text());
    await sw("Water").waitFor({ state: "detached" });
    ok("no water or fasting reminders with a kidney condition", await sw("Fasting timer").count() === 0);

    await p.getByRole("link", { name: "Back to settings" }).click();
    await p.getByRole("button", { name: "Sign out", exact: true }).click();
    await p.getByRole("button", { name: "Tap again to sign out" }).click();
    await p.getByRole("button", { name: "Continue with Google" }).waitFor();
    await p.waitForTimeout(1500); // The app reloads itself once everything is cleared.
    ok("signing out stops them on this phone", await phones() === 0 && await p.evaluate(() => !localStorage.getItem("pretend-push")));
    ok("no errors on the page", !errs.some((e) => e.startsWith("PE")));
  } catch (e) {
    ok("flow: " + e.message.slice(0, 400), false);
    await p.screenshot({ path: S + "/rxfail.png" });
  }
  console.log("console errors:", errs);
  await b.close();
  service.close();
})();
