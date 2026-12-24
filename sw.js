const CACHE = 'st-v7';
const CDN = 'https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js';
const ASSETS = ['./','index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png', CDN];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (e.request.method !== 'GET') return;
  if (url.startsWith('https://unpkg.com')) {
    e.respondWith(caches.match(CDN).then(r => r || fetch(e.request).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(CDN, copy));
      return resp;
    })));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
