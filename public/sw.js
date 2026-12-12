// Keeps the whole app on the device after the first visit. Lessons live in the link's #fragment,
// which browsers never send to a server, so every lesson opens from this one cached page.
const CACHE = 'foldnote-v1';
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const html = await (await fetch('./', { cache: 'reload' })).text();
    const assets = [...html.matchAll(/(?:src|href)="\.?\/?([^"#?]+\.(?:js|css|svg|webmanifest))"/g)].map((m) => './' + m[1]);
    await c.addAll(['./', ...new Set(assets)]);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // Pages: try the network for updates, fall back to the saved copy. Files: saved copy first.
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./', copy)); return res; }).catch(() => caches.match('./')));
  } else {
    e.respondWith(caches.match(r).then((hit) => hit || fetch(r).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)); } return res; })));
  }
});
