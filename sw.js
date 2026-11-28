/* SAVE AS: sw.js · LOCATION: C:/MarvelApps/cookinghub/sw.js
 * Cooking Hub's own offline worker (scope /cookinghub/) - installable, opens offline (recipes and Cook Along work in the
 * kitchen with no signal), shows tonight's-dinner and use-by reminders. The app code is the shared Hub engine in ../dayhub/, cached here too. NETWORK FIRST (same rule as
 * every Hub): online = always the newest files, the cache is only the offline fallback. Updates are announced by
 * ../dayhub/version.json - this file rarely changes. It clears ONLY its own old caches (never another Hub's offline copy),
 * reads its own copy first when offline, and never stores the update check. */
const CACHE = "cookinghub-v3";
const SHELL = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png", "icon-180.png",
  "../dayhub/styles.css", "../dayhub/cookingtiles.css", "../dayhub/features.js", "../dayhub/app.js", "../dayhub/scenes.js", "../dayhub/cruise.js", "../dayhub/shell.js", "../dayhub/trip.js", "../dayhub/ships.js",
  "../dayhub/cookbook.js", "../dayhub/vintage.js", "../dayhub/cooking.js", "../dayhub/cookshare.js", "../dayhub/basics.js", "../dayhub/ui.js", "privacy.html", "../dayhub/terms.html"];
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("cookinghub-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (u.pathname.endsWith("/version.json") && e.request.method === "GET") return;   // the update check is always live and never piles up in the cache
  if (e.request.cache === "reload" && e.request.destination === "") return;   // applyUpdate's fresh fetch: a failure must really fail
  if (u.origin !== location.origin || e.request.method !== "GET") return;   // outside services: always live
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }   // never cache an error page
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || caches.match(e.request, { ignoreSearch: true }))));
});
// Tapping a reminder opens Cooking Hub (or brings the open one to the front).
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ("focus" in c && new URL(c.url).pathname.includes("/cookinghub/")) return c.focus();
    return self.clients.openWindow("./");
  }));
});
