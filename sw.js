// Service Worker: App-Dateien offline verfügbar machen
// Eigene Dateien: erst Netz (damit Updates sofort ankommen), sonst Speicher.
const CACHE = 'noldstock-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if(url.hostname.includes('openfoodfacts')) return;   // Produktsuche nie aus dem Speicher
  const own = url.origin === location.origin;
  if(own){
    e.respondWith(
      fetch(e.request).then(res => {
        if(res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html')))
    );
  }else{
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if(res.ok && (url.hostname === 'cdn.jsdelivr.net' || url.hostname.includes('fonts.g'))){
          const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit))
    );
  }
});
