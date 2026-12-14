/* CVmatchen – service worker
   Gör appen installerbar och visar en offlinesida när nätet saknas.
   Medvetet minimal: inget annat cachas, så nya versioner av appen
   syns direkt och inga användardata hamnar i någon cache. */
var CACHE = 'cvm-offline-1';
var OFFLINE = '/offline.html';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll([OFFLINE, '/icon-192.png']); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nycklar) {
    return Promise.all(nycklar.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  // Bara sidladdningar; allt annat går rakt till nätet som vanligt
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(function () {
    return caches.match(OFFLINE);
  }));
});
