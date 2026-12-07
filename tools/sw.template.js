/* Vyrobeno z tools/sw.template.js. Celá verze se stáhne najednou, takže se nikdy nesmíchá staré s novým. */
const VERSION = __VERSION__;
const FILES = __FILES__;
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
