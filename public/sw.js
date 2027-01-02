// Shows reminders. It keeps no files and never touches the app's loading.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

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
