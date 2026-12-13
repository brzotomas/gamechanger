/* Vyrobeno z tools/sw.template.js. Celá verze se stáhne najednou, takže se nikdy nesmíchá staré s novým. */
const VERSION = "13. 12. 2026 (6a1eb4)";
const FILES = [
 "./",
 "./css/app.css",
 "./fonts/archivo-ext.woff2",
 "./fonts/archivo.woff2",
 "./icons/icon-180.png",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon-maskable.png",
 "./js/app.js",
 "./js/blobs.js",
 "./js/cloud.js",
 "./js/data/defaults.js",
 "./js/data/food.js",
 "./js/data/guide.js",
 "./js/data/lines.js",
 "./js/data/quotes.js",
 "./js/hero.js",
 "./js/logic.js",
 "./js/moves.js",
 "./js/parts.js",
 "./js/schedule.js",
 "./js/store.js",
 "./js/text.js",
 "./js/time.js",
 "./js/ui.js",
 "./js/version.js",
 "./js/views/body.js",
 "./js/views/close.js",
 "./js/views/food.js",
 "./js/views/guide.js",
 "./js/views/hero.js",
 "./js/views/me.js",
 "./js/views/progress.js",
 "./js/views/regime.js",
 "./js/views/run.js",
 "./js/views/today.js",
 "./js/views/voice.js",
 "./manifest.webmanifest",
 "./vendor/preact-htm.js"
];
const CACHE = "gc-" + VERSION;
/* ?v= obejde mezipaměť GitHubu, aby se do nové verze nepřimíchal starý soubor. */
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => { const r = await fetch(f + "?v=" + encodeURIComponent(VERSION), { cache: "reload" }); if (!r.ok) throw new Error(f); await c.put(f, r); }))).then(() => self.skipWaiting())));
/* Na stejné doméně běží i jiné appky: mazat jen vlastní staré verze. */
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("gc-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || "Gamechanger", { body: d.body || "", tag: d.tag || "gc", renotify: true, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { go: d.go || "" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const go = (e.notification.data || {}).go || "dnes";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(async cs => { const c = cs.find(x => x.url.startsWith(self.registration.scope)); if (c) { await c.focus().catch(() => {}); c.postMessage({ go }); } else await clients.openWindow("./#" + go); }));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(e.request);
    if (r.ok && FILES.some(f => new URL(f, self.registration.scope).href === u.origin + u.pathname)) c.put(e.request, r.clone());
    return r;
  })());
});
