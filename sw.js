// Lets the page open without a connection: it keeps the last copy that arrived.
// With a connection the page comes from the site as usual, so a new version is never held back by the kept one
const KEEP = 'quran-page', HOME = new URL('./', self.location).href, WAIT = 4000;

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(KEEP).then(c => c.add(HOME)));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const { origin, pathname } = new URL(e.request.url);
  // Only the page itself. Everything else goes to the site untouched
  if (e.request.mode !== 'navigate' || ![HOME, HOME + 'index.html'].includes(origin + pathname)) return;
  const fresh = fetch(e.request);
  // A copy that stops half way is refused by the cache, and the one before it stays
  e.waitUntil(fresh.then(r => r.ok && caches.open(KEEP).then((copy => c => c.put(HOME, copy))(r.clone()))).catch(() => {}));
  e.respondWith((async () => {
    const r = await Promise.race([fresh, new Promise(done => setTimeout(done, WAIT))]).catch(() => null);
    // No connection, no answer in time, or a failing server: the kept copy, if there is one
    return r && r.status < 500 ? r : await caches.match(HOME, { cacheName: KEEP, ignoreVary: true }) || fresh;
  })());
});
