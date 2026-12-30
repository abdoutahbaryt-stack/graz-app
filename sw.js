// Service Worker: hält die App-Oberfläche offline bereit. Daten kommen immer frisch vom Server.
const CACHE = "glc-v64";
const SHELL = ["./", "index.html", "css/app.css", "css/fonts.css", "js/app.js", "js/i18n.js", "js/ui.js", "js/config.js", "js/mascot.js", "js/learn-data.js", "js/learn-art.js",
  "js/views/login.js", "js/views/feed.js", "js/views/school.js", "js/views/messages.js", "js/views/learn.js", "js/views/promo.js", "js/views/campaign.js", "js/views/anmeldung.js", "js/views/planes.js", "js/views/opinions.js", "js/views/month.js", "js/pay-simple.js", "js/views/dtest.js", "js/dtest-data.js", "js/views/calls.js", "js/views/more.js", "js/views/campaign-video.js", "js/views/board.js", "js/learn-stages.js", "js/avatar-art.js", "js/flags.js", "js/views/profile.js", "js/views/admin.js", "js/views/teach.js", "js/views/pay.js", "js/views/desk.js", "js/views/books.js", "js/book-audio.js", "js/audit.js", "js/views/office.js", "js/views/course-extras.js", "js/views/exams.js", "js/exam-data.js", "js/views/finance.js", "js/views/privacy.js", "js/views/placement-field.js", "js/views/progress-notes.js", "js/views/level-exam.js", "js/views/loyalty.js", "js/pay-rules.js", "js/views/placement.js", "js/placement-data.js", "js/views/student-msg.js", "js/views/workbook.js", "js/views/workbook-teacher.js", "js/views/me.js", "js/wb/books.js", "js/wb/a11-1.js", "js/wb/a11-2.js", "js/wb/a11-3.js", "js/wb/a11-4.js", "js/wb/a11-5.js", "js/wb/a11-6.js", "js/wb/a11-7.js", "js/wb/a12-8.js", "js/wb/a12-9.js", "js/wb/a12-10.js", "js/wb/a12-11.js", "js/wb/a12-12.js", "js/wb/a12-13.js", "js/wb/a12-14.js",
  "assets/logo-wide.jpg", "assets/icon-192.png", "tabelle.html", "js/tabelle.js", "css/tabelle.css", "finanzen.html", "js/finanzen.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Supabase & CDNs nie cachen
  if (url.pathname.endsWith(".mp3")) return; // Audios streamt der Browser selbst
  e.respondWith(fetch(e.request, { cache: "no-store" }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});

// Push-Benachrichtigung anzeigen (Inhalt kommt vom Server, ohne private Details)
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Graz Language Center", { body: d.body || "", icon: "assets/icon-192.png", badge: "assets/icon-192.png", data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ("focus" in c) { c.navigate(url); return c.focus(); } }
    return clients.openWindow(url);
  }));
});
