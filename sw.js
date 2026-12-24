const V = 'stroytraty-v5';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.mode === 'navigate' || url.pathname.endsWith('index.html')) {
    e.respondWith(caches.match('./index.html').then(r => r || fetch(e.request)));
    return;
  }
  if (url.origin === 'https://unpkg.com') {
    e.respondWith(caches.open(V).then(async c => {
      const hit = await c.match(e.request.url);
      const net = fetch(e.request).then(r => {
        if (r && r.ok) c.put(e.request.url, r.clone());
        return r;
      }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
