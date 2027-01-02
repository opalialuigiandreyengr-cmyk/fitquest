// Shows reminders, and keeps a copy of the app's screens so it opens without internet.
// Only the app itself is kept here, never anyone's data. Firestore keeps that, and signing out removes it.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/* ---------- Offline copy ---------- */

// One copy per version, so a screen never loads another version's code. `lib/offline.ts` uses the same names.
const PREFIX = "app-", DONE = "/offline-done";
const WAIT = 4000; // A weak signal shouldn't keep the app closed for longer than this.
const FILE = /static\/(?:chunks|media)\/[\w.~()@%/-]+?\.(?:js|css|woff2|webp|png|svg)(?![\w.])/g;
/** The data for a screen opened from another one. Kept next to the page itself. */
const dataOf = (path) => `${path}?offline-data`;
// Without it the screen still opens, only with a full load.
const isData = (res) => res.ok && (res.headers.get("content-type") ?? "").includes("text/x-component");

/** Keeps every screen of this version and every file they use, then drops older copies. Safe to repeat or stop halfway. */
async function keep(version, pages) {
  const cache = await caches.open(PREFIX + version);
  if (!(await cache.match(DONE))) {
    const files = new Set();
    const find = (text) => { for (const [f] of text.matchAll(FILE)) files.add(`/_next/${f}`); };
    const get = async (url, init) => {
      const res = await fetch(url, init);
      if (!res.ok || res.redirected) throw new Error(`${url} ${res.status}`);
      return res;
    };
    await Promise.all(pages.map(async (path) => {
      const [page, data] = await Promise.all([get(path, { cache: "no-store" }), fetch(`${path}?_rsc`, { cache: "no-store", headers: { RSC: "1" } })]);
      find(await page.clone().text());
      await Promise.all([cache.put(path, page), isData(data) && cache.put(dataOf(path), data)]);
    }));
    // A set grows while it is walked, so files named inside other files are found too.
    for (const file of files) {
      // A file's name changes with its content, so an older copy's file is just as good.
      const had = await caches.match(file, { ignoreVary: true });
      const res = had ?? (await get(file));
      if (/\.(js|css)$/.test(file)) find(await res.clone().text());
      if (!(await cache.match(file))) await cache.put(file, res);
    }
    await cache.put(DONE, new Response(""));
  }
  for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== PREFIX + version) await caches.delete(name);
}
self.addEventListener("message", (e) => {
  if (e.data?.keep) e.waitUntil(keep(e.data.keep, e.data.pages).catch((error) => console.warn("Offline copy:", error.message)));
});

/** The kept answer, as if the server had just sent it. Finished copies come first. */
async function kept(url) {
  let half;
  for (const name of (await caches.keys()).filter((n) => n.startsWith(PREFIX))) {
    const cache = await caches.open(name);
    const res = await cache.match(url, { ignoreVary: true });
    if (!res) continue;
    if (await cache.match(DONE)) return new Response(res.body, { headers: res.headers });
    half ??= res;
  }
  return half && new Response(half.body, { headers: half.headers });
}
/** The newest answer, or the kept one when the internet is gone or too slow. */
async function newest(request, url) {
  const live = fetch(request);
  live.catch(() => {});
  let timer;
  const first = await Promise.race([live.catch(() => null), new Promise((r) => { timer = setTimeout(r, WAIT, null); })]);
  clearTimeout(timer);
  return first ?? (await kept(url)) ?? live;
}

self.addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (url.pathname.startsWith("/_next/static/")) {
    // Names here never get reused, so a kept file is always right.
    e.respondWith(kept(url.pathname).then((res) => res ?? fetch(request)));
  } else if (request.mode === "navigate") {
    e.respondWith(newest(request, url.pathname));
  } else if (request.headers.get("RSC") && !request.headers.get("Next-Router-Prefetch") && !request.headers.get("Next-Router-Segment-Prefetch")) {
    e.respondWith(newest(request, dataOf(url.pathname)));
  }
});

/* ---------- Reminders ---------- */

self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch {}
  // iPhones stop sending to an app that gets a push and shows nothing.
  e.waitUntil(self.registration.showNotification(m.title || "FitQuest", {
    body: m.body || "Open the app to see what's new.", tag: m.tag, icon: "/icon-192.png", data: { url: m.url || "/" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "/";
  e.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open) return self.clients.openWindow(url);
    open.postMessage({ open: url });
    await open.focus();
  })());
});
